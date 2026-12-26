from fastapi import APIRouter, Request, Depends, HTTPException, status, Header
from sqlalchemy.orm import Session
from sqlalchemy import or_
from datetime import datetime, timezone
from pydantic import BaseModel
from typing import Optional, Any
import hashlib
import os
import re
import threading
import time
import uuid

from models import (
    App, Bug, BugStatusEnum, SeverityEnum,
    ServerMetric, AppErrorLog, OtelTraceSpan, OtelMetricPoint
)
from dependencies import get_db, get_current_user
from routes.dashboard import _get_current_app
from services.sourcemap_resolver import resolve_stack_trace
from services.log_stream import publish_log_event
from services.billing_service import check_monthly_quota

router = APIRouter(tags=["api_ingest"])


class ErrorIngestRequest(BaseModel):
    message: Optional[str] = "Unknown Error"
    url: Optional[str] = ""
    line: Optional[str] = ""
    column: Optional[str] = ""
    stack: Optional[str] = ""
    userAgent: Optional[str] = ""
    timestamp: Optional[str] = None
    auto_create_bug: Optional[bool] = False
    level: Optional[str] = None
    severity: Optional[str] = "high"
    status_code: Optional[int] = None
    environment: Optional[str] = None
    commit_sha: Optional[str] = None
    branch: Optional[str] = None
    release: Optional[str] = None
    http_method: Optional[str] = None
    route: Optional[str] = None
    user_id: Optional[str] = None
    user_email: Optional[str] = None
    db_query: Optional[str] = None
    breadcrumbs: Optional[list[dict[str, Any]]] = None
    metadata: Optional[dict[str, Any]] = None


class SourceMapUploadRequest(BaseModel):
    release: str = "default"
    filename: str
    map_content: str


class ErrorBatchIngestRequest(BaseModel):
    errors: list[ErrorIngestRequest]


# ─── Secret Scrubbing ─────────────────────────────────────────────────────────
_SENSITIVE_KEY_PARTS = (
    "password", "passwd", "pwd", "secret", "token", "api_key", "apikey",
    "authorization", "cookie", "set-cookie", "x-nexvora-key", "x-brexal-key",
    "credit_card", "card_number", "cvv", "ssn", "private_key",
)
_SECRET_PATTERNS = [
    re.compile(r"(Bearer\s+)[A-Za-z0-9\-._~+/]+=*", re.IGNORECASE),
    re.compile(r"\b(nv_(?:dev|prod)_[A-Za-z0-9]+)\b"),
    re.compile(r"\b(gh[pousr]_[A-Za-z0-9]{16,})\b"),
    re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b"),
    re.compile(r"((?:password|passwd|token|api_key|apikey|secret)\s*[:=]\s*['\"]?)([^\s'\",;}]+)", re.IGNORECASE),
]


def _scrub_text(text: Optional[str]) -> str:
    if not text:
        return ""
    out = str(text)
    out = _SECRET_PATTERNS[0].sub(r"\1[REDACTED]", out)
    out = _SECRET_PATTERNS[1].sub("[REDACTED]", out)
    out = _SECRET_PATTERNS[2].sub("[REDACTED]", out)
    out = _SECRET_PATTERNS[3].sub("[REDACTED]", out)
    out = _SECRET_PATTERNS[4].sub(r"\1[REDACTED]", out)
    return out


def _scrub_secrets(value: Any) -> Any:
    if isinstance(value, dict):
        cleaned = {}
        for k, v in value.items():
            key_lower = str(k).lower()
            if any(part in key_lower for part in _SENSITIVE_KEY_PARTS):
                cleaned[k] = "[REDACTED]"
            else:
                cleaned[k] = _scrub_secrets(v)
        return cleaned
    if isinstance(value, list):
        return [_scrub_secrets(item) for item in value]
    if isinstance(value, str):
        return _scrub_text(value)
    return value


# ─── Error Fingerprinting (Deduplication) ─────────────────────────────────────
_UUID_RE = re.compile(r"\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b", re.IGNORECASE)
_HEX_RE = re.compile(r"\b0x[0-9a-f]+\b", re.IGNORECASE)
_NUM_RE = re.compile(r"\b\d+\b")


def _compute_fingerprint(app_id: str, environment: str, message: str, url: str, line: str) -> str:
    norm_msg = _UUID_RE.sub("<uuid>", message or "")
    norm_msg = _HEX_RE.sub("<hex>", norm_msg)
    norm_msg = _NUM_RE.sub("<n>", norm_msg).strip().lower()
    raw = f"{app_id}|{environment}|{norm_msg}|{(url or '').strip().lower()}|{(line or '').strip()}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _normalize_level(raw_level: Optional[str], message: str = "", status_code: Optional[int] = None) -> str:
    if raw_level:
        val = str(raw_level).strip().lower()
        if val in ("debug", "info", "warn", "warning", "error", "fatal", "critical"):
            return "warn" if val == "warning" else ("error" if val in ("fatal", "critical") else val)
    if status_code is not None:
        if status_code >= 500:
            return "error"
        if status_code >= 400:
            return "warn"
        return "info"
    low = (message or "").lower()
    if "warn" in low:
        return "warn"
    if "info" in low:
        return "info"
    return "error"


# ─── Sliding-Window Rate Limiter ──────────────────────────────────────────────
_RATE_LOCK = threading.Lock()
_RATE_BUCKETS: dict[str, list[float]] = {}
INGEST_RATE_LIMIT_PER_MIN = int(os.getenv("INGEST_RATE_LIMIT_PER_MIN", "120"))


def _check_rate_limit(app_id: str, environment: str, cost: int = 1) -> None:
    if INGEST_RATE_LIMIT_PER_MIN <= 0:
        return
    now = time.time()
    window_start = now - 60.0
    bucket_key = f"{app_id}:{environment}"
    with _RATE_LOCK:
        hits = [t for t in _RATE_BUCKETS.get(bucket_key, []) if t >= window_start]
        if len(hits) + cost > INGEST_RATE_LIMIT_PER_MIN:
            _RATE_BUCKETS[bucket_key] = hits
            raise HTTPException(
                status_code=429,
                detail=f"Rate limit exceeded ({INGEST_RATE_LIMIT_PER_MIN} errors/min per environment). Send errors in batches or back off.",
            )
        hits.extend([now] * cost)
        _RATE_BUCKETS[bucket_key] = hits


def _record_error_event(
    db: Session,
    app: App,
    data: ErrorIngestRequest,
    env: str,
) -> tuple[AppErrorLog, bool, Optional[str]]:
    """Scrub secrets, compute fingerprint, deduplicate or insert error, and optionally create bug."""
    message = _scrub_text(data.message or "Unknown Error")
    url = _scrub_text(data.url or "")
    line = str(data.line or "")
    col = str(data.column or "")
    stack = _scrub_text(data.stack or "")
    user_agent = _scrub_text(data.userAgent or "")
    level = _normalize_level(data.level, message, data.status_code)
    severity = (data.severity or ("medium" if level == "warn" else ("low" if level == "info" else "high"))).strip().lower()
    status_code = data.status_code if isinstance(data.status_code, int) else (500 if level == "error" else (400 if level == "warn" else 200))
    commit_sha = (data.commit_sha or "").strip()[:64] or None
    branch = (data.branch or "").strip()[:120] or None
    release = (data.release or "").strip()[:120] or None

    clean_meta = _scrub_secrets(dict(data.metadata or {}))
    clean_meta.update({
        "stack": stack,
        "userAgent": user_agent,
        "url": url,
        "environment": env,
        "level": level,
        "severity": severity,
        "status_code": status_code,
    })
    if commit_sha:
        clean_meta["commit_sha"] = commit_sha
    if branch:
        clean_meta["branch"] = branch
    if release:
        clean_meta["release"] = release
    if data.http_method:
        clean_meta["http_method"] = str(data.http_method).upper()[:12]
    if data.route:
        clean_meta["route"] = _scrub_text(data.route)[:300]
    if data.user_id:
        clean_meta["user_id"] = str(data.user_id)[:120]
    if data.user_email:
        clean_meta["user_email"] = _scrub_text(data.user_email)[:200]
    if data.db_query:
        clean_meta["db_query"] = _scrub_text(data.db_query)[:1000]
    if data.breadcrumbs:
        clean_meta["breadcrumbs"] = _scrub_secrets(data.breadcrumbs[-50:])

    # Automatically de-minify JS/TS stack traces if matching source maps exist
    if stack:
        resolved_stack, resolved_frames = resolve_stack_trace(app.id, release, stack)
        if resolved_stack:
            clean_meta["resolved_stack"] = resolved_stack
            clean_meta["resolved_frames"] = resolved_frames

    parsed_timestamp = None
    try:
        if data.timestamp:
            parsed_timestamp = datetime.fromisoformat(data.timestamp.replace("Z", "+00:00"))
    except Exception:
        pass
    now_ts = parsed_timestamp or datetime.now(timezone.utc)

    fp = _compute_fingerprint(app.id, env, message, url, line)
    existing = (
        db.query(AppErrorLog)
        .filter(
            AppErrorLog.app_id == app.id,
            AppErrorLog.environment == env,
            AppErrorLog.fingerprint == fp,
            or_(AppErrorLog.status == "open", AppErrorLog.status.is_(None)),
        )
        .first()
    )

    deduplicated = False
    if existing:
        existing.occurrence_count = (existing.occurrence_count or 1) + 1
        existing.last_seen = now_ts
        existing.timestamp = now_ts
        if commit_sha:
            existing.commit_sha = commit_sha
        if branch:
            existing.branch = branch
        if release:
            existing.release = release
        if stack and not existing.stack_trace:
            existing.stack_trace = stack
        error_log = existing
        deduplicated = True
    else:
        error_log = AppErrorLog(
            app_id=app.id,
            message=message,
            stack_trace=stack,
            url=url,
            line=line,
            column=col,
            user_agent=user_agent,
            environment=env,
            level=level,
            severity=severity,
            status_code=status_code,
            fingerprint=fp,
            occurrence_count=1,
            first_seen=now_ts,
            last_seen=now_ts,
            status="open",
            commit_sha=commit_sha,
            branch=branch,
            release=release,
            metadata_json=clean_meta,
            timestamp=now_ts,
        )
        db.add(error_log)
        db.flush()

    created_bug_id = None
    if data.auto_create_bug and not deduplicated:
        bug = _auto_create_self_healing_bug(
            db,
            app,
            message,
            stack or f"File \"{url or 'app/handler.py'}\", line {line or 1}",
            url,
            severity,
            environment=env,
            source_error_id=error_log.id,
        )
        db.flush()
        created_bug_id = bug.id

    return error_log, deduplicated, created_bug_id


class MetricsIngestRequest(BaseModel):
    cpu_percent: Optional[float] = 0.0
    ram_percent: Optional[float] = 0.0
    disk_percent: Optional[float] = 0.0
    environment: Optional[str] = None


def _normalize_environment(raw_env: Optional[str]) -> Optional[str]:
    if not raw_env:
        return None
    val = str(raw_env).strip().lower()
    if val in ("dev", "development", "local"):
        return "development"
    if val in ("prod", "production", "live"):
        return "production"
    return None


def _resolve_app_from_headers(request: Request, db: Session, x_nexvora_key: Optional[str] = None) -> tuple[App, Optional[str]]:
    """Resolve App and optional key-bound environment from X-Nexvora-Key, X-Brexal-Key, api-key, or Authorization: Bearer <key>."""
    key = (
        x_nexvora_key
        or request.headers.get("X-Brexal-Key")
        or request.headers.get("api-key")
    )
    if not key:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.lower().startswith("bearer "):
            key = auth_header[7:].strip()

    if not key:
        raise HTTPException(
            status_code=401,
            detail="Missing client key (provide X-Nexvora-Key, api-key, or Authorization: Bearer <key>)",
        )

    app = db.query(App).filter(
        or_(
            App.client_key == key,
            App.dev_api_key == key,
            App.prod_api_key == key,
        )
    ).first()
    if not app:
        raise HTTPException(status_code=401, detail="Invalid client key")
    return app, app.resolve_key_environment(key)


def _query_env(request: Request) -> Optional[str]:
    qp = getattr(request, "query_params", None)
    return qp.get("environment") if qp else None


def _resolve_environment(
    explicit_env: Optional[str],
    key_env: Optional[str],
    resource_attrs: list[dict] | None = None,
    default: str = "production",
) -> str:
    norm = _normalize_environment(explicit_env)
    if norm:
        return norm
    if resource_attrs:
        attr_env = _extract_otlp_attr(resource_attrs, "deployment.environment", "") or _extract_otlp_attr(resource_attrs, "environment", "")
        norm_attr = _normalize_environment(attr_env)
        if norm_attr:
            return norm_attr
    if key_env in ("development", "production"):
        return key_env
    return default


def _extract_otlp_attr(attrs: list[dict] | None, key: str, default: str = "") -> str:
    if not attrs:
        return default
    for item in attrs:
        if item.get("key") == key:
            val = item.get("value") or {}
            if "stringValue" in val:
                return str(val["stringValue"])
            if "intValue" in val:
                return str(val["intValue"])
            if "doubleValue" in val:
                return str(val["doubleValue"])
            if "boolValue" in val:
                return str(val["boolValue"])
    return default


def _otlp_attrs_to_dict(attrs: list[dict] | None) -> dict[str, Any]:
    out: dict[str, Any] = {}
    if not attrs:
        return out
    for item in attrs:
        k = item.get("key")
        val = item.get("value") or {}
        if not k:
            continue
        for vkey in ("stringValue", "intValue", "doubleValue", "boolValue"):
            if vkey in val:
                out[k] = val[vkey]
                break
    return out


def _numeric_datapoint_value(dp: dict) -> float:
    if "asDouble" in dp and dp["asDouble"] is not None:
        return float(dp["asDouble"])
    if "asInt" in dp and dp["asInt"] is not None:
        return float(dp["asInt"])
    if "sum" in dp and dp["sum"] is not None:
        return float(dp["sum"])
    return 0.0


def _auto_create_self_healing_bug(
    db: Session,
    app: App,
    title: str,
    stack_trace: str,
    url: str = "",
    severity_str: str = "high",
    environment: str = "production",
    source_error_id: Optional[str] = None,
) -> Bug:
    from services.ai_service import generate_fix_diff
    try:
        sev = SeverityEnum(severity_str)
    except ValueError:
        sev = SeverityEnum.high

    ai_fix = generate_fix_diff(title, f"Ingested from {url or 'application runtime'}", stack_trace)
    bug = Bug(
        app_id=app.id,
        title=title[:480],
        description=f"Auto-captured {environment} error on `{url or 'runtime'}`.\n\n```\n{stack_trace[:3000]}\n```",
        severity=sev,
        status=BugStatusEnum.open,
        is_automated=True,
        environment=environment,
        source_error_id=source_error_id,
        tags_json=["auto-captured", "self-healing-ready", environment],
        metadata_json={"stack_trace": stack_trace[:4000], "url": url, "ai_fix": ai_fix, "environment": environment},
    )
    db.add(bug)
    return bug


@router.post("/api/ingest/error", status_code=status.HTTP_201_CREATED)
@router.post("/api/ingest/logs", status_code=status.HTTP_201_CREATED)
async def ingest_error(
    data: ErrorIngestRequest,
    request: Request,
    x_nexvora_key: str = Header(None, alias="X-Nexvora-Key"),
    db: Session = Depends(get_db),
):
    app, key_env = _resolve_app_from_headers(request, db, x_nexvora_key)
    env = _resolve_environment(data.environment or _query_env(request), key_env)
    _check_rate_limit(app.id, env, cost=1)
    check_monthly_quota(db, app, incoming_count=1)

    error_log, deduplicated, created_bug_id = _record_error_event(db, app, data, env)
    db.commit()
    try:
        publish_log_event(app.id, env, error_log.to_dict())
    except Exception:
        pass
    return {
        "message": "Error deduplicated and updated" if deduplicated else "Error logged successfully",
        "log_id": error_log.id,
        "bug_id": created_bug_id,
        "environment": env,
        "fingerprint": error_log.fingerprint,
        "occurrence_count": error_log.occurrence_count or 1,
        "deduplicated": deduplicated,
        "level": error_log.level,
        "severity": error_log.severity,
        "status_code": error_log.status_code,
    }


@router.post("/api/ingest/errors/batch", status_code=status.HTTP_201_CREATED)
@router.post("/api/ingest/batch", status_code=status.HTTP_201_CREATED)
async def ingest_errors_batch(
    batch: ErrorBatchIngestRequest,
    request: Request,
    x_nexvora_key: str = Header(None, alias="X-Nexvora-Key"),
    db: Session = Depends(get_db),
):
    if not batch.errors:
        raise HTTPException(status_code=400, detail="Batch 'errors' list cannot be empty")
    if len(batch.errors) > 100:
        raise HTTPException(status_code=400, detail="Maximum 100 errors allowed per batch")

    app, key_env = _resolve_app_from_headers(request, db, x_nexvora_key)
    default_env = _resolve_environment(_query_env(request), key_env)
    _check_rate_limit(app.id, default_env, cost=len(batch.errors))
    check_monthly_quota(db, app, incoming_count=len(batch.errors))

    results = []
    created_logs = []
    created_count = 0
    dedup_count = 0
    for item in batch.errors:
        env = _resolve_environment(item.environment or _query_env(request), key_env, default=default_env)
        error_log, deduplicated, created_bug_id = _record_error_event(db, app, item, env)
        if deduplicated:
            dedup_count += 1
        else:
            created_count += 1
        created_logs.append((env, error_log))
        results.append({
            "log_id": error_log.id,
            "fingerprint": error_log.fingerprint,
            "occurrence_count": error_log.occurrence_count or 1,
            "deduplicated": deduplicated,
            "bug_id": created_bug_id,
            "environment": env,
        })

    db.commit()
    for log_env, log_obj in created_logs:
        try:
            publish_log_event(app.id, log_env, log_obj.to_dict())
        except Exception:
            pass
    return {
        "message": "Batch ingested successfully",
        "total_received": len(batch.errors),
        "created": created_count,
        "deduplicated": dedup_count,
        "results": results,
    }


def _safe_segment(val: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]", "_", (val or "default").strip())[:120]


def _save_sourcemap_file(app_id: str, data: SourceMapUploadRequest) -> dict[str, Any]:
    safe_release = _safe_segment(data.release)
    safe_file = _safe_segment(os.path.basename(data.filename))
    if not safe_file.endswith(".map"):
        safe_file = f"{safe_file}.map"
    base_dir = os.path.join("sourcemaps", _safe_segment(app_id), safe_release)
    os.makedirs(base_dir, exist_ok=True)
    target = os.path.join(base_dir, safe_file)
    with open(target, "w", encoding="utf-8") as f:
        f.write(data.map_content)
    return {
        "message": "Source map uploaded",
        "app_id": app_id,
        "release": safe_release,
        "filename": safe_file,
        "size_bytes": len(data.map_content.encode("utf-8")),
    }


def _list_app_sourcemaps(app_id: str, release: Optional[str] = None) -> list[dict[str, Any]]:
    app_dir = os.path.join("sourcemaps", _safe_segment(app_id))
    if not os.path.isdir(app_dir):
        return []
    results = []
    releases = [_safe_segment(release)] if release else sorted(os.listdir(app_dir))
    for rel in releases:
        rel_dir = os.path.join(app_dir, rel)
        if not os.path.isdir(rel_dir):
            continue
        for fname in sorted(os.listdir(rel_dir)):
            if fname.endswith(".map"):
                fpath = os.path.join(rel_dir, fname)
                results.append({
                    "release": rel,
                    "filename": fname,
                    "size_bytes": os.path.getsize(fpath) if os.path.isfile(fpath) else 0,
                })
    return results


@router.post("/api/ingest/sourcemaps", status_code=status.HTTP_201_CREATED)
async def upload_sourcemap(
    data: SourceMapUploadRequest,
    request: Request,
    x_nexvora_key: str = Header(None, alias="X-Nexvora-Key"),
    db: Session = Depends(get_db),
):
    app, _ = _resolve_app_from_headers(request, db, x_nexvora_key)
    return _save_sourcemap_file(app.id, data)


@router.get("/api/ingest/sourcemaps")
async def list_sourcemaps(
    request: Request,
    release: Optional[str] = None,
    x_nexvora_key: str = Header(None, alias="X-Nexvora-Key"),
    db: Session = Depends(get_db),
):
    app, _ = _resolve_app_from_headers(request, db, x_nexvora_key)
    return {"sourcemaps": _list_app_sourcemaps(app.id, release)}


@router.post("/api/sourcemaps", status_code=status.HTTP_201_CREATED)
async def upload_sourcemap_browser(
    data: SourceMapUploadRequest,
    request: Request,
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    app = _get_current_app(db, user, request.cookies.get("current_app_id"))
    if not app:
        raise HTTPException(status_code=400, detail="No app selected")
    return _save_sourcemap_file(app.id, data)


@router.get("/api/sourcemaps")
async def list_sourcemaps_browser(
    request: Request,
    release: Optional[str] = None,
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    app = _get_current_app(db, user, request.cookies.get("current_app_id"))
    if not app:
        raise HTTPException(status_code=400, detail="No app selected")
    return {"sourcemaps": _list_app_sourcemaps(app.id, release)}


@router.options("/api/ingest/error", status_code=status.HTTP_204_NO_CONTENT)
async def ingest_error_options():
    return None


@router.post("/api/ingest/metrics", status_code=status.HTTP_201_CREATED)
async def ingest_metrics(
    data: MetricsIngestRequest,
    request: Request,
    x_nexvora_key: str = Header(None, alias="X-Nexvora-Key"),
    db: Session = Depends(get_db),
):
    app, key_env = _resolve_app_from_headers(request, db, x_nexvora_key)
    env = _resolve_environment(data.environment or _query_env(request), key_env)

    metric = ServerMetric(
        app_id=app.id,
        cpu_percent=data.cpu_percent,
        ram_percent=data.ram_percent,
        disk_percent=data.disk_percent,
        environment=env,
    )
    db.add(metric)
    db.commit()
    return {"message": "Metrics recorded", "id": metric.id, "environment": env}


@router.options("/api/ingest/metrics", status_code=status.HTTP_204_NO_CONTENT)
async def ingest_metrics_options():
    return None


# ─── Standard OpenTelemetry (OTLP/HTTP JSON) Endpoints ────────────────────────

@router.post("/v1/metrics")
@router.post("/api/v1/metrics")
async def ingest_otlp_metrics(
    request: Request,
    x_nexvora_key: str = Header(None, alias="X-Nexvora-Key"),
    db: Session = Depends(get_db),
):
    """Ingest standard OpenTelemetry Protocol (OTLP/HTTP JSON) ExportMetricsServiceRequest."""
    app, key_env = _resolve_app_from_headers(request, db, x_nexvora_key)
    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid OTLP/JSON payload")

    resource_metrics = payload.get("resourceMetrics", [])
    accepted_points = 0
    cpu_val = None
    ram_val = None
    disk_val = None
    last_env = _resolve_environment(_query_env(request), key_env)

    for rm in resource_metrics:
        res_attrs = (rm.get("resource") or {}).get("attributes")
        service_name = _extract_otlp_attr(res_attrs, "service.name", app.name or "otel-service")
        env = _resolve_environment(_query_env(request), key_env, res_attrs)
        last_env = env

        for sm in rm.get("scopeMetrics", []):
            for metric in sm.get("metrics", []):
                name = metric.get("name", "unnamed.metric")
                unit = metric.get("unit", "")
                data_points = (
                    (metric.get("gauge") or {}).get("dataPoints")
                    or (metric.get("sum") or {}).get("dataPoints")
                    or (metric.get("histogram") or {}).get("dataPoints")
                    or []
                )
                for dp in data_points:
                    val = _numeric_datapoint_value(dp)
                    attrs = _otlp_attrs_to_dict(dp.get("attributes"))
                    point = OtelMetricPoint(
                        app_id=app.id,
                        service_name=service_name,
                        metric_name=name,
                        unit=unit,
                        value=val,
                        attributes_json=attrs,
                        environment=env,
                    )
                    db.add(point)
                    accepted_points += 1

                    lname = name.lower()
                    if "cpu" in lname and cpu_val is None:
                        cpu_val = val * 100.0 if 0.0 <= val <= 1.0 else val
                    elif ("mem" in lname or "ram" in lname) and ram_val is None:
                        ram_val = val * 100.0 if 0.0 <= val <= 1.0 else val
                    elif "disk" in lname and disk_val is None:
                        disk_val = val * 100.0 if 0.0 <= val <= 1.0 else val

    if cpu_val is not None or ram_val is not None or disk_val is not None:
        db.add(
            ServerMetric(
                app_id=app.id,
                cpu_percent=round(cpu_val or 0.0, 2),
                ram_percent=round(ram_val or 0.0, 2),
                disk_percent=round(disk_val or 0.0, 2),
                environment=last_env,
            )
        )

    db.commit()
    return {"partialSuccess": {}, "acceptedMetrics": accepted_points, "environment": last_env}


@router.post("/v1/traces")
@router.post("/api/v1/traces")
async def ingest_otlp_traces(
    request: Request,
    x_nexvora_key: str = Header(None, alias="X-Nexvora-Key"),
    db: Session = Depends(get_db),
):
    """Ingest standard OpenTelemetry Protocol (OTLP/HTTP JSON) ExportTraceServiceRequest."""
    app, key_env = _resolve_app_from_headers(request, db, x_nexvora_key)
    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid OTLP/JSON trace payload")

    resource_spans = payload.get("resourceSpans", [])
    accepted_spans = 0
    error_spans = 0
    last_env = _resolve_environment(_query_env(request), key_env)

    for rs in resource_spans:
        res_attrs = (rs.get("resource") or {}).get("attributes")
        service_name = _extract_otlp_attr(res_attrs, "service.name", app.name or "otel-service")
        env = _resolve_environment(_query_env(request), key_env, res_attrs)
        last_env = env

        for ss in rs.get("scopeSpans", []):
            for span in ss.get("spans", []):
                trace_id = span.get("traceId") or uuid.uuid4().hex
                span_id = span.get("spanId") or uuid.uuid4().hex[:16]
                parent_span_id = span.get("parentSpanId") or ""
                span_name = span.get("name", "unnamed.span")
                kind = int(span.get("kind") or 1)

                start_ns = int(span.get("startTimeUnixNano") or 0)
                end_ns = int(span.get("endTimeUnixNano") or 0)
                duration_ms = round(max(0.0, (end_ns - start_ns) / 1_000_000.0), 3) if end_ns >= start_ns and start_ns > 0 else 0.0

                status_obj = span.get("status") or {}
                raw_code = status_obj.get("code", 0)
                if isinstance(raw_code, str):
                    code_map = {"STATUS_CODE_UNSET": 0, "STATUS_CODE_OK": 1, "STATUS_CODE_ERROR": 2}
                    status_code = code_map.get(raw_code.upper(), 0)
                else:
                    status_code = int(raw_code or 0)
                status_msg = status_obj.get("message", "")
                attrs = _otlp_attrs_to_dict(span.get("attributes"))

                record = OtelTraceSpan(
                    app_id=app.id,
                    trace_id=trace_id,
                    span_id=span_id,
                    parent_span_id=parent_span_id,
                    service_name=service_name,
                    span_name=span_name,
                    kind=kind,
                    status_code=status_code,
                    status_message=status_msg,
                    duration_ms=duration_ms,
                    attributes_json=attrs,
                    environment=env,
                )
                db.add(record)
                accepted_spans += 1

                if status_code == 2 or int(attrs.get("http.status_code", 0) or 0) >= 500:
                    error_spans += 1
                    err_msg = status_msg or f"OTLP Error Span in {service_name}: {span_name}"
                    stack = str(attrs.get("exception.stacktrace") or attrs.get("exception.message") or "")
                    db.add(
                        AppErrorLog(
                            app_id=app.id,
                            message=err_msg,
                            stack_trace=stack,
                            url=str(attrs.get("http.target") or attrs.get("url.path") or span_name),
                            environment=env,
                            metadata_json={"trace_id": trace_id, "span_id": span_id, "service": service_name, "otlp": True, "environment": env},
                        )
                    )

    db.commit()
    return {"partialSuccess": {}, "acceptedSpans": accepted_spans, "errorSpans": error_spans, "environment": last_env}


@router.post("/v1/logs")
@router.post("/api/v1/logs")
async def ingest_otlp_logs(
    request: Request,
    x_nexvora_key: str = Header(None, alias="X-Nexvora-Key"),
    db: Session = Depends(get_db),
):
    """Ingest standard OpenTelemetry Protocol (OTLP/HTTP JSON) ExportLogsServiceRequest."""
    app, key_env = _resolve_app_from_headers(request, db, x_nexvora_key)
    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid OTLP/JSON logs payload")

    resource_logs = payload.get("resourceLogs", [])
    accepted_logs = 0
    last_env = _resolve_environment(_query_env(request), key_env)

    for rl in resource_logs:
        res_attrs = (rl.get("resource") or {}).get("attributes")
        service_name = _extract_otlp_attr(res_attrs, "service.name", app.name or "otel-service")
        env = _resolve_environment(_query_env(request), key_env, res_attrs)
        last_env = env

        for sl in rl.get("scopeLogs", []):
            for rec in sl.get("logRecords", []):
                body_obj = rec.get("body") or {}
                msg = str(body_obj.get("stringValue") or body_obj or "OTLP log event")
                severity_text = rec.get("severityText") or "INFO"
                attrs = _otlp_attrs_to_dict(rec.get("attributes"))
                attrs["severity"] = severity_text
                attrs["service"] = service_name
                attrs["environment"] = env
                if rec.get("traceId"):
                    attrs["trace_id"] = rec["traceId"]

                db.add(
                    AppErrorLog(
                        app_id=app.id,
                        message=f"[{severity_text}] {msg}",
                        stack_trace=str(attrs.get("exception.stacktrace") or ""),
                        url=str(attrs.get("http.target") or attrs.get("url.path") or service_name),
                        environment=env,
                        metadata_json=attrs,
                    )
                )
                accepted_logs += 1

    db.commit()
    return {"partialSuccess": {}, "acceptedLogs": accepted_logs, "environment": last_env}
