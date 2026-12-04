// ============================================================================
//  Project Kandi - FRONTSTATE  (o estado do frontend; é o ÚNICO arquivo que você muda para ligar/desligar o demo)
// ============================================================================
//  demoMode: true    -> MODO DEMO. O app roda sozinho, SEM backend e SEM conexão de apps:
//                       - nenhuma chamada de rede é feita
//                       - a Home/Catalog/etc. aparecem vazias (nada de conteúdo falso)
//                       - o login/cadastro entra direto no site com o usuário "Guest"
//                       - ações que gravam algo ficam desativadas e dizem isso na tela
//                       - o painel /admin usa dados fictícios isolados (admin/js/data/demo-data.js)
//                       - aparece a faixa "DEMO MODE"
//  demoMode: false   -> MODO REAL. Tudo passa pelo backend (veja apiBase / js/config.js e BACKEND_HANDOFF.md).
//
//  Carregado por: login.html, app.html, creator.html, maintenance.html e admin/index.html (sempre antes do config).
// ============================================================================
window.KANDI_FRONTSTATE = {
  demoMode: false,

  // Só vale com demoMode:false. Ex.: "https://api.seudominio.com" (ou "/apisite" se o backend responde no mesmo domínio).
  apiBase: "/apisite",

  // Só vale com demoMode:false: o servidor decide o estado da tela de manutenção (endpoint público leve).
  // Em demo, o painel admin liga/desliga a tela só neste navegador (localStorage).
  maintenanceEndpoint: ""
};
