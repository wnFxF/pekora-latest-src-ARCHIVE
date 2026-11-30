// Project Kandi thumbnail APIs mapped to Roblox.Website Controllers/v1/Thumbnails.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("thumbnails", {
    assets: E("GET", { p: "/thumbnails/v1/assets" }),
    games: E("GET", { p: "/thumbnails/v1/games/icons" }),
    users: E("GET", { p: "/thumbnails/v1/users/avatar-headshot" })
  });
})();