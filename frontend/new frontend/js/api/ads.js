// Project Kandi advertising APIs mapped to Roblox.Website Controllers/v1/Ads.
(function () {
  var E = KandiAPI.E;
  KandiAPI.define("ads", {
    create: E("POST", {
      p: "",
      path: function (o) { return (o.body && o.body.targetType === "group") ? "/ads/v1/user-ads/group/create" : "/ads/v1/user-ads/asset/create"; },
      query: function (o) { return { assetId: o.body && (o.body.targetId || o.body.assetId) }; },
      body: function (o) { var fd=new FormData(); Object.keys(o.body||{}).forEach(function(k){ if(k!=="targetType" && k!=="targetId" && o.body[k]!=null) fd.append(k,o.body[k]); }); return fd; }
    }),
    serve: E("GET", { p: "/ads/v1/sponsored-pages" }),
    mine: E("GET", { p: "/ads/v1/user-ads/{creatorType}/{creatorId}" }),
    sponsorships: E("GET", { p: "/ads/v1/sponsored-pages" })
  });
})();