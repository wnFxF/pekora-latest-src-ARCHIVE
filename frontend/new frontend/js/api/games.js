// Project Kandi game APIs mapped to Roblox.Website Controllers/v1/Games and Thumbnails.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("games", {
    badges: E("GET", { p: "/badges/v1/universes/{id}/badges" }),
    favorite: E("POST"),
    favorites: E("GET"),
    get: E("GET", { p: "/games/v1/games", adapt: function (r) { return r && r.data ? r.data[0] || r : r; } }),
    join: E("POST"),
    recommendations: E("GET", { p: "/games/v1/games/recommendations/game/{id}" }),
    search: E("GET", { p: "/games/v1/games/list" }),
    servers: E("GET"),
    thumbnails: E("GET", { p: "/thumbnails/v1/games/icons" }),
    vote: E("PATCH", { p: "/games/v1/games/{id}/user-votes" })
  });
})();