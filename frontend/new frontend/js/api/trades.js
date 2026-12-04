// Project Kandi trade APIs mapped to Roblox.Website Controllers/v1/Trades.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("trades", {
    accept: E("POST", { p: "/trades/v1/trades/{id}/accept" }),
    counter: E("POST", { p: "/trades/v1/trades/{id}/counter" }),
    create: E("POST", { p: "/trades/v1/trades/send" }),
    decline: E("POST", { p: "/trades/v1/trades/{id}/decline" }),
    get: E("GET", { p: "/trades/v1/trades/{id}" }),
    list: E("GET", { p: "", path: function (o) { var q=o.query||{}; var t=q.type||"incoming"; var map={incoming:"inbound",outgoing:"outbound",completed:"completed",inactive:"inactive"}; return "/trades/v1/trades/"+(map[t]||"inbound"); }, query: function (o) { var q=o.query||{}; return { limit:q.limit||20, cursor:q.cursor }; } })
  });
})();