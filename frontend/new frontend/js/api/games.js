// Project Kandi game APIs mapped to Roblox.Website Controllers/v1/Games and Thumbnails.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("games", {
    badges: E("GET", { p: "/badges/v1/universes/{id}/badges" }),
    favorite: E("POST"),
    favorites: E("GET"),
    get: E("GET", { p: "/games/v1/games?universeIds={id}" }),
    join: E("POST"),
    recommendations: E("GET", { p: "/games/v1/games/recommendations/game/{id}" }),
    search: E("GET", { p: "/games/v1/games/list", query: function (o) { var q=o.query||{}; return { keyword:q.q||q.keyword, sortToken:q.sort||q.sortToken, maxRows:q.limit||q.maxRows||24 }; } }),
    servers: E("GET"),
    thumbnails: E("GET", { p: "/thumbnails/v1/games/icons", query: function (o) { return { universeIds:(o.params||{}).id, returnPolicy:"PlaceHolder", size:"512x512", format:"Png", isCircular:false }; } }),
    vote: E("PATCH", { p: "/games/v1/games/{id}/user-votes" })
  });
})();