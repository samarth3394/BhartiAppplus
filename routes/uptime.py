from fastapi import APIRouter, Request, Depends, HTTPException, Query
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session
from sqlalchemy import or_
from datetime import datetime, timedelta, timezone
from pydantic import BaseModel
from typing import Optional

from models import App, UptimeCheck, UptimeIncident, ActivityLog, AiIncident, User
from dependencies import get_db, get_current_user

router = APIRouter(tags=["uptime"])
templates = Jinja2Templates(directory="templates")

class ConfigureMonitoringRequest(BaseModel):
    url: Optional[str] = None
    production_url: Optional[str] = None
    monitoring_enabled: Optional[bool] = None
    prod_monitoring_enabled: Optional[bool] = None


# Removed HTML Route

def _get_current_app_or_fallback(request: Request, user: User, db: Session):
    app_id = request.cookies.get('current_app_id')
    app = None
    if app_id:
        app = db.query(App).filter(App.id == app_id).first()
    
    if not app:
        app = db.query(App).filter(App.owner_id == user.id).first()
        if not app:
            from models import AppMember
            member = db.query(AppMember).filter(AppMember.user_id == user.id).first()
            if member:
                app = member.app

    if not app:
        raise HTTPException(status_code=400, detail="No app selected or created")
    return app


@router.get("/api/uptime/status")
async def uptime_status(request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    app = _get_current_app_or_fallback(request, user, db)
    app_id = app.id

    # Latest check (production only)
    latest = db.query(UptimeCheck).filter(
        UptimeCheck.app_id == app_id,
        or_(UptimeCheck.environment == "production", UptimeCheck.environment.is_(None)),
    ).order_by(
        UptimeCheck.checked_at.desc()
    ).first()

    # Active incident (production only)
    active_incident = db.query(UptimeIncident).filter(
        UptimeIncident.app_id == app_id,
        UptimeIncident.resolved_at.is_(None),
        or_(UptimeIncident.environment == "production", UptimeIncident.environment.is_(None)),
    ).first()

    # Stats for different periods (production only)
    now = datetime.now(timezone.utc)
    periods = {'24h': 24, '7d': 168, '30d': 720}
    stats = {}
    for label, hours in periods.items():
        since = now - timedelta(hours=hours)
        checks = db.query(UptimeCheck).filter(
            UptimeCheck.app_id == app_id,
            UptimeCheck.checked_at >= since,
            or_(UptimeCheck.environment == "production", UptimeCheck.environment.is_(None)),
        ).all()
        if checks:
            up_count = sum(1 for c in checks if c.is_up)
            avg_response = sum(c.response_time_ms or 0 for c in checks) / len(checks)
            stats[label] = {
                'uptime_pct': round((up_count / len(checks)) * 100, 2),
                'avg_response_ms': round(avg_response, 1),
                'total_checks': len(checks),
            }
        else:
            stats[label] = {'uptime_pct': 100, 'avg_response_ms': 0, 'total_checks': 0}

    return {
        'app': app.to_dict(),
        'is_up': latest.is_up if latest else True,
        'latest_check': latest.to_dict() if latest else None,
        'active_incident': active_incident.to_dict() if active_incident else None,
        'stats': stats,
        'ssl_expiry': latest.ssl_expiry_date.isoformat() if latest and latest.ssl_expiry_date else None,
    }


@router.get("/api/uptime/history")
async def uptime_history(request: Request, period: str = "24h", user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    app = _get_current_app_or_fallback(request, user, db)
    app_id = app.id

    hours_map = {'24h': 24, '7d': 168, '30d': 720}
    hours = hours_map.get(period, 24)

    since = datetime.now(timezone.utc) - timedelta(hours=hours)
    checks = db.query(UptimeCheck).filter(
        UptimeCheck.app_id == app_id,
        UptimeCheck.checked_at >= since,
        or_(UptimeCheck.environment == "production", UptimeCheck.environment.is_(None)),
    ).order_by(UptimeCheck.checked_at.asc()).all()

    return {
        'checks': [c.to_dict() for c in checks],
        'period': period,
    }


@router.get("/api/uptime/incidents")
async def uptime_incidents(request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    app = _get_current_app_or_fallback(request, user, db)
    app_id = app.id

    incidents = db.query(UptimeIncident).filter(
        UptimeIncident.app_id == app_id,
        or_(UptimeIncident.environment == "production", UptimeIncident.environment.is_(None)),
    ).order_by(UptimeIncident.started_at.desc()).limit(50).all()

    result = []
    for inc in incidents:
        data = inc.to_dict()
        ai = db.query(AiIncident).filter(AiIncident.incident_id == inc.id).first()
        data['ai_analysis'] = ai.to_dict() if ai else None
        result.append(data)

    return {'incidents': result}


@router.post("/api/uptime/configure")
async def configure_monitoring(data: ConfigureMonitoringRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    app = _get_current_app_or_fallback(request, user, db)
    app_id = app.id

    if app.owner_id != user.id:
        raise HTTPException(status_code=403, detail="Only the app owner can change monitoring settings")

    if data.url is not None and data.url.strip():
        app.url = data.url.strip()
    if data.production_url is not None:
        app.production_url = data.production_url.strip() or None
    if data.prod_monitoring_enabled is not None:
        app.prod_monitoring_enabled = bool(data.prod_monitoring_enabled)

    settings = app.settings or {}
    if data.monitoring_enabled is not None:
        settings['monitoring_enabled'] = bool(data.monitoring_enabled)
    elif data.prod_monitoring_enabled is not None:
        settings['monitoring_enabled'] = bool(data.prod_monitoring_enabled)
    app.settings = settings
    
    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(app, 'settings')

    log = ActivityLog(
        app_id=app_id,
        user_id=user.id,
        action=f'Updated monitoring settings',
        entity_type='uptime',
        entity_id=app_id,
    )
    db.add(log)
    db.commit()

    return {'message': 'Settings updated', 'app': app.to_dict()}
