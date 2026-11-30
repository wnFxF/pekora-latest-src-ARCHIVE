// Páginas novas do admin: "Roles & Permissions" (o owner marca o que cada cargo pode fazer) e "Copy Roblox UGC" (colar link, o backend copia e publica).
// SÓ INTERFACE: cada ação passa por AdminData.perform(op, payload). Em demo é simulada. O servidor TEM que validar tudo (cargo, permissão, regras fixas).
(function () {
  var U = window.AdminUI, D = window.AdminData, X = window.AdminPerms, P = window.AdminPages, K = P.kinds, head = P.head, C = window.ADMIN_CONFIG;
  var e = U.esc;

  // ================= ROLES & PERMISSIONS =================
  var rs = { tab: "roles", sel: null };
  K.roles = function (el, p) {
    var can = X.can("roles.edit"), cur = X.current();
    var roles = X.roles(); if (!rs.sel || !roles.some(function (r) { return r.id === rs.sel; })) rs.sel = roles[0].id;
    var staff = X.staff(), count = function (id) { return staff.filter(function (m) { return m.role === id; }).length; };
    var r = roles.filter(function (x) { return x.id === rs.sel; })[0];
    function chips(role) {
      var has = function (re) { return role.lock === "all" || role.perms.some(function (q) { return re.test(q); }); };
      return [["Economy", has(/^economy\.|^promocodes\./)], ["Assets", has(/^assets\./)], ["Limiteds", role.lock === "all" || role.perms.indexOf("assets.publishLimited") > -1], ["Moderation", has(/^users\.ban|^reports\.|^forums\.|^groups\./)]].map(function (c) { return '<span class="chp ' + (c[1] ? "y" : "n") + '">' + (c[1] ? "✓ " : "✕ ") + c[0] + "</span>"; }).join("");
    }
    function tabs() { return '<div class="tabs" id="rtb"><a data-t="roles"' + (rs.tab === "roles" ? ' class="on"' : "") + '>Roles</a><a data-t="staff"' + (rs.tab === "staff" ? ' class="on"' : "") + ">Staff</a></div>"; }
    var note = '<p class="dm">' + (C.DEMO ? "Demo: roles are kept only in this browser. " : "") + "Viewing as <b>" + e(cur.name) + "</b>" + (can ? "." : " (read only: only roles with “Create and edit roles” can change permissions; by default that is the Owner).") + "</p>";
    if (rs.tab === "staff") { el.innerHTML = head(p) + note + tabs() + staffHtml(); wireTabs(); wireStaff(); return; }

    var list = '<div class="rl2">' + roles.map(function (x) { return '<button class="rb' + (x.id === rs.sel ? " on" : "") + '" data-r="' + x.id + '"><i style="background:' + e(x.color) + '"></i><span><b>' + e(x.name) + "</b><small>" + count(x.id) + " member(s) · rank " + x.rank + "</small></span></button>"; }).join("") + (can ? '<button class="b g s" id="nr">+ New role</button>' : "") + "</div>";
    var lockAll = r.lock === "all", lockNone = r.lock === "none", dis = !can || lockAll || lockNone;
    var editor = '<section class="pn rd"><div class="rh"><i style="background:' + e(r.color) + '"></i><h3>' + e(r.name) + "</h3>" + (r.system ? '<span class="bg mut">System role</span>' : "") + '</div><div class="chs" id="chs">' + chips(r) + "</div><p class=\"dm\">" + e(r.desc || "") + "</p>" +
      '<div class="fm2"><label>Name<input id="rn" value="' + e(r.name) + '"' + (r.system || !can ? " disabled" : "") + ' maxlength="24"></label><label>Color<input id="rc" type="color" value="' + e(r.color) + '"' + (can ? "" : " disabled") + '></label><label>Rank (higher = more senior)<input id="rr" type="number" min="0" max="99" value="' + r.rank + '"' + (r.system || !can ? " disabled" : "") + "></label></div>" +
      (lockAll ? '<p class="dm">The Owner always has every permission. This cannot be changed.</p>' : lockNone ? '<p class="dm">Members can never publish limiteds or use staff tools. This cannot be changed.</p>' : "") +
      X.CATALOG.map(function (g) {
        return '<div class="pg2"><div class="gh"><b>' + g.g + "</b>" + (dis ? "" : '<a data-all="' + g.g + '">all</a><a data-none="' + g.g + '">none</a>') + '</div><div class="pm2">' + g.items.map(function (i) {
          var on = lockAll || r.perms.indexOf(i[0]) > -1; return '<label class="pr' + (on ? " on" : "") + '"><input type="checkbox" data-g="' + g.g + '" value="' + i[0] + '"' + (on ? " checked" : "") + (dis ? " disabled" : "") + "><span>" + e(i[1]) + (i[0] === "assets.publishLimited" ? "<em>members never get this</em>" : "") + "</span></label>"; }).join("") + "</div></div>"; }).join("") +
      (can && !lockAll && !lockNone ? '<div class="ra2"><button class="b" id="sv">Save permissions</button>' + (r.system ? "" : '<button class="b g d2" id="dl">Delete role</button>') + "</div>" : "") + "</section>";
    el.innerHTML = head(p) + note + tabs() + '<div class="rw2">' + list + editor + "</div>"; wireTabs();

    el.querySelectorAll("[data-r]").forEach(function (b) { b.onclick = function () { rs.sel = b.dataset.r; K.roles(el, p); }; });
    el.querySelectorAll(".pr input").forEach(function (i) { i.onchange = function () { i.parentNode.classList.toggle("on", i.checked); }; });
    el.querySelectorAll("[data-all],[data-none]").forEach(function (a) { a.onclick = function () { var g = a.dataset.all || a.dataset.none; el.querySelectorAll('input[data-g="' + g + '"]').forEach(function (i) { i.checked = !!a.dataset.all; i.parentNode.classList.toggle("on", i.checked); }); }; });
    var sv = el.querySelector("#sv");
    if (sv) sv.onclick = function () {
      var perms = [].map.call(el.querySelectorAll(".pr input:checked"), function (i) { return i.value; });
      var nr = { id: r.id, name: r.system ? r.name : (el.querySelector("#rn").value.trim() || r.name), color: el.querySelector("#rc").value, rank: r.system ? r.rank : (+el.querySelector("#rr").value || 0), system: r.system, lock: r.lock, desc: r.desc, perms: perms };
      var gone = r.perms.filter(function (q) { return perms.indexOf(q) < 0; }).length, add = perms.filter(function (q) { return r.perms.indexOf(q) < 0; }).length;
      U.modal({ title: "Save permissions for " + nr.name, text: add + " permission(s) added, " + gone + " removed. Everyone with this role is affected right away.", op: "roles.setPermissions", ok: "Save", after: function () { X.saveRole(nr); window.AdminApp.refreshNav(); K.roles(el, p); } });
    };
    var dl = el.querySelector("#dl");
    if (dl) dl.onclick = function () { U.modal({ title: "Delete role " + r.name + "?", text: "Members with this role become Members (no staff access).", op: "roles.delete", danger: true, ok: "Delete", after: function () { X.deleteRole(r.id); rs.sel = null; window.AdminApp.refreshNav(); K.roles(el, p); } }); };
    var nrb = el.querySelector("#nr");
    if (nrb) nrb.onclick = function () {
      U.modal({ title: "New role", op: "roles.create", fields: [["name", "Role name"], ["desc", "What is this role for?", "textarea"]], ok: "Create", after: function (res, body) {
        var name = (body.name || "").trim(); if (!name) { U.toast("Give the role a name.", "warn"); return; }
        var id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "role-" + Date.now(); if (X.role(id)) id += "-" + Date.now() % 1000;
        X.saveRole({ id: id, name: name.slice(0, 24), color: "#d6338a", rank: 10, system: false, desc: body.desc || "", perms: [] }); rs.sel = id; window.AdminApp.refreshNav(); K.roles(el, p); } });
    };
  };
  function staffHtml() {
    var roles = X.roles(), can = X.can("roles.assign");
    return '<section class="pn"><h3>Staff members</h3>' + (can ? "" : '<p class="dm lkn">' + U.ic("lock", 14) + " Your role cannot assign roles.</p>") + '<div class="tw"><table><thead><tr><th>Member</th><th>Role</th></tr></thead><tbody>' + X.staff().map(function (m) {
      return '<tr><td data-l="Member">' + e(m.member) + '</td><td data-l="Role"><select data-m="' + e(m.member) + '"' + (can ? "" : " disabled") + ">" + roles.map(function (r) { return '<option value="' + r.id + '"' + (r.id === m.role ? " selected" : "") + ">" + e(r.name) + "</option>"; }).join("") + "</select></td></tr>"; }).join("") + "</tbody></table></div>" +
      (can ? '<form class="fm" id="as" style="margin-top:12px"><h3>Give a role to someone</h3><label>Username<input name="u" maxlength="20"></label><label>Role<select name="r">' + roles.map(function (r) { return '<option value="' + r.id + '">' + e(r.name) + "</option>"; }).join("") + '</select></label><button class="b">Assign role</button></form>' : "") + "</section>";
  }
  function wireTabs() { var host = document.getElementById("pgm"); U.$$("#rtb a", host).forEach(function (a) { a.onclick = function () { rs.tab = a.dataset.t; K.roles(host, P.list.filter(function (x) { return x.id === "roles"; })[0]); }; }); }
  function wireStaff() {
    var host = document.getElementById("pgm"), p = P.list.filter(function (x) { return x.id === "roles"; })[0];
    U.$$("select[data-m]", host).forEach(function (s) { var prev = s.value; s.onchange = function () { var m = s.dataset.m, v = s.value; U.modal({ title: "Change role of " + m, text: "New role: " + (X.role(v) || {}).name + ".", op: "roles.assign", ok: "Change", after: function () { X.setStaffRole(m, v); K.roles(host, p); } }); s.value = prev; }; });
    var f = U.$("#as", host); if (f) f.onsubmit = function (ev) { ev.preventDefault(); var u = f.u.value.trim(), r = f.r.value; if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) { U.toast("Enter a valid username.", "warn"); return; } U.modal({ title: "Give " + (X.role(r) || {}).name + " to " + u, op: "roles.assign", ok: "Assign", after: function () { X.addStaff(u, r); K.roles(host, p); } }); };
  }

  // ================= COPY ROBLOX UGC =================
  var TYPES = ["Auto-detect", "Hat", "Hair Accessory", "Face Accessory", "Neck Accessory", "Shoulder Accessory", "Front Accessory", "Back Accessory", "Waist Accessory", "T-Shirt", "Shirt", "Pants", "Classic Face", "Gear", "Package", "Head", "Animation", "Emote", "Decal", "Image", "Audio", "Mesh", "Model", "Plugin"];
  var jobs = [], MAX = 20;
  // Lê o ID do link do Roblox (só interpretação do texto; quem baixa e publica é o BACKEND com o rccservice2020).
  function parse(line) {
    line = String(line || "").trim(); if (!line) return null;
    if (/^\d{3,15}$/.test(line)) return { id: line, kind: "asset", src: line };
    var m = line.match(/^(?:https?:\/\/)?(?:www\.|create\.)?roblox\.com\/(catalog|library|bundles|store\/asset|marketplace\/asset|asset\/?)(?:\/|\?id=)(\d{3,15})/i);
    if (!m) { var q = line.match(/^(?:https?:\/\/)?(?:www\.)?roblox\.com\/asset\/?\?(?:[^#]*&)?id=(\d{3,15})/i); if (q) return { id: q[1], kind: "asset", src: line }; return null; }
    return { id: m[2], kind: /bundles/i.test(m[1]) ? "bundle" : "asset", src: line };
  }
  K.ugc = function (el, p) {
    var okL = X.can("assets.publishLimited"), sales = okL ? ["Offsale", "Onsale", "Limited", "Limited U"] : ["Offsale", "Onsale"];
    el.innerHTML = head(p) + '<p class="dm">' + (C.DEMO ? "Demo: nothing is copied. " : "") + 'The <b>backend</b> downloads the UGC from Roblox with <b>rccservice2020</b> and publishes it here. The browser only sends the links and your options.</p>' +
      '<form class="pn fm2c" id="uf"><h3>1. Roblox links</h3><label>One link (or asset ID) per line, up to ' + MAX + '<textarea name="links" rows="5" placeholder="https://www.roblox.com/catalog/123456789/Item-name"></textarea></label><div id="chk"></div>' +
      '<h3>2. Options</h3><div class="og"><label>Type<select name="type">' + TYPES.map(function (t) { return "<option>" + t + "</option>"; }).join("") + '</select></label><label>Sale status<select name="sale">' + sales.map(function (t) { return "<option>" + t + "</option>"; }).join("") + '</select></label><label>Price (Robux)<input name="price" type="number" min="0" value="0"></label><label>Stock (limiteds only)<input name="stock" type="number" min="0" value="0"></label></div>' +
      (okL ? "" : '<p class="dm lkn">' + U.ic("lock", 14) + " Limited / Limited U need the “Publish limiteds” permission, which your role does not have.</p>") +
      '<label class="ck2"><input type="checkbox" name="keepName" checked> Keep the original name</label><label class="ck2"><input type="checkbox" name="thumb" checked> Copy the thumbnail too</label><label class="ck2"><input type="checkbox" name="credit" checked> Mention the original creator in the description</label>' +
      '<div class="ra2"><button type="button" class="b g" id="ck">Check links</button><button class="b" id="go">Copy &amp; publish</button></div></form><section class="pn"><h3>Jobs</h3><div id="jb"></div></section>';
    var f = U.$("#uf", el), chk = U.$("#chk", el);
    function read() {
      var seen = {}, ok = [], bad = []; f.links.value.split(/\n+/).forEach(function (l) { l = l.trim(); if (!l) return; var r = parse(l); if (!r) bad.push(l); else if (!seen[r.id]) { seen[r.id] = 1; ok.push(r); } });
      return { ok: ok, bad: bad };
    }
    function show() {
      var r = read(); if (!r.ok.length && !r.bad.length) { chk.innerHTML = ""; return r; }
      chk.innerHTML = '<div class="tw"><table><thead><tr><th>Roblox ID</th><th>Kind</th><th>Link</th></tr></thead><tbody>' + r.ok.map(function (x) { return '<tr><td data-l="Roblox ID">' + x.id + '</td><td data-l="Kind">' + x.kind + '</td><td data-l="Link"><span class="bg ok">OK</span></td></tr>'; }).join("") + r.bad.map(function (x) { return '<tr><td data-l="Roblox ID">—</td><td data-l="Kind">—</td><td data-l="Link"><span class="bg bad">Not a Roblox asset link</span> <small>' + e(x.slice(0, 60)) + "</small></td></tr>"; }).join("") + "</tbody></table></div>" + (r.ok.length > MAX ? '<p class="dm">Only the first ' + MAX + " links are sent per batch.</p>" : "");
      return r;
    }
    f.links.oninput = function () { clearTimeout(show.t); show.t = setTimeout(show, 250); };
    U.$("#ck", el).onclick = function () { var r = show(); if (!r.ok.length) U.toast("Paste at least one valid Roblox link.", "warn"); else D.perform("ugc.preview", { ids: r.ok.map(function (x) { return x.id; }) }).then(function (res) { U.toast(res && res.simulated ? "Demo: links look valid (no preview in demo)." : "Checked.", "ok"); }).catch(function (x) { U.toast(x.message, "warn"); }); };
    f.onsubmit = function (ev) {
      ev.preventDefault(); var r = show(); if (!r.ok.length) { U.toast("Paste at least one valid Roblox link.", "warn"); return; }
      var items = r.ok.slice(0, MAX), body = { items: items.map(function (x) { return { id: x.id, kind: x.kind }; }), type: f.type.value, sale: f.sale.value, price: +f.price.value || 0, stock: +f.stock.value || 0, keepName: f.keepName.checked, copyThumbnail: f.thumb.checked, creditCreator: f.credit.checked };
      if (/^Limited/.test(body.sale) && !okL) { U.toast("Your role cannot publish limiteds.", "warn"); return; }
      U.modal({ title: "Copy " + items.length + " asset(s) from Roblox?", text: "They will be copied by the backend (rccservice2020) and published with sale status “" + body.sale + "”.", op: "ugc.copyPublish", ok: "Copy & publish", after: function (res) { queue(items, body, res); } });
    };
    function queue(items, body, res) {
      var simulated = !!(res && res.simulated);
      items.forEach(function (x, i) { var j = { id: x.id, kind: x.kind, type: body.type, status: "Queued", note: simulated ? "Demo (simulated)" : "", n: jobs.length }; jobs.unshift(j); draw();
        if (simulated) { setTimeout(function () { j.status = "Copying"; draw(); }, 700 + i * 350); setTimeout(function () { j.status = "Published"; j.note = "Demo: not really published"; draw(); }, 1800 + i * 500); } });
      f.links.value = ""; chk.innerHTML = "";
    }
    function draw() {
      var jb = U.$("#jb", el); if (!jb) return;
      if (!jobs.length) { U.states(jb, "empty", "No copy jobs yet. Paste links above."); return; }
      jb.innerHTML = '<div class="tw"><table><thead><tr><th>Roblox ID</th><th>Type</th><th>Status</th><th>Result</th></tr></thead><tbody>' + jobs.map(function (j) { var cls = j.status === "Published" ? "ok" : j.status === "Failed" ? "bad" : "wait"; return '<tr><td data-l="Roblox ID">' + e(j.id) + '</td><td data-l="Type">' + e(j.type) + '</td><td data-l="Status"><span class="bg ' + cls + '">' + j.status + '</span></td><td data-l="Result">' + e(j.note || "") + "</td></tr>"; }).join("") + "</tbody></table></div>";
    }
    // TODO(backend): carregar a fila real (GET dos jobs do rccservice2020: status Queued/Copying/Published/Failed e o ID do asset criado) e atualizar por polling.
    draw();
  };
})();
