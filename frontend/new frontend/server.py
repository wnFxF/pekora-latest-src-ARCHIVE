#!/usr/bin/env python3
"""Servidor local do Project Kandi (funciona no Termux, só biblioteca padrão).

Uso:  python server.py [porta] [--host 0.0.0.0]
Abra: http://localhost:8000
Servidor estático + URLs limpas. As rotas /apisite/* são encaminhadas ao backend ASP.NET real.
Backend padrão: http://127.0.0.1:5000; altere com KANDI_BACKEND_URL se necessário.
Opcional: --mock-api liga uma API de teste local em /api/* (não autentica nem cria contas reais).
"""
import json, os, sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse
from urllib.request import Request, urlopen, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError

BACKEND = os.environ.get("KANDI_BACKEND_URL", "http://127.0.0.1:5000").rstrip("/")
DISCORD_WEB = os.environ.get("KANDI_DISCORD_WEB_URL", "http://127.0.0.1:8081").rstrip("/")

ROOT = os.path.dirname(os.path.abspath(__file__))
APP_PAGES = {"catalog", "download", "avatar", "groups", "games", "profile", "inventory", "trade", "my-money", "my-tix"}
MOCK = False
ME = {"username": "Guest", "currency": 0, "tickets": 0, "events": 0}
API_GET = {
    "/me": ME,
    "/home": {"continue": [], "popular": [], "feed": [], "blog": [], "events": []},
    "/catalog/items": {"items": [], "total": 0, "page": 1, "hasMore": False},
    "/groups": {"groups": []},
    "/transactions": {"rows": []},
    "/avatar/items": {"items": []},
    "/builders-club": {"tiers": [], "membership": None},
}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-CSRF-Token")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, code, obj=None):
        data = b"" if obj is None else json.dumps(obj).encode()
        self.send_response(code)
        if data:
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if data:
            self.wfile.write(data)

    def api(self, method):
        path = urlparse(self.path).path[4:]
        size = int(self.headers.get("Content-Length") or 0)
        try:
            body = json.loads(self.rfile.read(size) or b"{}") if size else {}
        except ValueError:
            return self.send_json(400, {"message": "Invalid JSON"})
        if not MOCK:
            return self.send_json(404, {"message": "No API here. Run with --mock-api for the local test API, or point API_BASE to your backend."})
        if method == "GET" and path in API_GET:
            return self.send_json(200, API_GET[path])
        if method == "POST" and path in ("/auth/login", "/auth/signup"):
            # API de teste: NÃO valida nada e NÃO emite token. Só devolve um usuário vazio para exercitar a interface.
            return self.send_json(200, {"user": dict(ME, username=body.get("username") or "Guest")})
        if method == "POST" and path == "/auth/logout":
            return self.send_json(204)
        if method == "POST" and path == "/feed":
            return self.send_json(201, {"ok": True})
        self.send_json(404, {"message": "Not found"})

    def redirect(self, to, code=302):
        self.send_response(code)
        self.send_header("Location", to)
        self.end_headers()

    def serve(self, file):
        self.path = "/" + file
        return super().do_GET()

    def proxy_discord(self):
        """Forward same-origin Discord OAuth/status requests to the private FastAPI service."""
        parsed = urlparse(self.path)
        target = DISCORD_WEB + parsed.path + (("?" + parsed.query) if parsed.query else "")
        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(length) if length else None
        headers = {}
        for name in ("Accept", "Content-Type", "Cookie", "User-Agent", "Accept-Language"):
            value = self.headers.get(name)
            if value:
                headers[name] = value
        request = Request(target, data=body, headers=headers, method=self.command)
        class NoRedirect(HTTPRedirectHandler):
            def redirect_request(self, req, fp, code, msg, headers, newurl):
                return None
        try:
            # Preserve OAuth Location and Set-Cookie headers for the browser.
            response = build_opener(NoRedirect).open(request, timeout=30)
        except HTTPError as error:
            response = error
        except Exception as error:
            return self.send_json(502, {"message": "Could not reach the Kandi Discord service.", "detail": str(error)})
        with response:
            payload = response.read()
            self.send_response(response.status)
            for name in ("Content-Type", "Cache-Control", "Location", "WWW-Authenticate"):
                value = response.headers.get(name)
                if value:
                    self.send_header(name, value)
            for value in (response.headers.get_all("Set-Cookie") or []):
                self.send_header("Set-Cookie", value)
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            if self.command != "HEAD" and payload:
                self.wfile.write(payload)

    def proxy_backend(self):
        """Forward same-origin /apisite requests to the real ASP.NET backend."""
        parsed = urlparse(self.path)
        target = BACKEND + parsed.path + (("?" + parsed.query) if parsed.query else "")
        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(length) if length else None
        forward_headers = {}
        for name in ("Accept", "Content-Type", "Cookie", "Authorization", "X-CSRF-Token", "User-Agent", "Accept-Language"):
            value = self.headers.get(name)
            if value:
                forward_headers[name] = value
        request = Request(target, data=body, headers=forward_headers, method=self.command)
        try:
            response = urlopen(request, timeout=45)
        except HTTPError as error:
            response = error
        except Exception as error:
            return self.send_json(502, {
                "message": "Could not reach the Kandi ASP.NET backend.",
                "backend": BACKEND,
                "detail": str(error)
            })
        with response:
            payload = response.read()
            self.send_response(response.status)
            source_headers = response.headers
            for name in ("Content-Type", "Cache-Control", "Expires", "Last-Modified", "ETag",
                         "Location", "X-CSRF-Token", "WWW-Authenticate", "Content-Disposition"):
                value = source_headers.get(name)
                if value:
                    self.send_header(name, value)
            for value in (source_headers.get_all("Set-Cookie") or []):
                self.send_header("Set-Cookie", value)
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            if self.command != "HEAD" and payload:
                self.wfile.write(payload)

    def do_GET(self):
        p = urlparse(self.path).path
        if p == "/apisite" or p.startswith("/apisite/"):
            return self.proxy_backend()
        if p == "/api/discord" or p.startswith("/api/discord/"):
            return self.proxy_discord()
        if p.startswith("/api/"):
            return self.api("GET")
        if p == "/discordverify" and MOCK:  # só com --mock-api: simula o retorno do Discord (NÃO é verificação real)
            self.send_response(302)
            self.send_header("Set-Cookie", "discord_profile=%7B%22id%22%3A%22123456%22%2C%22username%22%3A%22Discord%20User%22%7D; Path=/")
            self.send_header("Location", "/")
            self.end_headers()
            return
        q = ("?" + urlparse(self.path).query) if urlparse(self.path).query else ""
        name = p.strip("/")
        low = p.lower().rstrip("/")
        # --- caminhos limpos (mesmas regras do _redirects) ---
        if name == "" or low in ("/login", "/signup"):
            return self.serve("login.html")
        if low == "/app" or low.startswith("/app/"):
            return self.serve("app.html")
        if low == "/creator" or low.startswith("/creator/"):
            return self.serve("creator.html")
        if low == "/maintenance":
            return self.serve("maintenance.html")
        if low == "/admin" or (low.startswith("/admin/") and not os.path.isfile(os.path.join(ROOT, name))):
            if p.startswith("/Admin"):
                return self.redirect("/admin" + p[6:] + q, 301)
            return self.serve("admin/index.html")
        # --- endereços antigos -> caminho novo ---
        legacy = {"/home": "/app", "/app.html": "/app", "/login.html": "/login", "/index.html": "/login", "/creator.html": "/creator"}
        if low in legacy:
            return self.redirect(legacy[low] + q, 301)
        if name in APP_PAGES or (name and "." not in name and not os.path.exists(os.path.join(ROOT, name))):
            return self.redirect("/app/" + name + q, 302)
        return super().do_GET()

    def do_POST(self):
        p = urlparse(self.path).path
        if p == "/apisite" or p.startswith("/apisite/"):
            return self.proxy_backend()
        if p == "/api/discord" or p.startswith("/api/discord/"):
            return self.proxy_discord()
        if p.startswith("/api/"):
            return self.api("POST")
        self.send_json(404, {"message": "Not found"})

    def do_PUT(self):
        if urlparse(self.path).path.startswith("/apisite/"):
            return self.proxy_backend()
        self.send_json(404, {"message": "Not found"})

    def do_PATCH(self):
        if urlparse(self.path).path.startswith("/apisite/"):
            return self.proxy_backend()
        self.send_json(404, {"message": "Not found"})

    def do_DELETE(self):
        if urlparse(self.path).path.startswith("/apisite/"):
            return self.proxy_backend()
        self.send_json(404, {"message": "Not found"})

    def do_OPTIONS(self):
        p = urlparse(self.path).path
        if p == "/apisite" or p.startswith("/apisite/"):
            return self.proxy_backend()
        if p == "/api/discord" or p.startswith("/api/discord/"):
            return self.proxy_discord()
        self.send_json(204)


if __name__ == "__main__":
    args = sys.argv[1:]
    if "--mock-api" in args:
        args.remove("--mock-api")
        MOCK = True
    host = "127.0.0.1"
    if "--host" in args:
        i = args.index("--host")
        host = args[i + 1]
        del args[i:i + 2]
    port = int(args[0]) if args else 8000
    if MOCK:
        print("AVISO: --mock-api ligada (API de teste local, não é o PekoraSource).")
    print("Project Kandi rodando em http://%s:%d  (Ctrl+C para parar)" % ("localhost" if host == "127.0.0.1" else host, port))
    try:
        ThreadingHTTPServer((host, port), Handler).serve_forever()
    except KeyboardInterrupt:
        print("\nServidor parado.")
