"""In-process SSE pub/sub broadcaster for real-time log streaming."""

from __future__ import annotations

import asyncio
import json
import threading
from typing import Any, AsyncGenerator

_LOCK = threading.Lock()
_SUBSCRIBERS: dict[tuple[str, str], list[tuple[asyncio.AbstractEventLoop, asyncio.Queue]]] = {}


def publish_log_event(app_id: str, environment: str, log_dict: dict[str, Any]) -> None:
    """Push a newly ingested/updated log event to active SSE subscribers."""
    env = (environment or "production").strip().lower()
    keys = [(app_id, env), (app_id, "all")]
    payload = json.dumps({"type": "log", "log": log_dict}, default=str)
    with _LOCK:
        targets: list[tuple[asyncio.AbstractEventLoop, asyncio.Queue]] = []
        for k in keys:
            targets.extend(_SUBSCRIBERS.get(k, []))

    for loop, queue in targets:
        try:
            loop.call_soon_threadsafe(_safe_put, queue, payload)
        except Exception:
            pass


def _safe_put(queue: asyncio.Queue, item: str) -> None:
    try:
        if queue.full():
            queue.get_nowait()
        queue.put_nowait(item)
    except Exception:
        pass


async def subscribe_log_stream(app_id: str, environment: str = "all") -> AsyncGenerator[str, None]:
    """Async generator yielding SSE frames for a given app and environment."""
    env = (environment or "all").strip().lower()
    key = (app_id, env)
    loop = asyncio.get_running_loop()
    queue: asyncio.Queue[str] = asyncio.Queue(maxsize=100)
    entry = (loop, queue)

    with _LOCK:
        _SUBSCRIBERS.setdefault(key, []).append(entry)

    try:
        yield f"data: {json.dumps({'type': 'connected', 'environment': env})}\n\n"
        while True:
            try:
                payload = await asyncio.wait_for(queue.get(), timeout=20.0)
                yield f"data: {payload}\n\n"
            except asyncio.TimeoutError:
                yield ": heartbeat\n\n"
    finally:
        with _LOCK:
            subs = _SUBSCRIBERS.get(key, [])
            if entry in subs:
                subs.remove(entry)
            if not subs and key in _SUBSCRIBERS:
                del _SUBSCRIBERS[key]
