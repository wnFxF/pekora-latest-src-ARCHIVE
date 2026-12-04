import hashlib
import logging
import secrets
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode, urlsplit, urlunsplit, parse_qsl

import asyncpg
import httpx
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse, RedirectResponse
from pydantic import BaseModel

from common.config import env, flag, ident
from web.security import RateLimiter, require_internal

logging.basicConfig(level=logging.INFO)
logging.getLogger("httpx").setLevel(logging.WARNING)
log = logging.getLogger("kandi.discord")

DATABASE_URL = env("DATABASE_URL", required=True)
CLIENT_ID = env("DISCORD_CLIENT_ID", required=True)
CLIENT_SECRET = env("DISCORD_CLIENT_SECRET", required=True)
BOT_TOKEN = env("DISCORD_BOT_TOKEN", required=True)
GUILD_ID = env("DISCORD_GUILD_ID", required=True)
REDIRECT_URI = env("DISCORD_REDIRECT_URI", required=True)
POST_VERIFY_URL = env("POST_VERIFY_URL", required=True)
SESSION_COOKIE = env("SESSION_COOKIE_NAME", ".KANSECURITY")
KANDI_SESSION_ME_URL = env("KANDI_SESSION_ME_URL", "http://127.0.0.1:5000/apisite/kandi/session/me")
USERS_NAME = ident("USERS_NAME_COLUMN", "username")
REQUIRE_GUILD = flag("REQUIRE_GUILD_MEMBERSHIP", "true")
API = "https://discord.com/api/v10"
STATE_COOKIE = "kandi_discord_state"
STATE_PATH = "/api/discord"
SECURE = REDIRECT_URI.startswith("https://")

def sha(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = await asyncpg.create_pool(DATABASE_URL, min_size=1, max_size=5)
    app.state.http = httpx.AsyncClient(timeout=12)
    yield
    await app.state.http.aclose()
    await app.state.pool.close()

app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

async def current_user_id(request: Request):
    # The ASP.NET endpoint verifies the signed .KANSECURITY JWT. Python never decodes it.
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        return None
    try:
        response = await app.state.http.get(
            KANDI_SESSION_ME_URL, cookies={SESSION_COOKIE: token}, follow_redirects=False
        )
    except httpx.HTTPError as exc:
        log.warning("Kandi session API unavailable: %s", type(exc).__name__)
        raise HTTPException(503, "kandi_session_unavailable") from exc
    if response.status_code == 401:
        return None
    if response.status_code != 200:
        raise HTTPException(503, "kandi_session_unavailable")
    try:
        return int((response.json().get("user") or {})["id"])
    except (ValueError, TypeError, KeyError):
        raise HTTPException(503, "invalid_kandi_session_response")

def back(reason=None):
    result = {"discord": "ok"} if reason is None else {"discord": "error", "reason": reason}
    parts = urlsplit(POST_VERIFY_URL)
    query = dict(parse_qsl(parts.query, keep_blank_values=True))
    query.update(result)
    target = urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment))
    response = RedirectResponse(target, status_code=303)
    response.delete_cookie(STATE_COOKIE, path=STATE_PATH)
    return response

@app.get("/api/discord/start", dependencies=[Depends(RateLimiter(10, 60))])
async def start(request: Request):
    uid = await current_user_id(request)
    if uid is None:
        return JSONResponse({"error": "not_authenticated"}, status_code=401)
    state = secrets.token_urlsafe(32)
    expires = datetime.now(timezone.utc) + timedelta(minutes=10)
    await app.state.pool.execute("DELETE FROM discord_oauth_states WHERE expires_at < now()")
    await app.state.pool.execute("DELETE FROM discord_oauth_states WHERE user_id = $1", uid)
    await app.state.pool.execute(
        "INSERT INTO discord_oauth_states(state_hash, user_id, expires_at) VALUES($1, $2, $3)",
        sha(state), uid, expires
    )
    url = "https://discord.com/oauth2/authorize?" + urlencode({
        "client_id": CLIENT_ID, "response_type": "code", "redirect_uri": REDIRECT_URI,
        "scope": "identify", "state": state
    })
    response = RedirectResponse(url, status_code=302)
    response.set_cookie(STATE_COOKIE, state, max_age=600, httponly=True,
                        secure=SECURE, samesite="lax", path=STATE_PATH)
    return response

async def fetch_identity(code: str):
    response = await app.state.http.post(f"{API}/oauth2/token", data={
        "client_id": CLIENT_ID, "client_secret": CLIENT_SECRET,
        "grant_type": "authorization_code", "code": code, "redirect_uri": REDIRECT_URI
    })
    if response.status_code in (400, 401):
        return None
    response.raise_for_status()
    token = response.json().get("access_token")
    if not token:
        return None
    try:
        me = await app.state.http.get(f"{API}/users/@me", headers={"Authorization": f"Bearer {token}"})
        if me.status_code in (401, 403):
            return None
        me.raise_for_status()
        data = me.json()
    finally:
        try:
            await app.state.http.post(f"{API}/oauth2/token/revoke", data={
                "client_id": CLIENT_ID, "client_secret": CLIENT_SECRET,
                "token": token, "token_type_hint": "access_token"
            })
        except httpx.HTTPError:
            pass
    if not data.get("id"):
        return None
    return {"id": str(data["id"]), "username": data.get("username", ""),
            "display": data.get("global_name")}

async def check_guild_member(discord_id: str):
    response = await app.state.http.get(
        f"{API}/guilds/{GUILD_ID}/members/{discord_id}",
        headers={"Authorization": f"Bot {BOT_TOKEN}"}
    )
    if response.status_code == 200:
        return True
    if response.status_code == 404:
        return False
    log.warning("Discord membership check failed: HTTP %s", response.status_code)
    return None

async def link_account(uid, profile, in_guild):
    async with app.state.pool.acquire() as con:
        try:
            async with con.transaction():
                user = await con.fetchrow('SELECT discord_id FROM "user" WHERE id = $1 FOR UPDATE', uid)
                if not user:
                    return "server_error"
                if user["discord_id"] and user["discord_id"] != profile["id"]:
                    return "kandi_already_linked"
                other = await con.fetchrow(
                    'SELECT id FROM "user" WHERE discord_id = $1 AND id <> $2 LIMIT 1',
                    profile["id"], uid
                )
                if other:
                    return "discord_already_linked"
                by_user = await con.fetchrow(
                    "SELECT discord_id FROM discord_links WHERE user_id = $1 FOR UPDATE", uid
                )
                by_discord = await con.fetchrow(
                    "SELECT user_id FROM discord_links WHERE discord_id = $1 FOR UPDATE", profile["id"]
                )
                if by_discord and str(by_discord["user_id"]) != str(uid):
                    return "discord_already_linked"
                if by_user and by_user["discord_id"] != profile["id"]:
                    return "kandi_already_linked"
                await con.execute("""
                    INSERT INTO discord_links
                      (user_id, discord_id, discord_username, discord_display_name, in_guild, guild_checked_at)
                    VALUES ($1, $2, $3, $4, $5::boolean,
                            CASE WHEN $5::boolean IS NULL THEN NULL ELSE now() END)
                    ON CONFLICT (user_id) DO UPDATE SET
                      discord_username = EXCLUDED.discord_username,
                      discord_display_name = EXCLUDED.discord_display_name,
                      in_guild = EXCLUDED.in_guild,
                      guild_checked_at = EXCLUDED.guild_checked_at,
                      verified = TRUE, updated_at = now()
                """, uid, profile["id"], profile["username"], profile["display"], in_guild)
                await con.execute('UPDATE "user" SET discord_id = $2 WHERE id = $1', uid, profile["id"])
        except asyncpg.UniqueViolationError:
            return "discord_already_linked"
    return None

@app.get("/api/discord/callback", dependencies=[Depends(RateLimiter(20, 60))])
async def callback(request: Request, code: str | None = None, state: str | None = None,
                   error: str | None = None):
    if error:
        return back("denied")
    cookie_state = request.cookies.get(STATE_COOKIE)
    if not code or not state or not cookie_state or not secrets.compare_digest(state, cookie_state):
        return back("invalid_state")
    row = await app.state.pool.fetchrow(
        "DELETE FROM discord_oauth_states WHERE state_hash = $1 RETURNING user_id, expires_at", sha(state)
    )
    if not row or row["expires_at"] < datetime.now(timezone.utc):
        return back("invalid_state")
    try:
        profile = await fetch_identity(code)
        if profile is None:
            return back("exchange_failed")
        in_guild = None
        if REQUIRE_GUILD:
            in_guild = await check_guild_member(profile["id"])
            if in_guild is None:
                return back("discord_unavailable")
            if not in_guild:
                return back("not_in_guild")
        failure = await link_account(row["user_id"], profile, in_guild)
    except httpx.HTTPError:
        return back("discord_unavailable")
    except Exception:
        log.exception("Unexpected Discord callback error")
        return back("server_error")
    return back(failure)

@app.get("/api/discord/status", dependencies=[Depends(RateLimiter(60, 60))])
async def status(request: Request):
    uid = await current_user_id(request)
    if uid is None:
        return JSONResponse({"error": "not_authenticated"}, status_code=401)
    row = await app.state.pool.fetchrow(
        "SELECT discord_username, discord_display_name, verified, verified_at, in_guild "
        "FROM discord_links WHERE user_id = $1", uid
    )
    if not row:
        return {"linked": False, "verified": False, "guild_required": REQUIRE_GUILD}
    return {
        "linked": True, "verified": row["verified"],
        "discord_username": row["discord_username"],
        "discord_display_name": row["discord_display_name"],
        "verified_at": row["verified_at"].isoformat(),
        "in_guild": row["in_guild"], "guild_required": REQUIRE_GUILD
    }

@app.get("/internal/discord/account/{discord_id}",
         dependencies=[Depends(require_internal), Depends(RateLimiter(120, 60))])
async def internal_account(discord_id: str):
    if not discord_id.isdigit():
        raise HTTPException(400, "bad_id")
    row = await app.state.pool.fetchrow(
        f'SELECT l.user_id, l.verified, u.{USERS_NAME} AS name '
        f'FROM discord_links l LEFT JOIN "user" u ON u.id = l.user_id '
        "WHERE l.discord_id = $1", discord_id
    )
    if not row:
        return {"linked": False}
    return {"linked": True, "kandi_user_id": str(row["user_id"]),
            "kandi_username": row["name"], "verified": row["verified"]}

class Membership(BaseModel):
    discord_id: str
    in_guild: bool

@app.post("/internal/discord/membership",
          dependencies=[Depends(require_internal), Depends(RateLimiter(120, 60))])
async def internal_membership(body: Membership):
    if not body.discord_id.isdigit():
        raise HTTPException(400, "bad_id")
    await app.state.pool.execute(
        "UPDATE discord_links SET in_guild = $2, guild_checked_at = now(), updated_at = now() "
        "WHERE discord_id = $1", body.discord_id, body.in_guild
    )
    return {"ok": True}
