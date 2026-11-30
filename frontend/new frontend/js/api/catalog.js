// Project Kandi catalog APIs mapped to Roblox.Website Controllers/v1/Catalog.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("catalog", {
    search: E("GET", { p: "/catalog/v1/search/items" }),
    buyReseller: E("POST"),
    comments: E("GET"),
    favorite: E("POST", { p: "/catalog/v1/favorites/users/{userId}/assets/{assetId}/favorite" }),
    get: E("POST", { p: "/catalog/v1/catalog/items/details" }),
    limiteds: E("GET", { p: "/economy/v1/assets/{id}/resellers" }),
    postComment: E("POST"),
    purchase: E("POST", { p: "/economy/v1/purchases/products/{id}" }),
    recommendations: E("GET", { p: "/catalog/v1/recommendations/asset/{id}" }),
    resellers: E("GET", { p: "/economy/v1/assets/{id}/resellers" }),
    salesHistory: E("GET", { p: "/economy/v1/assets/{id}/resale-data" })
  });
})();