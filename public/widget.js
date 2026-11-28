/* AI Front Desk chat bubble.
   Paste this on the business's website, just before </body>:

   <script src="https://ai-front-desk-demo-sigma.vercel.app/widget.js" data-business="bella-forno" async></script>

   data-business is the file name in clients/ (without .json).
   Optional: data-position="left" puts the bubble in the bottom-left corner.
   The bubble only appears on websites listed in that business's "allowedDomains". */
(function () {
  "use strict";
  if (window.__aiFrontDesk) return;
  var TAG = "AI Front Desk: ";
  var script = document.currentScript || (function () {
    var all = document.querySelectorAll('script[src*="widget.js"][data-business]');
    return all[all.length - 1];
  })();
  if (!script) return;
  var id = String(script.getAttribute("data-business") || "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(id)) {
    console.warn(TAG + 'add data-business="your-business-id" to the script tag.');
    return;
  }
  window.__aiFrontDesk = true;
  var base = new URL(script.src, location.href).origin;
  var side = script.getAttribute("data-position") === "left" ? "left" : "right";
  var OPEN_KEY = "ai-front-desk-open:" + id;
  var HEX = /^#[0-9a-f]{6}$/i;

  fetch(base + "/api/chat?business=" + encodeURIComponent(id), { credentials: "omit" })
    .then(function (r) {
      if (r.status === 404) throw new Error('there is no business called "' + id + '"');
      if (!r.ok) throw new Error("settings error " + r.status);
      return r.json();
    })
    .then(function (data) {
      var cfg = data && data.business;
      if (!cfg || !cfg.enabled) return; // switched off: show nothing
      if (!allowedHere(cfg.domains || [])) {
        console.warn(TAG + location.origin + ' is not in allowedDomains for "' + id + '", so the chat bubble stays hidden.');
        return;
      }
      if (document.body) mount(cfg);
      else document.addEventListener("DOMContentLoaded", function () { mount(cfg); });
    })
    .catch(function (e) {
      console.warn(TAG + "the chat bubble could not load: " + (e && e.message));
    });

  // Same rules the browser applies to the chat window: exact origins, or "*.domain" for subdomains.
  function allowedHere(domains) {
    if (location.origin === base) return true;
    var here = location.protocol + "//" + location.host;
    for (var i = 0; i < domains.length; i++) {
      var d = domains[i];
      if (d === here) return true;
      var m = /^(https?:\/\/)\*\.(.+)$/.exec(d);
      if (m && location.protocol + "//" === m[1] && location.host.slice(-(m[2].length + 1)) === "." + m[2]) return true;
    }
    return false;
  }

  var CSS = [
    ":host { all: initial; }",
    ".wrap { position: fixed; z-index: 2147483000; bottom: 20px; right: 20px; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }",
    ".wrap.left { right: auto; left: 20px; }",
    ".launcher { width: 60px; height: 60px; border-radius: 50%; border: 0; padding: 0; margin: 0; background: var(--brand); color: var(--on); cursor: pointer; display: grid; place-items: center;",
    "  box-shadow: 0 6px 20px rgba(0,0,0,.22), 0 2px 6px rgba(0,0,0,.12); transition: transform .15s ease, box-shadow .15s ease; -webkit-tap-highlight-color: transparent; }",
    ".launcher:hover { transform: translateY(-2px); box-shadow: 0 10px 26px rgba(0,0,0,.26), 0 3px 8px rgba(0,0,0,.14); }",
    ".launcher:focus-visible { outline: 3px solid var(--brand); outline-offset: 3px; }",
    ".launcher svg { width: 28px; height: 28px; grid-area: 1 / 1; transition: opacity .15s ease, transform .15s ease; }",
    ".launcher .i-close { opacity: 0; transform: rotate(-90deg); }",
    ".open .launcher .i-chat { opacity: 0; transform: rotate(90deg); }",
    ".open .launcher .i-close { opacity: 1; transform: none; }",
    ".panel { position: absolute; bottom: 76px; right: 0; width: 380px; max-width: calc(100vw - 40px); height: 620px; max-height: calc(100vh - 116px);",
    "  border-radius: 16px; overflow: hidden; background: #fff; box-shadow: 0 16px 48px rgba(0,0,0,.24), 0 2px 8px rgba(0,0,0,.1); animation: pop .18s ease-out; }",
    ".left .panel { right: auto; left: 0; }",
    ".panel[hidden] { display: none; }",
    ".panel iframe { border: 0; width: 100%; height: 100%; display: block; color-scheme: light; }",
    "@keyframes pop { from { opacity: 0; transform: translateY(8px) scale(.98); } to { opacity: 1; transform: none; } }",
    "@media (max-width: 640px) {",
    "  .wrap { bottom: 16px; right: 16px; } .wrap.left { left: 16px; right: auto; }",
    "  .open .panel { position: fixed; inset: 0; width: auto; max-width: none; height: auto; max-height: none; border-radius: 0; animation: none; }",
    "  .open .launcher { display: none; }",
    "}",
    "@media (prefers-reduced-motion: reduce) { .launcher, .launcher svg { transition: none; } .panel { animation: none; } }",
    "@media print { .wrap { display: none; } }"
  ].join("\n");

  var ICONS =
    '<svg class="i-chat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" stroke-width="2.6"/></svg>' +
    '<svg class="i-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  function mount(cfg) {
    var host = document.createElement("div");
    host.setAttribute("data-ai-front-desk", id);
    var root = host.attachShadow({ mode: "open" });

    // A constructed stylesheet still works on sites whose security policy blocks inline <style>.
    try {
      var sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
      root.adoptedStyleSheets = [sheet];
    } catch (e) {
      var style = document.createElement("style");
      style.textContent = CSS;
      root.appendChild(style);
    }

    var wrap = document.createElement("div");
    wrap.className = "wrap" + (side === "left" ? " left" : "");
    wrap.style.setProperty("--brand", HEX.test(cfg.color) ? cfg.color : "#0b7a83");
    wrap.style.setProperty("--on", HEX.test(cfg.onColor) ? cfg.onColor : "#ffffff");

    var panel = document.createElement("div");
    panel.className = "panel";
    panel.id = "ai-front-desk-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Chat with " + cfg.name);
    panel.hidden = true;

    var launcher = document.createElement("button");
    launcher.type = "button";
    launcher.className = "launcher";
    launcher.setAttribute("aria-controls", panel.id);
    launcher.setAttribute("aria-expanded", "false");
    launcher.setAttribute("aria-label", "Chat with " + cfg.name);
    launcher.title = "Chat with " + cfg.name;
    launcher.innerHTML = ICONS;

    wrap.appendChild(panel);
    wrap.appendChild(launcher);
    root.appendChild(wrap);
    document.body.appendChild(host);

    var iframe = null;
    var loaded = false;
    var focusWhenLoaded = false;
    var isOpen = false;

    function post(type) {
      if (iframe && iframe.contentWindow) iframe.contentWindow.postMessage({ source: "ai-front-desk", type: type }, base);
    }

    function ensureFrame() {
      if (iframe) return;
      iframe = document.createElement("iframe");
      iframe.title = "Chat with " + cfg.name;
      iframe.src = base + "/chat/" + encodeURIComponent(id);
      iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      iframe.addEventListener("load", function () {
        loaded = true;
        if (focusWhenLoaded) {
          focusWhenLoaded = false;
          post("focus");
        }
      });
      panel.appendChild(iframe);
    }

    function setOpen(next, byVisitor) {
      isOpen = next;
      if (next) ensureFrame();
      panel.hidden = !next;
      wrap.classList.toggle("open", next);
      launcher.setAttribute("aria-expanded", String(next));
      launcher.setAttribute("aria-label", next ? "Close chat" : "Chat with " + cfg.name);
      launcher.title = next ? "Close chat" : "Chat with " + cfg.name;
      try {
        if (next) sessionStorage.setItem(OPEN_KEY, "1");
        else sessionStorage.removeItem(OPEN_KEY);
      } catch (e) { /* storage blocked: the bubble still works */ }
      if (!byVisitor) return;
      if (next) {
        if (loaded) post("focus");
        else focusWhenLoaded = true;
      } else {
        launcher.focus();
      }
    }

    launcher.addEventListener("click", function () { setOpen(!isOpen, true); });

    window.addEventListener("message", function (e) {
      if (!iframe || e.source !== iframe.contentWindow || e.origin !== base) return;
      if (e.data && e.data.source === "ai-front-desk" && e.data.type === "close") setOpen(false, true);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isOpen && document.activeElement === host) setOpen(false, true);
    });

    // Keep the chat open while the visitor moves between pages (not on phones, where it fills the screen).
    var wasOpen = false;
    try { wasOpen = sessionStorage.getItem(OPEN_KEY) === "1"; } catch (e) { /* ignore */ }
    if (wasOpen && window.matchMedia("(min-width: 641px)").matches) setOpen(true, false);
  }
})();
