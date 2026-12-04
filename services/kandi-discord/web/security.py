import hmac
import time
from collections import defaultdict, deque
from fastapi import HTTPException, Request
from common.config import env, flag

TRUST_PROXY = flag("TRUST_PROXY")
INTERNAL_KEY = env("INTERNAL_API_KEY", required=True)
if len(INTERNAL_KEY) < 32:
    raise SystemExit("INTERNAL_API_KEY must contain at least 32 characters")

def client_ip(request: Request):
    if TRUST_PROXY:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",", 1)[0].strip()
    return request.client.host if request.client else "unknown"

class RateLimiter:
    def __init__(self, limit, window):
        self.limit, self.window = limit, window
        self.hits = defaultdict(deque)

    async def __call__(self, request: Request):
        now = time.monotonic()
        q = self.hits[client_ip(request)]
        while q and now - q[0] > self.window:
            q.popleft()
        if len(q) >= self.limit:
            raise HTTPException(429, "too_many_requests", headers={"Retry-After": str(self.window)})
        q.append(now)

async def require_internal(request: Request):
    supplied = request.headers.get("x-internal-key", "")
    if not hmac.compare_digest(supplied.encode(), INTERNAL_KEY.encode()):
        raise HTTPException(401, "unauthorized")
