// Project Kandi forum APIs mapped to Roblox.Website Controllers/v1/ForumsController.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("forums", {
    categories: E("GET", { p: "/forums/v1/stats" }),
    category: E("GET", { p: "/forums/v1/sub-category/{id}/info" }),
    createThread: E("POST", { p: "/forums/v1/sub-category/{id}/thread" }),
    mine: E("GET", { p: "/forums/v1/users/{id}/posts" }),
    replies: E("GET", { p: "/forums/v1/threads/{id}/replies" }),
    reply: E("POST", { p: "/forums/v1/posts/{id}/reply" }),
    thread: E("GET", { p: "/forums/v1/threads/{id}/info" }),
    threads: E("GET", { p: "/forums/v1/sub-category/{id}/posts" })
  });
})();