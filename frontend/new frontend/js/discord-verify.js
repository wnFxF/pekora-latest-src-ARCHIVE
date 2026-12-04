/* Kandi Discord account linking. The Discord OAuth callback never logs the user in. */
(function () {
  "use strict";
  var ERRORS = {
    denied: "Authorization was denied or cancelled on Discord.",
    invalid_state: "The verification session expired. Please try again.",
    exchange_failed: "Discord could not complete the authorization.",
    not_in_guild: "Join the official Kandi Discord server before verifying.",
    discord_unavailable: "Discord is unavailable right now. Try again shortly.",
    discord_already_linked: "This Discord account is already linked to another Kandi account.",
    kandi_already_linked: "This Kandi account already has a different Discord account linked.",
    server_error: "An internal error occurred. Please try again later."
  };

  function mount(root) {
    var button = root.querySelector("[data-discord-link]");
    var status = root.querySelector("[data-discord-status]");
    if (!button || !status) return;

    function message(text, kind) {
      status.textContent = text || "";
      status.dataset.kind = kind || "info";
    }

    function load() {
      return fetch("/api/discord/status", { credentials: "same-origin" }).then(function (r) {
        if (r.status === 401) return null;
        if (!r.ok) throw new Error("Could not load Discord status.");
        return r.json();
      }).then(function (data) {
        if (data === null) {
          button.disabled = true;
          message("Sign in to Kandi first, then return to Settings to link Discord.", "error");
          return null;
        }
        if (data.linked && data.verified) {
          button.textContent = "Discord linked";
          button.disabled = true;
          message("Linked as " + (data.discord_display_name || data.discord_username || "Discord user") +
            (data.in_guild === false ? " (not currently in the Kandi server)" : ""), "ok");
        } else {
          button.textContent = "Link Discord";
          button.disabled = false;
          message("Your Kandi username and password remain your login credentials.");
        }
        return data;
      }).catch(function (e) {
        button.disabled = false;
        message(e.message || "Could not connect to the Discord service.", "error");
      });
    }

    button.addEventListener("click", function () {
      button.disabled = true;
      fetch("/api/discord/status", { credentials: "same-origin" }).then(function (r) {
        if (r.status === 401) {
          message("Sign in to Kandi first.", "error");
          button.disabled = false;
          return;
        }
        if (!r.ok) throw new Error("Could not verify your Kandi session.");
        return r.json();
      }).then(function (data) {
        if (!data) return;
        if (data.linked) {
          message("A Discord account is already linked to this Kandi account.", "error");
          button.disabled = false;
          return;
        }
        window.location.assign("/api/discord/start");
      }).catch(function (e) {
        message(e.message || "Could not start Discord linking.", "error");
        button.disabled = false;
      });
    });

    var params = new URLSearchParams(window.location.search);
    if (params.get("discord") === "ok") message("Discord linked successfully.", "ok");
    else if (params.get("discord") === "error")
      message(ERRORS[params.get("reason")] || "Discord linking failed.", "error");
    if (params.has("discord")) {
      params.delete("discord");
      params.delete("reason");
      var q = params.toString();
      history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
    }
    load();
  }

  window.KandiDiscord = { mount: mount };
})();
