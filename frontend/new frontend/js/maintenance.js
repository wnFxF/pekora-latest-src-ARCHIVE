// Project Kandi - tela de manutenção ("We're making things more awesome. Be back soon.").
// Arte sem texto (assets/maintenance-bg*.jpg) + texto e logo reais em HTML: nítido em qualquer tela, com estrelas e estrelas cadentes animadas.
// Usada pelo overlay do site (js/extras.js) e pela página /maintenance (maintenance.html).
// Estado: em demo vem do localStorage (ligado no admin). Com backend, frontstate.maintenanceEndpoint deve responder { "active": true|false }.
(function () {
  "use strict";
  var FS = window.KANDI_FRONTSTATE || {}, KEY = "kandi_tech_issues_demo";
  var css = '' +
    '.kmt{position:fixed;inset:0;z-index:2147483647;overflow:hidden;background:#241f68 url(/assets/maintenance-bg.jpg) center/cover no-repeat;color:#fff;font-family:Montserrat,"Segoe UI",Arial,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;padding-top:calc(24px + env(safe-area-inset-top,0px));padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))}' +
    '@media (max-aspect-ratio:1/1){.kmt{background-image:url(/assets/maintenance-bg-mobile.jpg);background-position:center top;justify-content:flex-start;padding-top:calc(34vh + env(safe-area-inset-top,0px))}}' +
    '.kmt::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,rgba(30,22,100,.35),rgba(20,14,80,0) 62%),linear-gradient(rgba(20,14,70,.12),rgba(20,14,70,.12));pointer-events:none}' +
    '.kmt .st{position:absolute;inset:0;pointer-events:none}.kmt .st i{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;opacity:.2;animation:kmtw 3.4s ease-in-out infinite}' +
    '@keyframes kmtw{50%{opacity:.95;transform:scale(1.8)}}' +
    '.kmt .sh{position:absolute;left:0;top:0;width:150px;height:2px;border-radius:2px;background:linear-gradient(90deg,rgba(255,220,170,0),rgba(255,226,190,.95));opacity:0;transform:rotate(28deg);animation:kmts 7s linear infinite}' +
    '.kmt .sh:nth-child(2){animation-delay:2.6s}.kmt .sh:nth-child(3){animation-delay:5s}' +
    '@keyframes kmts{0%{opacity:0;transform:translate(var(--x,10vw),var(--y,6vh)) rotate(28deg)}6%{opacity:1}22%{opacity:0;transform:translate(calc(var(--x,10vw) + 36vw),calc(var(--y,6vh) + 20vw)) rotate(28deg)}100%{opacity:0}}' +
    '.kmt .bx{position:relative;max-width:min(92vw,980px);animation:kmtin 1.1s ease-out both}' +
    '@keyframes kmtin{from{opacity:0;transform:translateY(14px)}}' +
    '.kmt h1{margin:0;font-weight:300;font-size:clamp(26px,5.2vw,64px);line-height:1.25;letter-spacing:.2px;text-shadow:0 2px 24px rgba(20,14,90,.65)}' +
    '.kmt h1 span{display:block}.kmt h1 span+span{margin-top:.15em}' +
    '.kmt img.wm{display:block;width:clamp(170px,32vw,420px);height:auto;margin:clamp(22px,5vh,56px) auto 0;filter:drop-shadow(0 4px 22px rgba(40,30,140,.55))}' +
    '.kmt .ck{position:absolute;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom,0px));font-size:12px;letter-spacing:.4px;color:rgba(255,255,255,.65)}.kmt .ck b{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ff7cbb;margin-right:8px;vertical-align:1px;animation:kmtw 1.6s ease-in-out infinite}' +
    '@media (prefers-reduced-motion:reduce){.kmt *,.kmt::before{animation:none!important}.kmt .sh{display:none}}' +
    'html.tis-on,html.tis-on body{overflow:hidden}html.tis-on body>*:not(.kmt){display:none!important}';
  function addCss() { if (document.getElementById("kmt-css")) return; var s = document.createElement("style"); s.id = "kmt-css"; s.textContent = css; document.head.appendChild(s);
    if (!document.querySelector('link[data-kmt]')) { var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400&display=swap"; l.setAttribute("data-kmt", ""); document.head.appendChild(l); } }
  function stars() {   // posições fixas (sem aleatório) para não "pular" a cada abertura
    var h = ""; for (var i = 0; i < 46; i++) { var x = (i * 37 + 11) % 100, y = (i * 53 + 7) % 78; h += '<i style="left:' + x + '%;top:' + y + '%;animation-delay:' + ((i * 0.37) % 3.4).toFixed(2) + 's"></i>'; }
    return h + '<span class="sh" style="--x:34vw;--y:4vh"></span><span class="sh" style="--x:52vw;--y:10vh"></span><span class="sh" style="--x:18vw;--y:2vh"></span>';
  }
  function build(poll) {
    var el = document.createElement("div"); el.className = "kmt"; el.id = "tis"; el.setAttribute("role", "alert");
    el.innerHTML = '<div class="st" aria-hidden="true">' + stars() + '</div><div class="bx"><h1><span>We\u2019re making things more awesome.</span><span>Be back soon.</span></h1><img class="wm" src="/assets/kandi-wordmark.png" alt="Kandi"></div>' + (poll ? '<div class="ck"><b></b>Checking again automatically</div>' : "");
    return el;
  }
  function demoActive() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  var timer = null;
  function mount(poll) { addCss(); if (!document.getElementById("tis")) document.body.appendChild(build(poll)); document.documentElement.classList.add("tis-on"); }
  function unmount() { var e = document.getElementById("tis"); if (e) e.remove(); document.documentElement.classList.remove("tis-on"); }
  // Decide se a tela deve aparecer. Com backend (demoMode:false + maintenanceEndpoint) o servidor manda; em demo vale o localStorage do admin.
  function apply() {
    var real = FS.demoMode === false && FS.maintenanceEndpoint;
    if (!real) { demoActive() ? mount(false) : unmount(); return Promise.resolve(demoActive()); }
    return fetch(FS.maintenanceEndpoint, { headers: { Accept: "application/json" }, cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      var on = !!(d && d.active); on ? mount(true) : unmount(); return on;
    }).catch(function () { return !!document.getElementById("tis"); });   // falhou a consulta: mantém o estado atual
  }
  function start() {
    apply(); document.addEventListener("visibilitychange", apply);
    window.addEventListener("storage", function (e) { if (e.key === KEY) apply(); });
    if (FS.demoMode === false && FS.maintenanceEndpoint) { clearInterval(timer); timer = setInterval(apply, 30000); }
  }
  window.KandiMaintenance = { KEY: KEY, active: function () { return !!document.getElementById("tis"); }, apply: apply, mount: mount, unmount: unmount, start: start };
})();
