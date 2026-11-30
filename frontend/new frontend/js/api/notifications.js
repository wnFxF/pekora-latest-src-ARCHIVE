// Project Kandi notifications APIs mapped to Roblox.Website Controllers/v2/Notifications.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("notifications", {
    list: E("GET", { p: "/notifications/v2/stream-notifications/get-recent" })
  });
})();