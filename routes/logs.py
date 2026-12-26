from fastapi import APIRouter, Request, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_, cast, String
from datetime import datetime, timedelta, timezone
from typing import Optional
import os

from models import AppErrorLog, OtelTraceSpan, OtelMetricPoint
from dependencies import get_db, get_current_user
from routes.dashboard import _get_current_app
from services.log_stream import subscribe_log_stream

router = APIRouter(tags=["logs"])


def _apply_env_filter(query, model, environment: Optional[str]):
    if not environment or not isinstance(environment, str):
        return query
    env = environment.strip().lower()
    if env == "development":
        return query.filter(model.environment == "development")
    if env == "production":
        return query.filter(or_(model.environment == "production", model.environment.is_(None)))
    return query


@router.get("/api/logs")
async def get_logs(
    request: Request,
    search: Optional[str] = None,
    limit: int = Query(50, le=200),
    offset: int = 0,
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
    environment: Optional[str] = None,
    level: Optional[str] = None,
    severity: Optional[str] = None,
    status_code: Optional[int] = None,
    status: Optional[str] = None,
    branch: Optional[str] = None,
    commit_sha: Optional[str] = None,
    time_range: Optional[str] = None,
    service_name: Optional[str] = None,
):
    app = _get_current_app(db, user, request.cookies.get('current_app_id'))
    if not app:
        raise HTTPException(status_code=400, detail="No app selected")
    app_id = app.id

    query = db.query(AppErrorLog).filter(AppErrorLog.app_id == app_id)
    query = _apply_env_filter(query, AppErrorLog, environment)

    if search:
        query = query.filter(
            or_(
                AppErrorLog.message.ilike(f"%{search}%"),
                AppErrorLog.url.ilike(f"%{search}%"),
                AppErrorLog.stack_trace.ilike(f"%{search}%"),
            )
        )
    if level and level.lower() != "all":
        query = query.filter(AppErrorLog.level == level.strip().lower())
    if severity and severity.lower() != "all":
        query = query.filter(AppErrorLog.severity == severity.strip().lower())
    if status_code is not None:
        query = query.filter(AppErrorLog.status_code == status_code)
    if status and status.lower() != "all":
        query = query.filter(AppErrorLog.status == status.strip().lower())
    if branch:
        query = query.filter(AppErrorLog.branch.ilike(f"%{branch.strip()}%"))
    if commit_sha:
        query = query.filter(AppErrorLog.commit_sha == commit_sha.strip())
    if service_name and service_name.strip():
        svc = service_name.strip()
        query = query.filter(
            or_(
                AppErrorLog.url.ilike(f"%{svc}%"),
                cast(AppErrorLog.metadata_json, String).ilike(f"%{svc}%"),
            )
        )
    if time_range and time_range.lower() != "all":
        delta_map = {
            "1h": timedelta(hours=1),
            "24h": timedelta(hours=24),
            "7d": timedelta(days=7),
            "30d": timedelta(days=30),
        }
        delta = delta_map.get(time_range.strip().lower())
        if delta:
            cutoff = datetime.now(timezone.utc) - delta
            query = query.filter(or_(AppErrorLog.last_seen >= cutoff, AppErrorLog.timestamp >= cutoff))

    total_count = query.count()
    logs = query.order_by(desc(AppErrorLog.last_seen), desc(AppErrorLog.timestamp)).offset(offset).limit(limit).all()

    return {
        "total": total_count,
        "environment": environment,
        "logs": [log.to_dict() for log in logs],
    }


@router.get("/api/logs/stream")
async def stream_logs(
    request: Request,
    environment: str = "all",
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    """Server-Sent Events (SSE) stream for live dev/prod error updates."""
    app = _get_current_app(db, user, request.cookies.get("current_app_id"))
    if not app:
        raise HTTPException(status_code=400, detail="No app selected")
    return StreamingResponse(
        subscribe_log_stream(app.id, environment),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


def cleanup_expired_logs(
    SessionFactory,
    dev_days: Optional[int] = None,
    prod_days: Optional[int] = None,
    app_id: Optional[str] = None,
) -> dict[str, int]:
    """Delete aged logs according to retention policy to keep Neon DB compact."""
    dev_retention = dev_days if dev_days is not None else int(os.getenv("DEV_LOG_RETENTION_DAYS", "14"))
    prod_retention = prod_days if prod_days is not None else int(os.getenv("PROD_LOG_RETENTION_DAYS", "30"))
    session = SessionFactory()
    deleted_dev = 0
    deleted_prod = 0
    try:
        now = datetime.now(timezone.utc)
        if dev_retention > 0:
            dev_cutoff = now - timedelta(days=dev_retention)
            q_dev = session.query(AppErrorLog).filter(
                AppErrorLog.environment == "development",
                AppErrorLog.timestamp < dev_cutoff,
            )
            if app_id:
                q_dev = q_dev.filter(AppErrorLog.app_id == app_id)
            deleted_dev = q_dev.delete(synchronize_session=False)
        if prod_retention > 0:
            prod_cutoff = now - timedelta(days=prod_retention)
            q_prod = session.query(AppErrorLog).filter(
                or_(AppErrorLog.environment == "production", AppErrorLog.environment.is_(None)),
                AppErrorLog.timestamp < prod_cutoff,
            )
            if app_id:
                q_prod = q_prod.filter(AppErrorLog.app_id == app_id)
            deleted_prod = q_prod.delete(synchronize_session=False)
        session.commit()
    except Exception:
        session.rollback()
    finally:
        session.close()
    return {"deleted_dev": deleted_dev, "deleted_prod": deleted_prod}


@router.post("/api/logs/cleanup")
async def trigger_log_cleanup(
    request: Request,
    dev_days: int = Query(14, ge=1, le=365),
    prod_days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    """Manually trigger retention cleanup for the active application."""
    app = _get_current_app(db, user, request.cookies.get("current_app_id"))
    if not app:
        raise HTTPException(status_code=400, detail="No app selected")
    now = datetime.now(timezone.utc)
    dev_cutoff = now - timedelta(days=dev_days)
    prod_cutoff = now - timedelta(days=prod_days)
    deleted_dev = (
        db.query(AppErrorLog)
        .filter(
            AppErrorLog.app_id == app.id,
            AppErrorLog.environment == "development",
            AppErrorLog.timestamp < dev_cutoff,
        )
        .delete(synchronize_session=False)
    )
    deleted_prod = (
        db.query(AppErrorLog)
        .filter(
            AppErrorLog.app_id == app.id,
            or_(AppErrorLog.environment == "production", AppErrorLog.environment.is_(None)),
            AppErrorLog.timestamp < prod_cutoff,
        )
        .delete(synchronize_session=False)
    )
    db.commit()
    return {
        "message": "Log retention cleanup complete",
        "deleted_dev": deleted_dev,
        "deleted_prod": deleted_prod,
        "dev_retention_days": dev_days,
        "prod_retention_days": prod_days,
    }


@router.patch("/api/logs/{log_id}/status")
async def update_log_status(
    log_id: str,
    payload: dict,
    request: Request,
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    app = _get_current_app(db, user, request.cookies.get('current_app_id'))
    if not app:
        raise HTTPException(status_code=400, detail="No app selected")

    new_status = str(payload.get("status", "")).strip().lower()
    if new_status not in ("open", "resolved", "ignored"):
        raise HTTPException(status_code=400, detail="Status must be 'open', 'resolved', or 'ignored'")

    log = db.query(AppErrorLog).filter(AppErrorLog.id == log_id, AppErrorLog.app_id == app.id).first()
    if not log:
        raise HTTPException(status_code=404, detail="Log entry not found")

    log.status = new_status
    db.commit()
    return {"message": "Status updated", "log": log.to_dict()}


@router.get("/api/traces")
async def get_traces(
    request: Request,
    service: Optional[str] = None,
    limit: int = Query(50, le=200),
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
    environment: Optional[str] = None,
):
    app = _get_current_app(db, user, request.cookies.get('current_app_id'))
    if not app:
        raise HTTPException(status_code=400, detail="No app selected")
    app_id = app.id

    query = db.query(OtelTraceSpan).filter(OtelTraceSpan.app_id == app_id)
    query = _apply_env_filter(query, OtelTraceSpan, environment)
    if service:
        query = query.filter(OtelTraceSpan.service_name == service)

    spans = query.order_by(desc(OtelTraceSpan.timestamp)).limit(limit).all()
    metrics_query = db.query(OtelMetricPoint).filter(OtelMetricPoint.app_id == app_id)
    metrics_query = _apply_env_filter(metrics_query, OtelMetricPoint, environment)
    metrics = (
        metrics_query
        .order_by(desc(OtelMetricPoint.timestamp))
        .limit(50)
        .all()
    )

    return {
        "total_spans": len(spans),
        "environment": environment,
        "spans": [s.to_dict() for s in spans],
        "otlp_metrics": [m.to_dict() for m in metrics],
    }
