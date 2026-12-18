"""
Uptime Monitoring Service
Performs HTTP checks and SSL certificate validation for monitored apps.
"""

import requests
import ssl
import socket
from datetime import datetime, timezone
from urllib.parse import urlparse
from sqlalchemy import or_
from models import UptimeCheck, UptimeIncident, App, ActivityLog, Bug, BugStatusEnum, SeverityEnum


def _is_production(model):
    return or_(model.environment == "production", model.environment.is_(None))


def check_app_uptime(session, app):
    """
    Perform an HTTP check on the app's production URL (falling back to app.url).
    Returns the UptimeCheck record created.
    """
    target_url = app.production_url or app.url
    if not target_url:
        return None

    url = target_url
    if not url.startswith('http'):
        url = 'https://' + url

    check = UptimeCheck(app_id=app.id, environment='production')

    try:
        response = requests.get(url, timeout=10, allow_redirects=True)
        check.status_code = response.status_code
        check.response_time_ms = response.elapsed.total_seconds() * 1000
        check.is_up = response.status_code < 400
        check.error_message = '' if check.is_up else f'HTTP {response.status_code}'
    except requests.exceptions.Timeout:
        check.is_up = False
        check.error_message = 'Connection timed out'
        check.response_time_ms = 10000
    except requests.exceptions.ConnectionError:
        check.is_up = False
        check.error_message = 'Connection refused'
    except requests.exceptions.RequestException as e:
        check.is_up = False
        check.error_message = str(e)[:500]

    # Check SSL certificate
    try:
        ssl_expiry = get_ssl_expiry(url)
        if ssl_expiry:
            check.ssl_expiry_date = ssl_expiry
    except Exception:
        pass

    session.add(check)

    # Handle incidents
    _handle_incident(session, app, check)

    session.commit()
    return check


def get_ssl_expiry(url):
    """Extract SSL certificate expiry date from a URL."""
    parsed = urlparse(url)
    hostname = parsed.hostname
    port = parsed.port or 443

    if parsed.scheme == 'http':
        return None

    try:
        context = ssl.create_default_context()
        with socket.create_connection((hostname, port), timeout=5) as sock:
            with context.wrap_socket(sock, server_hostname=hostname) as ssock:
                cert = ssock.getpeercert()
                expiry_str = cert.get('notAfter', '')
                if expiry_str:
                    return datetime.strptime(expiry_str, '%b %d %H:%M:%S %Y %Z').replace(tzinfo=timezone.utc)
    except Exception:
        return None

    return None


def _handle_incident(session, app, check):
    """Detect and manage production uptime incidents."""
    # Get the previous production check
    prev_check = session.query(UptimeCheck).filter(
        UptimeCheck.app_id == app.id,
        UptimeCheck.id != check.id,
        _is_production(UptimeCheck),
    ).order_by(UptimeCheck.checked_at.desc()).first()

    if not check.is_up:
        # Check if there's an active (unresolved) production incident
        active_incident = session.query(UptimeIncident).filter(
            UptimeIncident.app_id == app.id,
            UptimeIncident.resolved_at.is_(None),
            _is_production(UptimeIncident),
        ).first()

        if not active_incident:
            # Create new production incident
            incident = UptimeIncident(
                app_id=app.id,
                environment='production',
                alert_sent=False
            )
            session.add(incident)
            session.flush()  # Get incident.id before AI analysis

            # Log activity
            log = ActivityLog(
                app_id=app.id,
                action=f'App went DOWN — {check.error_message}',
                entity_type='incident',
                entity_id=incident.id,
            )
            session.add(log)

            # Step 6 Continuous Loop: auto-create Bug ticket for Production outage
            prod_bug = Bug(
                app_id=app.id,
                title=f"[Prod Incident] {app.name} DOWN: {check.error_message or 'Service Unavailable'}"[:480],
                description=f"Automated production incident bug created for `{app.production_url or app.url}`.\n\nStatus Code: {check.status_code or 'N/A'}\nError: {check.error_message or 'Unknown'}",
                severity=SeverityEnum.critical,
                status=BugStatusEnum.open,
                is_automated=True,
                environment='production',
                source_error_id=incident.id,
                tags_json=["auto-captured", "production", "uptime-incident"],
                metadata_json={"incident_id": incident.id, "status_code": check.status_code, "url": app.production_url or app.url},
            )
            session.add(prod_bug)

            # ── AUTO-TRIGGER AI ROOT CAUSE ANALYSIS ──
            try:
                _trigger_ai_analysis(session, app, incident, check)
            except Exception as e:
                print(f"[AI Analysis] Failed for incident {incident.id}: {e}")

    elif check.is_up and prev_check and not prev_check.is_up:
        # App came back up — resolve incident
        active_incident = session.query(UptimeIncident).filter(
            UptimeIncident.app_id == app.id,
            UptimeIncident.resolved_at.is_(None),
            _is_production(UptimeIncident),
        ).first()

        if active_incident:
            now = datetime.now(timezone.utc)
            active_incident.resolved_at = now
            duration = (now - active_incident.started_at).total_seconds()
            active_incident.duration_seconds = int(duration)

            log = ActivityLog(
                app_id=app.id,
                action=f'App is back UP — was down for {int(duration)}s',
                entity_type='incident',
                entity_id=active_incident.id,
            )
            session.add(log)


def run_all_uptime_checks(Session):
    """Run production uptime checks for all active apps. Called by the scheduler."""
    session = Session()
    try:
        apps = session.query(App).filter(App.is_active == True).all()
        for app in apps:
            target_url = app.production_url or app.url
            if not target_url:
                continue
            settings = app.settings or {}
            if app.production_url:
                enabled = bool(app.prod_monitoring_enabled)
            else:
                enabled = bool(app.prod_monitoring_enabled) or bool(settings.get('monitoring_enabled', True))
            if enabled:
                try:
                    check_app_uptime(session, app)
                except Exception as e:
                    print(f"Error checking {app.name}: {e}")
        session.commit()
    except Exception as e:
        session.rollback()
        print(f"Uptime check error: {e}")
    finally:
        session.close()


def _trigger_ai_analysis(session, app, incident, failed_check):
    """
    Send logs and metrics to Gemini API on downtime.
    Parse response and save to ai_incidents table.
    """
    from services.ai_service import analyze_incident_root_cause, validate_diagnosis
    from models import AiIncident, UptimeCheck, ServerMetric, FlaggedDiagnosis
    from datetime import datetime, timezone, timedelta

    # Gather recent production checks for context
    recent_checks = session.query(UptimeCheck).filter(
        UptimeCheck.app_id == app.id,
        _is_production(UptimeCheck),
    ).order_by(UptimeCheck.checked_at.desc()).limit(15).all()

    # Gather recent production metrics for cross-check context (e.g. last 5 mins)
    five_mins_ago = datetime.now(timezone.utc) - timedelta(minutes=5)
    recent_metrics = session.query(ServerMetric).filter(
        ServerMetric.app_id == app.id,
        ServerMetric.timestamp >= five_mins_ago,
        _is_production(ServerMetric),
    ).all()
    
    context = {}
    if recent_metrics:
        context['cpu_percent'] = max(m.cpu_percent for m in recent_metrics)
        context['ram_percent'] = max(m.ram_percent for m in recent_metrics)
        context['disk_percent'] = max(m.disk_percent for m in recent_metrics)

    # Call Gemini AI
    result = analyze_incident_root_cause(
        app_name=app.name,
        app_url=app.production_url or app.url or '',
        error_message=failed_check.error_message or 'Unknown error',
        duration_seconds=0,  # Just started
        recent_checks=list(reversed(recent_checks)),
    )
    
    is_valid, error_reason = validate_diagnosis(result, context)
    
    # Also deterministic cross-check logic
    # If any metric > 90% but LLM says 'no issue' or confidence is low, flag it
    is_critical_metric = context.get('cpu_percent', 0) > 90 or context.get('ram_percent', 0) > 90 or context.get('disk_percent', 0) > 90
    if is_critical_metric and (result.get('confidence', 0) < 50 or 'no issue' in str(result.get('root_cause', '')).lower()):
        is_valid = False
        error_reason = "Contradiction: Critical metrics observed but LLM reported low confidence or no issue."

    if not is_valid:
        # Save to flagged_diagnoses table
        flagged = FlaggedDiagnosis(
            app_id=app.id,
            incident_id=incident.id,
            raw_llm_response=result.get('raw', ''),
            flagged_reason=error_reason
        )
        session.add(flagged)
        
        # Fallback to raw-alert path
        result = {
            'root_cause': f"Automated Alert: {failed_check.error_message or 'Service Down'} (Fallback)",
            'confidence': 0.0,
            'revenue_impact': 'unknown',
            'raw': result.get('raw', '')
        }

    # Save to ai_incidents table
    ai_incident = AiIncident(
        app_id=app.id,
        incident_id=incident.id,
        environment='production',
        root_cause=result.get('root_cause', ''),
        confidence=result.get('confidence', 0.0),
        revenue_impact=result.get('revenue_impact', 'unknown'),
        raw_ai_response=result.get('raw', ''),
    )
    session.add(ai_incident)
    print(f"[AI Analysis] Root cause saved for incident {incident.id}: {result.get('root_cause', '')[:100]}")
