"""SaaS plan definitions, monthly usage tracking, and quota checks."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException
from sqlalchemy.orm import Session

from models import App, AppErrorLog

PLANS: dict[str, dict[str, Any]] = {
    "free": {
        "name": "Free",
        "price_inr": 0,
        "price_usd": 0,
        "max_errors_per_month": 5_000,
        "retention_days_dev": 14,
        "retention_days_prod": 14,
        "max_apps": 2,
    },
    "pro": {
        "name": "Pro",
        "price_inr": 999,
        "price_usd": 19,
        "max_errors_per_month": 100_000,
        "retention_days_dev": 30,
        "retention_days_prod": 60,
        "max_apps": 10,
    },
    "team": {
        "name": "Team",
        "price_inr": 2999,
        "price_usd": 49,
        "max_errors_per_month": 1_000_000,
        "retention_days_dev": 90,
        "retention_days_prod": 180,
        "max_apps": 50,
    },
}


def get_app_plan(app: App) -> tuple[str, dict[str, Any]]:
    settings = app.settings if isinstance(app.settings, dict) else {}
    plan_id = str(settings.get("billing_plan") or "free").strip().lower()
    if plan_id not in PLANS:
        plan_id = "free"
    return plan_id, PLANS[plan_id]


def get_monthly_error_count(db: Session, app_id: str) -> int:
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    return (
        db.query(AppErrorLog)
        .filter(AppErrorLog.app_id == app_id, AppErrorLog.timestamp >= month_start)
        .count()
    )


def get_app_usage(db: Session, app: App) -> dict[str, Any]:
    plan_id, plan = get_app_plan(app)
    used = get_monthly_error_count(db, app.id)
    limit = int(plan["max_errors_per_month"])
    return {
        "app_id": app.id,
        "plan_id": plan_id,
        "plan": plan,
        "errors_this_month": used,
        "max_errors_per_month": limit,
        "usage_percent": round(min(100.0, (used / limit) * 100.0), 1) if limit > 0 else 0.0,
        "plans_available": PLANS,
    }


def check_monthly_quota(db: Session, app: App, incoming_count: int = 1) -> None:
    plan_id, plan = get_app_plan(app)
    limit = int(plan["max_errors_per_month"])
    used = get_monthly_error_count(db, app.id)
    if used + incoming_count > limit:
        raise HTTPException(
            status_code=429,
            detail=f"Monthly error quota exceeded for {plan['name']} plan ({used}/{limit}). Upgrade your plan in Settings.",
        )
