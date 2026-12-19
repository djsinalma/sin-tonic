// SIN & TONIC client. Vanilla JS, no build step. All game logic and scoring live on the server;
// this file only renders state and sends player actions.

// Must match src/build.ts. A different server build makes the page reload itself.
const BUILD = "2026-12-19.1";

import * as Fx from "/fx.js?v=2026-12-19.1";
import * as Stage from "/stage.js?v=2026-12-19.1";
// Sin Radio lives on sinlash (one playlist for all three games).
Fx.setRadio("https://sinlash.sinalma-official.workers.dev/audio/radio.json");

const $app = document.getElementById("app");
const $toast = document.getElementById("toast");
const params = new URLSearchParams(location.search);
// When embedded in the shop, the theme passes the page URL so invite links point to the shop.
const SHARE_BASE = params.get("share") || location.origin + location.pathname;
const KEY = "sintonic:";

let ws = null;
let state = null;
let session = null; // { code, pid, token, name }
let clockOffset = 0;
let screenKey = "";
let retry = 0;
let retryTimer = null;
let wantSocket = false;
let ui = { categories: null, infoCat: null, draft: "" };

// ---- helpers ------------------------------------------------------------------
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "html") el.innerHTML = v; // only ever used with static strings
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  return el;
}
const pad2 = (n) => String(n).padStart(2, "0");
const me = () => state?.players.find((p) => p.id === state.me);
const isHost = () => state && state.hostId === state.me;
const byId = (id) => state.players.find((p) => p.id === id);
const nameOf = (id) => byId(id)?.name ?? "someone";
const fmt = (n) => Number(n).toLocaleString("en-US");
const avatar = (p, size) => p.avatar
  ? h("img", { class: `avatar avatar--img${size ? " avatar--" + size : ""}`, src: avSrc(p.avatar), alt: "", "aria-hidden": "true" })
  : h("span", { class: `avatar c${p.color % 8}`, "aria-hidden": "true" }, (p.name || "?")[0].toUpperCase());

// Avatar art URL, versioned so phones never keep showing an old drawing.
function avSrc(id) { return `/img/avatars/${id}.webp?v=${BUILD}`; }
const CROWN_SVG = '<svg viewBox="0 0 24 18" aria-hidden="true"><path d="M2 16 L1 4 L7 9 L12 1 L17 9 L23 4 L22 16Z" fill="#ffd84a" stroke="#121212" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="11" r="1.8" fill="#fc048c"/></svg>';
function crownIcon(cls = "") { const el = h("span", { class: `crown ${cls}` }); el.innerHTML = CROWN_SVG; return el; }

// Character-select roster (art in /img/avatars).
const ROSTER = [
  {
    "id": "sin-alma",
    "name": "Sin Alma",
    "tag": "your idol's favorite dj. born to sin!",
    "crown": "king"
  },
  {
    "id": "fur-fifi",
    "name": "SixSeven",
    "tag": "Arrived Friday, leaves Tuesday",
    "crown": "queen"
  },
  {
    "id": "tracksuit-tobi",
    "name": "Parasexx",
    "tag": "Whistle at every drop",
    "crown": "king"
  },
  {
    "id": "kinky-karo",
    "name": "Kinky K",
    "tag": "Knows every darkroom by name, position and taste.",
    "crown": "queen"
  },
  {
    "id": "latex-lana",
    "name": "Latex Lana",
    "tag": "Dress code is a lifestyle",
    "crown": "queen"
  },
  {
    "id": "afterhours-andy",
    "name": "Afterhours Arti",
    "tag": "Still going, somehow",
    "crown": "king"
  },
  {
    "id": "wodka-willy",
    "name": "Wodka Willy",
    "tag": "Just one more round",
    "crown": "king"
  },
  {
    "id": "hinge-heidi",
    "name": "Hinge Heidi",
    "tag": "Swiping between sets",
    "crown": "queen"
  },
  {
    "id": "poly-pascal",
    "name": "Poly Pascal",
    "tag": "Brought his partner, her partner and their partner",
    "crown": "king"
  },
  {
    "id": "horny-hannah",
    "name": "Horny Hannah",
    "tag": "Already flirting with the bouncer",
    "crown": "queen"
  },
  {
    "id": "sidequest-simon",
    "name": "Sidequest Simon",
    "tag": "Went for a lighter, came back with a band",
    "crown": "king"
  },
  {
    "id": "promiscuous-phil",
    "name": "Promiscuous P",
    "tag": "Shirt off by the second drop",
    "crown": "king"
  },
  {
    "id": "acrobatic-anna",
    "name": "Acrobatic Anna",
    "tag": "Best moves, right behind the decks",
    "crown": "queen"
  },
  {
    "id": "rambling-rosalie",
    "name": "Rambling Rosalie",
    "tag": "Long story short... it's not short",
    "crown": "queen"
  },
  {
    "id": "ursa",
    "name": "Kuma",
    "tag": "Free hugs, all night long",
    "crown": "queen"
  },
  {
    "id": "vesper",
    "name": "Vesper",
    "tag": "Only comes out after dark",
    "crown": "queen"
  }
];

const FORMAT_LABEL = { mc: "Multiple choice", tf: "True or false", year: "Guess the year", who: "Who am I?", track: "Track ID", closest: "Closest wins" };
const DIFF_LABEL = ["", "Easy", "Medium", "Hard", "Expert"];
const LETTERS = ["A", "B", "C", "D"];

// Category pack motifs, bold-outline icons (viewBox 0 0 64 64).
const MOTIFS = {
  tower: `<line x1="32" y1="2" x2="32" y2="14" stroke="#121212" stroke-width="3"/><path d="M29 14 L35 14 L36 30 L28 30Z" fill="#d9d9e6" stroke="#121212" stroke-width="2.5"/><circle cx="32" cy="32" r="10" fill="#fc048c" stroke="#121212" stroke-width="3"/><path d="M24 31 L40 31" stroke="#121212" stroke-width="2"/><g fill="#00e0ff"><rect x="26" y="33" width="3" height="3"/><rect x="31" y="33" width="3" height="3"/><rect x="36" y="33" width="2" height="3"/></g><path d="M29 42 L35 42 L38 62 L26 62Z" fill="#d9d9e6" stroke="#121212" stroke-width="2.5"/><path d="M50 10 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2z" fill="#fff"/>`,
  tower2: `<path d="M8 62 L14 30 L22 30 L26 62Z" fill="#b8bcc8" stroke="#121212" stroke-width="2.5"/><path d="M30 62 C34 44 30 30 34 14 L52 14 C56 30 52 44 56 62Z" fill="#d9d9e6" stroke="#121212" stroke-width="3"/><path d="M34 14 C38 18 48 18 52 14" fill="none" stroke="#121212" stroke-width="2"/><path d="M38 12 C34 6 40 2 44 6 C46 0 54 2 52 8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><rect x="40" y="40" width="6" height="8" fill="#00e0ff" stroke="#121212" stroke-width="2"/><rect x="15" y="40" width="5" height="6" fill="#fc048c"/>`,
  vinyl: `<circle cx="32" cy="32" r="27" fill="#121212" stroke="#121212" stroke-width="3"/><circle cx="32" cy="32" r="22" fill="none" stroke="#3a3a3a" stroke-width="1.5"/><circle cx="32" cy="32" r="16" fill="none" stroke="#3a3a3a" stroke-width="1.5"/><circle cx="32" cy="32" r="10" fill="#fc048c" stroke="#121212" stroke-width="2"/><circle cx="32" cy="32" r="2.5" fill="#fff"/><path d="M14 20 A22 22 0 0 1 26 11" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.7"/><path d="M54 8 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2z" fill="#00e0ff"/>`,
  lightning: `<path d="M38 2 L12 36 L30 36 L24 62 L52 24 L34 24 L42 2Z" fill="#ffd84a" stroke="#121212" stroke-width="3" stroke-linejoin="round"/><path d="M36 8 L22 30" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>`,
  discoball: `<line x1="32" y1="2" x2="32" y2="12" stroke="#121212" stroke-width="3"/><circle cx="32" cy="34" r="22" fill="#d9d9e6" stroke="#121212" stroke-width="3"/><g stroke="#121212" stroke-width="1.6" fill="none"><ellipse cx="32" cy="34" rx="22" ry="8"/><ellipse cx="32" cy="34" rx="22" ry="16"/><ellipse cx="32" cy="34" rx="8" ry="22"/><ellipse cx="32" cy="34" rx="16" ry="22"/></g><g fill="#00e0ff"><rect x="20" y="24" width="5" height="5"/><rect x="38" y="38" width="5" height="5"/></g><g fill="#fc048c"><rect x="34" y="20" width="5" height="5"/><rect x="22" y="40" width="5" height="5"/></g><path d="M52 10 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2z" fill="#fff"/>`,
  headphones: `<path d="M10 40 C10 16 54 16 54 40" fill="none" stroke="#121212" stroke-width="8" stroke-linecap="round"/><path d="M10 40 C10 16 54 16 54 40" fill="none" stroke="#fc048c" stroke-width="4" stroke-linecap="round"/><rect x="4" y="36" width="16" height="22" rx="6" fill="#00e0ff" stroke="#121212" stroke-width="3"/><rect x="44" y="36" width="16" height="22" rx="6" fill="#00e0ff" stroke="#121212" stroke-width="3"/><path d="M26 44 l4 -10 l4 16 l4 -10 l3 4" stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`,
  smiley: `<circle cx="32" cy="32" r="26" fill="#ffd84a" stroke="#121212" stroke-width="3"/><ellipse cx="23" cy="26" rx="3.5" ry="6" fill="#121212"/><ellipse cx="41" cy="26" rx="3.5" ry="6" fill="#121212"/><path d="M16 36 C20 50 44 50 48 36" fill="none" stroke="#121212" stroke-width="3.5" stroke-linecap="round"/><path d="M14 34 L18 38 M50 34 L46 38" stroke="#121212" stroke-width="3" stroke-linecap="round"/>`,
  cassette: `<rect x="4" y="14" width="56" height="38" rx="4" fill="#fc048c" stroke="#121212" stroke-width="3"/><rect x="12" y="20" width="40" height="14" rx="3" fill="#fff" stroke="#121212" stroke-width="2"/><circle cx="22" cy="27" r="4" fill="#121212"/><circle cx="42" cy="27" r="4" fill="#121212"/><path d="M16 52 L20 42 L44 42 L48 52" fill="#d9d9e6" stroke="#121212" stroke-width="2.5"/><rect x="12" y="36" width="40" height="3" fill="#00e0ff"/>`,
  laser: `<g stroke-width="2.5" stroke-linecap="round"><line x1="32" y1="56" x2="4" y2="6" stroke="#fc048c"/><line x1="32" y1="56" x2="18" y2="4" stroke="#00e0ff"/><line x1="32" y1="56" x2="32" y2="2" stroke="#ffd84a"/><line x1="32" y1="56" x2="46" y2="4" stroke="#00e0ff"/><line x1="32" y1="56" x2="60" y2="6" stroke="#fc048c"/></g><rect x="22" y="52" width="20" height="10" rx="2" fill="#d9d9e6" stroke="#121212" stroke-width="2.5"/><circle cx="32" cy="56" r="3" fill="#fff"/>`,
  speaker: `<rect x="12" y="4" width="40" height="56" rx="4" fill="#2a2a2a" stroke="#121212" stroke-width="3"/><circle cx="32" cy="18" r="8" fill="#121212" stroke="#fc048c" stroke-width="2.5"/><circle cx="32" cy="42" r="14" fill="#121212" stroke="#00e0ff" stroke-width="3"/><circle cx="32" cy="42" r="5" fill="#3a3a3a"/>`,
};

function pack(c, { selected = false, onclick = null } = {}) {
  return h(onclick ? "button" : "div", {
    class: `pack pack--${c.color || "pink"} ${selected ? "is-on" : ""}`, onclick, type: onclick ? "button" : null,
    "aria-pressed": onclick ? String(selected) : null, "aria-label": `${c.name} category`,
  },
    h("span", { class: "pack__body" },
      h("img", { class: "pack__logo", src: `/img/sintonic-logo.svg?v=${BUILD}`, alt: "" }),
      h("span", { class: "pack__art", html: `<svg viewBox="0 0 64 64" aria-hidden="true">${MOTIFS[c.art] || MOTIFS.vinyl}</svg>` }),
      h("span", { class: "pack__name" }, c.name),
      h("span", { class: "pack__count" }, `${c.questions ?? "?"} questions`),
    ),
    h("span", { class: "pack__shine", "aria-hidden": "true" }),
    selected ? h("span", { class: "pack__check", "aria-hidden": "true" }, "✓") : null,
  );
}

function toast(msg, ms = 2600) {
  $toast.textContent = msg;
  $toast.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => ($toast.hidden = true), ms);
}

function saveSession() { if (session) localStorage.setItem(KEY + session.code, JSON.stringify(session)); localStorage.setItem(KEY + "name", session?.name || ""); }
function loadSession(code) { try { return JSON.parse(localStorage.getItem(KEY + code) || "null"); } catch { return null; } }

function send(msg) { if (ws?.readyState === 1) ws.send(JSON.stringify(msg)); else toast("Reconnecting…"); }

// ---- connection ---------------------------------------------------------------
function connect() {
  wantSocket = true;
  clearTimeout(retryTimer);
  if (ws && ws.readyState <= 1) { ws.onclose = null; ws.close(); }
  const proto = location.protocol === "https:" ? "wss" : "ws";
  ws = new WebSocket(`${proto}://${location.host}/api/rooms/${session.code}/ws`);
  ws.onopen = () => {
    retry = 0;
    ws.send(JSON.stringify(session.present ? { t: "present" } : { t: "join", name: session.name, pid: session.pid, token: session.token }));
  };
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.build && msg.build !== BUILD) {
      // Old page open in a tab: reload once to get the current game.
      const key = KEY + "reloaded:" + msg.build;
      if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, "1"); location.reload(); return; }
    }
    if (msg.t === "welcome" && msg.screen) { /* Presentation Mode: nothing to remember */ }
    else if (msg.t === "welcome") { session.pid = msg.pid; session.token = msg.token; saveSession(); }
    else if (msg.t === "state") {
      clockOffset = msg.serverNow - Date.now();
      const prev = state;
      state = msg;
      if (state.screen) stageOnState(prev, state);
      render();
      fxOnState(prev, state);
    }
    else if (msg.t === "react") stageOnReact(msg);
    else if (msg.t === "error") {
      if (msg.code === "no_room" || msg.code === "full") { leave(); toast(msg.message, 4000); }
      else toast(msg.message);
    } else if (msg.t === "kicked") { leave(); toast("The host removed you from the room."); }
  };
  ws.onclose = (e) => {
    if (!wantSocket || e.code === 4404 || e.code === 4000 || e.code === 4410) return;
    retry++;
    retryTimer = setTimeout(connect, Math.min(8000, 500 * 2 ** retry));
  };
}

function leave() {
  wantSocket = false;
  ws?.close();
  if (session && !session.present) localStorage.removeItem(KEY + session.code);
  session = null; state = null; screenKey = "";
  Fx.radio(false); Fx.duck(false); Fx.setRole("phone");
  document.body.classList.remove("is-present", "is-present-lobby");
  history.replaceState(null, "", location.pathname + (params.get("share") ? "?share=" + encodeURIComponent(params.get("share")) : ""));
  renderHome();
}

async function joinRoom(code, name) {
  code = code.toUpperCase().replace(/[^A-Z]/g, "");
  if (code.length !== 4) return toast("Room codes have 4 letters.");
  const res = await fetch(`/api/rooms/${code}`).then((r) => r.json()).catch(() => null);
  if (!res?.exists) return toast("Room not found. Check the code.");
  const prev = loadSession(code);
  session = prev && prev.pid ? { ...prev, name: name || prev.name } : { code, name };
  saveSession();
  const u = new URL(location.href); u.searchParams.set("room", code); history.replaceState(null, "", u);
  connect();
}

async function createRoom(name) {
  const res = await fetch("/api/rooms", { method: "POST" }).then((r) => r.json()).catch(() => null);
  if (!res?.code) return toast("Couldn't open a room. Try again.");
  await joinRoom(res.code, name);
}

// ---- timer loop -----------------------------------------------------------------
function tick() {
  requestAnimationFrame(tick);
  if (!state?.phaseEndsAt) return;
  const left = Math.max(0, state.phaseEndsAt - (Date.now() + clockOffset));
  const total = tick.total || 1;
  document.querySelectorAll("[data-timer-bar]").forEach((b) => {
    b.style.transform = `scaleX(${Math.min(1, left / total)})`;
    b.classList.toggle("low", left < 5000);
  });
  document.querySelectorAll("[data-secs]").forEach((s) => {
    const n = Math.ceil(left / 1000);
    s.textContent = n;
    s.classList.toggle("low", n <= 5);
  });
  fxTick(Math.ceil(left / 1000));
  if (state.screen) Stage.tense(["question"].includes(state.phase) && left > 0 && left <= 5500);
}
requestAnimationFrame(tick);

// Players at the bar: avatars lined up behind a counter full of gin & tonics.
function barScene(players) {
  const seated = players.filter((p) => p.connected);
  const slots = Math.max(4, Math.min(12, seated.length + (seated.length < 12 ? 1 : 0)));
  const back = [], front = [];
  for (let i = 0; i < slots; i++) (i % 2 ? front : back).push(seated[i] || null);
  const seat = (p, i, row) => p
    ? h("div", { class: `seat seat--${row} ${p.id === state.me ? "is-me" : ""}`, style: `animation-delay:${-(i * 0.37).toFixed(2)}s` },
        h("img", { class: "seat__av", src: avSrc(p.avatar), alt: "" }),
        h("span", { class: "seat__name" }, p.id === state.hostId ? "★ " : "", p.name))
    : h("div", { class: `seat seat--${row} seat--empty` }, h("span", { class: "seat__ghost" }, "+"), h("span", { class: "seat__name" }, "free spot"));
  const n = Math.max(2, seated.length);
  const glasses = Array.from({ length: n }, (_, i) => `<g transform="translate(${36 + i * (328 / n)} 0)"><path d="M0 2 L14 2 L13 26 L1 26Z" fill="#9ff3ff" fill-opacity="0.75" stroke="#140a16" stroke-width="2"/><rect x="2" y="8" width="5" height="5" fill="#fff" opacity="0.7"/><circle cx="10" cy="18" r="1.4" fill="#fff"/><circle cx="6" cy="22" r="1.1" fill="#fff"/><circle cx="1" cy="3" r="5" fill="#b6ff3d" stroke="#140a16" stroke-width="1.6"/><line x1="10" y1="2" x2="16" y2="-8" stroke="#fc048c" stroke-width="2.5"/></g>`).join("");
  const counter = h("div", { class: "tablescene__table" });
  counter.innerHTML = `<svg viewBox="0 -10 400 80" preserveAspectRatio="none" aria-hidden="true"><path d="M6 28 L394 28 L398 40 L2 40Z" fill="#3a3d48" stroke="#140a16" stroke-width="3" stroke-linejoin="round"/><path d="M6 28 L394 28 L395 31 L5 31Z" fill="#fc048c" opacity="0.8"/><rect x="2" y="40" width="396" height="30" fill="#1c1d24" stroke="#140a16" stroke-width="3"/><rect x="2" y="44" width="396" height="2" fill="#00e0ff" opacity="0.6"/>${glasses}</svg>`;
  return h("div", { class: "tablescene", "aria-label": `${seated.length} players at the bar` },
    h("div", { class: "tablescene__row tablescene__row--back" }, back.map((p, i) => seat(p, i * 2, "back"))),
    counter,
    h("div", { class: "tablescene__row tablescene__row--front" }, front.map((p, i) => seat(p, i * 2 + 1, "front"))),
  );
}

function confetti() {
  const box = h("div", { class: "confetti", "aria-hidden": "true" });
  const colors = ["#fc048c", "#00e0ff", "#ffffff", "#fc048c"];
  for (let i = 0; i < 70; i++) {
    const s = h("i");
    s.style.left = Math.random() * 100 + "vw";
    s.style.background = colors[i % colors.length];
    s.style.animationDuration = 2.2 + Math.random() * 2.5 + "s";
    s.style.animationDelay = Math.random() * 0.8 + "s";
    box.append(s);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 6000);
}



function qrBox(url) {
  if (typeof qrcode !== "function") return null;
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();
  const n = qr.getModuleCount(), m = 2;
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + m} ${y + m}h1v1h-1z`;
  const box = h("figure", { class: "qr", role: "button", tabindex: "0", title: "Show big", onclick: () => qrFull(box.querySelector("svg").outerHTML) });
  box.innerHTML = `<svg viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges" role="img" aria-label="QR code to join room ${state.code}"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#121212"/></svg>`;
  box.append(h("figcaption", { class: "label" }, "scan to join · no typing"));
  return box;
}
function qrFull(svg) {
  const el = h("div", { class: "qr-full", onclick: () => el.remove() },
    h("span", { class: "eyebrow" }, "scan to join"), h("div", { class: "qr-full__code", html: svg }),
    h("span", { class: "code-box__code" }, state.code), h("span", { class: "muted" }, "Tap anywhere to close"));
  document.body.append(el);
}



// ---- screens ---------------------------------------------------------------------
function renderHome() {
  $app.replaceChildren();
  document.body.classList.add("is-home");
  const name = localStorage.getItem(KEY + "name") || "";
  const presetCode = (params.get("room") || "").toUpperCase();
  const nameIn = h("input", { class: "input", id: "name", maxlength: 16, placeholder: "Your name", autocomplete: "nickname", value: name, enterkeyhint: "next" });
  const codeIn = h("input", { class: "input input--code", id: "code", maxlength: 4, placeholder: "CODE", autocapitalize: "characters", autocomplete: "off", value: presetCode, inputmode: "text" });
  const getName = () => {
    const n = nameIn.value.trim();
    if (!n) { toast("Pick a name first."); nameIn.focus(); return null; }
    return n;
  };
  $app.append(h("section", { class: "screen" },
    h("div", { class: "logo" },
      h("h1", { class: "logo__mark" }, h("img", { src: `/img/sintonic-logo.svg?v=${BUILD}`, alt: "SIN & TONIC: The Underground Pub Quiz", width: 640, height: 236 })),
      h("p", { class: "logo__tag" }, "Berlin nights, club legends, ", h("b", {}, "40 years of rave.")),
    ),
    h("div", { class: "card home-join" },
      h("label", { class: "label", for: "name" }, "Your name"),
      nameIn,
      presetCode
        ? h("button", { class: "btn", onclick: () => { const n = getName(); if (n) joinRoom(codeIn.value, n); } }, `Join room ${presetCode}`)
        : h("button", { class: "btn", onclick: () => { const n = getName(); if (n) createRoom(n); } }, "Host a quiz"),
      h("div", { class: "divider pixel" }, presetCode ? "or other code" : "or join one"),
      h("div", { class: "row" },
        codeIn,
        h("button", { class: "btn btn--ghost", style: "width:auto;flex:none", onclick: () => { const n = getName(); if (n) joinRoom(codeIn.value, n); } }, "Join"),
      ),
    ),
    h("details", { class: "card" },
      h("summary", { class: "row", style: "justify-content:space-between" }, h("span", { class: "eyebrow" }, "How to play"), h("span", { class: "pixel muted" }, "+")),
      h("ol", { class: "steps" },
        h("li", {}, h("span", { class: "pixel" }, "01"), h("span", {}, "Solo or with up to 12 friends. Everyone answers on their own phone.")),
        h("li", {}, h("span", { class: "pixel" }, "02"), h("span", {}, "Five rounds from Warm-Up to The Final Drop: Berlin nightlife, techno, house, trance, labels and legendary clubs.")),
        h("li", {}, h("span", { class: "pixel" }, "03"), h("span", {}, "Multiple choice, true or false, guess the year, Who Am I?, Track ID and Closest Wins.")),
        h("li", {}, h("span", { class: "pixel" }, "04"), h("span", {}, "Harder questions score more. Fast answers and streaks earn bonus points. The final round counts double.")),
      ),
    ),
    h("button", { class: "card present-entry", onclick: () => renderPresentSetup() },
      tvIcon("tv--lg"),
      h("span", {}, h("span", { class: "eyebrow" }, "Presentation Mode"), h("span", { class: "present-entry__txt" }, "Cast the quiz to a TV or beamer. This screen hosts, everyone answers on their phone.")),
      h("span", { class: "pixel muted" }, ">")),
    h("p", { class: "foot" }, h("a", { href: "https://sinalma.berlin", target: "_blank", rel: "noopener" }, "a sin alma game · sin in paradise")),
  ));
}

function hud(withTimer = true) {
  const idx = state.round ? state.round.index : -1;
  return h("div", { class: "hud-wrap" },
    h("div", { class: "hud" },
      h("div", { class: "pips", "aria-label": `Round ${idx + 1} of ${state.plan.length}` },
        state.plan.map((r, i) => h("span", { class: `pip ${i < idx ? "done" : i === idx ? "now" : ""} ${r.multiplier > 1 ? "pip--x2" : ""}` }))),
      h("div", { class: "row" },
        isHost() && ["intro", "question", "reveal", "results"].includes(state.phase)
          ? h("button", { class: "btn btn--ghost btn--small", onclick: () => send({ t: "skip" }), title: "Host: skip to the next step" }, "skip >") : null,
        withTimer && state.phaseEndsAt ? h("span", { class: "secs", "data-secs": "" }, "") : null,
        h("span", { class: "score-chip" }, `${fmt(me()?.score ?? 0)} pts`),
      ),
    ),
    withTimer && state.phaseEndsAt ? h("div", { class: "timer" }, h("div", { class: "timer__bar", "data-timer-bar": "" })) : null,
  );
}

// Host setup: a small option picker that sends the whole options object.
function optionRow(label, key, choices, host) {
  const cur = state.options[key];
  return h("div", { class: "opt" },
    h("span", { class: "label" }, label),
    h("div", { class: "chips" }, choices.map(([value, text]) => h("button", {
      class: "chip", "aria-pressed": String(cur === value), disabled: !host,
      onclick: () => send({ t: "options", options: { ...state.options, [key]: value } }),
    }, text))));
}

const SCORING_INFO = {
  classic: "Easy 100 · Medium 200 · Hard 300 · Expert 400. Up to +100 for speed, +50 for every 3 in a row. Final round x2.",
  chill: "Points by difficulty and streaks, no speed bonus. Take your time, finish your drink.",
  flat: "Every right answer is worth 100. No bonuses, only the final round counts double.",
};

function renderLobby() {
  const host = isHost();
  const players = state.players;
  if (!ui.categories) {
    ui.categories = [];
    fetch("/api/categories").then((r) => r.json()).then((c) => { ui.categories = c; screenKey = ""; render(); }).catch(() => {});
  }
  const shareUrl = `${SHARE_BASE}${SHARE_BASE.includes("?") ? "&" : "?"}room=${state.code}`;
  const share = async () => {
    const data = { title: "SIN & TONIC", text: `Join my SIN & TONIC pub quiz, room ${state.code}. The Underground Pub Quiz.`, url: shareUrl };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(shareUrl); toast("Invite link copied."); }
    } catch { /* cancelled */ }
  };
  const mine = me();
  const pick = ROSTER.find((a) => a.id === mine?.avatar) || ROSTER[0];
  const o = state.options;
  const chosen = new Set(o.categoryIds || []);
  const cats = ui.categories || [];
  const shown = cats.find((d) => d.id === ui.infoCat) || cats.find((d) => chosen.has(d.id)) || cats[0];
  const toggleCat = (id) => {
    const next = new Set(chosen);
    next.has(id) ? next.delete(id) : next.add(id);
    ui.infoCat = id;
    send({ t: "options", options: { ...o, categoryIds: [...next] } });
  };
  const stepper = (key, min, max, label) => h("div", { class: "stepper" },
    h("span", { class: "label" }, label),
    h("div", { class: "row" },
      h("button", { class: "stepper__btn", disabled: !host || o[key] <= min, "aria-label": `Less ${label}`, onclick: () => send({ t: "options", options: { ...o, [key]: o[key] - 1 } }) }, "−"),
      h("span", { class: "stepper__val" }, o[key]),
      h("button", { class: "stepper__btn", disabled: !host || o[key] >= max, "aria-label": `More ${label}`, onclick: () => send({ t: "options", options: { ...o, [key]: o[key] + 1 } }) }, "+")));
  const total = state.plan.length * o.perRound;
  return h("section", { class: "screen" },
    h("div", { class: "row", style: "justify-content:space-between" },
      h("span", { class: "eyebrow" }, state.gameNo ? "back at the bar" : "lobby"),
      h("button", { class: "link", onclick: () => leave() }, "Leave"),
    ),
    h("div", { class: "code-box" },
      h("span", { class: "label" }, "Room code"),
      h("span", { class: "code-box__code" }, state.code),
      qrBox(shareUrl),
      h("button", { class: "btn btn--ghost btn--small", onclick: share }, "Invite friends"),
    ),
    presentChip(),
    h("div", { class: "card select" },
      h("span", { class: "eyebrow" }, "Choose your character"),
      h("div", { class: "select__hero" },
        h("img", { class: "select__big", src: avSrc(pick.id), alt: pick.name }),
        h("div", {}, h("p", { class: "select__name" }, pick.name), h("p", { class: "muted" }, pick.tag), h("p", { class: "pixel select__you" }, `player · ${mine?.name ?? ""}`))),
      h("div", { class: "select__grid" }, ROSTER.map((a) => {
        const others = players.filter((p) => p.avatar === a.id && p.id !== state.me);
        return h("button", { class: `select__opt ${a.id === pick.id ? "is-on" : ""}`, "aria-label": a.name, "aria-pressed": String(a.id === pick.id), onclick: () => send({ t: "avatar", id: a.id }) },
          h("img", { src: avSrc(a.id), alt: "" }),
          others.length ? h("span", { class: "select__taken" }, others.map((x) => x.name[0].toUpperCase()).join("")) : null);
      })),
    ),
    h("div", { class: "card" },
      h("div", { class: "row", style: "justify-content:space-between" },
        h("span", { class: "label" }, `Players ${players.length}/12`),
        h("span", { class: "label" }, players.length > 1 ? "ready" : "solo works too")),
      barScene(players),
      h("ul", { class: "players" }, players.map((p) =>
        h("li", { class: `player ${p.connected ? "" : "off"}` }, avatar(p),
          h("span", { class: "player__name" }, p.name),
          p.id === state.hostId ? h("span", { class: "player__tag" }, "host") : p.id === state.me ? h("span", { class: "player__tag" }, "you") : null,
          host && p.id !== state.me ? h("button", { class: "player__x", "aria-label": `Remove ${p.name}`, onclick: () => send({ t: "kick", pid: p.id }) }, "×") : null,
        ))),
    ),
    cats.length ? h("div", { class: "card" },
      h("div", { class: "row", style: "justify-content:space-between" },
        h("span", { class: "eyebrow" }, "Categories"),
        h("span", { class: "label" }, chosen.size ? `${chosen.size} picked` : "all categories")),
      h("div", { class: "packs" }, cats.map((d) => pack(d, { selected: chosen.has(d.id), onclick: host ? () => toggleCat(d.id) : () => { ui.infoCat = d.id; screenKey = ""; render(); } }))),
      shown ? h("div", { class: "deckinfo" }, h("p", { class: "deckinfo__name" }, shown.name), h("p", { class: "muted" }, shown.description || "")) : null,
      h("p", { class: "muted", style: "font-size:13px" }, host ? "Tap packs to pick categories. None picked = everything." : "The host picks the categories."),
    ) : null,
    h("div", { class: "card setup" },
      h("div", { class: "row", style: "justify-content:space-between" }, h("span", { class: "eyebrow" }, "Quiz setup"), host ? null : h("span", { class: "label" }, "host decides")),
      h("div", { class: "setup__steppers" }, stepper("rounds", 1, 8, "Rounds"), stepper("perRound", 3, 10, "Questions per round")),
      optionRow("Difficulty", "difficulty", [["auto", "Ramp up"], ["mixed", "Mixed"], ["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["expert", "Expert"]], host),
      optionRow("Question timer", "timer", [[0, "Standard"], [10, "10s"], [15, "15s"], [20, "20s"], [30, "30s"], [45, "45s"]], host),
      optionRow("Scoring", "scoring", [["classic", "Classic"], ["chill", "Chill"], ["flat", "Flat"]], host),
      h("p", { class: "muted", style: "font-size:13px" }, SCORING_INFO[o.scoring]),
    ),
    h("div", { class: "card" },
      h("div", { class: "row", style: "justify-content:space-between" }, h("span", { class: "label" }, "Tonight's running order"), h("span", { class: "label" }, `${total} questions`)),
      h("ol", { class: "runorder" }, state.plan.map((r, i) => h("li", {}, h("span", { class: "pixel" }, pad2(i + 1)), h("span", {}, r.name), r.multiplier > 1 ? h("span", { class: "tag tag--pink" }, `x${r.multiplier}`) : null))),
    ),
    h("div", { class: "sticky-cta" },
      host
        ? h("button", { class: "btn", onclick: () => send({ t: "start" }) }, players.length > 1 ? "Start the quiz" : "Start solo")
        : h("p", { class: "pixel center muted", style: "text-align:center" }, "Waiting for the host to start…"),
    ),
  );
}

function renderIntro() {
  const r = state.round;
  const diffs = r.difficulties.map((d) => DIFF_LABEL[d]).join(" · ");
  return h("section", { class: "screen" }, hud(false),
    h("div", { class: "intro" },
      h("span", { class: "intro__num" }, `Round ${pad2(r.index + 1)} / ${pad2(state.plan.length)}`),
      h("h2", { class: "intro__title" }, r.name),
      r.multiplier > 1 ? h("span", { class: "x2badge" }, `x${r.multiplier} points`) : null,
      h("p", { class: "intro__rules" }, r.tagline),
      h("p", { class: "pixel muted" }, `${r.total} questions · ${diffs}`),
      h("span", { class: "pixel muted" }, "get ready ", h("span", { "data-secs": "" }, "")),
    ),
  );
}

function metaRow(t) {
  return h("div", { class: "qmeta" },
    h("span", { class: `tag tag--fmt fmt--${t.format}` }, FORMAT_LABEL[t.format]),
    h("span", { class: "tag" }, t.category),
    h("span", { class: `tag diff--${t.difficulty}` }, DIFF_LABEL[t.difficulty]),
    h("span", { class: "qmeta__pts pixel" }, `${fmt(t.points)} pts`),
  );
}

function questionCard(t) {
  const prompt = t.format === "who" ? "Who am I?" : t.prompt;
  return h("div", { class: `card card--pink qcard qcard--${t.format}` },
    h("div", { class: "row", style: "justify-content:space-between" }, h("span", { class: "label" }, `Question ${t.number}/${state.round.total}`), state.round.multiplier > 1 ? h("span", { class: "tag tag--pink" }, `x${state.round.multiplier}`) : null),
    t.format === "track" ? h("span", { class: "trackid", "aria-hidden": "true" }, h("span", { class: "trackid__disc" }), h("span", { class: "pixel" }, "track id")) : null,
    h("p", { class: "prompt" }, prompt),
    t.unit && t.format === "closest" ? h("p", { class: "muted", style: "font-size:13px" }, `Answer in ${t.unit}. Closest guess wins.`) : null,
    t.media ? h("audio", { class: "qaudio", src: t.media, controls: true, autoplay: true, preload: "auto" }) : null,
    t.explain ? h("p", { class: "qexplain" }, h("span", { class: "qexplain__q" }, "What's that? "), t.explain) : null,
  );
}

function cluesBox(t) {
  return h("ol", { class: "clues", "data-dyn": "clues" }, Array.from({ length: t.clueCount }, (_, i) => {
    const c = t.clues[i];
    return h("li", { class: `clue ${c ? "is-on" : ""}` }, h("span", { class: "pixel clue__n" }, pad2(i + 1)), h("span", {}, c || "…"));
  }));
}

// Who has locked in (never what).
function lockStrip() {
  const people = state.players.filter((p) => p.connected || p.locked);
  const done = people.filter((p) => p.locked).length;
  return h("div", { class: "lockstrip", "data-dyn": "locks" },
    h("span", { class: "label" }, `${done}/${people.length} locked in`),
    h("div", { class: "lockstrip__list" }, people.map((p) => h("span", { class: `lock ${p.locked ? "is-on" : ""}`, title: p.name }, avatar(p), p.locked ? h("span", { class: "lock__tick" }, "✓") : null))));
}

function optionButtons(t, onPick) {
  const mine = t.mine;
  const cls = t.format === "tf" ? "opts opts--tf" : t.format === "year" ? "opts opts--year" : "opts";
  return h("div", { class: cls }, t.options.map((o, i) => h("button", {
    class: `opt-btn ${mine === i ? "is-on" : ""} ${t.format === "tf" ? (i === 0 ? "opt-btn--true" : "opt-btn--false") : ""}`,
    disabled: mine !== null, "data-fx-tap": "off", onclick: () => onPick(i),
  }, t.format === "tf" || t.format === "year" ? null : h("span", { class: "opt-btn__key" }, LETTERS[i]), h("span", { class: "opt-btn__text" }, o))));
}

function renderQuestion() {
  const t = state.turn;
  const pickOpt = (i) => { if (t.mine === null) { Fx.fx("lock"); send({ t: "answer", v: i }); } };
  const parts = [hud(), metaRow(t), questionCard(t)];
  if (t.format === "who") parts.push(cluesBox(t));
  if (t.format === "closest") {
    if (t.mine === null) {
      const inp = h("input", { class: "input input--num", type: "text", inputmode: "decimal", placeholder: "Your guess", value: ui.draft, autocomplete: "off", enterkeyhint: "send" });
      const go = () => {
        const v = Number(String(inp.value).replace(/[\s,]/g, "").replace(/(\d)\.(\d{3})(?!\d)/g, "$1$2"));
        if (!inp.value.trim() || !Number.isFinite(v)) { toast("Type a number."); inp.focus(); return; }
        ui.draft = "";
        Fx.fx("lock");
        send({ t: "answer", v });
      };
      inp.addEventListener("input", () => (ui.draft = inp.value));
      inp.addEventListener("keydown", (e) => e.key === "Enter" && go());
      parts.push(h("div", { class: "closest" }, inp, t.unit ? h("span", { class: "closest__unit" }, t.unit) : null), h("button", { class: "btn", "data-fx-tap": "off", onclick: go }, "Lock it in"));
      setTimeout(() => inp.focus({ preventScroll: true }), 50);
    } else {
      parts.push(h("div", { class: "locked" }, h("div", { class: "locked__icon" }, "✓"), h("p", { class: "pixel" }, `${fmt(t.mine)} ${t.unit || ""}`), h("p", { class: "muted" }, "Locked in. Closest guess wins.")));
    }
  } else {
    parts.push(optionButtons(t, pickOpt));
    parts.push(h("p", { class: "muted", style: "text-align:center;font-size:13px" }, t.mine !== null ? "Locked in. No take-backs." : state.scoring?.mode === "classic" ? "Faster answers score a bigger bonus." : "Take your time."));
  }
  parts.push(lockStrip());
  return h("section", { class: "screen" }, parts);
}

function myResultCard(res, mult) {
  if (!res) return null;
  if (res.v === null) return h("div", { class: "card result-card result-card--miss" }, h("span", { class: "eyebrow" }, "too slow"), h("p", { class: "result-card__big" }, "No answer"), h("p", { class: "muted" }, "The bartender didn't hear you."));
  if (!res.correct && !res.pts) return h("div", { class: "card result-card result-card--miss" }, h("span", { class: "eyebrow" }, "wrong"), h("p", { class: "result-card__big" }, "Not quite"), h("p", { class: "muted" }, state.turn.format === "closest" ? `You were ${fmt(res.dist)} off.` : "Next one's yours."));
  const bits = [];
  if (res.base) bits.push(`${fmt(res.base)} ${state.turn.format === "closest" && !res.correct ? "close call" : "base"}`);
  if (res.speed) bits.push(`+${res.speed} speed`);
  if (res.streak) bits.push(`+${res.streak} streak`);
  if (mult > 1) bits.push(`x${mult} final`);
  return h("div", { class: `card result-card ${res.correct ? "result-card--hit" : "result-card--near"}` },
    h("span", { class: "eyebrow" }, res.correct ? (state.turn.format === "closest" ? (res.dist === 0 ? "bang on!" : "closest!") : "correct!") : `${res.rank === 2 ? "2nd" : "3rd"} closest`),
    h("p", { class: "result-card__big" }, `+${fmt(res.pts)}`),
    h("p", { class: "muted" }, bits.join(" · ")),
    res.streak ? h("p", { class: "pixel streak" }, `🔥 ${me()?.streak ?? 3} in a row`) : null);
}

function renderReveal() {
  const t = state.turn;
  const st = t.stats || { picks: [], answered: 0, correct: 0, total: 0 };
  const results = t.results || {};
  const mine = results[state.me];
  const parts = [hud(), metaRow(t), questionCard(t)];
  if (t.format === "who") parts.push(cluesBox(t));
  if (t.format === "closest") {
    const guesses = Object.entries(results).filter(([, r]) => r.v !== null).sort((a, b) => a[1].dist - b[1].dist);
    parts.push(h("div", { class: "card answer-card" }, h("span", { class: "label" }, "The answer"), h("p", { class: "answer-card__num" }, `${fmt(t.answer)}${t.unit ? " " + t.unit : ""}`)));
    if (guesses.length) parts.push(h("ol", { class: "board guesses" }, guesses.map(([id, r]) => h("li", { class: id === state.me ? "me" : "" }, h("span", { class: "rank" }, pad2(r.rank)), avatar(byId(id) || { name: "?" }), h("span", {}, nameOf(id)), h("span", { class: "muted guesses__v" }, `${fmt(r.v)} (${r.dist ? "±" + fmt(r.dist) : "exact"})`), h("span", { class: "pts" }, r.pts ? `+${fmt(r.pts)}` : "0")))));
  } else {
    const max = Math.max(1, st.answered);
    parts.push(h("div", { class: `opts opts--reveal ${t.format === "tf" ? "opts--tf" : t.format === "year" ? "opts--year" : ""}` }, t.options.map((o, i) => {
      const n = st.picks[i] || 0;
      const right = i === t.answer;
      const pickers = Object.entries(results).filter(([, r]) => r.v === i).map(([id]) => byId(id)).filter(Boolean);
      return h("div", { class: `opt-btn opt-btn--reveal ${right ? "is-right" : ""} ${t.mine === i && !right ? "is-wrong" : ""}` },
        h("span", { class: "opt-btn__bar", style: `transform:scaleX(${(n / max).toFixed(3)})` }),
        t.format === "tf" || t.format === "year" ? null : h("span", { class: "opt-btn__key" }, right ? "✓" : LETTERS[i]),
        h("span", { class: "opt-btn__text" }, o),
        h("span", { class: "opt-btn__who" }, pickers.slice(0, 4).map((p) => avatar(p)), n ? h("span", { class: "pixel" }, `${Math.round((n / max) * 100)}%`) : null));
    })));
  }
  // Scratch your own score free, like a lottery ticket. It reveals itself after a few seconds.
  const rkey = `${state.gameNo}:${state.round.index}:${t.number}`;
  const card = myResultCard(mine, state.round.multiplier);
  if (card && ui.scratched !== rkey) {
    parts.push(Fx.scratch(card, { label: "scratch your score", autoMs: 4000, onReveal: () => { ui.scratched = rkey; fxMyResult(mine); } }));
  } else parts.push(card);
  const pct = st.answered ? Math.round((st.correct / st.answered) * 100) : 0;
  parts.push(h("div", { class: "statline" },
    h("span", { class: "pixel" }, `${st.correct}/${st.total} got it`), h("span", { class: "muted" }, `${pct}% correct`),
    st.fastest ? h("span", { class: "muted" }, "⚡ fastest: ", h("b", {}, nameOf(st.fastest))) : null));
  if (t.fact || t.art) parts.push(h("div", { class: `card card--fact ${t.art ? "has-art" : ""}` },
    t.art ? h("img", { class: `factart ${t.art.startsWith("p-") ? "factart--portrait" : ""}`, src: `/img/art/${t.art}.svg?v=${BUILD}`, alt: "", onerror: (e) => e.target.remove() }) : null,
    h("div", { class: "factbody" },
      h("span", { class: "eyebrow" }, t.art && t.format === "who" ? t.options[t.answer] : "liner notes"),
      t.fact ? h("p", {}, t.fact) : null)));
  parts.push(board(state.players, true, 5));
  return h("section", { class: "screen" }, parts);
}

function board(list = state.players, showGain = false, limit = 99, gainKey = null) {
  const sorted = [...list].sort((a, b) => b.score - a.score);
  let rank = 0, last = null;
  const turnRes = state.turn?.results || {};
  return h("ol", { class: "board" }, sorted.slice(0, limit).map((p, i) => {
    if (p.score !== last) { rank = i + 1; last = p.score; }
    const gain = gainKey === "round" ? p.gained : turnRes[p.id]?.pts;
    return h("li", { class: `${p.id === state.me ? "me" : ""} ${rank === 1 && p.score > 0 ? "ruler" : ""}` },
      h("span", { class: "rank" }, pad2(rank)),
      h("span", { class: "av-wrap" }, avatar(p), rank === 1 && p.score > 0 ? crownIcon("crown--on") : null),
      h("span", {}, p.name, p.streak >= 3 ? h("span", { class: "fire", title: `${p.streak} in a row` }, ` 🔥${p.streak}`) : null),
      showGain && gain ? h("span", { class: "tag tag--pink", style: "margin-left:auto" }, `+${fmt(gain)}`) : null,
      h("span", { class: "pts", style: showGain && gain ? "margin-left:10px" : "" }, fmt(p.score)));
  }));
}

function renderResults() {
  const r = state.round;
  const last = r.index + 1 >= state.plan.length;
  const roundBoard = [...state.players].sort((a, b) => (b.gained || 0) - (a.gained || 0));
  const best = roundBoard[0];
  return h("section", { class: "screen" }, hud(),
    h("span", { class: "eyebrow" }, `Round ${r.index + 1} · ${r.name} · done`),
    best && best.gained > 0 ? h("div", { class: "decree" },
      h("div", { class: "decree__av" }, avatar(best, "xl")),
      h("span", { class: "eyebrow" }, "round winner"),
      h("h2", { class: "podium__name" }, best.name),
      h("p", { class: "muted" }, `+${fmt(best.gained)} this round${last ? " · final scores incoming" : ""}`)) : h("p", { class: "muted" }, "Tough round. Nobody scored."),
    h("h2", { class: "h2" }, "leaderboard"),
    board(state.players, true, 99, "round"),
    r.recap ? h("div", { class: "card" }, h("span", { class: "label" }, "Round recap"),
      h("ol", { class: "recap" }, r.recap.map((q, i) => h("li", {},
        h("span", { class: "pixel recap__n" }, pad2(i + 1)),
        h("span", { class: "recap__q" }, q.format === "who" ? `Who am I? → ${q.answer}` : q.prompt, h("span", { class: "muted recap__a" }, q.format === "who" ? "" : ` → ${q.answer}`)),
        h("span", { class: `recap__pct ${q.correct === 0 ? "is-zero" : ""}` }, `${q.correct}/${q.total}`))))) : null,
  );
}

function awards(players) {
  const out = [];
  const top = (key, min = 1) => { const best = Math.max(...players.map((p) => p[key] || 0)); return best >= min ? [players.filter((p) => (p[key] || 0) === best), best] : [[], 0]; };
  const [fast, fastV] = top("speedTotal");
  if (fast.length) out.push(["⚡", "Fastest fingers", fast, `${fmt(fastV)} speed bonus`]);
  const [streak, streakV] = top("bestStreak", 3);
  if (streak.length) out.push(["🔥", "Longest streak", streak, `${streakV} in a row`]);
  const acc = players.filter((p) => p.answered >= 3).map((p) => ({ p, a: p.correct / p.answered }));
  const bestAcc = Math.max(0, ...acc.map((x) => x.a));
  if (bestAcc > 0) out.push(["🎯", "Sharpshooter", acc.filter((x) => x.a === bestAcc).map((x) => x.p), `${Math.round(bestAcc * 100)}% right`]);
  const cats = new Set(players.flatMap((p) => Object.keys(p.catCorrect || {})));
  for (const c of cats) {
    const best = Math.max(...players.map((p) => p.catCorrect?.[c] || 0));
    if (best >= 2 && players.length > 1) out.push(["💿", c, players.filter((p) => (p.catCorrect?.[c] || 0) === best), `${best} right`]);
  }
  return out;
}

function renderFinal() {
  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  const top = sorted[0]?.score ?? 0;
  const winners = sorted.filter((p) => p.score === top);
  setTimeout(confetti, 200);
  const list = awards(state.players);
  return h("section", { class: "screen" },
    h("div", { class: "podium" },
      h("span", { class: "podium__crown" }, winners.length > 1 ? "shared victory" : state.players.length > 1 ? "quiz champion" : "your score"),
      h("div", { class: "podium__avatars" }, winners.map((w) => h("span", { class: "av-wrap" }, avatar(w, "xl"), crownIcon("crown--xl")))),
      h("h2", { class: "podium__name" }, winners.map((w) => w.name).join(" & ")),
      h("p", { class: "pixel muted" }, `${fmt(top)} points · sin in paradise`),
    ),
    h("span", { class: "label" }, "Final rankings"),
    h("ol", { class: "board board--final" }, sorted.map((p, i) => h("li", { class: p.id === state.me ? "me" : "" },
      h("span", { class: "rank" }, pad2(sorted.findIndex((x) => x.score === p.score) + 1)), avatar(p),
      h("span", { class: "board__name" }, p.name, h("span", { class: "muted board__sub" }, `${p.correct}/${p.answered || 0} right · ${p.roundScores.map((x) => fmt(x)).join(" / ")}`)),
      h("span", { class: "pts" }, fmt(p.score))))),
    list.length ? h("div", { class: "card" }, h("span", { class: "label" }, "Awards"),
      h("ul", { class: "awards" }, list.map(([icon, title, who, note]) => h("li", {}, h("span", { class: "awards__icon" }, icon),
        h("span", { class: "awards__t" }, h("b", {}, title), h("span", { class: "muted" }, `${who.map((p) => p.name).join(" & ")} · ${note}`)))))) : null,
    h("div", { class: "sticky-cta", style: "display:grid;gap:10px" },
      isHost() ? h("button", { class: "btn", onclick: () => send({ t: "again" }) }, "Another round of G&Ts") : h("p", { class: "pixel muted", style: "text-align:center" }, "The host can start a rematch"),
      h("button", { class: "btn btn--ghost", onclick: () => leave() }, "Leave room"),
    ),
  );
}

// ---- Presentation Mode ------------------------------------------------------------------
// A big screen (TV, beamer, laptop on HDMI) that hosts the pub quiz without playing: room code + QR,
// every question with its options and clues, the reveal with who picked what, and the leaderboard.
// Players answer on their phones.
const TV_SVG = '<svg viewBox="0 0 24 20" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M7 19h10M12 15v4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M6 6h4M6 9.5h7" stroke="#fc048c" stroke-width="2" stroke-linecap="round"/></svg>';
function tvIcon(cls = "") { const el = h("span", { class: `tv ${cls}` }); el.innerHTML = TV_SVG; return el; }
const presentUrl = (code) => `${location.origin}/?present=${code}${params.get("share") ? "&share=" + encodeURIComponent(params.get("share")) : ""}`;
const joinUrl = () => `${SHARE_BASE}${SHARE_BASE.includes("?") ? "&" : "?"}room=${state.code}`;
const shortUrl = (u) => { try { const x = new URL(u); return (x.host + x.pathname).replace(/\/$/, ""); } catch { return u; } };
const LOGO = () => `/img/sintonic-logo.svg?v=${BUILD}`;
function qrSvg(text) {
  if (typeof qrcode !== "function") return "";
  const qr = qrcode(0, "M"); qr.addData(text); qr.make();
  const n = qr.getModuleCount(), q = 2;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + q} ${r + q}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + q * 2} ${n + q * 2}" shape-rendering="crispEdges" role="img" aria-label="QR code to join"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#121212"/></svg>`;
}

// Chip in the phone lobby: open the room on a TV, and see whether a screen is connected.
function presentChip() {
  const on = (state.screens || 0) > 0;
  return h("div", { class: `present-chip ${on ? "is-on" : ""}` },
    tvIcon(),
    h("span", { class: "present-chip__txt" }, h("b", {}, "Presentation Mode"), h("span", { class: "muted" }, on ? " · screen connected" : " · show the quiz on a TV or beamer")),
    h("a", { class: "btn btn--ghost btn--small", href: presentUrl(state.code), target: "_blank", rel: "noopener" }, on ? "Open again" : "Open"));
}

function renderPresentSetup() {
  $app.replaceChildren();
  document.body.classList.add("is-home");
  const codeIn = h("input", { class: "input input--code", maxlength: 4, placeholder: "CODE", autocapitalize: "characters", autocomplete: "off", value: (params.get("room") || "").toUpperCase() });
  const go = async (code) => {
    code = String(code || "").toUpperCase().replace(/[^A-Z]/g, "");
    if (code.length !== 4) return toast("Room codes have 4 letters.");
    const res = await fetch(`/api/rooms/${code}`).then((r) => r.json()).catch(() => null);
    if (!res?.exists) return toast("Room not found. Check the code.");
    startPresent(code);
  };
  const create = async () => {
    const res = await fetch("/api/rooms", { method: "POST" }).then((r) => r.json()).catch(() => null);
    if (!res?.code) return toast("Couldn't open a room. Try again.");
    startPresent(res.code);
  };
  $app.append(h("section", { class: "screen" },
    h("div", { class: "row", style: "justify-content:space-between" }, h("span", { class: "eyebrow" }, "presentation mode"), h("button", { class: "link", onclick: () => renderHome() }, "Back")),
    h("div", { class: "logo" }, h("h1", { class: "logo__mark" }, h("img", { src: LOGO(), alt: "SIN & TONIC", width: 640, height: 236 }))),
    h("div", { class: "card home-join" },
      h("div", { class: "row" }, tvIcon("tv--lg"), h("p", { style: "margin:0" }, "Put this screen on a TV or beamer. It doesn't play: it shows the room code, every question, the clues, the answers and the leaderboard while everyone answers on their phone. Track IDs play their audio here.")),
      h("button", { class: "btn", onclick: create }, "Open a new room on this screen"),
      h("div", { class: "divider pixel" }, "or show a room"),
      h("div", { class: "row" }, codeIn, h("button", { class: "btn btn--ghost", style: "width:auto;flex:none", onclick: () => go(codeIn.value) }, "Show")),
      h("p", { class: "muted", style: "font-size:13px;margin:0" }, "Tip: press F for fullscreen. The first player who joins becomes the host and starts the quiz."),
    ),
  ));
}

function startPresent(code) {
  session = { code, present: true };
  const u = new URL(location.href); u.searchParams.delete("room"); u.searchParams.set("present", code); history.replaceState(null, "", u);
  document.body.classList.add("is-present");
  Fx.setRole("screen");
  keepAwake();
  connect();
}

// Keep the TV from going to sleep while the game runs.
async function keepAwake() {
  try { keepAwake.lock = await navigator.wakeLock?.request("screen"); } catch { /* not supported */ }
}
document.addEventListener("visibilitychange", () => { if (session?.present && document.visibilityState === "visible") keepAwake(); });
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
document.addEventListener("keydown", (e) => { if (session?.present && (e.key === "f" || e.key === "F") && !e.target.closest?.("input,textarea")) toggleFullscreen(); });

const pAv = (p) => h("img", { src: avSrc(p.avatar), alt: "" });

function pBar() {
  const idx = state.round ? state.round.index : -1;
  const inGame = state.phase !== "lobby" && state.phase !== "final";
  return h("header", { class: "pres__bar" },
    h("img", { class: "pres__logo", src: LOGO(), alt: "SIN & TONIC" }),
    inGame ? h("div", { class: "pips pres__pips" }, state.plan.map((r, i) => h("span", { class: `pip ${i < idx ? "done" : i === idx ? "now" : ""} ${r.multiplier > 1 ? "pip--x2" : ""}` }))) : null,
    inGame && state.round ? h("span", { class: "pres__round" }, `Round ${idx + 1}/${state.plan.length} · ${state.round.name}${state.turn ? ` · Q${state.turn.number}/${state.round.total}` : ""}`) : h("span"),
    h("span", { class: "grow" }),
    state.phaseEndsAt && inGame ? h("span", { class: "pres__secs secs", "data-secs": "" }, "") : null,
    state.phase !== "lobby" ? h("span", { class: "pres__code" }, h("span", { class: "muted" }, shortUrl(SHARE_BASE) + " · "), h("b", {}, state.code)) : null,
    h("button", { class: "pres__fs", onclick: toggleFullscreen, title: "Fullscreen (F)", "aria-label": "Fullscreen" }, "⛶"),
  );
}

function pFrame(phase, ...stage) {
  return h("section", { class: `pres pres--${phase}` },
    pBar(),
    h("main", { class: "pres__stage" }, ...stage),
    state.phaseEndsAt && phase !== "lobby" ? h("div", { class: "timer pres__timer" }, h("div", { class: "timer__bar", "data-timer-bar": "" })) : null,
  );
}

function pPlayer(p, { done = null, sub = null, big = false } = {}) {
  return h("div", { class: `pp ${big ? "pp--big" : ""} ${p.connected ? "" : "off"} ${done === true ? "is-done" : done === false ? "is-wait" : ""}` },
    h("span", { class: "pp__av av-wrap" }, pAv(p), done === true ? h("span", { class: "pp__ok" }, "✓") : null),
    h("span", { class: "pp__name" }, p.id === state.hostId && state.phase === "lobby" ? "★ " : "", p.name),
    sub != null ? h("span", { class: "pp__sub" }, sub) : null);
}

function pLobby() {
  const players = state.players.filter((p) => p.connected);
  const host = byId(state.hostId);
  const qr = h("div", { class: "pres__qr" }); qr.innerHTML = qrSvg(joinUrl());
  const o = state.options;
  const chosen = new Set(o.categoryIds || []);
  const cats = (ui.categories || []).filter((d) => chosen.has(d.id));
  if (!ui.categories) { ui.categories = []; fetch("/api/categories").then((r) => r.json()).then((c) => { ui.categories = c; screenKey = ""; render(); }).catch(() => {}); }
  return pFrame("lobby",
    h("div", { class: "pres__join" },
      h("span", { class: "eyebrow" }, "scan to join"),
      qr,
      h("span", { class: "pres__or muted" }, "or go to ", h("b", {}, shortUrl(SHARE_BASE)), " and enter"),
      h("span", { class: "pres__bigcode" }, state.code),
    ),
    h("div", { class: "pres__side" },
      h("div", { class: "row", style: "justify-content:space-between" },
        h("span", { class: "pres__h" }, state.gameNo ? "back at the bar" : "tonight's quizzers"),
        h("span", { class: "pres__count" }, `${players.length}/12`)),
      players.length
        ? h("div", { class: "pres__roster" }, players.map((p) => pPlayer(p, { big: true })))
        : h("p", { class: "pres__empty muted" }, "Nobody here yet. Grab your phone and scan the code."),
      h("div", { class: "pres__info" },
        h("p", {}, players.length ? (host ? `${host.name} starts the quiz on their phone.` : "Ready when you are.") : "1 to 12 players. Teams welcome: share a phone."),
        h("ol", { class: "pres__runorder" }, state.plan.map((r, i) => h("li", {}, h("span", { class: "pixel" }, pad2(i + 1)), r.name, r.multiplier > 1 ? h("span", { class: "tag tag--pink" }, `x${r.multiplier}`) : null))),
        h("p", { class: "muted" }, `${state.plan.length * o.perRound} questions · `, cats.length ? cats.map((d) => d.name).join(" · ") : "all categories", ` · ${o.scoring} scoring`),
      ),
    ),
  );
}

function pIntro() {
  const r = state.round;
  return pFrame("intro",
    h("div", { class: "pres__center" },
      h("span", { class: "intro__num" }, `Round ${pad2(r.index + 1)} / ${pad2(state.plan.length)}`),
      h("h2", { class: "intro__title pres__title" }, r.name),
      r.multiplier > 1 ? h("span", { class: "x2badge pres__x2" }, `x${r.multiplier} points`) : null,
      h("p", { class: "pres__rules" }, r.tagline),
      h("p", { class: "pixel muted" }, `${r.total} questions · ${r.difficulties.map((d) => DIFF_LABEL[d]).join(" · ")}`),
      h("span", { class: "pixel muted" }, "get ready ", h("span", { "data-secs": "" }, "")),
    ));
}

function pMeta(t) {
  return h("div", { class: "pq-meta" },
    h("span", { class: `tag tag--fmt fmt--${t.format}` }, FORMAT_LABEL[t.format]),
    h("span", { class: "tag" }, t.category),
    h("span", { class: `tag diff--${t.difficulty}` }, DIFF_LABEL[t.difficulty]),
    h("span", { class: "tag tag--pink" }, `${fmt(t.points)} pts`));
}

function pQuestionHead(t) {
  return h("div", { class: "pres__duelhead" },
    pMeta(t),
    t.format === "track" ? h("span", { class: "trackid", "aria-hidden": "true" }, h("span", { class: "trackid__disc" }), h("span", { class: "pixel" }, "track id")) : null,
    h("p", { class: "pres__prompt" }, t.format === "who" ? "Who am I?" : t.prompt),
    t.unit && t.format === "closest" ? h("p", { class: "pres__rules" }, `Answer in ${t.unit}. Closest guess wins.`) : null,
    t.explain ? h("p", { class: "pq-explain" }, h("b", {}, "What's that? "), t.explain) : null);
}

function pClues(t) {
  return h("ol", { class: "pq-clues" }, Array.from({ length: t.clueCount }, (_, i) => {
    const c = t.clues[i];
    return h("li", { class: c ? "is-on" : "" }, h("span", { class: "pixel" }, pad2(i + 1)), h("span", {}, c || "…"));
  }));
}

function pLocks() {
  const people = state.players.filter((p) => p.connected || p.locked);
  return h("div", { class: "pres__voters" }, h("span", { class: "pres__h" }, `${people.filter((p) => p.locked).length}/${people.length} locked in`), people.map((p) => pPlayer(p, { done: p.locked })));
}

function pQuestion() {
  const t = state.turn;
  const body = [];
  if (t.format === "who") body.push(pClues(t));
  if (t.format === "closest") body.push(h("div", { class: "pres__center" }, h("div", { class: "pq-closest" }, "?", t.unit ? h("span", {}, t.unit) : null), h("p", { class: "pres__rules" }, "Type your guess on your phone.")));
  else body.push(h("div", { class: `pq-opts pq-opts--${t.format} n${t.options.length}` }, t.options.map((o, i) => h("div", { class: "pq-opt", style: `animation-delay:${0.15 + i * 0.1}s` },
    t.format === "tf" || t.format === "year" ? null : h("span", { class: "pq-opt__key" }, LETTERS[i]), h("span", {}, o)))));
  return pFrame("question",
    pQuestionHead(t),
    t.media ? h("audio", { class: "pq-audio", src: t.media, controls: true, autoplay: true, preload: "auto" }) : null,
    ...body,
    pLocks());
}

function pReveal() {
  const t = state.turn;
  const st = t.stats || { picks: [], answered: 0, correct: 0, total: 0 };
  const results = t.results || {};
  const body = [];
  if (t.format === "who") body.push(pClues(t));
  if (t.format === "closest") {
    const guesses = Object.entries(results).filter(([, r]) => r.v !== null).sort((a, b) => a[1].dist - b[1].dist);
    body.push(h("div", { class: "pres__cols" },
      h("div", { class: "pres__aside" }, h("span", { class: "eyebrow" }, "the answer"), h("div", { class: "pq-closest is-answer" }, fmt(t.answer), t.unit ? h("span", {}, t.unit) : null)),
      h("ol", { class: "pres__board" }, guesses.slice(0, 4).map(([id, r], i) => h("li", { class: r.rank === 1 ? "first" : "", style: `animation-delay:${i * 0.08}s` },
        h("span", { class: "rank" }, pad2(r.rank)), h("span", { class: "av-wrap" }, pAv(byId(id) || { avatar: "" })), h("span", { class: "nm" }, nameOf(id)),
        h("span", { class: "gain" }, `${fmt(r.v)} ${r.dist ? "±" + fmt(r.dist) : "exact"}`), h("span", { class: "pts" }, r.pts ? `+${fmt(r.pts)}` : "0"))))));
  } else {
    const max = Math.max(1, st.answered);
    body.push(h("div", { class: `pq-opts pq-opts--${t.format} n${t.options.length}` }, t.options.map((o, i) => {
      const n = st.picks[i] || 0;
      const right = i === t.answer;
      const pickers = Object.entries(results).filter(([, r]) => r.v === i).map(([id]) => byId(id)).filter(Boolean);
      return h("div", { class: `pq-opt is-revealed ${right ? "is-right" : ""}` },
        h("span", { class: "pq-opt__bar", style: `transform:scaleX(${(n / max).toFixed(3)})` }),
        t.format === "tf" || t.format === "year" ? null : h("span", { class: "pq-opt__key" }, right ? "✓" : LETTERS[i]),
        h("span", {}, o),
        h("span", { class: "pq-opt__who" }, pickers.slice(0, 6).map(pAv), n ? h("b", {}, `${Math.round((n / max) * 100)}%`) : null));
    })));
  }
  const side = [];
  if (t.fact || t.art) side.push(h("div", { class: "pq-fact" },
    t.art ? h("img", { class: `pq-fact__art ${t.art.startsWith("p-") ? "is-portrait" : ""}`, src: `/img/art/${t.art}.svg?v=${BUILD}`, alt: "", onerror: (e) => e.target.remove() }) : null,
    h("div", {}, h("span", { class: "eyebrow" }, t.format === "who" ? t.options[t.answer] : "liner notes"), t.fact ? h("p", {}, t.fact) : null)));
  if (t.format !== "closest") side.push(h("div", { class: "pq-stat" },
    h("b", {}, `${st.correct}/${st.total} got it`),
    st.fastest ? h("span", {}, "⚡ fastest: ", h("b", {}, nameOf(st.fastest))) : null,
    ...Object.entries(results).filter(([, r]) => r.pts).sort((a, b) => b[1].pts - a[1].pts).slice(0, 4).map(([id, r]) => h("span", { class: "pq-stat__p" }, pAv(byId(id) || {}), nameOf(id), h("b", {}, `+${fmt(r.pts)}`)))));
  return pFrame("reveal",
    pQuestionHead({ ...t, explain: "" }),
    ...body,
    h("div", { class: "pq-under" }, side));
}

function pBoard(gainKey, limit = 12) {
  const sorted = [...state.players].filter((p) => p.connected || p.score).sort((a, b) => b.score - a.score).slice(0, limit);
  let rank = 0, last = null;
  return h("ol", { class: `pres__board ${sorted.length > 6 ? "two" : ""}` }, sorted.map((p, i) => {
    if (p.score !== last) { rank = i + 1; last = p.score; }
    const gain = gainKey === "round" ? p.gained : 0;
    return h("li", { class: `${rank === 1 && p.score > 0 ? "first" : ""}`, style: `animation-delay:${i * 0.08}s` },
      h("span", { class: "rank" }, pad2(rank)),
      h("span", { class: "av-wrap" }, pAv(p), rank === 1 && p.score > 0 ? crownIcon("crown--on") : null),
      h("span", { class: "nm" }, p.name, p.streak >= 3 ? ` 🔥${p.streak}` : ""),
      gain ? h("span", { class: "gain" }, `+${fmt(gain)}`) : null,
      h("span", { class: "pts" }, fmt(p.score)));
  }));
}

function pResults() {
  const r = state.round;
  const lastRound = r.index + 1 >= state.plan.length;
  const best = [...state.players].sort((a, b) => (b.gained || 0) - (a.gained || 0))[0];
  return pFrame("results",
    h("div", { class: "pres__cols" },
      h("div", { class: "pres__main" }, h("span", { class: "eyebrow" }, `Round ${r.index + 1} · ${r.name} · done`), h("h2", { class: "pres__headline" }, "leaderboard"), pBoard("round")),
      h("div", { class: "pres__aside" },
        best && best.gained > 0 ? [
          h("span", { class: "av-wrap pres__hero" }, pAv(best)),
          h("span", { class: "eyebrow" }, "round winner"),
          h("h2", { class: "podium__name" }, best.name),
          h("p", { class: "pres__rules" }, `+${fmt(best.gained)} this round`),
        ] : h("p", { class: "pres__rules" }, "Tough round. Nobody scored."),
        h("p", { class: "pixel muted" }, lastRound ? "final scores incoming" : `next up: ${state.plan[r.index + 1]?.name ?? ""}`),
      )));
}

function pFinal() {
  const reel = stageReel();
  if (reel) return reel;
  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  const top = sorted[0]?.score ?? 0;
  const winners = sorted.filter((p) => p.score === top);
  if (ui.confettiGame !== state.gameNo) { ui.confettiGame = state.gameNo; setTimeout(confetti, 200); }
  const list = awards(state.players).slice(0, 4);
  return pFrame("final",
    h("div", { class: "pres__cols" },
      h("div", { class: "pres__main podium" },
        h("span", { class: "podium__crown" }, winners.length > 1 ? "shared victory" : "quiz champion"),
        h("div", { class: "podium__avatars" }, winners.map((w) => h("span", { class: "av-wrap pres__hero" }, pAv(w), crownIcon("crown--xl")))),
        h("h2", { class: "podium__name pres__title" }, winners.map((w) => w.name).join(" & ")),
        h("p", { class: "pixel muted" }, `${fmt(top)} points · sin in paradise`),
        list.length ? h("ul", { class: "pq-awards" }, list.map(([icon, title, who, note]) => h("li", {}, h("span", { class: "pq-awards__i" }, icon), h("span", {}, h("b", {}, title), h("span", { class: "muted" }, ` ${who.map((p) => p.name).join(" & ")} · ${note}`))))) : null),
      h("div", { class: "pres__aside" }, h("span", { class: "pres__h" }, "final rankings"), pBoard(null),
        h("p", { class: "muted" }, "The host can start a rematch on their phone."))));
}

function presentKey(s) {
  const r = s.round;
  const ppl = JSON.stringify(s.players.map((p) => [p.id, p.connected, p.name, p.avatar, p.locked, p.score]));
  return `P:${s.phase}:${r?.index ?? "-"}:${s.gameNo}:${s.turn?.number ?? ""}:${ppl}:${s.turn?.clues?.length ?? 0}:${s.hostId}:${JSON.stringify(s.options)}:${ui.categories?.length || 0}`;
}

function renderPresent() {
  const key = presentKey(state);
  if (key === screenKey) return;
  const samePhase = screenKey.split(":").slice(0, 5).join(":") === key.split(":").slice(0, 5).join(":");
  screenKey = key;
  document.body.classList.remove("is-home");
  document.body.classList.add("is-present");
  document.body.classList.toggle("is-present-lobby", state.phase === "lobby");
  if (!samePhase) {
    tick.total = state.phaseEndsAt ? Math.max(1, state.phaseEndsAt - (Date.now() + clockOffset)) : 1;
    if (state.phase === "question" && state.turn?.startedAt) tick.total = Math.max(1, state.turn.endsAt - state.turn.startedAt);
  }
  const view = { lobby: pLobby, intro: pIntro, question: pQuestion, reveal: pReveal, results: pResults, final: pFinal }[state.phase];
  // Keep a playing Track ID running while the screen refreshes for locks and clues.
  const audio = samePhase ? $app.querySelector("audio") : null;
  const el = view();
  if (samePhase) el.classList.add("no-anim");
  if (audio) el.querySelector("audio")?.replaceWith(audio);
  if (!samePhase) stageCut(el);
  $app.replaceChildren(el);
  el.start?.();
}

// ---- sound + haptics ---------------------------------------------------------------------
// The big screen carries Sin Radio and the public moments (joins, reveals, winners).
// Phones stay quiet except for their own moments: your answer, your score, your win.
// Track-ID questions play their own audio, so the radio ducks under them.
const fxMem = { dropRound: null, tick: "", hurry: "" };
function fxOnState(prev, s) {
  Fx.radio(true);
  Fx.duck(s.phase === "question" && !!s.turn?.media);
  const screen = !!s.screen;
  const ph = s.phase, was = prev?.phase;
  const newPhase = ph !== was || (prev && prev.gameNo !== s.gameNo);
  const newTurn = s.turn?.number !== prev?.turn?.number;
  const roundKey = `${s.gameNo}:${s.round?.index ?? "-"}`;
  if (screen) {
    const on = (l) => (l || []).filter((p) => p.connected).length;
    if (prev && ph === "lobby" && was === "lobby") {
      if (on(s.players) > on(prev.players)) Fx.sfx("join");
      else if (on(s.players) < on(prev.players)) Fx.sfx("leave");
    }
    if (prev && ph === "question" && !newPhase && !newTurn) {
      if (s.players.filter((p) => p.locked).length > prev.players.filter((p) => p.locked).length) Fx.sfx("tap");
      if ((s.turn?.clues?.length || 0) > (prev.turn?.clues?.length || 0)) Fx.sfx("select");
    }
    if ((ph === "question" && (newPhase || newTurn)) || (ph === "intro" && newPhase)) Fx.sfx("whoosh");
    if (ph === "reveal" && (newPhase || newTurn)) {
      // First reveal of a round: the full drop. Afterwards just the hit.
      if (fxMem.dropRound !== roundKey) { fxMem.dropRound = roundKey; Fx.drop(); } else Fx.sfx("impact");
      Fx.sfx(s.turn?.stats?.correct ? "win" : "wrong", 0.9);
    }
    if (newPhase && ph === "results") Fx.sfx("reveal");
    if (newPhase && ph === "final") { Fx.drop(); Fx.sfx("win", 0.9); Fx.sfx("crown", 1.8); }
    return;
  }
  const meP = s.players.find((p) => p.id === s.me);
  if (!meP) return;
  if ((ph === "question" && (newPhase || newTurn)) || (ph === "intro" && newPhase)) Fx.haptic("select");
  if (prev && ph === "question" && !newTurn && (s.turn?.clues?.length || 0) > (prev.turn?.clues?.length || 0)) Fx.haptic("tap");
  if (newPhase && ph === "final") {
    const top = Math.max(...s.players.map((p) => p.score));
    setTimeout(() => Fx.fx(meP.score === top ? "win" : "reveal"), 400);
  }
}
// Your own result: played when you scratch it free (or it reveals itself).
function fxMyResult(res) {
  if (!res || res.v === null || (!res.correct && !res.pts)) Fx.fx("wrong");
  else if (res.correct) Fx.fx(res.streak ? "crown" : "win");
  else Fx.fx("reveal");
}
// Countdown: the big screen ticks through the last 5 seconds; a phone that still owes an answer buzzes at 5.
function fxTick(n) {
  if (!state || state.phase !== "question") return;
  const key = `${state.gameNo}:${state.round?.index}:${state.turn?.number ?? ""}`;
  if (state.screen) {
    if (n >= 1 && n <= 5 && fxMem.tick !== key + n) { fxMem.tick = key + n; Fx.sfx(n === 1 ? "tickLast" : "tick"); }
    return;
  }
  if (state.turn?.mine === null && n === 5 && fxMem.hurry !== key) { fxMem.hurry = key; Fx.haptic("hurry"); }
}

// ---- render dispatch -----------------------------------------------------------------
function keyFor(s) {
  const r = s.round;
  const base = `${s.phase}:${r?.index ?? "-"}:${s.gameNo}`;
  if (s.phase === "lobby") return base + ":" + JSON.stringify(s.players.map((p) => [p.id, p.connected, p.name, p.avatar])) + s.hostId + (ui.categories?.length || 0) + JSON.stringify(s.options) + ui.infoCat + ":" + (s.screens || 0);
  if (s.phase === "question") return base + `:${s.turn?.number}:${s.turn?.mine}:${s.turn?.clues?.length}:${s.hostId}`;
  if (s.phase === "reveal") return base + `:${s.turn?.number}:${s.hostId}`;
  return base + ":" + s.hostId;
}

function render() {
  if (!state) return;
  if (state.screen) return renderPresent();
  const key = keyFor(state);
  if (key !== screenKey) {
    const prevPhase = screenKey.split(":").slice(0, 2).join(":");
    const newPhase = key.split(":").slice(0, 2).join(":");
    const sameQuestion = screenKey.split(":").slice(0, 4).join(":") === key.split(":").slice(0, 4).join(":");
    screenKey = key;
    document.body.classList.remove("is-home");
    if (state.phase !== "question") ui.draft = "";
    tick.total = state.phaseEndsAt ? Math.max(1, state.phaseEndsAt - (Date.now() + clockOffset)) : 1;
    if (state.phase === "question" && state.turn?.startedAt) tick.total = Math.max(1, state.turn.endsAt - state.turn.startedAt);
    const view = { lobby: renderLobby, intro: renderIntro, question: renderQuestion, reveal: renderReveal, results: renderResults, final: renderFinal }[state.phase];
    const audio = $app.querySelector("audio");
    const keepAudio = sameQuestion && audio && state.phase === "question";
    const t = keepAudio ? audio.currentTime : 0;
    const el = view();
    // A TV is watching: phones get a reaction strip that throws emojis onto the big screen.
    if (state.screens && state.phase !== "lobby") el.append(Stage.reactBar((e) => send({ t: "react", e })));
    $app.replaceChildren(el);
    if (keepAudio) { const a = $app.querySelector("audio"); if (a) a.currentTime = t; }
    if (prevPhase !== newPhase) window.scrollTo({ top: 0 });
  } else {
    // Same screen: only refresh live parts.
    const l = $app.querySelector('[data-dyn="locks"]');
    if (l) l.replaceWith(lockStrip());
    const chip = $app.querySelector(".score-chip");
    if (chip) chip.textContent = `${fmt(me()?.score ?? 0)} pts`;
  }
}

// ---- boot -----------------------------------------------------------------------------
const bootCode = (params.get("room") || "").toUpperCase();
const presentCode = (params.get("present") || "").toUpperCase().replace(/[^A-Z]/g, "");
const saved = bootCode && loadSession(bootCode);
Fx.mount();
Stage.mount({ level: Fx.level });
Fx.autoTap();
if (presentCode.length === 4) startPresent(presentCode);
else if (params.has("present")) renderPresentSetup();
else if (saved?.pid) { session = saved; connect(); } else renderHome();
setInterval(() => { if (ws?.readyState === 1) ws.send(JSON.stringify({ t: "ping" })); }, 25000);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && session && wantSocket && (!ws || ws.readyState >= 2)) { retry = 0; connect(); }
});

// ---- TV stage (camera, lights, live reactions, moments of the night; see stage.js) ------
// stageMove(), stageOnState() and STAGE_GAME are this game's part; the rest is the same in every game.
const stagePlayer = (id) => state.players.find((p) => p.id === id);
const stageWho = (ids, s = state) => ids.map((id) => s.players.find((p) => p.id === id)).filter(Boolean).map((p) => ({ name: p.name, avatar: p.avatar }));
function stageCut(el) {
  const [move, flash, mood] = stageMove();
  Stage.mood(mood);
  if (move && !el.classList.contains("stg-reel")) Stage.cut(el, move, { flash });
}
function stageNight() {
  const key = `${STAGE_GAME}:${state.code}:${state.gameNo}`;
  if (ui.night?.key !== key) ui.night = Stage.night(key);
  return ui.night;
}
function stageOnReact(msg) {
  if (!state?.screen) return;
  Stage.react(stagePlayer(msg.pid), msg.e, avSrc);
  if (state.phase !== "lobby") stageNight().react(msg.e);
  const now = Date.now();
  if (now - (stageOnReact.at || 0) > 220) { stageOnReact.at = now; Fx.sfx("tap"); }
}
// Final on the TV: first the replay of the night's best moments, then the podium.
function stageReel() {
  const key = `${state.code}:${state.gameNo}`;
  if (ui.reelDone === key) return null;
  if (ui.reel?.key === key) return ui.reel;
  const night = stageNight();
  const best = night.reel(3).filter((m) => m.kind !== "pending");
  if (!best.length) { ui.reelDone = key; return null; }
  ui.reel = Stage.reel(best, { avatarSrc: avSrc, brand: STAGE_BRAND, onDone: () => { ui.reelDone = key; ui.reel = null; screenKey = ""; render(); } });
  ui.reel.key = key;
  return ui.reel;
}
const STAGE_GAME = "sin-tonic";
const STAGE_BRAND = "sin & tonic · tonight";
function stageMove() {
  const ph = state.phase;
  const move = { intro: "dolly", question: "pan", reveal: "crash", results: "crane", final: "crane" }[ph];
  const mood = ph === "lobby" ? "off" : ph === "reveal" ? "spot" : ph === "final" ? "party" : "sweep";
  return [move, ph === "reveal" ? "pink" : null, mood];
}
// Every question becomes a moment: nobody knew, only one knew, a bullseye guess, or the fastest finger.
function stageOnState(prev, s) {
  const t = s.turn;
  if (!t || !s.round || !["question", "reveal"].includes(s.phase)) return;
  const id = `${s.round.index}:${t.number}`;
  const night = stageNight();
  const q = t.format === "who" ? "Who am I?" : t.prompt;
  const eyebrow = `${s.round.name} · question ${t.number}`;
  if (s.phase === "question") { if (prev?.phase !== "question" || prev?.turn?.number !== t.number) night.moment(id, { kind: "pending", eyebrow, title: "", text: q }); return; }
  if (prev?.phase === "reveal" && prev?.turn?.number === t.number) return;
  const results = t.results || {};
  const answer = t.format === "closest" ? `${fmt(t.answer)}${t.unit ? " " + t.unit : ""}` : t.options?.[t.answer];
  const text = `${q} · ${answer}`;
  if (t.format === "closest") {
    const ranked = Object.entries(results).filter(([, r]) => r.v !== null).sort((a, b) => a[1].dist - b[1].dist);
    const best = ranked[0];
    if (!best) return night.moment(id, { kind: "nobody", eyebrow, title: "nobody dared to guess", text, drama: 1 });
    const exact = best[1].dist === 0;
    return night.moment(id, { kind: exact ? "bullseye" : "closest", eyebrow: exact ? `${eyebrow} · bullseye` : eyebrow, title: exact ? `${nameOf(best[0])} nailed it exactly` : `${nameOf(best[0])} came closest`, text, people: stageWho([best[0]], s), drama: exact ? 4 : 1 });
  }
  const st = t.stats || { correct: 0, total: 0 };
  const right = Object.entries(results).filter(([, r]) => r.v === t.answer).map(([pid]) => pid);
  if (!st.correct && st.total >= 2) return night.moment(id, { kind: "nobody", eyebrow, title: "nobody knew", text, drama: 3 });
  if (st.correct === 1 && st.total >= 3) return night.moment(id, { kind: "lone", eyebrow: `${eyebrow} · the only one`, title: `only ${nameOf(right[0])} knew`, text, people: stageWho(right, s), drama: 3 });
  if (st.fastest) return night.moment(id, { kind: "fastest", eyebrow: `${eyebrow} · ⚡ fastest`, title: `${nameOf(st.fastest)} was quickest`, text, people: stageWho([st.fastest], s), drama: st.correct === st.total ? 0 : 1 });
  night.moment(id, { kind: "question", eyebrow, title: `${st.correct}/${st.total} got it`, text, people: stageWho(right, s), drama: 0 });
}
