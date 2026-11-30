// Project Kandi inventory APIs mapped to Roblox.Website Controllers/v1/InventoryController.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("inventory", {
    collectibles: E("GET", { p: "/inventory/v1/users/{id}/assets/collectibles" }),
    list: E("GET", { p: "/inventory/v1/users/{id}/assets/collectibles" })
  });
})();