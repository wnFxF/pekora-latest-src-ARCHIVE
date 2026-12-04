// Project Kandi catalog APIs mapped to Roblox.Website Controllers/v1/Catalog and Economy.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("catalog", {
    search: E("GET", { p: "/catalog/v1/search/items", query: function (o) { var q=o.query||{}; return { keyword:q.q||q.keyword, sortType:q.sort||q.sortType, limit:q.limit||24, category:q.category, subcategory:q.subcategory, cursor:q.cursor }; } }),
    buyReseller: E("POST"),
    comments: E("GET"),
    favorite: E("POST", { p: "/catalog/v1/favorites/users/{userId}/assets/{assetId}/favorite" }),
    get: E("POST"),
    limiteds: E("GET", { p: "/economy/v1/assets/{id}/resellers" }),
    postComment: E("POST"),
    purchase: E("POST", { p: "/economy/v1/purchases/products/{id}" }),
    recommendations: E("GET", { p: "/catalog/v1/recommendations/asset/{id}" }),
    resellers: E("GET", { p: "/economy/v1/assets/{id}/resellers" }),
    salesHistory: E("GET", { p: "/economy/v1/assets/{id}/resale-data" })
  });
})();