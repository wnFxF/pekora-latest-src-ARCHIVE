// Project Kandi trade APIs mapped to Roblox.Website Controllers/v1/Trades.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("trades", {
    accept: E("POST", { p: "/trades/v1/trades/{id}/accept" }),
    counter: E("POST", { p: "/trades/v1/trades/{id}/counter" }),
    create: E("POST", { p: "/trades/v1/trades/send" }),
    decline: E("POST", { p: "/trades/v1/trades/{id}/decline" }),
    get: E("GET", { p: "/trades/v1/trades/{id}" }),
    list: E("GET", { p: "/trades/v1/trades/{tradeType}" })
  });
})();