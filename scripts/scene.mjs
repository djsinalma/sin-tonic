// Generates the animated home-screen background: the view from behind the DJ booth into a giant
// concrete power-station hall (inspired by Berlin's industrial techno venues; original illustration).
// In front of us: the DJ (Sin Alma: tall, wavy auburn hair, green tee) with both arms up.
// Beyond the decks: a packed, dancing crowd, haze, a light truss, amber lasers and strobes.
// Output: public/img/home-scene.svg · Run: node scripts/scene.mjs
import fs from "node:fs";

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const r1 = (n) => Math.round(n * 10) / 10;
const r0 = (n) => Math.round(n);

const W = 1600, H = 1000;
const VX = 800, VY = 330; // horizon / vanishing point (the booth is raised, we look slightly down)
const F = 3, EYE = 230; // projection scale and eye height above the dance floor
const BEAT = 0.451; // seconds per beat at 133 BPM

// Perspective: lateral X, height Y above the dance floor, depth z (1 = right behind the booth).
const P = (X, Y, z) => [r1(VX + (F * X) / z), r1(VY + (F * (EYE - Y)) / z)];
const HW = 640; // half width of the hall
const BACK = 10; // depth of the back wall
const TOP = 1500; // hall height

// ---------- hall ----------------------------------------------------------------------
function quad(a, b, c, d, fill, extra = "") { return `<path d="M${a} L${b} L${c} L${d}Z" fill="${fill}" ${extra}/>`; }
const pt = (p) => `${p[0]} ${p[1]}`;

function hall() {
  let out = `<rect width="${W}" height="${H}" fill="#06060a"/>`;
  // ceiling
  out += quad(pt(P(-HW, TOP, 1)), pt(P(HW, TOP, 1)), pt(P(HW, TOP, BACK)), pt(P(-HW, TOP, BACK)), "#08090d");
  // side walls
  for (const s of [-1, 1]) {
    out += quad(pt(P(s * HW, TOP, 1.2)), pt(P(s * HW, TOP, BACK)), pt(P(s * HW, 0, BACK)), pt(P(s * HW, 0, 1.2)), `url(#wall${s < 0 ? "L" : "R"})`);
    // floor slabs of the old turbine galleries with openings between the pillars
    for (const Y of [430, 820, 1180]) {
      const zs = [2.2, 2.9, 3.8, 5.0, 6.5, 8.4, BACK];
      for (let i = 0; i < zs.length - 1; i++) {
        const z1 = zs[i] + 0.18, z2 = zs[i + 1] - 0.18;
        const glow = rnd() < 0.3;
        out += quad(pt(P(s * HW, Y + 300, z1)), pt(P(s * HW, Y + 300, z2)), pt(P(s * HW, Y + 40, z2)), pt(P(s * HW, Y + 40, z1)), glow ? "url(#voidglow)" : "#040407", `opacity="${glow ? 0.9 : 0.92}"`);
      }
      out += quad(pt(P(s * HW, Y + 40, 1.2)), pt(P(s * HW, Y + 40, BACK)), pt(P(s * HW, Y, BACK)), pt(P(s * HW, Y, 1.2)), "#24262e", `opacity="0.85"`);
    }
  }
  // back wall: tall raw concrete with a grid of openings, some lit from behind
  const [bx1, by1] = P(-HW, TOP, BACK), [bx2, by2] = P(HW, 0, BACK);
  out += `<rect x="${bx1}" y="${by1}" width="${r1(bx2 - bx1)}" height="${r1(by2 - by1)}" fill="url(#backwall)"/>`;
  const cols = 6, rows = 6;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const X1 = -HW + 40 + c * ((2 * HW - 40) / cols), X2 = X1 + (2 * HW - 40) / cols - 40;
    const Y2 = TOP - 60 - r * 200, Y1 = Y2 - 130;
    if (Y1 < 380) continue;
    const [x1, y1] = P(X1, Y2, BACK), [x2, y2] = P(X2, Y1, BACK);
    const lit = rnd() < 0.35;
    out += `<rect x="${x1}" y="${y1}" width="${r1(x2 - x1)}" height="${r1(y2 - y1)}" fill="${lit ? "url(#winlit)" : "#07080c"}"${lit ? ` class="flick" style="animation-delay:${r1(-rnd() * 6)}s"` : ""}/>`;
  }
  // pillars along both walls
  for (const z of [2.2, 2.9, 3.8, 5.0, 6.5, 8.4]) for (const s of [-1, 1]) {
    const w = 70;
    const [xa, yt] = P(s * HW, TOP, z), [xb, yb] = P(s * (HW - w), 0, z);
    const [xc] = P(s * HW, 0, z + 0.18);
    const x = Math.min(xa, xb), ww = Math.abs(xb - xa);
    out += `<rect x="${r1(x)}" y="${yt}" width="${r1(ww)}" height="${r1(yb - yt)}" fill="url(#pillar)"/>`;
    // inner face catching the haze light
    const xi = s < 0 ? xb : xb - 0; const xo = s < 0 ? r1(xb + (xc - xa) * 0.3) : r1(xb - (xa - xc) * 0.3);
    out += quad(`${xi} ${yt}`, `${xo} ${yt}`, `${xo} ${yb}`, `${xi} ${yb}`, "#3a3d48", `opacity="${r1(0.2 + 0.4 / z)}"`);
    out += `<rect x="${s < 0 ? r1(xb - 2 / z * 3) : r1(xb)}" y="${yt}" width="${r1(6 / z)}" height="${r1(yb - yt)}" fill="${s < 0 ? "#ff3aa0" : "#4fe3ff"}" opacity="${r1(0.55 / Math.sqrt(z))}"/>`;
  }
  // back light: blinders behind the crowd shine through the haze toward us
  const [gx, gy] = P(0, 120, BACK);
  out += `<ellipse cx="${gx}" cy="${gy}" rx="520" ry="210" fill="url(#backglow)" class="breathe"/>`;
  return out;
}

// ---------- light truss, moving heads, beams ---------------------------------------
function truss() {
  const Y = 560, zf = 4.2, zb = 8, X = 470;
  const c = [P(-X, Y, zf), P(X, Y, zf), P(X, Y, zb), P(-X, Y, zb)];
  let out = `<g stroke="#2e313b" fill="none">`;
  out += `<path d="M${pt(c[0])} L${pt(c[1])} L${pt(c[2])} L${pt(c[3])}Z" stroke-width="7"/>`;
  const [, y2] = P(0, Y - 50, zf);
  out += `<path d="M${c[0][0]} ${y2} L${c[1][0]} ${y2}" stroke-width="5"/>`;
  for (let i = 0; i <= 24; i++) { const x = c[0][0] + ((c[1][0] - c[0][0]) * i) / 24; out += `<line x1="${r1(x)}" y1="${c[0][1]}" x2="${r1(x + (i % 2 ? -14 : 14))}" y2="${y2}" stroke-width="2"/>`; }
  out += `</g>`;
  // rigging chains up into the dark
  for (const p of [c[0], c[1], c[2], c[3]]) out += `<line x1="${p[0]}" y1="${p[1]}" x2="${p[0]}" y2="-10" stroke="#1d1f26" stroke-width="2"/>`;
  // lamps on the front bar
  const lamps = [];
  for (let i = 0; i < 12; i++) {
    const x = c[0][0] + 20 + ((c[1][0] - c[0][0] - 40) * i) / 11;
    lamps.push([r1(x), r1(y2 + 12)]);
    out += `<rect x="${r1(x - 9)}" y="${r1(y2 + 2)}" width="18" height="16" rx="3" fill="#15161c"/><circle cx="${r1(x)}" cy="${r1(y2 + 12)}" r="5" fill="#fff" class="lamp" style="animation-delay:${r1((i % 4) * BEAT * 0.5)}s"/>`;
  }
  // strobe bars on the back bar
  for (let i = 0; i < 6; i++) {
    const x = c[3][0] + 30 + ((c[2][0] - c[3][0] - 60) * i) / 5;
    out += `<rect x="${r1(x - 14)}" y="${r1(c[3][1] + 2)}" width="28" height="7" rx="2" fill="#fff" class="strobehead"/>`;
  }
  return { out, lamps };
}

function beams(lamps) {
  // moving-head beams from the truss, sweeping over the crowd toward us
  const cols = ["url(#beamW)", "url(#beamC)", "url(#beamP)", "url(#beamW)"];
  let out = `<g class="beams">`;
  lamps.forEach(([x, y], i) => {
    if (i % 2) return;
    const len = 900, spread = 46;
    const anim = i % 4 === 0 ? "swA" : "swB";
    out += `<path d="M${x - 3} ${y} L${x + 3} ${y} L${r1(x + spread)} ${y + len} L${r1(x - spread)} ${y + len}Z" fill="${cols[(i / 2) % 4]}" style="transform-origin:${x}px ${y}px;animation:${anim} ${r1(BEAT * 16)}s ease-in-out ${r1(-i * BEAT)}s infinite alternate"/>`;
  });
  return out + `</g>`;
}

function lasers() {
  // amber laser lattice: two projectors on the truss fan out over the crowd
  let out = "";
  const src = [P(-300, 540, 4.2), P(300, 540, 4.2), P(0, 520, 4.4)];
  src.forEach(([sx, sy], k) => {
    let lines = "";
    const n = k === 2 ? 9 : 9;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const ex = r1(-500 + t * 2600 + (k === 0 ? -300 : k === 1 ? 300 : 0)), ey = r1(820 + Math.sin(t * Math.PI) * 140);
      lines += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}"/>`;
    }
    const anim = ["lzA", "lzB", "lzC"][k];
    out += `<g stroke="${k === 2 ? "#5ff3ff" : "#ffc21a"}" stroke-width="${k === 2 ? 1.4 : 1.6}" opacity="0.8" style="transform-origin:${sx}px ${sy}px;animation:${anim} ${r1(BEAT * (k === 2 ? 12 : 8))}s ease-in-out ${r1(-k * 1.3)}s infinite alternate" class="laser">${lines}</g>`;
    out += `<circle cx="${sx}" cy="${sy}" r="5" fill="${k === 2 ? "#bffaff" : "#ffe08a"}" class="laser"/>`;
  });
  return out;
}

// ---------- crowd ------------------------------------------------------------------
const SKIN = [["#b98a70", "#5c3c2e"], ["#a87a5e", "#4e3224"], ["#8a5d43", "#3e2618"], ["#6a4430", "#2c1a10"], ["#c79a86", "#64443a"], ["#52331f", "#22140a"]];
const CLOTH = ["#0b0b0f", "#0b0b0f", "#111116", "#16161c", "#1c1c22", "#0b0b0f", "#2a2a31", "#1a1420", "#3a3a40"];
const HAIR = ["#141012", "#1f1712", "#3a2618", "#6b4a2a", "#b98a4e", "#d9c3a0", "#0d0d0d", "#5a1a2a"];
const RIM = ["#ff59b4", "#7ff0ff", "#dfe8ff", "#dfe8ff", "#ffd27a"];

// One dancer facing the booth, drawn in local units: head top at (0,0), head ~26 units tall.
function dancer(detail) {
  const [skin, shade] = pick(SKIN);
  const shirtless = rnd() < 0.16;
  const cloth = shirtless ? skin : pick(CLOTH);
  const hairC = pick(HAIR);
  const rim = pick(RIM);
  const style = pick(["short", "short", "buzz", "long", "long", "bun", "cap", "curly", "bald", "fringe"]);
  const pose = pick(["down", "down", "down", "up2", "up1", "up1", "fist", "phone", "clap", "down", "down"]);
  const sleeves = !shirtless && rnd() < 0.6;
  let back = "", front = "", arms = "";
  // body
  const shoulders = 24 + rnd() * 6;
  const body = `<path d="M${r0(-shoulders)} 46 C${r0(-shoulders)} 37 -16 33 -7 31 L7 31 C16 33 ${r0(shoulders)} 37 ${r0(shoulders)} 46 L${r0(shoulders + 4)} 170 L${r0(-shoulders - 4)} 170Z" fill="${cloth}"/>`;
  const bodyShade = `<path d="M${r0(-shoulders)} 46 C${r0(-shoulders)} 37 -16 33 -7 31 L7 31 C16 33 ${r0(shoulders)} 37 ${r0(shoulders)} 46 L${r0(shoulders + 4)} 170 L${r0(-shoulders - 4)} 170Z" fill="url(#bodyShade)"/>`;
  const neck = `<path d="M-5 20 L5 20 L6 33 L-6 33Z" fill="${shade}"/>`;
  if (style === "long") back = `<path d="M-12 8 C-14 30 -15 44 -9 50 L9 50 C15 44 14 30 12 8Z" fill="${hairC}"/>`;
  if (style === "curly") back = `<circle cx="0" cy="9" r="15" fill="${hairC}"/>`;
  const head = `<ellipse cx="0" cy="13" rx="10" ry="13" fill="${skin}"/><ellipse cx="0" cy="13" rx="10" ry="13" fill="url(#faceShade)"/>`;
  if (style === "short") front = `<path d="M-10 11 C-11 1 -5 -1 0 -1 C6 -1 11 1 10 11 C8 5 4 4 0 4 C-4 4 -8 6 -10 11Z" fill="${hairC}"/>`;
  if (style === "fringe") front = `<path d="M-10 13 C-12 0 -4 -2 1 -1 C7 -1 12 3 10 13 C7 8 2 7 -3 9 C-6 10 -8 12 -10 13Z" fill="${hairC}"/>`;
  if (style === "buzz") front = `<path d="M-10 10 C-10 1 -5 0 0 0 C5 0 10 1 10 10 C7 6 3 5 0 5 C-3 5 -7 6 -10 10Z" fill="${hairC}" opacity="0.75"/>`;
  if (style === "long") front = `<path d="M-11 16 C-12 0 -4 -2 0 -2 C5 -2 12 0 11 16 C9 6 5 4 0 4 C-5 4 -9 6 -11 16Z" fill="${hairC}"/>`;
  if (style === "bun") front = `<circle cx="0" cy="-4" r="6" fill="${hairC}"/><path d="M-10 11 C-11 1 -5 -1 0 -1 C6 -1 11 1 10 11 C8 5 4 4 0 4 C-4 4 -8 6 -10 11Z" fill="${hairC}"/>`;
  if (style === "curly") front = `<path d="M-12 12 C-14 -2 -4 -5 0 -4 C5 -5 14 -2 12 12 C10 4 6 2 0 3 C-6 2 -10 4 -12 12Z" fill="${hairC}"/>`;
  if (style === "cap") front = `<path d="M-11 8 C-11 -1 -5 -2 0 -2 C5 -2 11 -1 11 8Z" fill="${pick(["#0b0b0f", "#1d1d24", "#3a1430"])}"/><path d="M-11 8 L13 8 L15 10 L-11 10Z" fill="#0a0a0d"/>`;
  let face = "";
  if (detail) {
    const shades = rnd() < 0.3;
    if (shades) face = `<path d="M-8 10 L8 10 L7 14 L1 14 L0 12 L-1 14 L-7 14Z" fill="#050507"/><path d="M-6 11 L-3 11" stroke="${rim}" stroke-width="0.8" opacity="0.8"/>`;
    else face = `<ellipse cx="-4" cy="12" rx="1.6" ry="1.1" fill="#120c0c"/><ellipse cx="4" cy="12" rx="1.6" ry="1.1" fill="#120c0c"/>`;
    const cheer = rnd() < 0.35;
    face += cheer ? `<ellipse cx="0" cy="20" rx="2.6" ry="2.2" fill="#2a0e10"/>` : `<path d="M-3 19.5 Q0 21 3 19.5" stroke="#3a1a16" stroke-width="1" fill="none"/>`;
  }
  // arms (raised arms wave from the shoulder)
  const limb = (sx, path, w) => `<path d="${path}" stroke="${shade}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const sleeve = (path) => (sleeves ? `<path d="${path}" stroke="${cloth}" stroke-width="10.5" fill="none" stroke-linecap="round"/>` : "");
  const armUp = (s, var_) => {
    const sx = s * (shoulders - 4);
    const ex = s * (shoulders + 6 + var_), ey = 2 - var_;
    const hx = s * (shoulders - 2 + var_ * 0.5), hy = -34 - var_;
    const d = `M${r0(sx)} 40 L${r0(ex)} ${r0(ey)} L${r0(hx)} ${r0(hy)}`;
    const cls = s < 0 ? "wL" : "wR";
    return `<g class="${cls}" style="transform-origin:${r0(sx)}px 40px;animation-delay:${r1(-rnd() * 2)}s">${limb(sx, d, 8)}${sleeve(`M${r0(sx)} 40 L${r0(sx + (ex - sx) * 0.35)} ${r0(40 + (ey - 40) * 0.35)}`)}<circle cx="${r0(hx)}" cy="${r0(hy - 2)}" r="5.2" fill="${shade}"/><path d="M${r0(sx)} 40 L${r0(ex)} ${r0(ey)} L${r0(hx)} ${r0(hy)}" stroke="${rim}" stroke-width="1.2" fill="none" opacity="0.55" transform="translate(${s * 3} 0)"/></g>`;
  };
  if (pose === "up2") arms = armUp(-1, rnd() * 8) + armUp(1, rnd() * 8);
  if (pose === "up1") arms = armUp(rnd() < 0.5 ? -1 : 1, rnd() * 10);
  if (pose === "fist") { const s = rnd() < 0.5 ? -1 : 1; arms = `<g class="pump" style="transform-origin:${s * (shoulders - 4)}px 40px;animation-delay:${r1(-rnd())}s">${limb(0, `M${s * (shoulders - 4)} 40 L${s * (shoulders + 10)} 14 L${s * (shoulders + 2)} -20`, 8)}<circle cx="${s * (shoulders + 2)}" cy="-23" r="6" fill="${shade}"/></g>`; }
  if (pose === "phone") { const s = rnd() < 0.5 ? -1 : 1; arms = `${limb(0, `M${s * (shoulders - 4)} 40 L${s * (shoulders + 4)} 8 L${s * 8} -26`, 8)}<rect x="${s * 8 - 5}" y="-40" width="10" height="17" rx="2" fill="#0a0a0d"/><rect x="${s * 8 - 4}" y="-39" width="8" height="15" rx="1.5" fill="#cfe9ff" opacity="0.85" class="phone"/>`; }
  if (pose === "clap") arms = `<g class="clap">${limb(0, `M${-(shoulders - 4)} 40 L-20 12 L-3 -22`, 8)}${limb(0, `M${shoulders - 4} 40 L20 12 L3 -22`, 8)}<circle cx="0" cy="-25" r="6" fill="${shade}"/></g>`;
  const rimLight = `<path d="M${rnd() < 0.5 ? "-10 18 C-12 8 -8 0 -2 -1" : "10 18 C12 8 8 0 2 -1"}" stroke="${rim}" stroke-width="1.4" fill="none" opacity="0.7"/><path d="M${r0(-shoulders)} 44 C${r0(-shoulders)} 37 -16 33 -8 31" stroke="${rim}" stroke-width="1.2" fill="none" opacity="0.3"/><path d="M${r0(shoulders)} 44 C${r0(shoulders)} 37 16 33 8 31" stroke="${rim}" stroke-width="1.2" fill="none" opacity="0.3"/>`;
  const behind = pose === "clap" || pose === "phone" ? "" : arms;
  const infront = pose === "clap" || pose === "phone" ? arms : "";
  return back + behind + body + bodyShade + neck + head + front + face + rimLight + infront;
}

// Simplified far dancer: head and shoulders mass with a rim of back light.
function farDancer() {
  const [skin] = pick(SKIN);
  const rim = pick(RIM);
  const arm = rnd() < 0.4 ? `<path d="M${rnd() < 0.5 ? -20 : 20} 40 L${rnd() < 0.5 ? -26 : 26} -30" stroke="#0e0d13" stroke-width="9" stroke-linecap="round"/>` : "";
  return `${arm}<path d="M-27 46 C-27 36 -16 32 -7 31 L-7 22 C-12 20 -11 0 0 0 C11 0 12 20 7 22 L7 31 C16 32 27 36 27 46 L30 140 L-30 140Z" fill="#0e0d13"/><ellipse cx="0" cy="13" rx="7" ry="9" fill="${skin}" opacity="0.28"/><path d="M-9 6 C-6 -1 6 -1 9 6" stroke="${rim}" stroke-width="2.4" fill="none" opacity="0.7"/>`;
}

function crowd() {
  let out = "";
  const zs = [];
  for (let z = BACK - 0.4; z > 1.12; z /= 1.15) zs.push(z);
  zs.forEach((z, ri) => {
    const s = F / z;
    const detail = z < 3.2;
    const animated = z < 4.6;
    const Xmax = Math.min(HW - 30, ((VX + 90) * z) / F);
    const gap = detail ? 44 : 40;
    let row = "";
    for (let X = -Xmax + rnd() * gap; X < Xmax; X += gap * (0.75 + rnd() * 0.5)) {
      const Hp = 162 + rnd() * 24;
      const [x, y] = P(X, Hp, z);
      const inner = `<g transform="translate(${x} ${y}) scale(${Math.round(s * 100) / 100})">${detail || z < 5 ? dancer(detail) : farDancer()}</g>`;
      if (animated) {
        const amp = r1(5 + rnd() * 6);
        row += `<g class="${pick(["bA", "bB", "bC"])}" style="--a:${r1(amp * s)}px;animation-delay:${r1(-rnd() * BEAT)}s">${inner}</g>`;
      } else row += inner;
    }
    out += animated ? row : `<g class="${ri % 2 ? "bR1" : "bR2"}">${row}</g>`;
    // atmospheric haze between rows: everything drawn so far fades into the light
    const [, yf] = P(0, 0, z);
    out += `<rect x="0" y="0" width="${W}" height="${r1(Math.min(H, yf))}" fill="url(#rowhaze)" opacity="${Math.round(Math.min(0.12, 0.04 + 0.2 / (ri + 2)) * 100) / 100}"/>`;
  });
  return out;
}

// ---------- booth foreground -------------------------------------------------------
function speaker(x, y, w, h, tilt, flip) {
  const d = flip ? -34 : 34; // visible side face
  return `<g transform="translate(${x} ${y}) rotate(${tilt})">
    <line x1="${w * 0.25}" y1="0" x2="${w * 0.25}" y2="-300" stroke="#26282f" stroke-width="3"/>
    <line x1="${w * 0.75}" y1="0" x2="${w * 0.75}" y2="-300" stroke="#26282f" stroke-width="3"/>
    <path d="M${flip ? 0 : w} 0 L${(flip ? 0 : w) + d} 14 L${(flip ? 0 : w) + d} ${h - 14} L${flip ? 0 : w} ${h}Z" fill="#0b0c0f"/>
    <rect width="${w}" height="${h}" rx="5" fill="#16171c"/>
    <rect x="9" y="9" width="${w - 18}" height="${h - 18}" rx="3" fill="url(#grille)"/>
    <rect x="9" y="9" width="${w - 18}" height="${h - 18}" rx="3" fill="url(#spkShade)"/>
    <rect width="${w}" height="3" fill="#5a5e6a" opacity="0.6"/>
    <rect x="${w / 2 - 14}" y="${h - 20}" width="28" height="4" rx="2" fill="#3a3c46"/>
  </g>`;
}

function ledColumn(x, y, h, flip) {
  let dots = "";
  for (let i = 0; i < 26; i++) dots += `<rect x="${x + 5}" y="${r1(y + 8 + i * ((h - 16) / 26))}" width="10" height="${r1((h - 16) / 26 - 4)}" rx="1" fill="#f3f3f3" class="chase" style="animation-delay:${r1((flip ? 26 - i : i) * 0.06)}s"/>`;
  return `<rect x="${x}" y="${y}" width="20" height="${h}" rx="3" fill="#0d0e12"/>${dots}`;
}

function cdj(x, y, w, h, k) {
  const jx = x + w * 0.5, jy = y + h * 0.66, jr = w * 0.33;
  return `<g>
    <path d="M${x + 10} ${y} L${x + w - 10} ${y} L${x + w} ${y + h} L${x} ${y + h}Z" fill="#1b1c22"/>
    <path d="M${x} ${y + h} L${x + w} ${y + h} L${x + w} ${y + h + 14} L${x} ${y + h + 14}Z" fill="#0c0d10"/>
    <rect x="${r1(x + w * 0.22)}" y="${r1(y + h * 0.08)}" width="${r1(w * 0.56)}" height="${r1(h * 0.22)}" rx="3" fill="url(#screen)" class="screen" style="animation-delay:${k * 0.3}s"/>
    <ellipse cx="${r1(jx)}" cy="${r1(jy)}" rx="${r1(jr)}" ry="${r1(jr * 0.42)}" fill="#0a0a0d" stroke="#3a3d48" stroke-width="3"/>
    <ellipse cx="${r1(jx)}" cy="${r1(jy)}" rx="${r1(jr * 0.42)}" ry="${r1(jr * 0.18)}" fill="#1e2028" stroke="${k % 2 ? "#00e0ff" : "#fc048c"}" stroke-width="1.5"/>
    <g style="transform-origin:${r1(jx)}px ${r1(jy)}px;transform:scaleY(0.42)"><line x1="${r1(jx)}" y1="${r1(jy)}" x2="${r1(jx + jr * 0.9)}" y2="${r1(jy)}" stroke="#d8d8de" stroke-width="3" class="spin" style="transform-origin:${r1(jx)}px ${r1(jy)}px"/></g>
    <circle cx="${r1(x + w * 0.14)}" cy="${r1(y + h * 0.92)}" r="6" fill="#3dff7a" class="blink"/>
    <circle cx="${r1(x + w * 0.86)}" cy="${r1(y + h * 0.92)}" r="6" fill="#ffb21a"/>
  </g>`;
}

function booth() {
  const yFar = 700, yNear = 830;
  let out = "";
  // LED strip along the far edge of the booth (crowd side), like a rail of light
  out += `<rect x="0" y="${yFar - 10}" width="${W}" height="10" fill="url(#ledstrip)" class="ledstrip"/>`;
  out += `<rect x="0" y="${yFar - 70}" width="${W}" height="70" fill="url(#ledglow)" opacity="0.6"/>`;
  // table top
  out += `<path d="M-40 ${yFar} L${W + 40} ${yFar} L${W + 120} ${yNear} L-120 ${yNear}Z" fill="#121318"/>`;
  out += `<path d="M-40 ${yFar} L${W + 40} ${yFar} L${W + 120} ${yNear} L-120 ${yNear}Z" fill="url(#tableShade)"/>`;
  // gear: two decks on each side, mixer in the middle (mostly behind the DJ)
  out += cdj(70, 712, 220, 96, 0) + cdj(320, 712, 220, 96, 1) + cdj(1060, 712, 220, 96, 2) + cdj(1310, 712, 220, 96, 3);
  out += `<path d="M590 712 L1010 712 L1020 806 L580 806Z" fill="#1a1b21"/>`;
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) out += `<circle cx="${640 + i * 100 + k * 6}" cy="${730 + k * 18}" r="5" fill="#2a2c34" stroke="#555a66" stroke-width="1"/>`;
  out += `<rect x="1150" y="684" width="20" height="44" rx="5" fill="#cfe7f5" opacity="0.55"/><rect x="1148" y="676" width="24" height="10" rx="3" fill="#e8f2f8" opacity="0.6"/>`; // water bottle
  out += `<path d="M150 700 C170 690 230 688 260 700 L250 712 L160 712Z" fill="#e2e2e6" opacity="0.6"/>`; // towel
  // front face of the booth (our side), dark
  out += `<rect x="-20" y="${yNear}" width="${W + 40}" height="${H - yNear}" fill="#08080b"/>`;
  out += `<rect x="-20" y="${yNear}" width="${W + 40}" height="4" fill="#2b2d36"/>`;
  return out;
}

// ---------- the DJ (Sin Alma from behind) -----------------------------------------------
function dj() {
  const skin = "#b88068", skinL = "#e0a888", skinD = "#5e3828", tee = "#1f6b4a", teeD = "#08241a";
  const hair = "#6e3a1c", hairL = "#c0702f", hairD = "#2e1508";
  const arm = (s) => {
    // shoulder, elbow, wrist; the arm is a tapered outline with muscle bulges
    const sx = 800 + s * 172, sy = 650;
    const ex = 800 + s * 250, ey = 430;
    const wx = 800 + s * 228, wy = 236;
    const fx = 800 + s * 224, fy = 192;
    const o = (x) => r0(800 + s * (x - 800)); // mirror helper
    const up = `M${o(900)} ${sy + 40} C${o(940)} ${sy - 40} ${o(1080)} ${sy - 40} ${o(1086)} ${ey + 80} C${o(1092)} ${ey + 20} ${o(1084)} ${ey - 40} ${o(1070)} ${ey - 90} C${o(1060)} ${ey - 140} ${o(1054)} ${wy + 40} ${o(1052)} ${wy} L${o(1004)} ${wy} C${o(1002)} ${wy + 50} ${o(1000)} ${ey - 100} ${o(1012)} ${ey - 40} C${o(1018)} ${ey} ${o(1000)} ${ey + 40} ${o(980)} ${sy - 60} C${o(960)} ${sy - 40} ${o(930)} ${sy - 20} ${o(900)} ${sy - 10}Z`;
    const rimC = s < 0 ? "#ff5cb8" : "#7ff0ff";
    const outer = `M${o(1086)} ${ey + 80} C${o(1092)} ${ey + 20} ${o(1084)} ${ey - 40} ${o(1070)} ${ey - 90} C${o(1060)} ${ey - 140} ${o(1054)} ${wy + 40} ${o(1052)} ${wy}`;
    const inner = `M${o(1004)} ${wy} C${o(1002)} ${wy + 50} ${o(1000)} ${ey - 100} ${o(1012)} ${ey - 40}`;
    const fist = `M${o(986)} ${fy + 50} C${o(976)} ${fy + 8} ${o(984)} ${fy - 26} ${o(1024)} ${fy - 30} C${o(1060)} ${fy - 28} ${o(1070)} ${fy + 6} ${o(1062)} ${fy + 50}Z`;
    return `<g class="${s < 0 ? "djL" : "djR"}" style="transform-origin:${r0(sx)}px ${sy}px">
      <path d="${up}" fill="${skin}"/>
      <path d="${up}" fill="url(#armShade)" />
      <path d="${outer}" stroke="${rimC}" stroke-width="4" fill="none" opacity="0.9" stroke-linecap="round"/>
      <path d="${inner}" stroke="${skinL}" stroke-width="3" fill="none" opacity="0.35" stroke-linecap="round"/>
      <path d="M${o(1040)} ${ey + 70} C${o(1050)} ${ey + 30} ${o(1052)} ${ey} ${o(1046)} ${ey - 30}" stroke="${skinD}" stroke-width="4" fill="none" opacity="0.5" stroke-linecap="round"/>
      <rect x="${r0(wx - 28)}" y="${wy + 4}" width="56" height="15" rx="6" fill="${s < 0 ? "#1a1a1f" : "#3dffa2"}" opacity="${s < 0 ? 1 : 0.75}"/>
      ${s < 0 ? `<rect x="${r0(wx - 12)}" y="${wy + 2}" width="24" height="19" rx="4" fill="#2a2c34" stroke="#8a8e9a" stroke-width="1.5"/>` : ""}
      <path d="${fist}" fill="${skin}"/>
      <path d="${fist}" fill="url(#fistShade)"/>
      <path d="M${o(990)} ${fy - 10} Q${o(1024)} ${fy - 22} ${o(1056)} ${fy - 10}" stroke="${skinD}" stroke-width="2.5" fill="none" opacity="0.6"/>
      <path d="M${o(1004)} ${fy - 24} L${o(1002)} ${fy + 2} M${o(1024)} ${fy - 28} L${o(1024)} ${fy} M${o(1044)} ${fy - 24} L${o(1046)} ${fy + 2}" stroke="${skinD}" stroke-width="2" fill="none" opacity="0.55"/>
      <path d="M${o(988)} ${fy + 4} C${o(980)} ${fy + 20} ${o(986)} ${fy + 36} ${o(996)} ${fy + 44}" stroke="${skinD}" stroke-width="3" fill="none" opacity="0.5"/>
      <path d="M${o(1058)} ${fy - 16} C${o(1068)} ${fy + 4} ${o(1068)} ${fy + 30} ${o(1062)} ${fy + 48}" stroke="${rimC}" stroke-width="3" fill="none" opacity="0.85"/>
      <path d="M${o(900)} ${sy - 12} C${o(950)} ${sy - 56} ${o(1020)} ${sy - 66} ${o(1062)} ${sy - 40} L${o(1058)} ${sy - 14} C${o(1036)} ${sy - 4} ${o(1006)} ${sy + 20} ${o(986)} ${sy + 48} L${o(930)} ${sy + 60}Z" fill="${tee}"/>
      <path d="M${o(900)} ${sy - 12} C${o(950)} ${sy - 56} ${o(1020)} ${sy - 66} ${o(1062)} ${sy - 40} L${o(1058)} ${sy - 14} C${o(1036)} ${sy - 4} ${o(1006)} ${sy + 20} ${o(986)} ${sy + 48} L${o(930)} ${sy + 60}Z" fill="#000" opacity="0.3"/>
      <path d="M${o(940)} ${sy - 44} C${o(990)} ${sy - 68} ${o(1036)} ${sy - 60} ${o(1062)} ${sy - 40}" stroke="${rimC}" stroke-width="3.5" fill="none" opacity="0.75"/>
      <path d="M${o(1058)} ${sy - 14} C${o(1036)} ${sy - 4} ${o(1006)} ${sy + 20} ${o(986)} ${sy + 48}" stroke="${teeD}" stroke-width="4" fill="none" opacity="0.6"/>
    </g>`;
  };
  // athletic torso in the green tee, seen from behind: wide shoulders, tapering waist
  const torso = `M640 1010 C628 900 606 780 618 700 C628 660 676 626 742 606 C762 600 782 598 800 598 C818 598 838 600 858 606 C924 626 972 660 982 700 C994 780 972 900 960 1010Z`;
  let out = `<g class="djbody">`;
  out += arm(-1) + arm(1);
  out += `<path d="${torso}" fill="${tee}"/><path d="${torso}" fill="url(#teeShade)"/>`;
  out += `<path d="M712 690 C694 760 704 830 736 880" stroke="${teeD}" stroke-width="12" fill="none" opacity="0.4" stroke-linecap="round"/>`;
  out += `<path d="M888 690 C906 760 896 830 864 880" stroke="${teeD}" stroke-width="12" fill="none" opacity="0.4" stroke-linecap="round"/>`;
  out += `<path d="M800 650 C797 770 803 890 800 1000" stroke="${teeD}" stroke-width="16" fill="none" opacity="0.32" stroke-linecap="round"/>`;
  out += `<path d="M660 800 C710 830 760 826 788 806 M812 806 C840 826 890 830 940 800 M670 920 C720 940 770 936 796 920" stroke="${teeD}" stroke-width="5" fill="none" opacity="0.3"/>`;
  out += `<path d="M620 700 C630 660 678 626 742 606" stroke="#ff5cb8" stroke-width="4" fill="none" opacity="0.8"/><path d="M980 700 C970 660 922 626 858 606" stroke="#7ff0ff" stroke-width="4" fill="none" opacity="0.8"/>`;
  out += `<path d="M618 704 C606 780 626 900 638 1000" stroke="#ff5cb8" stroke-width="3" fill="none" opacity="0.4"/><path d="M982 704 C994 780 974 900 962 1000" stroke="#7ff0ff" stroke-width="3" fill="none" opacity="0.4"/>`;
  // neck and collar
  out += `<path d="M754 606 C772 622 828 622 846 606 L840 556 L760 556Z" fill="${skin}"/><path d="M754 606 C772 622 828 622 846 606 L840 556 L760 556Z" fill="url(#neckShade)"/>`;
  out += `<path d="M744 608 C772 630 828 630 856 608" stroke="#14503a" stroke-width="9" fill="none" stroke-linecap="round"/>`;
  // headphones around the neck
  out += `<path d="M738 600 C746 560 854 560 862 600" stroke="#111115" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M740 594 C750 564 850 564 860 594" stroke="#3a3c46" stroke-width="3" fill="none"/>`;
  out += `<ellipse cx="730" cy="608" rx="20" ry="26" fill="#111115"/><ellipse cx="870" cy="608" rx="20" ry="26" fill="#111115"/><ellipse cx="730" cy="608" rx="20" ry="26" fill="none" stroke="#fc048c" stroke-width="2" opacity="0.8"/><ellipse cx="870" cy="608" rx="20" ry="26" fill="none" stroke="#00e0ff" stroke-width="2" opacity="0.8"/>`;
  // head from behind: ears, then full, wavy auburn hair (procedural strands)
  out += `<g class="djhead" style="transform-origin:800px 580px">`;
  out += `<ellipse cx="724" cy="482" rx="13" ry="24" fill="${skin}"/><ellipse cx="876" cy="482" rx="13" ry="24" fill="${skin}"/><ellipse cx="724" cy="482" rx="13" ry="24" fill="url(#earShade)"/><ellipse cx="876" cy="482" rx="13" ry="24" fill="url(#earShade)"/>`;
  // silhouette with a wavy outline
  let sil = "";
  const N = 28;
  for (let i = 0; i <= N; i++) {
    const a = Math.PI * (0.92 + (1.16 * i) / N); // from lower left over the top to lower right
    const rx = 80 + Math.sin(i * 1.7) * 4, ry = 92 + Math.cos(i * 2.3) * 4;
    const x = r0(800 + Math.cos(a) * rx), y = r0(462 + Math.sin(a) * ry);
    sil += (i ? " L" : "M") + `${x} ${y}`;
  }
  sil += " C866 548 836 562 800 560 C764 562 734 548 730 528Z";
  out += `<path d="${sil}" fill="${hair}" stroke="${hair}" stroke-width="6" stroke-linejoin="round"/>`;
  // wavy locks flowing from the crown down to the nape and the sides
  const crown = [806, 404];
  let base = "", mid = "", hi = "";
  for (let i = 0; i < 15; i++) {
    const t = i / 14, a = Math.PI * (0.05 + 0.9 * t); // fan from the right side over the nape to the left side
    const ex = 800 + Math.cos(a) * 76, ey = 470 + Math.sin(a) * 84;
    const sx = crown[0] + (rnd() - 0.5) * 14, sy = crown[1] + rnd() * 10;
    const nx = -(ey - sy), ny = ex - sx, nl = Math.hypot(nx, ny);
    const w = (i % 2 ? 1 : -1) * (16 + rnd() * 8);
    const c1 = [sx + (ex - sx) * 0.33 + (nx / nl) * w, sy + (ey - sy) * 0.33 + (ny / nl) * w];
    const c2 = [sx + (ex - sx) * 0.66 - (nx / nl) * w, sy + (ey - sy) * 0.66 - (ny / nl) * w];
    const d = `M${r0(sx)} ${r0(sy)} C${r0(c1[0])} ${r0(c1[1])} ${r0(c2[0])} ${r0(c2[1])} ${r0(ex)} ${r0(ey)}`;
    base += `<path d="${d}" stroke="${hairD}" stroke-width="24" opacity="0.55"/>`;
    mid += `<path d="${d}" stroke="${i % 3 ? "#8a4620" : hair}" stroke-width="13"/>`;
    hi += `<path d="${d}" stroke="${hairL}" stroke-width="${r1(2.5 + rnd() * 2)}" opacity="${r1(0.45 + rnd() * 0.35)}" transform="translate(${r1((rnd() - 0.5) * 6)} -3)"/>`;
  }
  out += `<g fill="none" stroke-linecap="round">${base}${mid}${hi}</g>`;
  // curls at the nape and sides
  for (const [x, y, s] of [[742, 534, 1], [770, 552, -1], [802, 556, 1], [834, 552, -1], [860, 532, 1], [728, 500, -1], [874, 498, 1]]) {
    out += `<path d="M${x - 12} ${y - 6} C${x - 14} ${y + 10} ${x + 10} ${y + 14} ${x + 10} ${y} C${x + 10} ${y - 8} ${x} ${y - 8} ${x - 2} ${y}" stroke="${s > 0 ? hairD : "#8a4a22"}" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.8"/>`;
  }
  out += `<path d="${sil}" fill="url(#hairShade)"/>`;
  out += `<path d="M726 470 C724 430 742 386 790 374" stroke="#ff7cc2" stroke-width="3.5" fill="none" opacity="0.7" stroke-linecap="round"/><path d="M874 470 C876 430 858 386 810 374" stroke="#8ff2ff" stroke-width="3.5" fill="none" opacity="0.7" stroke-linecap="round"/>`;
  out += `</g></g>`;
  return out;
}

// ---------- assemble ---------------------------------------------------------------
const T = truss();
const specks = Array.from({ length: 60 }, () => `<circle cx="${r0(rnd() * W)}" cy="${r0(rnd() * 700)}" r="${r1(0.6 + rnd() * 1.4)}" fill="#fff" opacity="${r1(0.15 + rnd() * 0.4)}" class="speck" style="animation-delay:${r1(-rnd() * 12)}s"/>`).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">
<style>
  .breathe { animation: breathe ${r1(BEAT * 8)}s ease-in-out infinite alternate; }
  .flick { animation: flick 6s steps(1) infinite; }
  .lamp { animation: lamp ${r1(BEAT * 2)}s steps(1) infinite; }
  .strobehead { animation: strobehead 9s linear infinite; }
  .laser { animation-name: laseropacity; }
  .bA { animation: bounceA ${BEAT}s cubic-bezier(.3,0,.6,1) infinite alternate; }
  .bB { animation: bounceB ${BEAT * 2}s ease-in-out infinite; }
  .bC { animation: bounceA ${BEAT}s cubic-bezier(.4,0,.2,1) infinite alternate-reverse; }
  .bR1 { animation: rowbob ${BEAT}s ease-in-out infinite alternate; }
  .bR2 { animation: rowbob ${BEAT}s ease-in-out infinite alternate-reverse; }
  .wL { animation: waveL ${r1(BEAT * 2)}s ease-in-out infinite alternate; }
  .wR { animation: waveR ${r1(BEAT * 2)}s ease-in-out infinite alternate; }
  .pump { animation: pump ${BEAT}s ease-in-out infinite alternate; }
  .phone { animation: flick 3s steps(1) infinite; }
  .djbody { animation: djbob ${BEAT}s ease-in-out infinite alternate; }
  .djhead { animation: nod ${BEAT}s ease-in-out infinite alternate; }
  .djL { animation: djL ${r1(BEAT * 2)}s ease-in-out infinite alternate; }
  .djR { animation: djR ${r1(BEAT * 2)}s ease-in-out infinite alternate; }
  .chase { animation: chase ${r1(BEAT * 2)}s linear infinite; }
  .ledstrip { animation: breathe ${BEAT}s ease-in-out infinite alternate; }
  .screen { animation: breathe ${r1(BEAT * 4)}s ease-in-out infinite alternate; }
  .spin { animation: spin 1.8s linear infinite; }
  .blink { animation: lamp ${BEAT}s steps(1) infinite; }
  .speck { animation: drift 12s linear infinite; }
  .strobe { animation: strobe 9s linear infinite; }
  .wash { animation: wash ${r1(BEAT * 32)}s ease-in-out infinite alternate; }
  @keyframes breathe { from { opacity: 0.55; } to { opacity: 1; } }
  @keyframes flick { 0%, 100% { opacity: 1; } 40% { opacity: 0.35; } 70% { opacity: 0.8; } }
  @keyframes lamp { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }
  @keyframes bounceA { from { transform: translateY(0); } to { transform: translateY(calc(var(--a) * -1)); } }
  @keyframes bounceB { 0%, 100% { transform: translateY(0) rotate(0); } 25% { transform: translateY(calc(var(--a) * -1)) rotate(-1.5deg); } 50% { transform: translateY(0) rotate(0); } 75% { transform: translateY(calc(var(--a) * -1)) rotate(1.5deg); } }
  @keyframes rowbob { from { transform: translateY(0); } to { transform: translateY(-2px); } }
  @keyframes waveL { from { transform: rotate(-12deg); } to { transform: rotate(10deg); } }
  @keyframes waveR { from { transform: rotate(12deg); } to { transform: rotate(-10deg); } }
  @keyframes pump { from { transform: rotate(10deg); } to { transform: rotate(-8deg) translateY(-4px); } }
  @keyframes djbob { from { transform: translateY(0); } to { transform: translateY(7px); } }
  @keyframes nod { from { transform: rotate(-1.5deg); } to { transform: rotate(1.5deg) translateY(4px); } }
  @keyframes djL { from { transform: rotate(-3deg); } to { transform: rotate(4deg); } }
  @keyframes djR { from { transform: rotate(3deg); } to { transform: rotate(-4deg); } }
  @keyframes chase { 0%, 100% { opacity: 0.15; } 10% { opacity: 1; } 30% { opacity: 0.15; } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes drift { from { transform: translate(0, 0); } to { transform: translate(-60px, 40px); } }
  @keyframes swA { from { transform: rotate(-38deg); } to { transform: rotate(30deg); } }
  @keyframes swB { from { transform: rotate(34deg); } to { transform: rotate(-30deg); } }
  @keyframes lzA { 0% { transform: rotate(-14deg); opacity: 0.85; } 50% { opacity: 0.2; } 100% { transform: rotate(10deg); opacity: 0.75; } }
  @keyframes lzB { 0% { transform: rotate(12deg); opacity: 0.2; } 50% { opacity: 0.85; } 100% { transform: rotate(-12deg); opacity: 0.6; } }
  @keyframes lzC { 0%, 40% { transform: rotate(-8deg); opacity: 0; } 60% { opacity: 0.6; } 100% { transform: rotate(8deg); opacity: 0.1; } }
  @keyframes laseropacity { }
  @keyframes wash { from { opacity: 0.35; transform: translateX(-120px); } to { opacity: 0.8; transform: translateX(120px); } }
  @keyframes strobe { 0%, 70%, 100% { opacity: 0; } 71% { opacity: 0.3; } 72% { opacity: 0; } 74% { opacity: 0.26; } 75% { opacity: 0; } 77% { opacity: 0.3; } 78% { opacity: 0; } 80% { opacity: 0.22; } 81% { opacity: 0; } }
  @keyframes strobehead { 0%, 70%, 100% { opacity: 0.12; } 71%, 74%, 77%, 80% { opacity: 1; } 72%, 75%, 78%, 81% { opacity: 0.12; } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .strobe { opacity: 0 !important; } }
</style>
<defs>
  <linearGradient id="wallL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a0b0e"/><stop offset="1" stop-color="#1b1c23"/></linearGradient>
  <linearGradient id="wallR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#0a0b0e"/><stop offset="1" stop-color="#1b1c23"/></linearGradient>
  <linearGradient id="backwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07080b"/><stop offset="0.6" stop-color="#15161c"/><stop offset="1" stop-color="#262833"/></linearGradient>
  <linearGradient id="pillar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08090b"/><stop offset="0.55" stop-color="#17181d"/><stop offset="1" stop-color="#22232a"/></linearGradient>
  <linearGradient id="winlit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fdcff" stop-opacity="0.35"/><stop offset="1" stop-color="#3a6aa8" stop-opacity="0.2"/></linearGradient>
  <linearGradient id="voidglow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05050a"/><stop offset="1" stop-color="#3a1030"/></linearGradient>
  <radialGradient id="backglow"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="0.2" stop-color="#cfe6ff" stop-opacity="0.4"/><stop offset="0.55" stop-color="#6a84c0" stop-opacity="0.12"/><stop offset="1" stop-color="#8aa4d8" stop-opacity="0"/></radialGradient>
  <radialGradient id="hazeA"><stop offset="0" stop-color="#b8c6e8" stop-opacity="0.16"/><stop offset="1" stop-color="#b8c6e8" stop-opacity="0"/></radialGradient>
  <radialGradient id="hazeP"><stop offset="0" stop-color="#ff3aa0" stop-opacity="0.3"/><stop offset="1" stop-color="#ff3aa0" stop-opacity="0"/></radialGradient>
  <linearGradient id="rowhaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3350" stop-opacity="0.1"/><stop offset="0.75" stop-color="#4a5880" stop-opacity="0.8"/><stop offset="1" stop-color="#6a7aa8"/></linearGradient>
  <linearGradient id="beamW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.5"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
  <linearGradient id="beamC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ff6ff" stop-opacity="0.45"/><stop offset="1" stop-color="#00e0ff" stop-opacity="0"/></linearGradient>
  <linearGradient id="beamP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8ccc" stop-opacity="0.45"/><stop offset="1" stop-color="#fc048c" stop-opacity="0"/></linearGradient>
  <linearGradient id="bodyShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="0.6" stop-color="#000" stop-opacity="0.45"/><stop offset="1" stop-color="#000" stop-opacity="0.8"/></linearGradient>
  <radialGradient id="faceShade" cx="0.45" cy="0.3" r="0.75"><stop offset="0.3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.65"/></radialGradient>
  <linearGradient id="teeShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff2f9a" stop-opacity="0.18"/><stop offset="0.25" stop-color="#000" stop-opacity="0.35"/><stop offset="0.5" stop-color="#000" stop-opacity="0.5"/><stop offset="0.75" stop-color="#000" stop-opacity="0.35"/><stop offset="1" stop-color="#1fd8ff" stop-opacity="0.18"/></linearGradient>
  <linearGradient id="armShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd2b8" stop-opacity="0.25"/><stop offset="0.5" stop-color="#000" stop-opacity="0.15"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></linearGradient>
  <radialGradient id="hairShade" cx="0.5" cy="0.25" r="0.8"><stop offset="0" stop-color="#ffb070" stop-opacity="0.18"/><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></radialGradient>
  <linearGradient id="fistShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.15"/><stop offset="1" stop-color="#000" stop-opacity="0.6"/></linearGradient>
  <linearGradient id="neckShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.65"/><stop offset="1" stop-color="#000" stop-opacity="0.3"/></linearGradient>
  <radialGradient id="earShade"><stop offset="0.4" stop-color="#000" stop-opacity="0.2"/><stop offset="1" stop-color="#000" stop-opacity="0.6"/></radialGradient>
  <linearGradient id="tableShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3d4a" stop-opacity="0.6"/><stop offset="1" stop-color="#000" stop-opacity="0.4"/></linearGradient>
  <linearGradient id="ledstrip" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0.3"/><stop offset="0.5" stop-color="#ffffff"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.3"/></linearGradient>
  <linearGradient id="ledglow" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e8f0ff" stop-opacity="0.55"/><stop offset="1" stop-color="#e8f0ff" stop-opacity="0"/></linearGradient>
  <linearGradient id="screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fe6ff"/><stop offset="1" stop-color="#2a5bd7"/></linearGradient>
  <pattern id="grille" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#0c0d10"/><circle cx="3" cy="3" r="1.3" fill="#24262d"/></pattern>
  <linearGradient id="spkShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb0d0" stop-opacity="0.12"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></linearGradient>
  <radialGradient id="vignette" cx="0.5" cy="0.45" r="0.78"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.8"/></radialGradient>
</defs>
${hall()}
${T.out}
<g class="wash"><ellipse cx="560" cy="380" rx="520" ry="200" fill="url(#hazeA)"/><ellipse cx="1080" cy="300" rx="460" ry="170" fill="url(#hazeP)"/></g>
${beams(T.lamps)}
${crowd()}
${lasers()}
<g class="wash" style="animation-delay:-7s"><ellipse cx="900" cy="560" rx="700" ry="160" fill="url(#hazeA)"/></g>
${specks}
${speaker(36, 60, 180, 250, 6, false)}${speaker(1384, 78, 180, 250, -6, true)}
${ledColumn(8, 300, 380, false)}${ledColumn(1572, 300, 380, true)}
${booth()}
${dj()}
<rect width="${W}" height="${H}" fill="url(#vignette)"/>
<rect width="${W}" height="${H}" fill="#fff" class="strobe" opacity="0"/>
</svg>
`;
fs.writeFileSync(new URL("../public/img/home-scene.svg", import.meta.url), svg);
console.log("home-scene.svg", (svg.length / 1024).toFixed(1), "KB");
