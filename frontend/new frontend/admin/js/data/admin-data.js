// CAMADA DE DADOS DO ADMIN - único ponto de acesso a dados administrativos.
// Em modo demo (frontstate.js -> demoMode:true) devolve SOMENTE os dados fictícios de demo-data.js e SIMULA as ações.
// TODO(backend): com demoMode:false troque o corpo de list/get/stats/perform por chamadas reais. NÃO invente rotas: confirme cada endpoint antes de ligar.
// Contrato de cada operação (op): ver BACKEND_HANDOFF.md, seção "Admin".
window.AdminData = (function () {
  var C = window.ADMIN_CONFIG, D = window.ADMIN_DEMO, wait = function (v) { return new Promise(function (r) { setTimeout(function () { r(v); }, 300); }); };
  function nb(op) { var e = new Error("Not connected to the backend yet. Nothing was executed."); e.notConnected = true; e.op = op; return e; }
  return {
    isDemo: C.DEMO,
    list: function (src, o) {
      if (!C.DEMO) return Promise.reject(nb("list:" + src));   // TODO(backend): listar com busca/filtro/paginação no servidor
      o = o || {}; var rows = (D.data[src] || []).slice(), q = (o.q || "").toLowerCase();
      if (q) rows = rows.filter(function (r) { return JSON.stringify(r).toLowerCase().indexOf(q) > -1; });
      Object.keys(o.filters || {}).forEach(function (k) { var v = o.filters[k]; if (v && v !== "All") rows = rows.filter(function (r) { return String(r[k]) === v; }); });
      var size = o.size || 6, page = o.page || 1;
      return wait({ rows: rows.slice((page - 1) * size, page * size), total: rows.length, page: page, size: size, demo: true });
    },
    get: function (src, id) { if (!C.DEMO) return Promise.reject(nb("get:" + src)); var r = (D.data[src] || []).filter(function (x) { return String(x.id) === String(id); })[0]; return wait(r ? { row: r, demo: true } : null); },
    stats: function () { if (!C.DEMO) return Promise.reject(nb("stats")); return wait({ stats: D.stats, signups: D.signups, activity: D.activity, recent: D.recent, demo: true }); },
    // Technical Issues Screen. Demo: a flag fica só neste navegador (localStorage), lida pelo site em js/maintenance.js.
    // TODO(backend): salvar/ler o estado no servidor (endpoint público leve; ver frontstate.maintenanceEndpoint).
    techIssues: {
      key: "kandi_tech_issues_demo",
      get: function () { try { return localStorage.getItem("kandi_tech_issues_demo") === "1"; } catch (e) { return false; } },
      set: function (v) { try { localStorage.setItem("kandi_tech_issues_demo", v ? "1" : "0"); return true; } catch (e) { return false; } }
    },
    // Executa uma operação. Demo: simulada (nada é salvo). Real: ainda não conectada (rejeita com notConnected).
    // O servidor TEM que checar a permissão da op contra o cargo real do usuário (AdminPerms.permForOp mostra o mapa esperado).
    perform: function (op, payload) {
      if (window.AdminPerms && !window.AdminPerms.canOp(op)) { var pe = new Error("Your role (" + window.AdminPerms.current().name + ") does not have permission for this: " + (window.AdminPerms.LABEL[window.AdminPerms.permForOp(op)] || op) + "."); pe.denied = true; return Promise.reject(pe); }
      if (C.DEMO) return wait({ ok: true, simulated: true, op: op, payload: payload, message: "Demo mode: simulated. Nothing was saved." });
      return Promise.reject(nb(op));
    }
  };
})();
