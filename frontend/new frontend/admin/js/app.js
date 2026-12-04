// Boot do admin: portão de demonstração (só em modo demo) -> shell (sidebar agrupada) -> rotas em caminho limpo (/admin/players).
(function () {
  var U = window.AdminUI, C = window.ADMIN_CONFIG, P = window.AdminPages, X = window.AdminPerms, root = document.getElementById("root");
  var unlocked = function () { if (!C.DEMO) return true; try { return sessionStorage.getItem(C.GATE_KEY) === "1"; } catch (e) { return false; } };
  // Portão VISUAL de demonstração: não é segurança (a senha está neste frontend). Nenhuma página é montada antes dele. Some com demoMode:false.
  function gate() {
    root.innerHTML = '<div class="gt"><form class="gb" autocomplete="off"><img src="' + C.LOGO + '" alt="Project Kandi"><h1>Admin access</h1><p>Demo gate. Not real security: the real protection comes from the backend.</p><label>Password<input type="password" id="gp" autofocus></label><p class="ge" id="ge" role="alert" hidden>Wrong password.</p><button class="b">Enter</button><a href="' + C.SITE_URL + '">&lsaquo; Back to site</a></form></div>';
    root.querySelector("form").onsubmit = function (e) { e.preventDefault(); if (document.getElementById("gp").value === C.DEMO_GATE_PASSWORD) { try { sessionStorage.setItem(C.GATE_KEY, "1"); } catch (x) {} boot(); } else { var g = document.getElementById("ge"); g.hidden = false; document.getElementById("gp").value = ""; } };
  }
  function find(h) { var m = h.match(/^user\/(.+)$/); if (m) return { p: P.list.filter(function (x) { return x.id === "user/:id"; })[0], id: decodeURIComponent(m[1]) }; return { p: P.list.filter(function (x) { return x.id === h; })[0] }; }
  function allowed(p) { return !p.perm || X.can(p.perm); }
  function nav() {
    var out = "", last = "";
    P.list.filter(function (p) { return !p.hide; }).forEach(function (p) {
      if (p.group !== last) { out += '<h4>' + p.group + "</h4>"; last = p.group; }
      var ok = allowed(p);
      out += '<a href="/admin/' + p.id + '" data-id="' + p.id + '"' + (ok ? "" : ' class="lk" title="Your role has no access"') + ">" + U.ic(p.i, 20) + "<span>" + p.t + "</span>" + (ok ? "" : U.ic("lock", 14)) + "</a>";
    });
    return out;
  }
  function roleBox() {
    if (!C.DEMO) return "";
    return '<label class="va">Viewing as<select id="vas">' + X.roles().map(function (r) { return '<option value="' + r.id + '"' + (r.id === X.viewAs() ? " selected" : "") + ">" + U.esc(r.name) + "</option>"; }).join("") + "</select></label>";
  }
  function boot() {
    if (!unlocked()) return gate();
    root.innerHTML = '<div class="sh"><aside id="sd"><div class="lo"><img src="' + C.LOGO + '" alt=""><b>Kandi Admin</b></div><nav id="nv">' + nav() + '</nav><button class="b g lg" id="lo">' + U.ic("out", 18) + ' Log out</button></aside><div id="ovl"></div><div class="mn"><header><button class="ib" id="mb" aria-label="Menu">' + U.ic("menu", 24) + '</button>' + (C.DEMO ? '<span class="dmb">DEMO MODE · everything is simulated</span>' : "") + '<span class="sp"></span>' + roleBox() + '<a href="' + C.SITE_URL + '">Back to site</a></header><main id="pgm"></main></div></div>';
    var sd = U.$("#sd");
    U.$("#mb").onclick = function () { sd.classList.add("open"); }; U.$("#ovl").onclick = function () { sd.classList.remove("open"); };
    U.$("#lo").onclick = function () { try { sessionStorage.removeItem(C.GATE_KEY); } catch (e) {} if (C.DEMO) { window.KandiRouter.go("dashboard", { replace: true }); gate(); } else location.href = C.SITE_URL; };
    var vas = U.$("#vas"); if (vas) vas.onchange = function () { X.setViewAs(vas.value); U.$("#nv").innerHTML = nav(); route(); U.toast("Now viewing the admin as: " + X.current().name, "ok"); };
    function route() {
      var h = window.KandiRouter.current() || "dashboard", f = find(h), m = U.$("#pgm"); sd.classList.remove("open"); U.$$(".ov").forEach(function (o) { o.remove(); });
      U.$$("#sd nav a").forEach(function (a) { a.classList.toggle("on", a.dataset.id === (f.p && f.p.id === "user/:id" ? "players" : h)); });
      if (!f.p) { m.innerHTML = '<div class="st"><h1>404</h1><p>Admin page not found.</p><a class="b" href="/admin/dashboard">Dashboard</a></div>'; return; }
      document.title = f.p.t + " - Kandi Admin"; window.scrollTo(0, 0);
      if (!allowed(f.p)) { m.innerHTML = '<div class="st">' + U.ic("lock", 34) + '<h2>No access</h2><p>Your role (<b>' + U.esc(X.current().name) + '</b>) does not include: ' + U.esc(X.LABEL[f.p.perm] || f.p.perm) + '.</p><p>The owner can change this in <a href="/admin/roles">Roles</a>.</p></div>'; return; }
      P.render(m, f.p, f.id);
    }
    window.addEventListener("kandi:route", function () { if (unlocked()) route(); }); route();
  }
  window.AdminApp = { refreshNav: function () { var n = U.$("#nv"); if (n) n.innerHTML = nav(); var v = U.$("#vas"); if (v) { v.innerHTML = X.roles().map(function (r) { return '<option value="' + r.id + '"' + (r.id === X.viewAs() ? " selected" : "") + ">" + U.esc(r.name) + "</option>"; }).join(""); } } };
  boot();
})();
