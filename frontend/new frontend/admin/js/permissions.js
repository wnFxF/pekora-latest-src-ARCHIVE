// Cargos (roles) e permissões do admin.
// ATENÇÃO: isto só controla a INTERFACE. Quem manda é o servidor: cada operação (op) precisa ser validada no backend contra o cargo real
// do usuário logado (ver BACKEND_HANDOFF.md, seção "Cargos e permissões"). Em modo demo os cargos ficam no localStorage deste navegador.
window.AdminPerms = (function () {
  var C = window.ADMIN_CONFIG, KR = "kandi_admin_demo_roles", KS = "kandi_admin_demo_staff", KV = "kandi_admin_view_as";
  // Catálogo: o dono do site marca estas caixas em cada cargo.
  var CATALOG = [
    { g: "Users", items: [["users.view", "View players, usernames and inventories"], ["users.edit", "Edit user info, revert usernames, remove items"], ["users.ban", "Ban and unban users"], ["messages.send", "Send admin messages"]] },
    { g: "Economy", items: [["economy.give", "Give or adjust Robux / Tix"], ["economy.reset", "Eco reset (limiteds, Robux, Tix)"], ["promocodes.manage", "Create and revoke promocodes"], ["transactions.view", "View transactions"]] },
    { g: "Assets", items: [["assets.approve", "Approve and reject assets"], ["assets.create", "Create assets (link, model file, face PNG)"], ["assets.copyUgc", "Copy Roblox UGC by URL"], ["assets.publishLimited", "Publish limiteds (Limited / Limited U)"], ["hub.review", "Asset Hub review"]] },
    { g: "Moderation", items: [["reports.handle", "Handle reports"], ["forums.moderate", "Moderate forums"], ["groups.moderate", "Moderate groups"]] },
    { g: "Site", items: [["site.alerts", "Site banner and alerts"], ["site.maintenance", "Technical Issues Screen"], ["flags.manage", "Feature flags"], ["logs.view", "View logs"]] },
    { g: "Admin", items: [["roles.edit", "Create and edit roles and permissions"], ["roles.assign", "Assign roles to staff"]] }
  ];
  var ALL = []; CATALOG.forEach(function (c) { c.items.forEach(function (i) { ALL.push(i[0]); }); });
  var LABEL = {}; CATALOG.forEach(function (c) { c.items.forEach(function (i) { LABEL[i[0]] = i[1]; }); });
  // Regra fixa: estes cargos nunca recebem estas permissões (o servidor TEM que impor o mesmo).
  var NEVER_FOR_MEMBER = ALL.slice();
  function minus(a, b) { return a.filter(function (x) { return b.indexOf(x) < 0; }); }
  var DEFAULTS = [
    { id: "owner", name: "Owner", color: "#d6338a", rank: 100, system: true, lock: "all", desc: "Site owner. Always has every permission and is the only one who edits roles by default.", perms: ALL.slice() },
    { id: "admin", name: "Admin", color: "#8a3ffc", rank: 90, system: false, desc: "Runs the site. Cannot edit roles.", perms: minus(ALL, ["roles.edit", "roles.assign"]) },
    { id: "moderator", name: "Moderator", color: "#1c8ef3", rank: 60, system: false, desc: "Moderates users, reports, forums and groups.", perms: ["users.view", "users.ban", "messages.send", "reports.handle", "forums.moderate", "groups.moderate", "hub.review", "logs.view"] },
    { id: "asset-mod", name: "Asset Mod", color: "#12a150", rank: 50, system: false, desc: "Handles assets. Cannot touch the economy (Robux, Tix, eco reset, promocodes).", perms: ["users.view", "assets.approve", "assets.create", "assets.copyUgc", "hub.review", "logs.view"] },
    { id: "member", name: "Member", color: "#7d7385", rank: 0, system: true, lock: "none", desc: "Regular member. Never publishes limiteds or uses staff tools.", perms: [] }
  ];
  var DEFAULT_STAFF = [["demo_owner", "owner"], ["demo_admin", "admin"], ["demo_mod", "moderator"], ["demo_assetmod", "asset-mod"], ["demo_member", "member"]].map(function (r, i) { return { id: i + 1, member: r[0], role: r[1] }; });

  function load(k) { try { var v = JSON.parse(localStorage.getItem(k)); return v || null; } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  // TODO(backend): roles()/staff() vêm de GET dos cargos do servidor; saveRole/deleteRole/assign viram POST/PATCH/DELETE.
  function roles() { return clone(load(KR) || DEFAULTS).sort(function (a, b) { return b.rank - a.rank; }); }
  function staff() { return clone(load(KS) || DEFAULT_STAFF); }
  function role(id) { return roles().filter(function (r) { return r.id === id; })[0]; }
  function saveRole(r) {
    var l = roles(), i = l.map(function (x) { return x.id; }).indexOf(r.id);
    if (r.lock === "none") r.perms = []; if (r.lock === "all") r.perms = ALL.slice();
    if (i < 0) l.push(r); else l[i] = r; return save(KR, l);
  }
  function deleteRole(id) { var l = roles().filter(function (r) { return r.id !== id; }); var s = staff().map(function (m) { if (m.role === id) m.role = "member"; return m; }); save(KS, s); return save(KR, l); }
  function setStaffRole(member, id) { var s = staff(); s.forEach(function (m) { if (m.member === member) m.role = id; }); return save(KS, s); }
  function addStaff(member, id) { var s = staff(); if (s.some(function (m) { return m.member === member; })) { return setStaffRole(member, id); } s.push({ id: s.length + 1, member: member, role: id }); return save(KS, s); }
  function reset() { try { localStorage.removeItem(KR); localStorage.removeItem(KS); } catch (e) {} }

  // "Ver como": só em demo, para testar o que cada cargo enxerga. Com backend, o cargo vem da sessão.
  function viewAs() { try { return sessionStorage.getItem(KV) || "owner"; } catch (e) { return "owner"; } }
  function setViewAs(id) { try { sessionStorage.setItem(KV, id); } catch (e) {} }
  function current() { return role(viewAs()) || role("member"); }
  function can(p) { var r = current(); return !!r && (r.lock === "all" || r.perms.indexOf(p) > -1); }
  // operação -> permissão necessária
  function permForOp(op) {
    op = String(op || "");
    var M = { "user.ban": "users.ban", "user.unban": "users.ban", "bans.create": "users.ban", "bans.lift": "users.ban", "user.edit": "users.edit", "usernames.revert": "users.edit", "inventory.remove": "users.edit",
      "user.balance": "economy.give", "economy.give": "economy.give", "economy.reset": "economy.reset", "assets.approve": "assets.approve", "assets.reject": "assets.approve",
      "assets.publishLink": "assets.create", "assets.uploadFile": "assets.create", "assets.publishFacePng": "assets.create", "techIssues.set": "site.maintenance", "banner.set": "site.alerts",
      "feature-flags.set": "flags.manage", "groups.lock": "groups.moderate", "messages.submit": "messages.send", "roles.assign": "roles.assign" };
    if (M[op]) return M[op];
    if (/^ugc\./.test(op)) return "assets.copyUgc"; if (/^hub\./.test(op)) return "hub.review"; if (/^promocodes\./.test(op)) return "promocodes.manage";
    if (/^reports\./.test(op)) return "reports.handle"; if (/^forums\./.test(op)) return "forums.moderate"; if (/^alerts\./.test(op)) return "site.alerts";
    if (/^roles\./.test(op)) return "roles.edit"; return null;
  }
  function canOp(op) { var p = permForOp(op); return !p || can(p); }
  return { CATALOG: CATALOG, ALL: ALL, LABEL: LABEL, roles: roles, role: role, staff: staff, saveRole: saveRole, deleteRole: deleteRole, setStaffRole: setStaffRole, addStaff: addStaff, reset: reset,
    viewAs: viewAs, setViewAs: setViewAs, current: current, can: can, permForOp: permForOp, canOp: canOp, neverForMember: NEVER_FOR_MEMBER };
})();
