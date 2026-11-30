// Project Kandi badge APIs mapped to Roblox.Website Controllers/v1/Badges.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("badges", {
    mine: E("GET", { p: "/badges/v1/users/{id}/badges" })
  });
})();