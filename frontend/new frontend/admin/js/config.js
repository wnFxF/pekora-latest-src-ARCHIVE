// Project Kandi Admin - configuração. O modo demo vem de /frontstate.js (window.KANDI_FRONTSTATE.demoMode).
(function () {
  var demo = !(window.KANDI_FRONTSTATE && window.KANDI_FRONTSTATE.demoMode === false);
  window.ADMIN_CONFIG = {
    DEMO: demo,   // true = dados fictícios isolados e ações SIMULADAS (nada é salvo no servidor). false = chama o backend (AdminData.perform).
    // Senha da tela de demonstração. NÃO é autenticação: está visível no navegador e não protege nada. Só existe em modo demo.
    // TODO(backend): com demoMode:false o portão some e vale a sessão/permissões reais do servidor.
    DEMO_GATE_PASSWORD: "KANDYNESSSSSS3",
    GATE_KEY: "kandi_admin_demo_gate",   // sessionStorage; só lembra que a tela de demo foi passada
    PAGE_SIZE: 6,
    LOGO: "/assets/k.png",
    SITE_URL: "/app"
  };
})();
