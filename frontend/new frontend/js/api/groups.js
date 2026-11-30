// Project Kandi group APIs mapped to Roblox.Website Controllers/v1/Groups.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("groups", {
    mine: E("GET", { p: "/groups/v1/users/{id}/groups/roles" }),
    auditLog: E("GET", { p: "/groups/v1/groups/{id}/audit-log" }),
    changeOwner: E("POST", { p: "/groups/v1/groups/{id}/change-owner" }),
    create: E("POST", { p: "/groups/v1/groups/create", body: function (o) { var fd=new FormData(); Object.keys(o.body||{}).forEach(function(k){ if(o.body[k]!=null) fd.append(k,o.body[k]); }); return fd; } }),
    createRole: E("POST", { p: "/groups/v1/groups/{id}/rolesets/create" }),
    deleteRole: E("DELETE", { p: "/groups/v1/groups/{id}/rolesets/{roleSetId}" }),
    editRole: E("PATCH", { p: "/groups/v1/groups/{id}/rolesets/{roleSetId}" }),
    games: E("GET"),
    get: E("GET", { p: "/groups/v1/groups/{id}" }),
    join: E("POST", { p: "/groups/v1/groups/{id}/users" }),
    leave: E("DELETE"),
    members: E("GET", { p: "/groups/v1/groups/{id}/users" }),
    payout: E("POST", { p: "/groups/v1/groups/{id}/payouts" }),
    postWall: E("POST", { p: "/groups/v1/groups/{id}/wall/posts" }),
    removeMember: E("DELETE", { p: "/groups/v1/groups/{id}/users/{userId}" }),
    roles: E("GET", { p: "/groups/v1/groups/{id}/roles" }),
    search: E("GET", { p: "/groups/v1/groups/search", query: function (o) { var q=o.query||{}; return { keyword:q.q||q.keyword, cursor:q.cursor, limit:q.limit||24 }; } }),
    setMemberRole: E("PATCH", { p: "/groups/v1/groups/{id}/users/{userId}" }),
    setPrimary: E("POST", { p: "/groups/v1/user/groups/primary" }),
    updateIcon: E("PATCH", { p: "/groups/v1/groups/icon" }),
    updateSettings: E("PATCH", { p: "/groups/v1/groups/{id}/settings" }),
    wall: E("GET")
  });
})();