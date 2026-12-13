/* Analytics consent. Nothing is requested from esm.sh or in.heycatch.ai until the visitor presses Accept.
   The choice ("granted" | "denied") is kept in localStorage under "analytics-consent", on this device only.
   Strings come from the script tag's data-i18n (site/i18n/<lang>.json), the privacy page from data-privacy. */
(function () {
  var KEY = "analytics-consent";
  var SDK = "0.8.6"; // exact version of @heycatch/sdk (never a range, never a prerelease)
  var PROJECT_KEY = "hck_pk_KrPV9697DeGrkK7s_4DJcrl56zxfd0g5"; // publishable
  var tag = document.currentScript;
  if (!tag) return;
  var T, privacy = tag.getAttribute("data-privacy") || "";
  try { T = JSON.parse(tag.getAttribute("data-i18n")); } catch (_) { return; }

  function read() { try { return localStorage.getItem(KEY); } catch (_) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, v); return true; } catch (_) { return false; } }

  var started = false;
  function start() {
    if (started) return;
    started = true;
    import("https://esm.sh/@heycatch/sdk@" + SDK).then(function (m) {
      m.analytics.init({ projectKey: PROJECT_KEY, requestBatching: false, install: { framework: "web", agent: "claude-code" } });
    }).catch(function () { started = false; });
  }

  var banner = null;
  function hide() {
    if (banner) banner.hidden = true;
    document.documentElement.style.removeProperty("--consent-h");
  }
  function build() {
    banner = document.createElement("section");
    banner.className = "consent";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", T.consentLabel);
    banner.hidden = true;
    var p = document.createElement("p");
    p.className = "consent-text";
    p.appendChild(document.createTextNode(T.consentText + " "));
    var a = document.createElement("a");
    a.href = privacy;
    a.textContent = T.privacy;
    p.appendChild(a);
    var row = document.createElement("div");
    row.className = "consent-actions";
    function btn(label, fn) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.addEventListener("click", fn);
      row.appendChild(b);
      return b;
    }
    first = btn(T.consentAccept, function () {
      var was = read();
      write("granted");
      hide();
      if (was !== "granted") start();
    });
    btn(T.consentDecline, function () {
      var was = read();
      write("denied");
      hide();
      if (was === "granted") location.reload(); // the SDK cannot be unloaded; reload without it
    });
    banner.appendChild(p);
    banner.appendChild(row);
    document.body.appendChild(banner);
  }
  var first = null;
  function show(focus) {
    if (!banner) build();
    banner.hidden = false;
    document.documentElement.style.setProperty("--consent-h", banner.offsetHeight + "px");
    if (focus) first.focus();
  }

  var choice = read();
  if (choice === "granted") start();

  function ready() {
    if (choice !== "granted" && choice !== "denied") show(false);
    var open = document.querySelectorAll("[data-consent-open]");
    for (var i = 0; i < open.length; i++) {
      open[i].hidden = false;
      open[i].addEventListener("click", function () { show(true); });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
  window.addEventListener("resize", function () {
    if (banner && !banner.hidden) document.documentElement.style.setProperty("--consent-h", banner.offsetHeight + "px");
  });
})();
