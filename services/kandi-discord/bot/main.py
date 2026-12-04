import asyncio
import logging
import discord
import httpx
from common.config import env, opt_int

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("kandi.discord.bot")

TOKEN = env("DISCORD_BOT_TOKEN", required=True)
GUILD_ID = int(env("DISCORD_GUILD_ID", required=True))
JOIN_CH = opt_int("JOIN_LOG_CHANNEL_ID")
BAN_CH = opt_int("BAN_LOG_CHANNEL_ID")
API_URL = env("INTERNAL_API_URL", "http://127.0.0.1:8081").rstrip("/")
API_KEY = env("INTERNAL_API_KEY", required=True)

intents = discord.Intents.default()
intents.members = True

def esc(value):
    return discord.utils.escape_markdown(str(value))

def account_text(info):
    if info is None:
        return "Unavailable (Kandi backend did not respond)"
    if not info.get("linked"):
        return "Not linked"
    state = "verified" if info.get("verified") else "pending"
    return f'{esc(info.get("kandi_username") or "?")} (Kandi ID {info.get("kandi_user_id")}) - {state}'

class KandiBot(discord.Client):
    def __init__(self):
        super().__init__(intents=intents, allowed_mentions=discord.AllowedMentions.none())
        self.backend = None

    async def setup_hook(self):
        self.backend = httpx.AsyncClient(timeout=5, headers={"X-Internal-Key": API_KEY})

    async def close(self):
        if self.backend:
            await self.backend.aclose()
        await super().close()

    async def account_info(self, discord_id):
        try:
            response = await self.backend.get(f"{API_URL}/internal/discord/account/{discord_id}")
            return response.json() if response.status_code == 200 else None
        except httpx.HTTPError as exc:
            log.warning("Kandi API unavailable: %s", type(exc).__name__)
            return None

    async def set_membership(self, discord_id, present):
        try:
            await self.backend.post(f"{API_URL}/internal/discord/membership",
                                    json={"discord_id": str(discord_id), "in_guild": present})
        except httpx.HTTPError as exc:
            log.warning("Membership update failed: %s", type(exc).__name__)

    async def send_log(self, channel_id, embed):
        if not channel_id:
            return
        try:
            channel = self.get_channel(channel_id) or await self.fetch_channel(channel_id)
            if isinstance(channel, discord.abc.Messageable):
                await channel.send(embed=embed)
        except (discord.Forbidden, discord.NotFound, discord.HTTPException) as exc:
            log.warning("Could not send log: %s", type(exc).__name__)

    async def audit_actor(self, guild, user, action):
        await asyncio.sleep(2)
        try:
            async for entry in guild.audit_logs(limit=10, action=action):
                if entry.target and entry.target.id == user.id:
                    return entry.user, entry.reason
        except (discord.Forbidden, discord.HTTPException):
            pass
        return None, None

    def embed(self, title, color, user):
        embed = discord.Embed(title=title, color=color, timestamp=discord.utils.utcnow())
        embed.add_field(name="Discord user", value=f"{esc(user)} (ID {user.id})", inline=False)
        embed.set_thumbnail(url=user.display_avatar.url)
        return embed

    async def on_member_join(self, member):
        if member.guild.id != GUILD_ID:
            return
        await self.set_membership(member.id, True)
        info = await self.account_info(member.id)
        embed = self.embed("Member joined", 0x57F287, member)
        embed.add_field(name="Event", value="join")
        embed.add_field(name="Discord account created", value=discord.utils.format_dt(member.created_at, "R"))
        embed.add_field(name="Kandi account", value=account_text(info), inline=False)
        await self.send_log(JOIN_CH, embed)

    async def on_member_remove(self, member):
        if member.guild.id != GUILD_ID:
            return
        await self.set_membership(member.id, False)
        info = await self.account_info(member.id)
        embed = self.embed("Member left", 0x95A5A6, member)
        embed.add_field(name="Event", value="leave")
        embed.add_field(name="Kandi account", value=account_text(info), inline=False)
        await self.send_log(JOIN_CH, embed)

    async def on_member_update(self, before, after):
        if after.guild.id != GUILD_ID or before.nick == after.nick:
            return
        info = await self.account_info(after.id)
        embed = self.embed("Nickname changed", 0xFF69B4, after)
        embed.add_field(name="Before", value=esc(before.nick) if before.nick else "(none)")
        embed.add_field(name="After", value=esc(after.nick) if after.nick else "(none)")
        embed.add_field(name="Kandi account", value=account_text(info), inline=False)
        await self.send_log(JOIN_CH, embed)

    async def on_member_ban(self, guild, user):
        if guild.id != GUILD_ID:
            return
        moderator, reason = await self.audit_actor(guild, user, discord.AuditLogAction.ban)
        info = await self.account_info(user.id)
        embed = self.embed("Member banned", 0xED4245, user)
        embed.add_field(name="Moderator", value=f"{esc(moderator)} (ID {moderator.id})" if moderator else "Unknown")
        embed.add_field(name="Reason", value=esc(reason)[:1000] if reason else "Not provided", inline=False)
        embed.add_field(name="Kandi account", value=account_text(info), inline=False)
        await self.send_log(BAN_CH, embed)

    async def on_member_unban(self, guild, user):
        if guild.id != GUILD_ID:
            return
        moderator, reason = await self.audit_actor(guild, user, discord.AuditLogAction.unban)
        info = await self.account_info(user.id)
        embed = self.embed("Member unbanned", 0x57F287, user)
        embed.add_field(name="Moderator", value=f"{esc(moderator)} (ID {moderator.id})" if moderator else "Unknown")
        embed.add_field(name="Reason", value=esc(reason)[:1000] if reason else "Not provided", inline=False)
        embed.add_field(name="Kandi account", value=account_text(info), inline=False)
        await self.send_log(BAN_CH, embed)

if __name__ == "__main__":
    KandiBot().run(TOKEN, log_handler=None)
