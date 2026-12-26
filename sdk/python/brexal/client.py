"""BREXAL Python SDK: background queue, batching, retries, breadcrumbs, and FastAPI/Starlette middleware."""

from __future__ import annotations

import atexit
from collections import deque
from contextvars import ContextVar
from datetime import datetime, timezone
import queue
import sys
import threading
import time
import traceback
from typing import Any, Optional

import requests

_breadcrumbs_var: ContextVar[Optional[deque[dict[str, Any]]]] = ContextVar("brexal_breadcrumbs", default=None)
_request_ctx_var: ContextVar[dict[str, Any]] = ContextVar("brexal_request_ctx", default={})
_user_ctx_var: ContextVar[dict[str, Any]] = ContextVar("brexal_user_ctx", default={})

_global_client: Optional["BrexalClient"] = None


def _get_breadcrumbs() -> deque[dict[str, Any]]:
    buf = _breadcrumbs_var.get()
    if buf is None:
        buf = deque(maxlen=50)
        _breadcrumbs_var.set(buf)
    return buf


class BrexalClient:
    def __init__(
        self,
        api_key: str,
        endpoint: str = "http://localhost:5000",
        environment: str = "development",
        release: Optional[str] = None,
        branch: Optional[str] = None,
        commit_sha: Optional[str] = None,
        batch_size: int = 10,
        flush_interval: float = 2.0,
        timeout: float = 5.0,
        max_retries: int = 3,
        max_queue_size: int = 500,
    ):
        self.api_key = api_key
        self.endpoint = endpoint.rstrip("/")
        self.environment = environment
        self.release = release
        self.branch = branch
        self.commit_sha = commit_sha
        self.batch_size = max(1, min(batch_size, 100))
        self.flush_interval = max(0.2, flush_interval)
        self.timeout = timeout
        self.max_retries = max_retries
        self._queue: queue.Queue[dict[str, Any]] = queue.Queue(maxsize=max_queue_size)
        self._stop = threading.Event()
        self._worker = threading.Thread(target=self._run_worker, name="brexal-sdk-worker", daemon=True)
        self._worker.start()
        atexit.register(self.flush)

    def _run_worker(self) -> None:
        batch: list[dict[str, Any]] = []
        last_flush = time.monotonic()
        while not self._stop.is_set() or not self._queue.empty():
            timeout_left = max(0.05, self.flush_interval - (time.monotonic() - last_flush))
            try:
                item = self._queue.get(timeout=timeout_left)
                batch.append(item)
            except queue.Empty:
                pass
            if batch and (len(batch) >= self.batch_size or (time.monotonic() - last_flush) >= self.flush_interval or self._stop.is_set()):
                self._send_batch(batch)
                batch = []
                last_flush = time.monotonic()
        if batch:
            self._send_batch(batch)

    def _send_batch(self, batch: list[dict[str, Any]]) -> bool:
        url = f"{self.endpoint}/api/ingest/errors/batch"
        headers = {
            "Content-Type": "application/json",
            "X-Nexvora-Key": self.api_key,
        }
        payload = {"errors": batch}
        for attempt in range(self.max_retries):
            try:
                res = requests.post(url, json=payload, headers=headers, timeout=self.timeout)
                if res.status_code in (200, 201):
                    return True
                if 400 <= res.status_code < 500 and res.status_code != 429:
                    return False
            except requests.RequestException:
                pass
            time.sleep(min(2.0 ** attempt * 0.5, 4.0))
        return False

    def enqueue(self, event: dict[str, Any]) -> None:
        try:
            self._queue.put_nowait(event)
        except queue.Full:
            # Drop oldest to protect app memory under burst loops
            try:
                self._queue.get_nowait()
                self._queue.put_nowait(event)
            except queue.Empty:
                pass

    def flush(self, timeout: float = 5.0) -> None:
        deadline = time.monotonic() + timeout
        while not self._queue.empty() and time.monotonic() < deadline:
            time.sleep(0.05)

    def capture_exception(
        self,
        exc: BaseException,
        *,
        level: str = "error",
        severity: str = "high",
        status_code: int = 500,
        url: Optional[str] = None,
        http_method: Optional[str] = None,
        route: Optional[str] = None,
        db_query: Optional[str] = None,
        extra: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        req_ctx = _request_ctx_var.get() or {}
        user_ctx = _user_ctx_var.get() or {}
        crumbs = list(_get_breadcrumbs())
        tb_text = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__))
        event: dict[str, Any] = {
            "message": f"{type(exc).__name__}: {exc}",
            "stack": tb_text,
            "level": level,
            "severity": severity,
            "status_code": status_code,
            "url": url or req_ctx.get("url", ""),
            "http_method": http_method or req_ctx.get("method"),
            "route": route or req_ctx.get("route"),
            "user_id": user_ctx.get("id"),
            "user_email": user_ctx.get("email"),
            "db_query": db_query,
            "breadcrumbs": crumbs,
            "environment": self.environment,
            "release": self.release,
            "branch": self.branch,
            "commit_sha": self.commit_sha,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "metadata": extra or {},
        }
        self.enqueue(event)
        return event

    def capture_message(
        self,
        message: str,
        *,
        level: str = "info",
        severity: str = "low",
        status_code: Optional[int] = None,
        url: Optional[str] = None,
        extra: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        req_ctx = _request_ctx_var.get() or {}
        user_ctx = _user_ctx_var.get() or {}
        event: dict[str, Any] = {
            "message": message,
            "level": level,
            "severity": severity,
            "status_code": status_code,
            "url": url or req_ctx.get("url", ""),
            "http_method": req_ctx.get("method"),
            "route": req_ctx.get("route"),
            "user_id": user_ctx.get("id"),
            "user_email": user_ctx.get("email"),
            "breadcrumbs": list(_get_breadcrumbs()),
            "environment": self.environment,
            "release": self.release,
            "branch": self.branch,
            "commit_sha": self.commit_sha,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "metadata": extra or {},
        }
        self.enqueue(event)
        return event


def init(
    api_key: str,
    endpoint: str = "http://localhost:5000",
    environment: str = "development",
    release: Optional[str] = None,
    branch: Optional[str] = None,
    commit_sha: Optional[str] = None,
    auto_capture_exceptions: bool = True,
    **kwargs: Any,
) -> BrexalClient:
    global _global_client
    _global_client = BrexalClient(
        api_key=api_key,
        endpoint=endpoint,
        environment=environment,
        release=release,
        branch=branch,
        commit_sha=commit_sha,
        **kwargs,
    )
    if auto_capture_exceptions:
        orig_hook = sys.excepthook

        def _brexal_excepthook(exc_type, exc_value, exc_tb):
            if _global_client and exc_value is not None:
                _global_client.capture_exception(exc_value)
                _global_client.flush(timeout=2.0)
            orig_hook(exc_type, exc_value, exc_tb)

        sys.excepthook = _brexal_excepthook
    return _global_client


def add_breadcrumb(category: str, message: str, data: Optional[dict[str, Any]] = None) -> None:
    _get_breadcrumbs().append({
        "category": category,
        "message": message,
        "data": data or {},
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })


def set_user(user_id: Optional[str] = None, email: Optional[str] = None) -> None:
    _user_ctx_var.set({"id": user_id, "email": email})


def set_request_context(method: Optional[str] = None, url: Optional[str] = None, route: Optional[str] = None) -> None:
    _request_ctx_var.set({"method": method, "url": url, "route": route})


def capture_exception(exc: BaseException, **kwargs: Any) -> Optional[dict[str, Any]]:
    if not _global_client:
        return None
    return _global_client.capture_exception(exc, **kwargs)


def capture_message(message: str, **kwargs: Any) -> Optional[dict[str, Any]]:
    if not _global_client:
        return None
    return _global_client.capture_message(message, **kwargs)


def flush(timeout: float = 5.0) -> None:
    if _global_client:
        _global_client.flush(timeout=timeout)


class BrexalMiddleware:
    """ASGI middleware for FastAPI / Starlette capturing request context, breadcrumbs, and unhandled exceptions."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return

        method = scope.get("method", "GET")
        path = scope.get("path", "/")
        _breadcrumbs_var.set(deque(maxlen=50))
        set_request_context(method=method, url=path, route=path)
        add_breadcrumb("http", f"{method} {path}")

        try:
            await self.app(scope, receive, send)
        except Exception as exc:
            capture_exception(exc, http_method=method, url=path, route=path, status_code=500)
            raise
