// Project Kandi user APIs mapped to Roblox.Website Controllers/v1/Users, Friends and Groups.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("users", {
    badges: E("GET", { p: "/badges/v1/users/{id}/badges" }),
    collectibles: E("GET", { p: "/inventory/v1/users/{id}/assets/collectibles" }),
    creations: E("GET", { p: "/games/v1/users/{id}/count" }),
    favorites: E("GET"),
    friends: E("GET", { p: "/friends/v1/users/{id}/friends" }),
    get: E("GET", { p: "/users/v1/users/{id}" }),
    groups: E("GET", { p: "/groups/v1/users/{id}/groups/roles" }),
    inventory: E("GET", { p: "/inventory/v1/users/{id}/assets/collectibles" }),
    search: E("POST", { p: "/users/v1/usernames/users" }),
    usernameHistory: E("GET", { p: "/users/v1/users/{id}/username-history" })
  });
})();