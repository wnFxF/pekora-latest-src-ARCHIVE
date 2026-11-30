// Kandi first-party session API. Routes are hosted by the ASP.NET Core KandiSessionController.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("auth", {
    config: E("GET", { p: "/kandi/session/config", auth: false, csrf: false }),
    login: E("POST", { p: "/kandi/session/login", auth: false }),
    logout: E("POST", { p: "/kandi/session/logout" }),
    me: E("GET", { p: "/kandi/session/me" }),
    signup: E("POST", { p: "/kandi/session/signup", auth: false }),
    forgotPassword: E("POST"),
    resetPassword: E("POST"),
    twoFactorDisable: E("POST"),
    twoFactorEnable: E("POST"),
    twoFactorStatus: E("GET"),
    twoFactorVerify: E("POST"),
    verifyAccount: E("POST")
  });
})();
