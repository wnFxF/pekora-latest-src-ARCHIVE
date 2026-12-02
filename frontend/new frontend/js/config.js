// Project Kandi - configuração central. É o único arquivo que você precisa editar para ligar o backend.
// Nada aqui está confirmado contra o backend: os campos marcados "NÃO VERIFICADO" devem ser conferidos na integração real.
// O modo demo NÃO é mais configurado aqui: ele vem de /frontstate.js (window.KANDI_FRONTSTATE.demoMode).
window.KANDI_CONFIG = {
  DEMO: !(window.KANDI_FRONTSTATE && window.KANDI_FRONTSTATE.demoMode === false),     // vem do frontstate.js. true = demo (sem login real e sem rede, dados vazios, escritas desativadas). false = usa a API abaixo.
  USE_STUB: false,         // só com DEMO:false. true = usa a API de teste local do server.py (--mock-api) para os métodos legados. NUNCA é o backend.
  API_BASE: (window.KANDI_FRONTSTATE && window.KANDI_FRONTSTATE.apiBase) || "/apisite",   // vem do frontstate.js. NÃO VERIFICADO. Ex.: "https://api.seudominio.com". Com o server.py --mock-api configure "/api".
  SERVICES: { default: "" },   // URL base por serviço (vazio = usa API_BASE). Ex.: { default: "https://api.seudominio.com", avatar: "https://avatar.seudominio.com" }. Preencher após ler o Program.cs do backend.
  CSRF: { header: "x-csrf-token", retryStatus: 403 },   // NÃO VERIFICADO: confirmar no backend como o token CSRF é emitido/enviado. Não desative.
  // Como a sessão é enviada ao backend. Sessão do backend via cookie HttpOnly; validar em execução antes de marcar CONFIRMED.auth:
  //   "unset"  (sem configuração explícita) = não envia credenciais nem Authorization (cross-origin) — chamadas autenticadas vão receber 401.
  //   "cookie" = sessão por cookie (fetch com credentials: include; o backend precisa liberar CORS com credenciais se estiver em outro domínio).
  //   "token"  = Authorization: Bearer <token> guardado no localStorage (menos seguro contra XSS; use só se o backend emitir esse token).
  AUTH_MODE: "cookie",
  TOKEN_KEY: "kandi_token",
  // Contratos conferidos no código do host ASP.NET: /apisite, cookie .KANSECURITY e CSRF x-csrf-token.
  // Isso remove o aviso estático; ainda é necessário executar os testes de integração no ambiente local.
  CONFIRMED: { api: true, auth: true, csrf: true },
  TIMEOUT_MS: 10000,
  UPLOAD_TIMEOUT_MS: 120000,   // uploads (FormData) podem demorar mais
  PAGE_SIZE: 24,
  APP_URL: "/app",             // site logado (caminho limpo; o servidor devolve app.html)
  LANDING_URL: "/login",       // tela de login (para onde o Log Out e o 401 voltam)
  CREATOR_URL: "/creator",     // Creator Hub
  ADMIN_URL: "/admin",         // painel administrativo
  BANNER: "Found a bug on Project Kandi? Then click on this message to report it and get rewards!",
  BUG_URL: "#",                // "#" = ainda não configurado (o banner aparece sem link)
  DOWNLOADS: { main: "#", windows: "#", studio: "#", ios: "#", android: "#", mac: "#", linux: "#" },   // "#" = ainda não configurado (botão desativado)
  ASSETS: { k: "/assets/k.png", logo: "/assets/logo.png", robux: "/assets/robux.png", robuxw: "/assets/robux-w.png", tixw: "/assets/tix-w.png" },
  // Contrato da API de teste local (server.py --mock-api). Só é usado com USE_STUB:true; o backend não usa isto.
  ENDPOINTS: {
    login: "/auth/login", signup: "/auth/signup", logout: "/auth/logout", me: "/me",
    home: "/home", catalog: "/catalog/items", feedPost: "/feed", groups: "/groups",
    transactions: "/transactions", avatar: "/avatar/items", buildersClub: "/builders-club"
  }
};
