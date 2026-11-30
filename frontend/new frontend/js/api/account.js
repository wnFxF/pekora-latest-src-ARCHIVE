// Project Kandi account APIs mapped to existing account information and settings controllers.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("account", {
    changeEmail: E("POST"),
    changePassword: E("POST"),
    changeUsername: E("POST"),
    delete: E("POST"),
    get: E("GET", { p: "/accountinformation/v1/description" }),
    getPrivacy: E("GET", { p: "/accountsettings/v1/inventory-privacy" }),
    getSocial: E("GET", { p: "/accountinformation/v1/promotion-channels" }),
    logoutOthers: E("POST"),
    logoutSession: E("POST"),
    sessions: E("GET"),
    updatePersonal: E("POST", { p: "/accountinformation/v1/description" }),
    updatePrivacy: E("POST", { p: "/accountsettings/v1/inventory-privacy" }),
    updateSocial: E("POST", { p: "/accountinformation/v1/promotion-channels" }),
    year: E("GET")
  });
})();