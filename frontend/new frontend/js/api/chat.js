// Project Kandi chat APIs mapped to Roblox.Website Controllers/v2/Chat.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("chat", {
    conversations: E("GET", { p: "/chat/v2/get-user-conversations" }),
    messages: E("GET", { p: "/chat/v2/get-messages" }),
    send: E("POST", { p: "/chat/v2/send-message" })
  });
})();