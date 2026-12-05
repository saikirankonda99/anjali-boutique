"""A small in-memory limit on how often one visitor can call a public endpoint.

It is kept per server instance, so it slows down floods and form spam; it is
not an exact global count. That is enough for a booking form.
"""
import threading
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status

_hits: dict[str, deque] = defaultdict(deque)
_lock = threading.Lock()


def _client_ip(request: Request) -> str:
    # Behind Cloud Run the visitor's address is the first entry of X-Forwarded-For.
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def limit_requests(request: Request, name: str, max_requests: int, per_seconds: int) -> None:
    """Raise 429 once this visitor has made max_requests calls within per_seconds."""
    key = f"{name}:{_client_ip(request)}"
    now = time.monotonic()
    with _lock:
        hits = _hits[key]
        while hits and now - hits[0] > per_seconds:
            hits.popleft()
        if len(hits) >= max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait a few minutes and try again.",
            )
        hits.append(now)
        # Keep memory bounded: drop idle visitors now and then.
        if len(_hits) > 5000:
            for stale in [k for k, v in _hits.items() if not v or now - v[-1] > per_seconds]:
                _hits.pop(stale, None)
