// Project Kandi economy APIs mapped only to existing Roblox.Website Economy endpoints.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("economy", {
    balance: E("GET", { p: "/economy/v1/users/{id}/currency" }),
    cancelListing: E("DELETE"),
    exchangeRobux: E("POST"),
    exchangeTix: E("POST"),
    groupFunds: E("GET", { p: "/economy/v1/groups/{id}/currency" }),
    resellerListings: E("GET", { p: "/economy/v1/assets/{id}/resellers" }),
    tixSummary: E("GET"),
    tixTransactions: E("GET"),
    tixRate: E("GET"),
    transactions: E("GET", { p: "/economy/v1/users/{id}/revenue/summary/{timePeriod}" })
  });
})();