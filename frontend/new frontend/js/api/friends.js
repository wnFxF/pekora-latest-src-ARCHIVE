// Project Kandi friendship APIs mapped to Roblox.Website Controllers/v1/Friends.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("friends", {
    accept: E("POST", { p: "/friends/v1/users/{id}/accept-friend-request" }),
    decline: E("POST", { p: "/friends/v1/users/{id}/decline-friend-request" }),
    follow: E("POST", { p: "/friends/v1/users/{id}/follow" }),
    list: E("GET", { p: "/friends/v1/users/{id}/friends" }),
    remove: E("POST", { p: "/friends/v1/users/{id}/unfriend" }),
    request: E("POST", { p: "/friends/v1/users/{id}/request-friendship" })
  });
})();