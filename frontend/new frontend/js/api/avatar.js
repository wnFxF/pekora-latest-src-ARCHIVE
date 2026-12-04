// Project Kandi avatar APIs mapped to Roblox.Website Controllers/v1/Avatar.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("avatar", {
    createOutfit: E("POST", { p: "/avatar/v1/outfits/create" }),
    deleteOutfit: E("POST", { p: "/avatar/v1/outfits/{id}/delete" }),
    get: E("GET", { p: "/avatar/v1/avatar" }),
    getBody: E("GET", { p: "/avatar/v1/avatar" }),
    items: E("GET", { p: "", path: function (o) { var q=o.query||{}; return "/avatar/v1/recent-items/"+encodeURIComponent(q.tab||q.recentType||"All")+"/list"; } }),
    outfits: E("GET", { p: "/avatar/v1/users/{id}/outfits" }),
    redraw: E("POST", { p: "/avatar/v1/avatar/redraw-thumbnail" }),
    remove: E("POST", { p: "/avatar/v1/avatar/assets/{id}/remove" }),
    renameOutfit: E("POST", { p: "/avatar/v1/outfits/{id}/rename" }),
    setBodyColors: E("POST", { p: "/avatar/v1/avatar/set-body-colors" }),
    setScales: E("POST", { p: "/avatar/v1/avatar/set-scales" }),
    setType: E("POST", { p: "/avatar/v1/avatar/set-player-avatar-type" }),
    updateOutfit: E("PATCH", { p: "/avatar/v1/outfits/{id}" }),
    wear: E("POST", { p: "/avatar/v1/avatar/assets/{id}/wear" }),
    wearOutfit: E("POST", { p: "/avatar/v1/outfits/{id}/wear" })
  });
})();