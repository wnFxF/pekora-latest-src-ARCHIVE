// Project Kandi - extras compartilhados (site, creator e login): barra verde de notificação, janelas (modais)
// e a tela de manutenção (js/maintenance.js). Só frontend: nada aqui finge que o backend executou algo.
(function () {
  "use strict";
  var C = window.KANDI_CONFIG || {}, $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var css = document.createElement("style");
  css.textContent = '#nbar{position:fixed;left:0;right:0;top:0;z-index:120;padding:calc(14px + env(safe-area-inset-top,0px)) 14px 14px;text-align:center;background:#02b757;color:#fff;font:600 16px Montserrat,Arial;transform:translateY(-110%);transition:transform .25s}#nbar.on{transform:none}#nbar.bad{background:#c4314b}' +
    '.km{position:fixed;inset:0;z-index:110;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:12px;animation:kmi .15s}@keyframes kmi{from{opacity:0}}.kb{background:#fff;color:#222;width:min(560px,100%);max-height:92vh;overflow:auto;border-radius:3px}' +
    '.kh{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid #e3e3e3;font-size:20px}.kh button{background:none;border:0;font-size:30px;line-height:1;cursor:pointer;color:#333}.kc{padding:16px;text-align:center}.kc p{margin:8px 0}.kc>img,.kc .kt{max-width:260px;width:60%;aspect-ratio:1;object-fit:contain;background:#f0f0f0;margin:10px auto;display:block}' +
    '.kmr{color:#02b757;font-weight:700}.kmr img{display:inline;width:16px;height:16px;aspect-ratio:auto;background:none;margin:0 3px 0 0;vertical-align:-3px}.ka{display:flex;gap:10px;justify-content:center;margin:16px 0 8px}.kbn{border:1px solid #bbb;background:#fff;color:#222;padding:10px 18px;border-radius:3px;font:500 17px Montserrat,Arial;cursor:pointer;text-decoration:none}.kbn.g{background:#00b259;border-color:#00b259;color:#fff}.kbn:disabled{opacity:.5}' +
    '.kn{color:#999;font-size:14px}.ksp{width:56px;height:56px;border:5px solid #ddd;border-top-color:#00b259;border-radius:50%;margin:16px auto;animation:ksp 1s linear infinite}@keyframes ksp{to{transform:rotate(360deg)}}' +
    '';
  document.head.appendChild(css);

  // ---- barra verde (como "Purchase completed successfully!")
  function bar(msg, bad) { var b = document.getElementById("nbar"); if (!b) { b = document.createElement("div"); b.id = "nbar"; b.setAttribute("role", "status"); document.body.appendChild(b); } b.textContent = msg; b.className = bad ? "bad" : ""; void b.offsetWidth; b.classList.add("on"); clearTimeout(bar.t); bar.t = setTimeout(function () { b.classList.remove("on"); }, 4500); }
  window.KandiNotify = { bar: bar };

  // ---- janelas
  var cur = null;
  function open(title, body, closable) {
    close(); var o = document.createElement("div"); o.className = "km"; o.innerHTML = '<div class="kb" role="dialog" aria-modal="true"><div class="kh"><span>' + esc(title) + "</span>" + (closable === false ? "" : '<button aria-label="Close">&times;</button>') + '</div><div class="kc">' + body + "</div></div>";
    function key(e) { if (e.key === "Escape" && closable !== false) close(); } document.addEventListener("keydown", key); o._k = key; document.body.appendChild(o); cur = o;
    var x = $(".kh button", o); if (x) x.onclick = close; if (closable !== false) o.onclick = function (e) { if (e.target === o) close(); };
    return o;
  }
  function close() { if (cur) { document.removeEventListener("keydown", cur._k); cur.remove(); cur = null; } }
  function pic(d) { var u = d && d.thumbnail; return /^(https?:)?\/\/|^\/(?!\/)|^assets\//.test(u || "") ? '<img src="' + esc(u) + '" alt="">' : '<div class="kt"></div>'; }
  function rs(n) { return '<span class="kmr"><img src="' + esc((C.ASSETS && C.ASSETS.robux) || "assets/robux.png") + '" alt="R$">' + esc(n) + "</span>"; }
  function btns(list) { return '<div class="ka">' + list.map(function (b, i) { return '<button class="kbn ' + (b[1] || "") + '" data-i="' + i + '">' + esc(b[0]) + "</button>"; }).join("") + "</div>"; }
  function wire(o, list) { [].forEach.call(o.querySelectorAll(".ka button"), function (b) { b.onclick = list[+b.dataset.i][2]; }); }
  function processing(t, img, msg) { return open(t, pic(img) + '<div class="ksp"></div><p>' + esc(msg) + '</p><p class="kn">Please keep this window open.</p>', false); }
  function insufficient(need) {
    var l = [["Buy Robux", "g", function () { close(); window.KandiRouter.go("my-money"); }], ["Cancel", "", close]];
    var o = open("Insufficient Funds", "<p>" + (need != null ? "You need " + rs(need) + " more to purchase this item." : "You do not have enough Robux to purchase this item.") + '</p><img src="' + esc((C.ASSETS && C.ASSETS.robux) || "assets/robux.png") + '" alt="">' + btns(l)); wire(o, l);
  }
  var KM = {
    close: close, open: open, insufficient: insufficient,
    // buy(item, run): run() faz a chamada real (KandiAPI) e devolve uma Promise. Sem backend, o erro real aparece.
    buy: function (d, run) {
      var name = d.title || d.name || "this item", price = d.price != null ? +d.price : null, ui = window.KandiUI, bal = ui && ui.balance ? ui.balance() : null; bal = bal != null ? +bal : null;
      if (price != null && bal != null && bal < price) return insufficient(price - bal);
      var l = [["Buy Now", "g", function () {
        processing("Processing Purchase", d, "Processing your purchase...");
        run().then(function (r) { close(); bar("Purchase completed successfully!"); }).catch(function (e) { close(); if ((e && e.status === 402) || /insufficient|enough/i.test((e && e.message) || "")) insufficient(null); else (ui && ui.toast ? ui.toast : bar)((e && e.message) || "Purchase failed.", true); });
      }], ["Cancel", "", close]];
      var o = open("Buy Item", "<p>Would you like to buy <b>" + esc(name) + "</b>" + (price != null ? " for " + rs(price) : "") + "?</p>" + pic(d) + btns(l) + (price != null && bal != null ? '<p class="kn">Your balance after this transaction will be<br>' + rs(bal - price) + "</p>" : "")); wire(o, l);
    },
    game: function (d, run) {
      var ui = window.KandiUI, l = [["Play", "g", function () { processing("Starting " + (d.title || d.name || "game"), d, "Starting game..."); run().then(function (r) { close(); bar((r && r.message) || "Game is starting."); }).catch(function (e) { close(); (ui && ui.toast ? ui.toast : bar)((e && e.message) || "Could not start the game.", true); }); }], ["Cancel", "", close]];
      var o = open("Play Game", "<p><b>" + esc(d.title || d.name || "Game") + "</b>" + (d.subtitle ? "<br>" + esc(d.subtitle) : "") + "</p>" + pic(d) + btns(l)); wire(o, l);
    }
  };
  window.KandiModal = KM;

  // ---- tela de manutenção (Technical Issues Screen): ver js/maintenance.js
  if (window.KandiMaintenance) { window.KandiTechIssues = window.KandiMaintenance; window.KandiMaintenance.start(); }
})();
