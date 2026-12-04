using Roblox.Rendering;
using Roblox.Website.Middleware;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.Extensions.FileProviders;
using Microsoft.Net.Http.Headers;
using Roblox;
using Roblox.Services;
using Roblox.Services.App.FeatureFlags;
using Roblox.Website.Hubs;
using System.Reflection;
using Microsoft.OpenApi.Models;
using Microsoft.AspNetCore.Mvc.Formatters;
static string EnsureDirectory(string? path)
{
    if (string.IsNullOrWhiteSpace(path))
        throw new InvalidOperationException("A required directory path is missing from appsettings.json.");

    var fullPath = Path.GetFullPath(path);
    Directory.CreateDirectory(fullPath);
    return Path.EndsInDirectorySeparator(fullPath)
        ? fullPath
        : fullPath + Path.DirectorySeparatorChar;
}

var domain = AppDomain.CurrentDomain;
// Set a timeout interval of 5 seconds.
domain.SetData("REGEX_DEFAULT_MATCH_TIMEOUT", TimeSpan.FromSeconds(5));

IConfiguration configuration = new ConfigurationBuilder()
    .AddJsonFile("appsettings.json")
    .Build();

var builder = WebApplication.CreateBuilder(args);

// DB
Roblox.Services.Database.Configure(configuration.GetSection("Postgres").Value!);
Roblox.Services.Cache.Configure(configuration.GetSection("Redis").Value!);

// Config
Roblox.Configuration.CdnBaseUrl = configuration.GetSection("CdnBaseUrl").Value!;
Roblox.Configuration.AssetDirectory = EnsureDirectory(configuration.GetSection("Directories:Asset").Value);
Roblox.Configuration.StorageDirectory = EnsureDirectory(configuration.GetSection("Directories:Storage").Value);
Roblox.Configuration.ThumbnailsDirectory = EnsureDirectory(configuration.GetSection("Directories:Thumbnails").Value);
Roblox.Configuration.GroupIconsDirectory = EnsureDirectory(configuration.GetSection("Directories:GroupIcons").Value);
Roblox.Configuration.PublicDirectory = EnsureDirectory(configuration.GetSection("Directories:Public").Value);
Roblox.Configuration.XmlTemplatesDirectory = EnsureDirectory(configuration.GetSection("Directories:XmlTemplates").Value);
Roblox.Configuration.JsonDataDirectory = EnsureDirectory(configuration.GetSection("Directories:JsonData").Value);
Roblox.Configuration.ScriptDirectory = EnsureDirectory(configuration.GetSection("Directories:ScriptsData").Value);
Roblox.Configuration.AdminBundleDirectory = EnsureDirectory(configuration.GetSection("Directories:AdminBundle").Value);
Roblox.Configuration.EconomyChatBundleDirectory = EnsureDirectory(configuration.GetSection("Directories:EconomyChatBundle").Value);
Roblox.Configuration.BaseUrl = configuration.GetSection("BaseUrl").Value!;
Roblox.Configuration.ShortBaseUrl = Roblox.Configuration.BaseUrl!.Replace("https://www.", "");
Roblox.Configuration.HCaptchaPublicKey = configuration.GetSection("HCaptcha:Public").Value!;
Roblox.Configuration.HCaptchaPrivateKey = configuration.GetSection("HCaptcha:Private").Value!;
// Discord OAuth related Stuff
Roblox.Configuration.DiscordClientId = configuration.GetSection("Discord:ClientId").Value!;
Roblox.Configuration.DiscordClientSecret = configuration.GetSection("Discord:ClientSecret").Value!;
Roblox.Configuration.DiscordGuildId = configuration.GetSection("Discord:GuildId").Value!;
Roblox.Configuration.DiscordBotToken = configuration.GetSection("Discord:BotToken").Value!;
Roblox.Configuration.DiscordLogChannelId = configuration.GetSection("Discord:LogChannelId").Value!;
Roblox.Configuration.DiscordApplicationCallback = Roblox.Configuration.BaseUrl + configuration.GetSection("Discord:ApplicationCallback").Value;
Roblox.Configuration.DiscordLoginCallback = Roblox.Configuration.BaseUrl + configuration.GetSection("Discord:LoginCallback").Value;
Roblox.Configuration.DiscordLinkCallback = Roblox.Configuration.BaseUrl + configuration.GetSection("Discord:LinkCallback").Value;
Roblox.Configuration.GameServerAuthorization = configuration.GetSection("GameServerAuthorization").Value!;
Roblox.Configuration.BotAuthorization = configuration.GetSection("BotAuthorization").Value!;
Roblox.Configuration.RccAuthorization = configuration.GetSection("RccAuthorization").Value!;
Roblox.Configuration.ArbiterAuthorization = configuration.GetSection("ArbiterAuthorization").Value!;
Roblox.Configuration.GameServerIp = configuration.GetSection("GameServerIp").Value!;
Roblox.Configuration.UserAgentBypassSecret = configuration.GetSection("UserAgentBypassSecret").Value!;
Roblox.Configuration.VerificationSecret = configuration.GetSection("VerificationSecret").Value!;
Roblox.Configuration.LuaScriptsDirectory = EnsureDirectory(configuration.GetSection("Directories:RCCLuaScripts").Value);

// PhysicalFileProvider requires existing absolute directories, including empty prototype folders.
EnsureDirectory(Path.Combine(Roblox.Configuration.PublicDirectory, "css", "roblox"));
EnsureDirectory(Path.Combine(Roblox.Configuration.PublicDirectory, "js"));
EnsureDirectory(Path.Combine(Roblox.Configuration.PublicDirectory, "UnsecuredContent"));
EnsureDirectory(Path.Combine(Roblox.Configuration.PublicDirectory, "img"));
EnsureDirectory(Roblox.Configuration.ThumbnailsDirectory);
EnsureDirectory(Roblox.Configuration.GroupIconsDirectory);
IConfiguration gameServerConfig = new ConfigurationBuilder().AddJsonFile("game-servers.json").Build();
Roblox.Configuration.GameServerIpAddresses = gameServerConfig.GetSection("GameServers").Get<IEnumerable<GameServerConfigEntry>>()!;
Roblox.Configuration.AssetValidationServiceUrl =
    configuration.GetSection("AssetValidation:BaseUrl").Value!;
Roblox.Configuration.AssetValidationServiceAuthorization =
    configuration.GetSection("AssetValidation:Authorization").Value!;
GameServerService.Configure(string.Join(Guid.NewGuid().ToString(), new int [16].Select(_ => Guid.NewGuid().ToString()))); // More TODO: If we every load balance, this will break
Roblox.Configuration.PackageShirtAssetId = long.Parse(configuration.GetSection("PackageShirtAssetId").Value!);
Roblox.Configuration.PackagePantsAssetId = long.Parse(configuration.GetSection("PackagePantsAssetId").Value!);
// Twitter integration disabled for the prototype; startup no longer requires a Twitter bearer token.
// Sign up asset ids
var assetIdsStart = configuration.GetSection("SignupAssetIds").GetChildren().Select(assetIdStr => long.Parse(assetIdStr.Value!));
Roblox.Configuration.SignupAssetIds = assetIdsStart;
Roblox.Configuration.SignupAvatarAssetIds =
    configuration.GetSection("SignupAvatarAssetIds").GetChildren().Select(c => long.Parse(c.Value!));
#if DEBUG
Roblox.Configuration.RobloxAppPrefix = "rbxeconsimdev:";
#endif
FeatureFlags.StartUpdateFlagTask();
var ownerUserIdConfig = configuration.GetSection("OwnerUserId");
List<long> ownerUserIds = ownerUserIdConfig.Get<List<long>>()!;
Roblox.Website.Filters.StaffFilter.Configure(ownerUserIds!);
//Roblox.Website.Controllers.ThumbnailsControllerV1.StartThumbnailFixLoop();

builder.Services.AddRazorPages();
builder.Services.AddRequestDecompression();
builder.Services.AddControllers(options =>
{
    options.InputFormatters.Add(new XmlSerializerInputFormatter(options));
    options.RespectBrowserAcceptHeader = true;
})
.AddJsonOptions(o =>
{
    o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    o.JsonSerializerOptions.PropertyNamingPolicy = null;
});
builder.Services.AddSignalR();
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.ResolveConflictingActions(apiDescriptions => apiDescriptions.First());
    c.IgnoreObsoleteActions();
    c.IgnoreObsoleteProperties();
    c.CustomSchemaIds(type => type.FullName);
    c.EnableAnnotations();
    c.SwaggerDoc("UserV1", new OpenApiInfo
    {
        Version = "v1",
        Title = "Users Api v1",
    });
    c.SchemaGeneratorOptions.SchemaIdSelector = type => type.ToString();
    c.OperationFilter<SwaggerFileOperationFilter>();
    var xmlFilename = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
    c.IncludeXmlComments(Path.Combine(AppContext.BaseDirectory, xmlFilename));
});
builder.Services.AddMvc(c =>
    c.Conventions.Add(new ApiExplorerGetsOnlyConvention())
);

var app = builder.Build();
app.UseRouting();
app.UseSwaggerUI(c =>
{
    c.ShowCommonExtensions();

    c.SwaggerEndpoint("/swagger/UserV1/swagger.json", "UserV1");
});

var prepareResponseForCache = (StaticFileResponseContext ctx) =>
{
    const int durationInSeconds = 86400 * 365;
    ctx.Context.Response.Headers[HeaderNames.CacheControl] = "public,max-age=" + durationInSeconds;
    ctx.Context.Response.Headers.Remove(HeaderNames.LastModified);
};
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(Roblox.Configuration.PublicDirectory + "css/roblox/"),
    RequestPath = "/css",
    OnPrepareResponse = prepareResponseForCache,
});
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(Roblox.Configuration.PublicDirectory + "js/"),
    RequestPath = "/js",
    OnPrepareResponse = prepareResponseForCache,
});
// Should be public
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(Roblox.Configuration.PublicDirectory + "UnsecuredContent/"),
    RequestPath = "/UnsecuredContent",
    OnPrepareResponse = prepareResponseForCache,
});

// CdnBaseUrl is empty on dev servers
if (string.IsNullOrWhiteSpace(Roblox.Configuration.CdnBaseUrl))
{
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new PhysicalFileProvider(Roblox.Configuration.ThumbnailsDirectory),
        RequestPath = "/images/thumbnails",
        OnPrepareResponse = prepareResponseForCache,
    });

    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new PhysicalFileProvider(Roblox.Configuration.GroupIconsDirectory),
        RequestPath = "/images/groups",
        OnPrepareResponse = prepareResponseForCache,
    });
}

app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(Roblox.Configuration.PublicDirectory + "img/"),
    RequestPath = "/img",
    OnPrepareResponse = prepareResponseForCache,
});

#if FALSE
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(Roblox.Configuration.EconomyChatBundleDirectory),
    RequestPath = "/chat",
    ServeUnknownFileTypes = false,
    OnPrepareResponse = prepareResponseForCache,
});
#endif

app.UseRobloxSessionMiddleware();
app.UseMiddleware<ThumbnailMiddleware>(Roblox.Configuration.ThumbnailsDirectory);
app.UseMiddleware<RobloxLoggingMiddleware>();
app.UseRobloxPlayerCorsMiddleware(); // cors varies depending on authentication status, so it must be after session middleware

app.UseRobloxCsrfMiddleware();
app.UseApplicationGuardMiddleware();
Roblox.Website.Middleware.ApplicationGuardMiddleware.Configure(configuration.GetSection("Authorization").Value!);
Roblox.Website.Middleware.CsrfMiddleware.Configure(Guid.NewGuid().ToString() + Guid.NewGuid().ToString() + Guid.NewGuid().ToString()); // TODO: This would break if we ever load balance

app.UseSwagger();
app.UseSwaggerUI();

// Serve the Kandi static frontend from this ASP.NET Core host (same origin as /apisite APIs).
// KandiFrontend:Path may override the repository-relative auto-detection for deployments.
var configuredKandiFrontendPath = configuration["KandiFrontend:Path"];
var kandiFrontendCandidates = new[]
{
    // Prefer the canonical hyphenated path; keep the existing spaced path as a backwards-compatible fallback.
    Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "frontend", "new-frontend")),
    Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "..", "..", "frontend", "new-frontend")),
    Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "..", "frontend", "new-frontend")),
    Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "frontend", "new frontend")),
    Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "..", "..", "frontend", "new frontend")),
    Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "..", "frontend", "new frontend")),
};
var kandiFrontendPath = string.IsNullOrWhiteSpace(configuredKandiFrontendPath)
    ? kandiFrontendCandidates.FirstOrDefault(Directory.Exists)
    : Path.GetFullPath(configuredKandiFrontendPath);
if (!string.IsNullOrWhiteSpace(kandiFrontendPath) && Directory.Exists(kandiFrontendPath))
{
    var kandiFrontendProvider = new PhysicalFileProvider(kandiFrontendPath);
    app.Use(async (context, next) =>
    {
        var path = context.Request.Path;
        var relativePath = path.Value?.TrimStart('/').Replace('/', Path.DirectorySeparatorChar) ?? "";
        var candidateFile = Path.GetFullPath(Path.Combine(kandiFrontendPath, relativePath));
        var rootPrefix = Path.GetFullPath(kandiFrontendPath) + Path.DirectorySeparatorChar;
        var isExistingFrontendFile = candidateFile.StartsWith(rootPrefix, StringComparison.Ordinal) && File.Exists(candidateFile);

        // Existing assets (including /admin/css and /admin/js) must be served as files, not rewritten to HTML.
        if (!isExistingFrontendFile)
        {
            // Redirect legacy Pekora authentication URLs to the Kandi login/signup UI.
            // A redirect (rather than an internal rewrite) keeps location.pathname correct for login.html.
            if (path.StartsWithSegments("/auth"))
            {
                var destination = path.Value?.Contains("signup", StringComparison.OrdinalIgnoreCase) == true
                    ? "/signup"
                    : "/login";
                context.Response.Redirect(destination + context.Request.QueryString);
                return;
            }

            // Separate login and signup documents provide the correct default form without JavaScript.
            if (path == "/login")
            {
                context.Response.Headers.CacheControl = "no-store, no-cache, must-revalidate";
                context.Request.Path = "/login-page.html";
            }
            else if (path == "/" || path == "/signup")
            {
                context.Response.Headers.CacheControl = "no-store, no-cache, must-revalidate";
                context.Request.Path = "/login.html";
            }
            else if (path == "/app" || path.StartsWithSegments("/app") || path == "/home" || path.StartsWithSegments("/home"))
                context.Request.Path = "/app.html";
            else if (path == "/creator" || path.StartsWithSegments("/creator"))
                context.Request.Path = "/creator.html";
            else if (path == "/admin" || path.StartsWithSegments("/admin"))
                context.Request.Path = "/admin/index.html";
        }

        await next();
    });
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = kandiFrontendProvider,
        RequestPath = "",
    });
}
else
{
    app.Logger.LogWarning("Kandi frontend directory was not found. Set KandiFrontend:Path to frontend/new-frontend (or the legacy frontend/new frontend directory).");
}

app.UseMiddleware<FrontendProxyMiddleware>();
//app.UseMiddleware<RobloxLoggingMiddleware>();
//app.UseRobloxLoggingMiddleware();

app.UseExceptionHandler("/error");
//await CommandHandler.Configure("ws://localhost:3189", "hello world of deving 1234");
//CommandHandler.Configure(configuration.GetSection("Render:BaseUrl").Value, configuration.GetSection("Render:Authorization").Value); // will be removed soon

RenderingHandler.Configure();
SessionMiddleware.Configure(configuration.GetSection("Jwt:Sessions").Value!, configuration.GetValue<bool>("KandiFrontend:AllowOpenSignup"));
app.UseTimerMiddleware(); // Must always be last
Roblox.Services.Signer.SignService.Setup();
_ = Task.Run(async () =>
{
    using var assets = Roblox.Services.ServiceProvider.GetOrCreate<AssetsService>();
    await assets.FixAssetImagesWithoutMetadata();
});
_ = Task.Run(AvatarService.StartTimerClear3D);
app.MapControllers();
app.MapRazorPages();
app.UseWebSockets();
app.UseRequestDecompression();
app.MapHub<MessageRouterHub>("/v1/router/signalr");
app.Run();
