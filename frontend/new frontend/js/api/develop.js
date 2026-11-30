// Project Kandi creator APIs mapped only where Roblox.Website Controllers/v1/Develop exposes a matching route.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("develop", {
    badges: E("GET", { p: "/badges/v1/universes/{id}/badges" }),
    createBadge: E("POST"),
    createGame: E("POST"),
    createPass: E("POST"),
    createPlace: E("POST"),
    createProduct: E("POST", { p: "/develop/v1/universes/{id}/developerproducts" }),
    gameThumbnails: E("GET", { p: "/thumbnails/v1/games/icons" }),
    generateThumbnail: E("POST", { p: "/develop/v1/universes/{id}/thumbnails/auto-generated" }),
    getAsset: E("GET", { p: "/develop/v1/assets" }),
    getBadge: E("GET", { p: "/badges/v1/badges/{id}" }),
    getGame: E("GET", { p: "/games/v1/games" }),
    getPass: E("GET", { p: "/games/v1/games/game-passes/{id}" }),
    getProduct: E("GET", { p: "/develop/v1/universes/{id}/developerproducts" }),
    importPlace: E("POST"),
    mine: E("GET", { p: "/develop/v1/user/is-verified-creator" }),
    moderation: E("GET"),
    passes: E("GET", { p: "/games/v1/games/{id}/game-passes" }),
    products: E("GET", { p: "/develop/v1/universes/{id}/developerproducts" }),
    updateAsset: E("PATCH", { p: "/develop/v1/assets/{id}" }),
    updateBadge: E("PATCH", { p: "/badges/v1/badges/{id}" }),
    updateGame: E("PATCH", { p: "/develop/v1/universes/{id}/max-player-count" }),
    updatePass: E("PATCH"),
    updatePlace: E("POST", { p: "/develop/v1/places/{id}/game-icons/auto-generated" }),
    updateProduct: E("POST", { p: "/develop/v1/universes/{id}/developerproducts/{productId}/update" }),
    uploadAsset: E("POST"),
    uploadGameIcon: E("POST", { p: "/develop/v1/assets/upload-gameicon" }),
    uploadGameThumbnail: E("POST", { p: "/develop/v1/assets/upload-thumbnail" }),
    uploadVersion: E("POST"),
    versions: E("GET", { p: "/develop/v1/assets/{id}/published-versions" })
  });
})();