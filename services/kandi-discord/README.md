# Kandi Discord integration

Discord is an identity link, **not a login method**. Members create/sign into Kandi with username and password, then open **Settings** at `/app#account` and select **Link Discord**.

## Components

- `web/`: FastAPI OAuth2 service and private bot API.
- `bot/`: discord.py join, leave, nickname, ban and unban logs.
- `common/`: loads `.env` from this package directory.
- The web service validates `.KANSECURITY` by forwarding it to ASP.NET `GET /apisite/kandi/session/me`. Python does not decode the JWT and never creates a Kandi session.
- `discord_links` stores Discord profile and verification state. The existing Kandi `"user".discord_id` field is synchronized for legacy compatibility.

## Database migration

Apply the repository's normal Kandi migration script after pulling:

```sh
KANDI_DB_PASSWORD='SUA_SENHA_LOCAL' sh api/migrate-kandi.sh
```

Do not run a database reset. The migration adds a nullable Discord ID field and new link/state tables without deleting existing users.

## Discord Developer Portal

1. Create a Discord application and bot.
2. Enable **Server Members Intent** under Bot settings.
3. Add the exact `DISCORD_REDIRECT_URI` under OAuth2 Redirects.
4. Invite the bot with View Channels, Send Messages, Embed Links and View Audit Log permissions. It does not need Ban Members.
5. Fill `.env` with the application ID/secret, bot token, guild ID, callback URL and log channel IDs.
6. Generate the shared internal key with `python -c "import secrets; print(secrets.token_urlsafe(48))"`.

## Install in Alpine

From the repository root:

```sh
cd /root/Project-x-Src
python3 -m venv .venv-discord
. .venv-discord/bin/activate
pip install -r services/kandi-discord/requirements.txt
cp services/kandi-discord/.env.example services/kandi-discord/.env
```

Edit `services/kandi-discord/.env`. Run the web service in one terminal:

```sh
cd /root/Project-x-Src/services/kandi-discord
. ../../.venv-discord/bin/activate
uvicorn web.app:app --host 127.0.0.1 --port 8081 --no-access-log
```

Run the bot in a second terminal:

```sh
cd /root/Project-x-Src/services/kandi-discord
. ../../.venv-discord/bin/activate
python -m bot.main
```

## Start the local Kandi site

Keep the existing ASP.NET backend running on port 5000. In another terminal, start the frontend:

```sh
cd "/root/Project-x-Src/frontend/new frontend"
python3 server.py 8000 --host 0.0.0.0
```

Open only `http://localhost:8000` in the browser. The local frontend server forwards `/apisite/*` to ASP.NET and `/api/discord/*` to this FastAPI service, so the browser stays on one site URL.

Both processes load the same package-local `.env`.

## Reverse proxy

For the local Termux prototype, `frontend/new frontend/server.py` now forwards same-origin `/api/discord/*` requests to `127.0.0.1:8081`, preserving OAuth redirects and cookies. For production, forward HTTPS `/api/discord/` to `http://127.0.0.1:8081/api/discord/`. Keep `/internal/` private and unavailable from the public internet; the bot uses it over loopback.

## Security behavior

- OAuth scope is only `identify`.
- OAuth state is random, stored hashed, single-use and expires after 10 minutes.
- State cookie is HttpOnly, SameSite=Lax and Secure on HTTPS.
- Discord access tokens are not stored and are revoked after identity lookup.
- A Kandi account can link one Discord account; a Discord account can link one Kandi account.
- OAuth callback only links the identity to the Kandi user captured in the state. It never logs in or creates a Kandi session.
- Bot log messages contain no emoji.
