using System.ComponentModel.DataAnnotations;
using System.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Roblox.AbuseDetection.Report;
using Roblox.Dto.Users;
using Roblox.Logging;
using Roblox.Metrics;
using Roblox.Models.Assets;
using Roblox.Models.Sessions;
using Roblox.Models.Users;
using Roblox.Services;
using Roblox.Services.App.FeatureFlags;
using Roblox.Services.Exceptions;
using Roblox.Website.Middleware;

namespace Roblox.Website.Controllers;

public sealed class KandiCredentialsRequest
{
    [Required]
    public string username { get; set; } = "";

    [Required]
    public string password { get; set; } = "";

    public string? code { get; set; }
}

[ApiController]
[Route("/apisite/kandi/session")]
public sealed class KandiSessionController : ControllerBase
{
    [HttpGet("csrf")]
    public IActionResult GetCsrfToken()
    {
        // Issue a same-origin CSRF cookie/token before login or signup POSTs.
        var bytes = System.Security.Cryptography.RandomNumberGenerator.GetBytes(16);
        var token = Convert.ToBase64String(bytes);
        var jwt = CsrfMiddleware.CreateJwt(new CsrfJwtEntry
        {
            csrf = token,
            createdAt = DateTime.UtcNow,
        });
        Response.Cookies.Append(CsrfMiddleware.CookieName, jwt, new CookieOptions
        {
            HttpOnly = true,
            IsEssential = true,
            Path = "/",
            SameSite = SameSiteMode.Lax,
            MaxAge = TimeSpan.FromMinutes(4),
            Secure = Request.IsHttps,
        });
        Response.Headers["x-csrf-token"] = token;
        return NoContent();
    }

    [HttpGet("me")]
    public IActionResult GetCurrentUser()
    {
        // An anonymous request is a normal 401 response, not an exception from safeUserSession.
        var session = userSession;
        if (session == null)
            return Unauthorized(new { message = "You are not signed in." });

        return Ok(new
        {
            user = new
            {
                id = session.userId,
                username = session.username,
            },
        });
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        var session = userSession;
        if (session == null)
            return Unauthorized(new { message = "You are not signed in." });

        await services.users.DeleteSession(session.sessionId);
        using var sessionCache = Roblox.Services.ServiceProvider.GetOrCreate<UserSessionsCache>();
        sessionCache.Remove(session.sessionId);
        Response.Cookies.Delete(SessionMiddleware.CookieName, new CookieOptions { Path = "/" });
        return NoContent();
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([Required, FromBody] KandiCredentialsRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.username))
            return BadRequest(new { message = "Enter your username." });
        if (string.IsNullOrEmpty(request.password) || request.password.Length < 3)
            return BadRequest(new { message = "Enter a valid password." });
        var rawIp = GetRequesterIpRaw(HttpContext);
        var hashedIp = ControllerBase.GetIP(rawIp);
        long userId = 0;
        try
        {
            userId = await services.users.GetUserIdFromUsername(request.username);
        }
        catch (RecordNotFoundException)
        {
            // Keep the same generic response for unknown users and incorrect passwords.
        }

        if (!await services.cooldown.TryCooldownCheck("LoginAttemptV1:" + hashedIp, TimeSpan.FromSeconds(5)))
        {
            UserMetrics.ReportLoginConcurrentLockHit();
            return StatusCode(429, new { message = "Too many attempts. Try again in a few seconds." });
        }

        var loginKey = "LoginAttemptCountV1:" + hashedIp;
        var attempts = (await services.cooldown.GetBucketDataForKey(loginKey, TimeSpan.FromMinutes(10))).ToArray();
        if (!await services.cooldown.TryIncrementBucketCooldown(loginKey, 15, TimeSpan.FromMinutes(10), attempts, true))
        {
            UserMetrics.ReportLoginFloodCheckReached(attempts.Length);
            return StatusCode(429, new { message = "Too many attempts. Try again in 15 minutes." });
        }

        var timer = Stopwatch.StartNew();
        if (userId == 0)
        {
            await PreventTimingExploits(timer);
            UserMetrics.ReportUserLoginAttempt(false);
            return Unauthorized(new { message = "Incorrect username or password." });
        }

        bool passwordOk;
        try
        {
            passwordOk = await services.users.VerifyPassword(userId, request.password);
        }
        catch (RecordNotFoundException)
        {
            await PreventTimingExploits(timer);
            return Unauthorized(new { message = "Your password must be reset before you can sign in." });
        }

        await PreventTimingExploits(timer);
        if (!passwordOk)
        {
            UserMetrics.ReportUserLoginAttempt(false);
            return Unauthorized(new { message = "Incorrect username or password." });
        }

        if (await services.users.GetTotpStatus(userId) == TotpStatus.Enabled)
        {
            if (string.IsNullOrWhiteSpace(request.code) || !long.TryParse(request.code, out _))
                return BadRequest(new { message = "Enter your 2FA verification code." });

            var totp = await services.users.GetTotp(userId);
            if (!services.users.VerifyTotp(totp.secret, request.code))
                return BadRequest(new { message = "The 2FA verification code is not valid." });
        }

        if (isPasswordLeaked)
        {
            await services.users.NullifyPassword(userId);
            return StatusCode(403, new { message = "This password was found in a breach and must be reset." });
        }

        await CreateSessionAndSetCookie(userId);
        UserMetrics.ReportUserLoginAttempt(true);
        return Ok(new { user = new { id = userId, username = request.username } });
    }

    [HttpPost("signup")]
    public async Task<IActionResult> Signup([Required, FromBody] KandiCredentialsRequest request)
    {
        if (!SessionMiddleware.AllowOpenSignup)
            return StatusCode(403, new { message = "Open Kandi registration is disabled by server configuration." });

        if (string.IsNullOrWhiteSpace(request.username))
            return BadRequest(new { message = "Enter a username." });
        var rawIp = GetRequesterIpRaw(HttpContext);
        var hashedIp = GetIP(rawIp);
        if (!await services.cooldown.TryCooldownCheck("signup:step1:" + hashedIp, TimeSpan.FromSeconds(5)))
            return StatusCode(429, new { message = "Too many attempts. Try again in a few seconds." });

        if (!await services.users.IsUsernameValid(request.username))
            return BadRequest(new { message = "Username is not valid." });
        if (!await services.users.IsNameAvailableForSignup(request.username))
            return Conflict(new { message = "Username is already taken." });
        if (!services.users.IsPasswordValid(request.password))
            return BadRequest(new { message = "Password is too simple." });
        if (!await UsersAbuse.ShouldAllowCreation(new (hashedIp)))
            return StatusCode(429, new { message = "Registration is not available at this time." });

        var finalCooldownKey = "signup:step2:" + hashedIp;
        if (!await services.cooldown.TryCooldownCheck(finalCooldownKey, TimeSpan.FromMinutes(5)))
            return StatusCode(429, new { message = "Too many attempts. Try again in about 5 minutes." });

        UserId createdUser;
        try
        {
            createdUser = await services.users.CreateUser(request.username, request.password, Gender.Unknown);
        }
        catch
        {
            await services.cooldown.ResetCooldown(finalCooldownKey);
            throw;
        }

        if (FeatureFlags.IsEnabled(FeatureFlag.CreatePlaceSelfService))
        {
            var asset = await services.assets.CreatePlace(createdUser.userId, request.username, CreatorType.User, createdUser.userId);
            await services.games.CreateUniverse(asset.placeId);
        }

        await CreateSessionAndSetCookie(createdUser.userId);
        return Ok(new { user = new { id = createdUser.userId, username = request.username } });
    }

    private async Task CreateSessionAndSetCookie(long userId)
    {
        var sessionId = await services.users.CreateSession(userId);
        var sessionCookie = SessionMiddleware.CreateJwt(new JwtEntry
        {
            sessionId = sessionId,
            createdAt = DateTimeOffset.UtcNow.ToUnixTimeSeconds(),
        });
        Response.Cookies.Append(SessionMiddleware.CookieName, sessionCookie, new CookieOptions
        {
            Secure = Request.IsHttps,
            HttpOnly = true,
            Expires = DateTimeOffset.UtcNow.AddDays(364),
            IsEssential = true,
            Path = "/",
            SameSite = SameSiteMode.Lax,
        });
    }

    private static async Task PreventTimingExploits(Stopwatch watch)
    {
        watch.Stop();
        const long targetMilliseconds = 200;
        var remaining = targetMilliseconds - watch.ElapsedMilliseconds;
        if (remaining > 0 && remaining <= targetMilliseconds)
            await Task.Delay(TimeSpan.FromMilliseconds(remaining));
    }
}
