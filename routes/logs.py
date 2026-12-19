from fastapi import APIRouter, Request, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_
from typing import Optional

from models import AppErrorLog, OtelTraceSpan, OtelMetricPoint
from dependencies import get_db, get_current_user
from routes.dashboard import _get_current_app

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
):
    app = _get_current_app(db, user, request.cookies.get('current_app_id'))
    if not app:
        raise HTTPException(status_code=400, detail="No app selected")
    app_id = app.id

    query = db.query(AppErrorLog).filter(AppErrorLog.app_id == app_id)
    query = _apply_env_filter(query, AppErrorLog, environment)

    if search:
        query = query.filter(AppErrorLog.message.ilike(f"%{search}%"))

    total_count = query.count()
    logs = query.order_by(desc(AppErrorLog.timestamp)).offset(offset).limit(limit).all()

    return {
        "total": total_count,
        "environment": environment,
        "logs": [log.to_dict() for log in logs],
    }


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
