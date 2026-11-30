// Project Kandi - roteador de caminhos limpos (usado pelo site, pelo Creator Hub e pelo admin).
//   /app            = Home            (antes: app.html#home)
//   /app/catalog    = Catalog         (antes: app.html#catalog)
//   /app/game/12    = página do jogo  (antes: app.html#game/12)
//   /creator/ads    = Creator Hub     (antes: creator.html#ads)
//   /admin/players  = Admin           (antes: Admin/index.html#players)
// O código das páginas continua falando em "rotas" (catalog, game/12...). Este arquivo só converte rota <-> URL.
// O servidor (server.py / _redirects) precisa devolver o mesmo HTML para /app/*, /creator/* e /admin/*.
// Links antigos (/app.html#catalog, /app#catalog) são convertidos sozinhos para o caminho limpo.
(function () {
  "use strict";
  var BASE = (document.body && document.body.getAttribute("data-base")) || "/app";
  var HOME = (document.body && document.body.getAttribute("data-home")) || "home";   // rota usada quando a URL é só a base

  function clean(r) { return String(r == null ? "" : r).replace(/^#?\/?/, "").replace(/\/+$/, ""); }
  // rota -> URL (ex.: "catalog/item/5" -> "/app/catalog/item/5"; a rota inicial vira só "/app")
  function href(route) {
    var r = clean(route), q = "", i = r.indexOf("?");
    if (i >= 0) { q = r.slice(i); r = r.slice(0, i); }
    return (r === "" || r === HOME ? BASE : BASE + "/" + r) + q;
  }
  // URL atual -> rota (sem query). "" quando estamos na rota inicial.
  function current() {
    var p = location.pathname.replace(/\/+$/, "");
    var legacy = p === BASE + ".html" || p.toLowerCase() === BASE.toLowerCase() + "/index.html";
    if (p === BASE || legacy) return clean(location.hash).split("?")[0] === HOME ? "" : clean(location.hash).split("?")[0];
    if (p.indexOf(BASE + "/") === 0) { try { return decodeURIComponent(p.slice(BASE.length + 1)); } catch (e) { return p.slice(BASE.length + 1); } }
    return clean(location.hash).split("?")[0];
  }
  function fire() { window.dispatchEvent(new Event("kandi:route")); }
  function go(route, opt) {
    var u = href(route), here = location.pathname + location.search;
    if (u === here) { fire(); return; }
    try { history[opt && opt.replace ? "replaceState" : "pushState"](null, "", u); } catch (e) { location.href = u; return; }
    fire();
  }
  // Converte URLs antigas (hash) para o caminho limpo, sem recarregar a página.
  function normalize() {
    var p = location.pathname.replace(/\/+$/, ""), h = clean(location.hash);
    var legacyFile = p === BASE + ".html" || p.toLowerCase() === BASE.toLowerCase() + "/index.html";
    if (p === BASE + "/" + HOME) { try { history.replaceState(null, "", BASE + location.search); } catch (e) {} return; }   // /app/home -> /app
    if (legacyFile || (h && (p === BASE || p.indexOf(BASE + "/") === 0))) {
      var r = h || current();
      try { history.replaceState(null, "", href(r)); } catch (e) {}
    }
  }
  normalize();

  // Cliques em links "#rota" ou "/app/rota" viram navegação interna (sem recarregar).
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]"); if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    var h = a.getAttribute("href") || "";
    if (/^#.+/.test(h)) { e.preventDefault(); go(h.slice(1)); return; }
    if (h === BASE || h.indexOf(BASE + "/") === 0) { e.preventDefault(); go(h.slice(BASE.length)); }
  }, false);
  window.addEventListener("popstate", fire);
  window.addEventListener("hashchange", function () { if (clean(location.hash)) { normalize(); fire(); } });

  window.KandiRouter = { base: BASE, href: href, current: current, go: go, home: HOME };
})();
