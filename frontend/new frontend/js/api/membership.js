// Project Kandi membership APIs mapped to Roblox.Website Controllers/v1/PremiumFeatures.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("membership", {
    get: E("GET", { p: "/premiumfeatures/v1/users/{id}/subscriptions" }),
    purchase: E("POST"),
    tiers: E("GET", { p: "/premiumfeatures/v1/products" })
  });
})();