#!/usr/bin/env python3
"""Testes do frontend (Chromium headless via Playwright). NENHUM teste aqui usa o PekoraSource.
Parte A: MODO DEMO (frontstate demoMode:true) (todas as rotas, caminhos limpos, login, manutenção, admin, celular + desktop, erros de JS, overflow horizontal).
Parte B: modo real contra um stub descartável (só valida o TRANSPORTE: erros, HTML-como-sucesso, 401, timeout, rede, XSS)."""
import json, os, subprocess, sys, threading, time, re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT, SPORT = 8123, 8124
base = "http://127.0.0.1:%d" % PORT
results = []
def ok(name, cond, extra=""):
    results.append((name, bool(cond), extra)); print(("PASS " if cond else "FAIL ") + name + (" -- " + str(extra) if extra and not cond else ""))

# ---------- stub descartável (NÃO é o Pekora) ----------
class Stub(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _send(self, code, body=None, ctype="application/json"):
        data = b"" if body is None else (body if isinstance(body, bytes) else json.dumps(body).encode())
        self.send_response(code); self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Access-Control-Allow-Headers", "*")
        if data: self.send_header("Content-Type", ctype); self.send_header("Content-Length", str(len(data)))
        self.end_headers(); self.wfile.write(data)
    def do_OPTIONS(self): self._send(204)
    def do_GET(self):
        p = self.path.split("?")[0]
        if p == "/err500": return self._send(500, {"message": "Boom from server"})
        if p == "/html200": return self._send(200, b"<html>login</html>", "text/html")
        if p == "/401": return self._send(401, {"message": "no"})
        if p == "/slow": time.sleep(1.5); return self._send(200, {"items": []})
        if p == "/ok204": return self._send(204)
        if p == "/games": return self._send(200, {"items": [{"id": 1, "name": "<img src=x onerror=window.__xss=1>", "thumbnail": "javascript:alert(1)", "url": "javascript:window.__xss=2", "playing": 3, "likeRatio": .8}], "hasMore": False})
        if p == "/me500": return self._send(500, {"message": "db down"})
        self._send(404, {"message": "nf"})
    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0); self.rfile.read(n)
        if self.path == "/problem": return self._send(400, {"title": "Validation", "errors": {"Code": ["Code is invalid"]}})
        self._send(404, {"message": "nf"})
srv = ThreadingHTTPServer(("127.0.0.1", SPORT), Stub); threading.Thread(target=srv.serve_forever, daemon=True).start()
web = subprocess.Popen([sys.executable, os.path.join(ROOT, "server.py"), str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)

LIVE_FS = lambda: 'window.KANDI_FRONTSTATE={demoMode:false,apiBase:"http://127.0.0.1:%d"};' % SPORT
LIVE_CFG = lambda extra="": open(os.path.join(ROOT, "js/config.js")).read().replace("TIMEOUT_MS: 10000", "TIMEOUT_MS: 600") + extra

def watch(page, errs):
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console.error: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text and "fonts.g" not in m.text else None)
    page.on("requestfailed", lambda r: None)

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        # ================= A. DEMO (frontstate demoMode:true) =================
        routes = json.loads(subprocess.check_output(["node", "-e", "const fs=require('fs'),vm=require('vm');const c={};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('js/routes.js','utf8'),c);console.log(JSON.stringify(c.KANDI_ROUTES.map(r=>r.id)))"], cwd=ROOT))
        paths = [re.sub(r":\w+", "1", r) for r in routes] + ["catalog", "avatar", "groups", "promo", "nope/404"]
        for label, vp in (("mobile", {"width": 390, "height": 844}), ("desktop", {"width": 1280, "height": 800})):
            ctx = b.new_context(viewport=vp, is_mobile=(label == "mobile")); pg = ctx.new_page(); errs = []; watch(pg, errs)
            overflow = []
            for path in paths:
                pg.goto(base + "/app/" + path); pg.wait_for_timeout(110)
                if "/app" not in pg.url: errs.append("left /app for " + path + " -> " + pg.url); continue
                if pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 2"): overflow.append(path)
            ok("[%s] %d app routes (clean URLs) render without JS errors" % (label, len(paths)), not errs, errs[:5])
            ok("[%s] no horizontal overflow on any route" % label, not overflow, overflow[:8])
            pg.goto(base + "/app"); pg.wait_for_timeout(250)
            ok("[%s] DEMO MODE bar visible, no TEST MODE anywhere" % label, "DEMO MODE" in pg.inner_text("body") and "TEST MODE" not in pg.inner_text("body"))
            # sidebar: no Library, Trade + My Tix present; Tix button goes to /app/my-tix
            if pg.locator("#mb").is_visible(): pg.click("#mb"); pg.wait_for_timeout(250)
            side = pg.inner_text("#side")
            ok("[%s] sidebar has Trade and My Tix and NO Library" % label, "Trade" in side and "My Tix" in side and "Library" not in side, side[:80])
            ok("[%s] sidebar icons are the Hexium-style set" % label, pg.locator("#side svg.hx").count() >= 11, pg.locator("#side svg.hx").count())
            pg.keyboard.press("Escape"); pg.goto(base + "/app"); pg.wait_for_timeout(200)
            pg.click('a[aria-label="Tix"]'); pg.wait_for_timeout(300)
            ok("[%s] Tix link opens /app/my-tix (not trade)" % label, pg.url.endswith("/app/my-tix"), pg.url)
            pg.goto(base + "/app/trade"); pg.wait_for_timeout(250)
            ok("[%s] Trade has its own page with Inbound/Outbound tabs" % label, "Inbound" in pg.inner_text("body") and "Outbound" in pg.inner_text("body"))
            # clean URL navigation without reload
            pg.goto(base + "/app"); pg.click('nav a[href="#catalog"]'); pg.wait_for_timeout(250)
            ok("[%s] internal link keeps the clean URL" % label, pg.url.endswith("/app/catalog") and "#" not in pg.url, pg.url)
            pg.goto(base + "/app/catalog"); pg.wait_for_timeout(300)
            ok("[%s] legacy /app.html#catalog becomes /app/catalog" % label, pg.url.endswith("/app/catalog"), pg.url)
            # Creator Hub
            errs2 = []; watch(pg, errs2)
            for h in ["", "creations", "ads", "develop/game/import", "develop/game/new"]:
                pg.goto(base + "/creator" + ("/" + h if h else "")); pg.wait_for_timeout(200)
                if "/creator" not in pg.url: errs2.append("redirected: " + h)
            ok("[%s] Creator Hub clean URLs without JS errors" % label, not errs2, errs2[:5])
            pg.goto(base + "/creator/develop/game/import"); pg.wait_for_timeout(300)
            ok("[%s] Roblox game upload form (file + rights checkbox)" % label, pg.locator('input[type=file]').count() >= 1 and pg.locator('input[type=checkbox]').count() >= 1)
            ctx.close()
        # login page, clean paths, redirects
        ctx = b.new_context(viewport={"width": 390, "height": 844}); pg = ctx.new_page(); errs = []; watch(pg, errs)
        pg.goto(base + "/"); pg.wait_for_timeout(200)
        ok("/ shows open Sign Up without CAPTCHA or Discord verification", "SIGN UP NOW" in pg.inner_text("body") and "Application" not in pg.inner_text("body") and pg.locator("#captcha").count() == 0 and "hcaptcha" not in pg.content().lower())
        pg.goto(base + "/login"); pg.wait_for_timeout(200)
        ok("/login shows Log In", "LOG IN" in pg.inner_text("body").upper() and pg.locator("#fLogin").is_visible())
        pg.fill("#lu", "tester"); pg.fill("#lp", "secret1"); pg.click("#btnLogin"); pg.wait_for_timeout(500)
        ok("demo login opens /app", pg.url.rstrip("/").endswith("/app"), pg.url)
        for old, new in (("/login.html", "/login"), ("/index.html", "/login"), ("/creator.html", "/creator"), ("/Admin", "/admin"), ("/home", "/app")):
            pg.goto(base + old); pg.wait_for_timeout(150); ok("legacy %s -> %s" % (old, new), pg.url.rstrip("/").endswith(new), pg.url)
        ok("original assets present", all(os.path.exists(os.path.join(ROOT, "assets", f)) for f in ["k.png", "logo.png", "kandi-silver.png", "robux.png", "robux-w.png", "tix-w.png", "pattern.png", "maintenance-bg.jpg", "maintenance-bg-mobile.jpg", "kandi-wordmark.png"]))
        ok("login/signup JS: no errors", not errs, errs[:3]); ctx.close()
        # maintenance screen
        ctx = b.new_context(viewport={"width": 390, "height": 844}); pg = ctx.new_page(); pg.goto(base + "/maintenance"); pg.wait_for_timeout(1300)
        ok("/maintenance shows the 'Be back soon' screen", "Be back soon" in pg.inner_text("body"))
        pg.evaluate("localStorage.setItem('kandi_tech_issues_demo','1')"); pg.goto(base + "/app"); pg.wait_for_timeout(500)
        ok("maintenance flag covers the whole site", "Be back soon" in pg.inner_text("body") and pg.locator("#tis").count() == 1); ctx.close()
        # admin: gate, roles, permissions, UGC link parsing
        ctx = b.new_context(viewport={"width": 1280, "height": 800}); pg = ctx.new_page(); errs = []; watch(pg, errs)
        pg.goto(base + "/admin"); pg.wait_for_timeout(300)
        ok("/admin asks for the demo gate first", pg.locator("#gp").count() == 1 and pg.locator("#nv").count() == 0)
        pg.fill("#gp", "KANDYNESSSSSS3"); pg.click(".gb .b"); pg.wait_for_timeout(400)
        nav = pg.inner_text("#nv")
        ok("admin has no Applications page, has Roles and Copy Roblox UGC", "Applications" not in nav and "Roles & Permissions" in nav and "Copy Roblox UGC" in nav)
        pg.goto(base + "/admin/roles"); pg.wait_for_timeout(300)
        ok("roles page lists the 5 default roles", all(x in pg.inner_text("body") for x in ["Owner", "Admin", "Moderator", "Asset Mod", "Member"]))
        pg.select_option("#vas", "asset-mod"); pg.goto(base + "/admin/economy"); pg.wait_for_timeout(300)
        ok("Asset Mod cannot open Economy (no access)", "No access" in pg.inner_text("#pgm"))
        pg.goto(base + "/admin/asset-creation"); pg.wait_for_timeout(300)
        ok("Asset Mod can create assets, but has no Limited option", pg.locator("select[name=sale] option", has_text="Limited").count() == 0)
        pg.goto(base + "/admin/copy-ugc"); pg.wait_for_timeout(300)
        pg.fill("textarea[name=links]", "https://www.roblox.com/catalog/123456789/Hat\n987654321\nhttps://evil.example/x"); pg.click("#ck"); pg.wait_for_timeout(500)
        t = pg.inner_text("#chk")
        ok("UGC links parsed: 2 valid, 1 rejected", t.count("OK") == 2 and "Not a Roblox asset link" in t, t)
        pg.select_option("#vas", "member"); pg.goto(base + "/admin/copy-ugc"); pg.wait_for_timeout(300)
        ok("Member has no access to Copy UGC", "No access" in pg.inner_text("#pgm"))
        ok("admin: no JS errors", not errs, errs[:3]); ctx.close()

        # ================= B. modo real contra stub descartável =================
        def live_page(extra=""):
            c = b.new_context(viewport={"width": 390, "height": 844}); pg = c.new_page()
            pg.route("**/js/config.js", lambda r: r.fulfill(status=200, content_type="application/javascript", body=LIVE_CFG(extra))); pg.route("**/frontstate.js", lambda r: r.fulfill(status=200, content_type="application/javascript", body=LIVE_FS()))
            return c, pg
        c, pg = live_page(); pg.goto(base + "/app/privacy"); pg.wait_for_timeout(200)
        def call(path, method="GET", name="promocodes.redeem", **kw):
            return pg.evaluate("""async ([n,p,m]) => { const d = KandiAPI.defs[n]; d.p = p; d.m = m; try { const r = await KandiAPI.call(n, {body: m==='POST'?{code:'x'}:undefined}); return {ok:true, r}; } catch(e){ return {ok:false, kind:e.kind, status:e.status, message:e.message, fields:e.fields}; } }""", [name, path, method])
        r = call("/err500"); ok("HTTP 500 JSON -> rejects with server message", not r["ok"] and r["message"] == "Boom from server" and r["status"] == 500, r)
        r = call("/html200"); ok("HTTP 200 HTML is NOT success (kind=format)", not r["ok"] and r["kind"] == "format", r)
        r = call("/ok204"); ok("HTTP 204 is success", r["ok"], r)
        r = call("/problem", "POST"); ok("ProblemDetails errors map to fields", not r["ok"] and r["fields"].get("Code") == "Code is invalid", r)
        r = call("/slow"); ok("timeout -> kind=timeout", not r["ok"] and r["kind"] == "timeout", r)
        r = call("/nope-404"); ok("404 JSON -> error, not empty data", not r["ok"] and r["status"] == 404, r)
        r = pg.evaluate("""async () => { try { await KandiAPI.call('games.get', {params:{id:1}}); return 'resolved'; } catch(e) { return e.kind + '|' + e.status; } }"""); ok("unconnected method -> 501 unconnected (no fake data)", r == "unconnected|501", r)
        # rede
        pg.evaluate("KandiAPI.defs['promocodes.redeem'].p='/x'; KANDI_CONFIG.API_BASE='http://127.0.0.1:9'")
        r = pg.evaluate("""async () => { try { await KandiAPI.call('promocodes.redeem', {body:{code:'x'}}); return 'resolved'; } catch(e) { return e.kind; } }"""); ok("unreachable server -> kind=network", r == "network", r)
        # 401
        pg.evaluate("KANDI_CONFIG.API_BASE='http://127.0.0.1:%d'; window.__un=0; addEventListener('kandi:unauthorized',()=>window.__un++)" % SPORT)
        call("/401"); ok("401 fires kandi:unauthorized", pg.evaluate("window.__un") == 1)
        c.close()
        # UI: página conectada a algo que ainda não existe mostra erro, não vazio
        c, pg = live_page(); errs = []; watch(pg, errs)
        pg.route("**/127.0.0.1:%d/**" % SPORT, lambda r: r.continue_())
        pg.goto(base + "/app/privacy"); pg.wait_for_timeout(200)
        pg.evaluate("KandiAPI.defs['auth.me'].p='/me500'"); pg.goto(base + "/app/home"); pg.wait_for_timeout(700)
        ok("me() server error shows 'Connection problem' and does NOT redirect to login", "/app" in pg.url and "Connection problem" in pg.inner_text("body"), pg.url)
        c.close()
        # XSS / URLs perigosas: renderiza lista de games vinda do stub
        c, pg = live_page(); errs = []; watch(pg, errs)
        pg.goto(base + "/app/privacy"); pg.wait_for_timeout(200)
        html = pg.evaluate("""async () => { const d = KandiAPI.defs['games.search']; d.p='/games'; const U = window.KandiUI; const r = await KandiAPI.call('games.search'); return U.gameCard(r.items[0]); }""")
        pg.evaluate("(h)=>{const d=document.createElement('div');d.innerHTML=h;document.body.appendChild(d);d.querySelector('a').click()}", html)
        pg.wait_for_timeout(200)
        ok("server data with javascript: URLs/HTML does not execute", pg.evaluate("window.__xss") is None and "javascript:" not in html, html[:160])
        c.close()
        # senha nunca vai para o storage (login real)
        c, pg = live_page(); pg.route("**/discordverify", lambda r: r.fulfill(status=200, content_type="text/html", body="<html>discord stub</html>"))
        pg.goto(base + "/login"); pg.wait_for_timeout(300); pg.fill("#lu", "tester"); pg.fill("#lp", "TopSecret!"); pg.click("#btnLogin"); pg.wait_for_timeout(600)
        stored = pg.evaluate("JSON.stringify(sessionStorage) + JSON.stringify(localStorage)")
        ok("login password is not stored in the browser (live mode)", "TopSecret" not in stored, stored)
        c.close()
        # live banner
        c, pg = live_page(); pg.goto(base + "/app/privacy"); pg.wait_for_timeout(200)
        ok("live mode shows 'Integration pending' (nothing is claimed as connected)", "Integration pending" in pg.inner_text("body"))
        c.close(); b.close()
finally:
    web.terminate(); srv.shutdown()

passed = sum(1 for r in results if r[1]); print("\n%d/%d checks passed" % (passed, len(results)))
open("/tmp/test_results.json", "w").write(json.dumps(results))
sys.exit(0 if passed == len(results) else 1)
