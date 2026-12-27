from fastapi import APIRouter, Request, Depends, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session
from sqlalchemy import or_
from datetime import datetime, timezone
from typing import Optional

from models import (
    App, AppMember, Bug, BugStatusEnum, SeverityEnum,
    MaintenanceTask, UptimeCheck, ActivityLog, UptimeIncident, User,
    Workspace, WorkspaceMember
)
from services.health_score import calculate_health_score, get_uptime_percentage
from dependencies import (
    get_db, get_current_user, get_current_user_optional,
    get_user_app_role, get_role_permissions
)

router = APIRouter(tags=["dashboard"])
templates = Jinja2Templates(directory="templates")

def _get_current_app(db: Session, user: User, current_app_id: Optional[str] = None):
    """Get the currently selected app for the user (verifying ownership or membership)."""
    if current_app_id:
        app = db.query(App).filter(App.id == current_app_id).first()
        if app:
            if app.owner_id == user.id:
                return app
            if app.workspace_id:
                ws_member = db.query(WorkspaceMember).filter(
                    WorkspaceMember.workspace_id == app.workspace_id,
                    WorkspaceMember.user_id == user.id,
                ).first()
                if ws_member:
                    return app
            app_member = db.query(AppMember).filter(
                AppMember.app_id == app.id,
                AppMember.user_id == user.id,
            ).first()
            if app_member:
                return app

    # Fall back to first owned app
    app = db.query(App).filter(App.owner_id == user.id).first()
    if not app:
        # Check memberships
        member = db.query(AppMember).filter(AppMember.user_id == user.id).first()
        if member:
            app = member.app
    return app


def require_app_id(db: Session, user: User, request: Optional[Request]) -> str:
    cookie_app_id = request.cookies.get('current_app_id') if request else None
    app = _get_current_app(db, user, cookie_app_id)
    if not app:
        raise HTTPException(status_code=400, detail="No app selected")
    return app.id



@router.get("/api/dashboard/stats")
async def dashboard_stats(request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    current_app_id = request.cookies.get('current_app_id')
    app = _get_current_app(db, user, current_app_id)
    
    if not app:
        owned = db.query(Workspace).filter(Workspace.owner_id == user.id).all()
        member_workspaces = db.query(Workspace).join(WorkspaceMember).filter(WorkspaceMember.user_id == user.id).all()
        
        all_workspaces = {}
        for w in owned:
            all_workspaces[w.id] = w.to_dict()
        for w in member_workspaces:
            all_workspaces[w.id] = w.to_dict()
            
        workspaces_list = list(all_workspaces.values())
        fallback_role = get_user_app_role(db, user)
        fallback_rbac = get_role_permissions(fallback_role)
        
        return {
            'has_app': False,
            'has_workspace': len(workspaces_list) > 0,
            'workspaces': workspaces_list,
            'current_user_role': fallback_rbac['role'],
            'role': fallback_rbac['role'],
            'role_label': fallback_rbac['label'],
            'allowed_routes': fallback_rbac['allowed_routes'],
            'permissions': fallback_rbac['permissions'],
            'message': 'No app found. Create your first app to get started.'
        }

    # Health score
    health = calculate_health_score(db, app.id)

    # Bug counts
    total_bugs = db.query(Bug).filter(Bug.app_id == app.id).count()
    active_bugs = db.query(Bug).filter(
        Bug.app_id == app.id,
        Bug.status.in_([BugStatusEnum.open, BugStatusEnum.in_progress, BugStatusEnum.testing])
    ).count()
    resolved_bugs = db.query(Bug).filter(
        Bug.app_id == app.id,
        Bug.status == BugStatusEnum.resolved
    ).count()

    # Bug severity breakdown
    severity_counts = {}
    for sev in SeverityEnum:
        count = db.query(Bug).filter(
            Bug.app_id == app.id,
            Bug.severity == sev,
            Bug.status != BugStatusEnum.resolved
        ).count()
        severity_counts[sev.value] = count

    # Uptime percentages
    uptime_24h = get_uptime_percentage(db, app.id, hours=24)
    uptime_7d = get_uptime_percentage(db, app.id, hours=168)
    uptime_30d = get_uptime_percentage(db, app.id, hours=720)

    # Current status (production only)
    latest_check = db.query(UptimeCheck).filter(
        UptimeCheck.app_id == app.id,
        or_(UptimeCheck.environment == "production", UptimeCheck.environment.is_(None)),
    ).order_by(
        UptimeCheck.checked_at.desc()
    ).first()

    # Pending maintenance tasks
    now = datetime.now(timezone.utc)
    total_tasks = db.query(MaintenanceTask).filter(
        MaintenanceTask.app_id == app.id, MaintenanceTask.is_active == True
    ).count()
    overdue_tasks = db.query(MaintenanceTask).filter(
        MaintenanceTask.app_id == app.id,
        MaintenanceTask.is_active == True,
        MaintenanceTask.due_date < now
    ).count()

    # Active incidents (production only)
    active_incidents = db.query(UptimeIncident).filter(
        UptimeIncident.app_id == app.id,
        UptimeIncident.resolved_at == None,
        or_(UptimeIncident.environment == "production", UptimeIncident.environment.is_(None)),
    ).count()

    # Determine current user role & RBAC permissions
    current_user_role = get_user_app_role(db, user, app.id)
    rbac = get_role_permissions(current_user_role)

    from services.revenue_service import calculate_app_revenue_observability
    from models import OtelTraceSpan, OtelMetricPoint, AppErrorLog
    revenue_impact = calculate_app_revenue_observability(db, app, now=now)
    otlp_spans_count = db.query(OtelTraceSpan).filter(
        OtelTraceSpan.app_id == app.id,
        or_(OtelTraceSpan.environment == "production", OtelTraceSpan.environment.is_(None)),
    ).count()
    otlp_error_spans_count = db.query(OtelTraceSpan).filter(
        OtelTraceSpan.app_id == app.id,
        OtelTraceSpan.status_code == 2,
        or_(OtelTraceSpan.environment == "production", OtelTraceSpan.environment.is_(None)),
    ).count()
    otlp_metrics_count = db.query(OtelMetricPoint).filter(
        OtelMetricPoint.app_id == app.id,
        or_(OtelMetricPoint.environment == "production", OtelMetricPoint.environment.is_(None)),
    ).count()
    dev_errors_count = db.query(AppErrorLog).filter(
        AppErrorLog.app_id == app.id,
        AppErrorLog.environment == "development",
    ).count()
    dev_bugs_count = db.query(Bug).filter(
        Bug.app_id == app.id,
        Bug.environment == "development",
    ).count()

    return {
        'has_app': True,
        'current_user_role': current_user_role,
        'role': rbac['role'],
        'role_label': rbac['label'],
        'allowed_routes': rbac['allowed_routes'],
        'permissions': rbac['permissions'],
        'app': {
            'id': app.id,
            'name': app.name,
            'url': app.url,
            'github_repo': app.github_repo,
            'production_url': app.production_url,
            'prod_monitoring_enabled': bool(app.prod_monitoring_enabled),
            'client_key': app.client_key,
            'dev_api_key': app.dev_api_key,
            'prod_api_key': app.prod_api_key,
        },
        'health_score': health,
        'bugs': {
            'total': total_bugs,
            'active': active_bugs,
            'resolved': resolved_bugs,
            'severity': severity_counts,
        },
        'uptime': {
            'is_up': latest_check.is_up if latest_check else True,
            'response_time_ms': latest_check.response_time_ms if latest_check else None,
            'last_checked': latest_check.checked_at.isoformat() if latest_check else None,
            'percentage_24h': uptime_24h,
            'percentage_7d': uptime_7d,
            'percentage_30d': uptime_30d,
        },
        'ssl': {
            'days_remaining': max(0, (latest_check.ssl_expiry_date.replace(tzinfo=timezone.utc) - now).days) if latest_check and latest_check.ssl_expiry_date else None
        },
        'maintenance': {
            'total_tasks': total_tasks,
            'overdue_tasks': overdue_tasks,
        },
        'incidents': {
            'active': active_incidents,
        },
        'revenue_impact': revenue_impact,
        'otlp': {
            'spans': otlp_spans_count,
            'error_spans': otlp_error_spans_count,
            'metrics': otlp_metrics_count,
        },
        'development': {
            'errors_count': dev_errors_count,
            'bugs_count': dev_bugs_count,
        },
    }

@router.get("/api/dashboard/activity")
async def activity_feed(request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    current_app_id = request.cookies.get('current_app_id')
    app = _get_current_app(db, user, current_app_id)
    if not app:
        return {'activities': []}

    limit = int(request.query_params.get('limit', 20))

    activities = db.query(ActivityLog).filter(
        ActivityLog.app_id == app.id
    ).order_by(ActivityLog.created_at.desc()).limit(limit).all()

    # Attach user info
    result = []
    for log in activities:
        log_dict = log.to_dict()
        if log.user:
            log_dict['user_name'] = log.user.full_name
            log_dict['user_email'] = log.user.email
        result.append(log_dict)

    return {'activities': result}
