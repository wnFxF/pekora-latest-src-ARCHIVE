// Project Kandi advertising APIs mapped to Roblox.Website Controllers/v1/Ads.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("ads", {
    create: E("POST", { p: "/ads/v1/user-ads/asset/create" }),
    serve: E("GET", { p: "/ads/v1/sponsored-pages" }),
    mine: E("GET", { p: "/ads/v1/user-ads/{creatorType}/{creatorId}" }),
    sponsorships: E("GET", { p: "/ads/v1/sponsored-pages" })
  });
})();