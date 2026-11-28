// HTML for the chat window (served by api/frame.js). Colors come from the
// business's settings and are checked to be #rrggbb before they get here.
// The page's own script must not use backticks or dollar-brace, since this
// whole page is one JavaScript template string.

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function safeJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, (c) => "\\u" + c.charCodeAt(0).toString(16));
}

export default function renderFrame({ nonce, config }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>Chat with ${esc(config.name)}</title>
<style nonce="${nonce}">
:root {
  --brand: ${config.color}; --on-brand: ${config.onColor}; --brand-text: ${config.brandText};
  --ink: #16202c; --muted: #5b6675; --line: #e2e6ec; --bg: #f6f7f9; --agent: #eef1f5;
  color-scheme: light;
}
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; }
body { font: 15px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; color: var(--ink); background: #fff; -webkit-font-smoothing: antialiased; }
button, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.card { height: 100%; display: flex; flex-direction: column; background: #fff; }
.standalone body { background: var(--bg); }
.standalone .card { max-width: 480px; margin: 0 auto; height: 100vh; height: 100dvh; }
@media (min-width: 520px) {
  .standalone .card { height: min(720px, calc(100vh - 48px)); height: min(720px, calc(100dvh - 48px)); margin: 24px auto; border: 1px solid var(--line); border-radius: 16px; overflow: hidden; box-shadow: 0 12px 40px rgba(22, 32, 44, .12); }
}
.head { background: var(--brand); color: var(--on-brand); padding: 12px 10px 12px 16px; padding-top: max(12px, env(safe-area-inset-top, 0px)); display: flex; align-items: center; gap: 10px; flex: none; }
.avatar { width: 38px; height: 38px; border-radius: 50%; background: color-mix(in srgb, var(--on-brand) 18%, transparent); display: grid; place-items: center; font-weight: 700; font-size: 14px; letter-spacing: .02em; flex: none; }
.who { flex: 1; min-width: 0; }
.who h1 { font-size: 16px; margin: 0; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.who p { margin: 1px 0 0; font-size: 12.5px; opacity: .88; display: flex; align-items: center; gap: 6px; }
.who p::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: #3ddc84; box-shadow: 0 0 0 2px color-mix(in srgb, var(--on-brand) 25%, transparent); }
.hbtn { width: 36px; height: 36px; border: 0; border-radius: 10px; background: transparent; color: inherit; display: grid; place-items: center; flex: none; }
.hbtn:hover { background: color-mix(in srgb, var(--on-brand) 15%, transparent); }
.hbtn:focus-visible { outline: 2px solid var(--on-brand); outline-offset: -3px; }
.standalone #close { display: none; }
.log { flex: 1; overflow-y: auto; padding: 16px 14px 8px; display: flex; flex-direction: column; gap: 8px; min-height: 0; overscroll-behavior: contain; }
.msg { position: relative; max-width: 85%; padding: 9px 13px; border-radius: 16px; white-space: pre-wrap; overflow-wrap: anywhere; }
.msg.agent { align-self: flex-start; background: var(--agent); border-bottom-left-radius: 4px; }
.msg.customer { align-self: flex-end; background: var(--brand); color: var(--on-brand); border-bottom-right-radius: 4px; }
.typing { display: inline-flex; gap: 4px; align-items: center; height: 1.45em; }
.typing i { width: 6px; height: 6px; border-radius: 50%; background: var(--muted); opacity: .35; animation: blink 1.2s infinite; }
.typing i:nth-child(2) { animation-delay: .2s; }
.typing i:nth-child(3) { animation-delay: .4s; }
@keyframes blink { 0%, 80%, 100% { opacity: .25; } 40% { opacity: .9; } }
@media (prefers-reduced-motion: reduce) { .typing i { animation: none; opacity: .6; } }
.quick { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; padding: 4px 14px 10px; flex: none; }
.quick[hidden] { display: none; }
.quick button { border: 1px solid color-mix(in srgb, var(--brand-text) 45%, var(--line)); color: var(--brand-text); background: #fff; border-radius: 999px; padding: 6px 12px; font-size: 13.5px; line-height: 1.3; }
.quick button:hover { background: color-mix(in srgb, var(--brand) 8%, #fff); }
.quick button:focus-visible { outline: 2px solid var(--brand-text); outline-offset: 2px; }
.note { margin: 0 14px 10px; padding: 8px 12px; border-radius: 10px; background: #fdecea; color: #8a1c12; font-size: 13.5px; flex: none; }
.note[hidden] { display: none; }
.composer { display: flex; gap: 8px; align-items: flex-end; padding: 10px 12px; border-top: 1px solid var(--line); flex: none; }
.composer textarea { flex: 1; min-width: 0; resize: none; border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; font-size: 16px; line-height: 1.4; height: 44px; max-height: 120px; background: var(--bg); }
.composer textarea:focus { outline: 2px solid var(--brand-text); outline-offset: -1px; border-color: transparent; background: #fff; }
.send { width: 44px; height: 44px; border-radius: 12px; border: 0; background: var(--brand); color: var(--on-brand); display: grid; place-items: center; flex: none; }
.send:focus-visible { outline: 2px solid var(--brand-text); outline-offset: 2px; }
.send:disabled { opacity: .45; cursor: default; }
.foot { margin: 0; padding: 0 12px 8px; padding-bottom: max(8px, env(safe-area-inset-bottom, 0px)); font-size: 11.5px; color: var(--muted); text-align: center; flex: none; }
</style>
</head>
<body>
<div class="card">
  <header class="head">
    <div class="avatar" aria-hidden="true">${esc(config.initials)}</div>
    <div class="who">
      <h1>${esc(config.name)}</h1>
      <p>Virtual assistant · replies right away</p>
    </div>
    <button class="hbtn" id="restart" type="button" aria-label="Start a new chat" title="Start a new chat">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>
    </button>
    <button class="hbtn" id="close" type="button" aria-label="Close chat" title="Close chat">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
    </button>
  </header>
  <div class="log" id="log" role="log" aria-live="polite" aria-label="Conversation"></div>
  <div class="quick" id="quick" role="group" aria-label="Suggested questions"></div>
  <p class="note" id="note" role="alert" hidden></p>
  <form class="composer" id="form">
    <label class="sr-only" for="input">Type your message</label>
    <textarea id="input" rows="1" maxlength="1000" placeholder="Type your message" enterkeyhint="send" autocomplete="off"></textarea>
    <button class="send" id="send" type="submit" aria-label="Send">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
    </button>
  </form>
  <p class="foot">You're chatting with an AI assistant. Please don't share card numbers here.</p>
</div>
<script nonce="${nonce}">
(function () {
  "use strict";
  var CFG = ${safeJson(config)};
  var KEY = "ai-front-desk:" + CFG.id;
  var MAX_TURNS = 40;
  var embedded = window.parent !== window;
  if (!embedded) document.documentElement.className = "standalone";

  var log = document.getElementById("log");
  var quick = document.getElementById("quick");
  var note = document.getElementById("note");
  var form = document.getElementById("form");
  var input = document.getElementById("input");
  var sendBtn = document.getElementById("send");
  var coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  var busy = false;
  var turns = load();

  function load() {
    try {
      var t = JSON.parse(sessionStorage.getItem(KEY) || "[]");
      if (!Array.isArray(t)) return [];
      return t.filter(function (m) {
        return m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content;
      }).slice(-MAX_TURNS);
    } catch (e) { return []; }
  }
  function save() {
    try { sessionStorage.setItem(KEY, JSON.stringify(turns)); } catch (e) { /* private mode: chat still works */ }
  }

  function add(kind, text) {
    var row = document.createElement("div");
    row.className = "msg " + kind;
    var who = document.createElement("span");
    who.className = "sr-only";
    who.textContent = kind === "customer" ? "You: " : CFG.name + ": ";
    row.appendChild(who);
    row.appendChild(document.createTextNode(text));
    log.appendChild(row);
    return row;
  }
  function scrollDown() { log.scrollTop = log.scrollHeight; }

  function renderQuick() {
    quick.textContent = "";
    CFG.quickReplies.forEach(function (q) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = q;
      b.addEventListener("click", function () { send(q); });
      quick.appendChild(b);
    });
    quick.hidden = turns.length > 0 || CFG.quickReplies.length === 0;
  }

  function render() {
    log.textContent = "";
    add("agent", CFG.greeting);
    turns.forEach(function (m) { add(m.role === "user" ? "customer" : "agent", m.content); });
    renderQuick();
    scrollDown();
  }

  function grow() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight + 2, 120) + "px";
  }
  function setBusy(on) {
    busy = on;
    sendBtn.disabled = on;
    Array.prototype.forEach.call(quick.querySelectorAll("button"), function (b) { b.disabled = on; });
  }
  function showNote(text) { note.textContent = text; note.hidden = false; }
  function hideNote() { note.hidden = true; note.textContent = ""; }

  function errorText(code) {
    var call = CFG.phone ? " You can also call us at " + CFG.phone + "." : "";
    if (code === "busy" || code === "rate_limited") return "We're getting a lot of messages right now. Please try again in a minute." + call;
    if (code === "network") return "Couldn't connect. Check your internet connection and try again." + call;
    if (code === "unknown_business") return "This chat isn't available right now." + call;
    return "Sorry, something went wrong on our side. Please try again." + call;
  }

  function send(raw) {
    var text = String(raw || "").trim().slice(0, 1000);
    if (!text || busy) return;
    hideNote();
    turns.push({ role: "user", content: text });
    save();
    var mine = add("customer", text);
    quick.hidden = true;
    input.value = "";
    grow();
    setBusy(true);

    var typing = document.createElement("div");
    typing.className = "msg agent";
    typing.innerHTML = '<span class="sr-only">' + "Typing" + '</span><span class="typing" aria-hidden="true"><i></i><i></i><i></i></span>';
    log.appendChild(typing);
    scrollDown();

    var payload = turns.slice(-MAX_TURNS);
    while (payload.length && payload[0].role !== "user") payload.shift();

    fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "reply", businessId: CFG.id, messages: payload })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) { return { ok: r.ok, data: data || {} }; });
    }, function () {
      return { ok: false, data: { error: "network" } };
    }).then(function (res) {
      typing.remove();
      if (res.ok && typeof res.data.reply === "string" && res.data.reply) {
        turns.push({ role: "assistant", content: res.data.reply });
        save();
        add("agent", res.data.reply);
      } else {
        // Take the message back so the customer can send it again.
        turns.pop();
        save();
        mine.remove();
        if (!input.value) { input.value = text; grow(); }
        showNote(errorText(res.data.error));
        quick.hidden = turns.length > 0 || CFG.quickReplies.length === 0;
      }
      setBusy(false);
      scrollDown();
      if (!coarse) input.focus();
    });
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); send(input.value); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); }
  });
  input.addEventListener("input", grow);

  document.getElementById("restart").addEventListener("click", function () {
    if (busy) return;
    turns = [];
    save();
    hideNote();
    render();
    input.focus();
  });

  function closeChat() {
    if (embedded) window.parent.postMessage({ source: "ai-front-desk", type: "close" }, "*");
  }
  document.getElementById("close").addEventListener("click", closeChat);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeChat(); });

  // The bubble asks the window to put the cursor in the message box when a visitor opens it.
  window.addEventListener("message", function (e) {
    if (e.source !== window.parent || !e.data || e.data.source !== "ai-front-desk") return;
    if (e.data.type === "focus") { input.focus(); scrollDown(); }
  });

  render();
  if (!embedded && !coarse) input.focus();
})();
</script>
</body>
</html>`;
}
