// Project Kandi private-message APIs mapped to Roblox.Website Controllers/v1/PrivateMessages.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("messages", {
    archive: E("POST", { p: "/privatemessages/v1/messages/archive" }),
    get: E("GET", { p: "/privatemessages/v1/messages/{id}" }),
    list: E("GET", { p: "/privatemessages/v1/messages" }),
    markUnread: E("POST", { p: "/privatemessages/v1/messages/mark-unread" }),
    send: E("POST", { p: "/privatemessages/v1/messages/send" }),
    unarchive: E("POST", { p: "/privatemessages/v1/messages/unarchive" }),
    unreadCount: E("GET", { p: "/privatemessages/v1/messages/unread/count" })
  });
})();