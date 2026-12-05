// Generates the animated home-screen background: a giant concrete power-station hall during a DJ show.
// Inspired by Berlin's industrial techno venues (original illustration, no real venue reproduced):
// raw pillars and galleries, haze, a hanging light truss, a laser matrix, strobes and a packed, dancing crowd.
// Output: public/img/home-scene.svg · Run: node scripts/scene.mjs
import fs from "node:fs";

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const r1 = (n) => Math.round(n * 10) / 10;

const W = 1600, H = 1000;
const VX = 800, VY = 450; // vanishing point, just above the DJ booth
const INK = "#07070b";
const BEAT = 0.451; // seconds per beat at 133 BPM

// ---------- hall ----------------------------------------------------------------
// Perspective helper: a point at lateral offset X, height Y (0 = floor, + up) and depth z (1 = near).
const P = (X, Y, z) => [r1(VX + X / z), r1(VY + 470 / z - Y / z)];

function pillar(side, z) {
  const X = side * 760, w = 120, top = 1250, gal = 520;
  const [xl, yb] = P(X - w / 2, 0, z), [xr] = P(X + w / 2, 0, z), [, yt] = P(X, top, z);
  const face = side < 0 ? xr : xl; // inner face catches the stage light
  const depth = 26 / z;
  const inner = side < 0 ? `M${xr} ${yt} L${r1(xr + depth)} ${r1(yt + depth * 0.6)} L${r1(xr + depth)} ${yb} L${xr} ${yb}Z` : `M${xl} ${yt} L${r1(xl - depth)} ${r1(yt + depth * 0.6)} L${r1(xl - depth)} ${yb} L${xl} ${yb}Z`;
  const shade = Math.min(1, 0.35 + z * 0.12);
  const [, yg] = P(X, gal, z);
  return `<g>
    <rect x="${xl}" y="${yt}" width="${r1(xr - xl)}" height="${r1(yb - yt)}" fill="url(#concrete)"/>
    <rect x="${xl}" y="${yt}" width="${r1(xr - xl)}" height="${r1(yb - yt)}" fill="#05060a" opacity="${r1(shade * 0.7)}"/>
    <path d="${inner}" fill="#4a4f5c" opacity="${r1(0.85 - z * 0.08)}"/>
    <rect x="${side < 0 ? r1(xr - 3 / z) : xl}" y="${yt}" width="${r1(3 / z)}" height="${r1(yb - yt)}" fill="#fc048c" opacity="${r1(0.5 / z)}"/>
    <rect x="${xl}" y="${yg}" width="${r1(xr - xl)}" height="${r1(28 / z)}" fill="#1a1c22" opacity="0.9"/>
    <circle cx="${r1((xl + xr) / 2)}" cy="${r1(yg + 60 / z)}" r="${r1(5 / z)}" fill="#00e0ff" class="blink" style="animation-delay:${r1(-rnd() * 2)}s"/>
    ${face ? "" : ""}
  </g>`;
}

// Gallery (balcony) running along each side wall between the pillars.
function gallery(side) {
  const X = side * 700, Y = 520;
  const [x1, y1] = P(X, Y, 0.9), [x2, y2] = P(X, Y, 7), [, y1b] = P(X, Y - 40, 0.9), [, y2b] = P(X, Y - 40, 7);
  const rail = Array.from({ length: 22 }, (_, i) => { const z = 0.9 + i * 0.3; const [x, y] = P(X, Y, z), [, yb] = P(X, Y - 70, z); return `<line x1="${x}" y1="${y}" x2="${x}" y2="${yb}" stroke="#2a2d36" stroke-width="${r1(5 / z)}"/>`; }).join("");
  return `<path d="M${x1} ${y1} L${x2} ${y2} L${x2} ${y2b} L${x1} ${y1b}Z" fill="#14151b"/>${rail}`;
}

// Tall factory windows in the far wall, faint blue night light coming through.
function windows() {
  let out = "";
  const [fx1, fy1] = P(-700, 1250, 7), [fx2, fy2] = P(700, 0, 7);
  out += `<rect x="${fx1}" y="${fy1}" width="${r1(fx2 - fx1)}" height="${r1(fy2 - fy1)}" fill="url(#farwall)"/>`;
  for (let i = 0; i < 5; i++) {
    const x = fx1 + 12 + i * ((fx2 - fx1 - 24) / 5), w = (fx2 - fx1 - 24) / 5 - 10;
    out += `<rect x="${r1(x)}" y="${r1(fy1 + 10)}" width="${r1(w)}" height="70" fill="#16223a" opacity="0.8"/>`;
    for (let k = 1; k < 4; k++) out += `<line x1="${r1(x + (w * k) / 4)}" y1="${r1(fy1 + 10)}" x2="${r1(x + (w * k) / 4)}" y2="${r1(fy1 + 80)}" stroke="#0b0d14" stroke-width="2"/>`;
    for (let k = 1; k < 4; k++) out += `<line x1="${r1(x)}" y1="${r1(fy1 + 10 + k * 17.5)}" x2="${r1(x + w)}" y2="${r1(fy1 + 10 + k * 17.5)}" stroke="#0b0d14" stroke-width="2"/>`;
  }
  return out;
}

// Ceiling steel beams converging to the vanishing point.
function ceiling() {
  let out = `<rect width="${W}" height="${VY}" fill="url(#ceil)"/>`;
  for (let i = -6; i <= 6; i++) {
    const [x1, y1] = P(i * 140, 1250, 0.7), [x2, y2] = P(i * 140, 1250, 7);
    out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#191b22" stroke-width="5"/>`;
  }
  for (let z = 0.9; z < 7; z *= 1.35) {
    const [x1, y1] = P(-760, 1250, z), [x2] = P(760, 1250, z);
    out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y1}" stroke="#1d2028" stroke-width="${r1(10 / z)}"/>`;
  }
  return out;
}

// ---------- stage ---------------------------------------------------------------
function stage() {
  const z = 3.1;
  const [sx1, sy] = P(-330, 440, z), [sx2] = P(330, 440, z), [, fy] = P(0, 0, z);
  const [lx1, ly1] = P(-330, 920, z), [lx2, ly2] = P(330, 470, z);
  const bars = Array.from({ length: 16 }, (_, i) => {
    const bw = (lx2 - lx1) / 16;
    return `<rect x="${r1(lx1 + i * bw + 1.5)}" y="${r1(ly1 + 6)}" width="${r1(bw - 3)}" height="${r1(ly2 - ly1 - 12)}" fill="${i % 4 === 0 ? "#00e0ff" : "#fc048c"}" class="eq" style="animation-delay:${r1(-rnd() * BEAT * 2)}s;animation-duration:${r1(BEAT * (0.8 + rnd() * 0.8))}s"/>`;
  }).join("");
  const djX = VX, djY = sy - 2;
  const dj = `<ellipse cx="${djX}" cy="${r1(djY - 60)}" rx="70" ry="80" fill="url(#djglow)"/><g transform="translate(${djX} ${djY}) scale(1.25)"><g class="dj">
    <path d="M-16 -46 C-16 -60 16 -60 16 -46 L14 -2 L-14 -2Z" fill="${INK}"/>
    <circle cx="0" cy="-66" r="11" fill="${INK}"/>
    <path d="M-11 -70 a11 11 0 0 1 22 0" stroke="#fc048c" stroke-width="3" fill="none"/>
    <g class="djarm"><path d="M12 -50 L28 -76 L32 -98" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/></g>
    <path d="M-12 -50 L-22 -30 L-8 -20" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/>
  </g></g>`;
  return `<g>
    <rect x="${r1(lx1 - 6)}" y="${r1(ly1 - 6)}" width="${r1(lx2 - lx1 + 12)}" height="${r1(ly2 - ly1 + 12)}" fill="#0a0a10"/>
    <g opacity="0.85">${bars}</g>
    <rect x="${lx1}" y="${ly1}" width="${r1(lx2 - lx1)}" height="${r1(ly2 - ly1)}" fill="url(#ledgrid)" opacity="0.6"/>
    <ellipse cx="${VX}" cy="${r1(ly2 - 10)}" rx="${r1((lx2 - lx1) * 0.8)}" ry="60" fill="url(#stageglow)"/>
    ${dj}
    <path d="M${sx1} ${sy} L${sx2} ${sy} L${r1(sx2 + 8)} ${fy} L${r1(sx1 - 8)} ${fy}Z" fill="#101118" stroke="#2a2d38" stroke-width="1.5"/>
    <path d="M${r1(VX - 46)} ${r1(sy - 16)} L${r1(VX + 46)} ${r1(sy - 16)} L${r1(VX + 50)} ${r1(sy + 4)} L${r1(VX - 50)} ${r1(sy + 4)}Z" fill="#1a1b24" stroke="#fc048c" stroke-width="1.5"/>
    <rect x="${r1(VX - 40)}" y="${r1(sy - 8)}" width="80" height="4" fill="#fc048c" class="blink"/>
    ${Array.from({ length: 10 }, (_, i) => `<rect x="${r1(sx1 + 10 + i * ((sx2 - sx1 - 20) / 10))}" y="${r1(sy + 4)}" width="6" height="3" fill="#00e0ff" class="blink" style="animation-delay:${r1(-i * 0.15)}s"/>`).join("")}
    <rect x="${r1(sx1 - 30)}" y="${r1(fy - 14)}" width="${r1(sx2 - sx1 + 60)}" height="14" fill="url(#barrier)"/>
  </g>`;
}

// Hanging line-array speakers, slightly curved stacks.
function lineArray(x, y, s, flip) {
  const boxes = Array.from({ length: 8 }, (_, i) => `<g transform="translate(0 ${r1(i * 15)}) rotate(${r1(i * 2.4)})"><rect x="-38" y="0" width="76" height="14" rx="2" fill="#0b0b10" stroke="#24262e" stroke-width="1.5"/><rect x="-30" y="4" width="60" height="6" fill="#16171d"/></g>`).join("");
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><line x1="-20" y1="-400" x2="-20" y2="0" stroke="#15161c" stroke-width="2"/><line x1="20" y1="-400" x2="20" y2="0" stroke="#15161c" stroke-width="2"/><rect x="-44" y="-10" width="88" height="10" fill="#15161c"/>${boxes}</g>`;
}

// Big rectangular light truss hanging over the crowd, lamps chasing, strobes flashing.
function truss() {
  const zF = 1.5, zB = 2.7, Y = 880, X = 600;
  const c = [P(-X, Y, zF), P(X, Y, zF), P(X, Y, zB), P(-X, Y, zB)];
  const frame = `<path d="M${c[0]} L${c[1]} L${c[2]} L${c[3]}Z" fill="none" stroke="#2c2f3a" stroke-width="7"/><path d="M${c[0]} L${c[1]} L${c[2]} L${c[3]}Z" fill="none" stroke="#5a5f70" stroke-width="2" stroke-dasharray="10 8"/>`;
  // cross bars
  let bars = "";
  for (let k = 1; k < 4; k++) { const z = zF + ((zB - zF) * k) / 4; const [a1, b1] = P(-X, Y, z), [a2] = P(X, Y, z); bars += `<line x1="${a1}" y1="${b1}" x2="${a2}" y2="${b1}" stroke="#2a2d38" stroke-width="${r1(8 / z)}"/>`; }
  // cables up to the ceiling
  const cables = c.map(([x, y]) => `<line x1="${x}" y1="0" x2="${x}" y2="${y}" stroke="#1a1c24" stroke-width="2"/>`).join("");
  // lamps along the front and back edges
  let lamps = "";
  for (const z of [zF, zB]) for (let i = 0; i <= 12; i++) {
    const [x, y] = P(-X + (i * 2 * X) / 12, Y, z);
    lamps += `<circle cx="${x}" cy="${r1(y + 6 / z * 2)}" r="${r1(9 / z)}" fill="#ffd27a" class="chase" style="animation-delay:${r1((i % 6) * 0.12 + (z === zB ? 0.36 : 0))}s"/>`;
  }
  // strobes: white bars that flash in bursts
  let strobes = "";
  for (const [i, z] of [[2, zF], [6, zF], [10, zF], [4, zB], [8, zB]]) {
    const [x, y] = P(-X + (i * 2 * X) / 12, Y, z);
    strobes += `<rect x="${r1(x - 16 / z * 2)}" y="${r1(y - 8 / z * 2)}" width="${r1(32 / z * 2)}" height="${r1(8 / z * 2)}" rx="2" fill="#fff" class="strobehead" style="animation-delay:${r1(-i * 0.05)}s"/>`;
  }
  return { body: `${cables}${frame}${bars}${lamps}${strobes}`, corners: c };
}

// Haze beams from moving heads on the truss: soft cones with screen blending.
function beams(corners) {
  const [a, b] = corners; // front edge of the truss
  const n = 7;
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = r1(a[0] + ((b[0] - a[0]) * (i + 0.5)) / n), y = r1(a[1] + 6);
    const color = i % 3 === 1 ? "cyan" : i % 3 === 2 ? "white" : "pink";
    out += `<g transform="translate(${x} ${y})"><g class="beam b${i % 3}" style="animation-delay:${r1(-i * 0.9)}s"><path d="M-5 0 L5 0 L120 760 L-120 760Z" fill="url(#cone-${color})"/></g></g>`;
  }
  return out;
}

// Laser matrix: fans from the stage corners and a crossing lattice under the truss (amber like old sodium light, pink, cyan).
function lasers(corners) {
  const [, sy] = P(0, 450, 3.1);
  const [l] = P(-330, 450, 3.1), [r] = P(330, 450, 3.1);
  const fan = (x, y, cls, color, n, spread, len) => `<g transform="translate(${x} ${y})"><g class="${cls}">${Array.from({ length: n }, (_, i) => `<line x1="0" y1="0" x2="${len}" y2="0" stroke="${color}" stroke-width="1.6" transform="rotate(${r1((i - (n - 1) / 2) * spread)})"/>`).join("")}</g><circle r="4" fill="#fff"/></g>`;
  let lattice = "";
  const [c0, c1, c2, c3] = corners;
  const edge = (p, q, t) => [r1(p[0] + (q[0] - p[0]) * t), r1(p[1] + (q[1] - p[1]) * t)];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const f = edge(c0, c1, t), bk = edge(c3, c2, 1 - t);
    lattice += `<line x1="${f[0]}" y1="${f[1]}" x2="${bk[0]}" y2="${bk[1]}"/>`;
    const lft = edge(c0, c3, t), rgt = edge(c1, c2, 1 - t);
    lattice += `<line x1="${lft[0]}" y1="${lft[1]}" x2="${rgt[0]}" y2="${rgt[1]}"/>`;
  }
  // long diagonals from the truss down into the side walls, like a woven web
  let web = "";
  for (let i = 0; i < 14; i++) {
    const from = edge(c0, c1, rnd()), side = i % 2 ? -1 : 1;
    const [tx, ty] = P(side * 760, 200 + rnd() * 500, 1 + rnd() * 3);
    web += `<line x1="${from[0]}" y1="${from[1]}" x2="${tx}" y2="${ty}"/>`;
  }
  return `<g class="lattice" stroke="#ffb627" stroke-width="1.4" opacity="0.8">${lattice}</g>
    <g class="web" stroke="#ffc94a" stroke-width="1.1">${web}</g>
    ${fan(l, sy, "fanL", "#fc048c", 9, 5, 1500)}${fan(r, sy, "fanR", "#00e0ff", 9, 5, 1500)}${fan(VX, sy - 230, "fanC", "#ffb627", 7, 7, 1400)}`;
}

// ---------- crowd ---------------------------------------------------------------
// Silhouettes lit from the stage: dark body, pink or cyan rim light on the edges.
function dancer(x, y, s, detail, ink = INK) {
  const rim = rnd() < 0.6 ? "#fc048c" : "#00e0ff";
  const up = rnd();
  const both = up < 0.35, one = up < 0.7;
  const d = r1(-rnd() * BEAT * 2);
  const hair = pick([
    "", "", `<circle cx="0" cy="-104" r="6" fill="${ink}"/>`,
    `<path d="M-13 -92 C-15 -112 15 -112 13 -92 L15 -74 L10 -74 L10 -90 L-10 -90 L-10 -74 L-15 -74Z" fill="${ink}"/>`,
    `<path d="M-15 -90 L15 -90 L11 -96 C10 -105 -10 -105 -11 -96Z" fill="${ink}"/>`,
  ]);
  const arm = (dir, raised, cls) => raised
    ? `<g class="${cls}" style="animation-delay:${d}s"><path d="M${dir * 12} -72 L${dir * 22} -100 L${dir * 18} -128" stroke="${ink}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${detail ? `<path d="M${dir * 12} -72 L${dir * 22} -100 L${dir * 18} -128" stroke="${rim}" stroke-width="1.6" fill="none" opacity="0.7" transform="translate(${dir * 2} 0)"/>` : ""}${detail && rnd() < 0.18 ? `<rect x="${dir * 18 - 3}" y="-140" width="6" height="10" rx="1.5" fill="#e9f6ff" class="blink" style="animation-delay:${d}s"/>` : ""}</g>`
    : `<path d="M${dir * 12} -72 L${dir * 16} -50 L${dir * 12} -36" stroke="${ink}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${r1(s * 100) / 100})"><g class="${pick(["bob", "bob", "bob2", "sway"])}" style="animation-delay:${d}s">
    <path d="M-16 -74 C-16 -82 16 -82 16 -74 L14 -20 L-14 -20Z" fill="${ink}"/>
    <path d="M-15 -74 L-13 -20" stroke="${rim}" stroke-width="2" opacity="0.65"/>
    <rect x="-4" y="-88" width="8" height="10" fill="${ink}"/>
    <circle cx="0" cy="-94" r="11" fill="${ink}"/>
    <path d="M-10 -100 A11 11 0 0 1 4 -105" stroke="${rim}" stroke-width="2" fill="none" opacity="0.8"/>
    ${hair}
    ${arm(-1, both || (one && rnd() < 0.5), "armL")}${arm(1, both || one, "armR")}
    <path d="M-16 -24 L16 -24 L26 160 L-26 160Z" fill="${ink}"/>
  </g></g>`;
}

// Far rows: just heads and shoulders, bobbing as one mass.
function farRow(y, s, n, jitter) {
  let heads = "";
  for (let i = 0; i < n; i++) {
    const x = (i + rnd() * jitter) * (W / n) - 20;
    const hy = y - rnd() * 6 * s;
    heads += `<circle cx="${r1(x)}" cy="${r1(hy - 16 * s)}" r="${r1(6 * s)}"/><path d="M${r1(x - 11 * s)} ${r1(hy)} Q${r1(x)} ${r1(hy - 14 * s)} ${r1(x + 11 * s)} ${r1(hy)}Z"/>`;
    if (rnd() < 0.18) heads += `<path d="M${r1(x + 6 * s)} ${r1(hy - 8 * s)} L${r1(x + 10 * s)} ${r1(hy - 30 * s)}" stroke="currentColor" stroke-width="${r1(3 * s)}" stroke-linecap="round"/>`;
  }
  return heads;
}

let crowd = "";
// Lit haze behind the crowd: the light from the stage and the beams hangs in the air.
crowd += `<rect x="0" y="${VY + 40}" width="${W}" height="${H - VY - 40}" fill="url(#crowdhaze)"/>`;
const ROWS = [ // y, scale, count
  [498, 0.3, 110], [510, 0.34, 100], [524, 0.38, 94], [540, 0.43, 86], [560, 0.49, 78], [584, 0.56, 70], [612, 0.64, 62], [644, 0.72, 56],
];
const FAR_INK = ["#34183a", "#311737", "#2d1534", "#2a1431", "#27132e", "#24112b", "#211028", "#1f0f26"];
ROWS.forEach(([y, s, n], i) => {
  crowd += `<g fill="${FAR_INK[i]}" color="${FAR_INK[i]}" class="${i % 2 ? "massB" : "massA"}" style="animation-delay:${r1(-i * 0.11)}s">${farRow(y, s, n, 0.8)}<rect x="-20" y="${y - 1}" width="${W + 40}" height="160"/></g>`;
});
const NEAR = [ // y, scale, count
  [700, 0.6, 40], [742, 0.7, 34], [792, 0.84, 28], [855, 1.0, 22], [935, 1.22, 18], [1040, 1.5, 13],
];
const NEAR_INK = ["#1f0f26", "#1a0c20", "#140a1a", "#0f0714", "#0b0610", "#07070b"];
NEAR.forEach(([y, s, n], k) => {
  for (let i = 0; i < n; i++) crowd += dancer((i + 0.2 + rnd() * 0.6) * (W / n) - 30 + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 18, s, s > 0.8, NEAR_INK[k]);
});

// Lights of phones and lighters floating above the crowd.
const phones = Array.from({ length: 26 }, () => `<rect x="${r1(rnd() * W)}" y="${r1(600 + rnd() * 100)}" width="3" height="5" fill="#e9f6ff" class="twinkle" style="animation-delay:${r1(-rnd() * 3)}s"/>`).join("");

// Dust and haze specks in the beams.
const specks = Array.from({ length: 60 }, () => `<circle cx="${r1(rnd() * W)}" cy="${r1(120 + rnd() * 560)}" r="${r1(0.8 + rnd() * 1.6)}" fill="#fff" opacity="${r1(0.2 + rnd() * 0.4)}" class="twinkle" style="animation-delay:${r1(-rnd() * 4)}s;animation-duration:${r1(2 + rnd() * 3)}s"/>`).join("");

const T = truss();

// Pillars from far to near so the near ones overlap.
const zs = [6.2, 4.6, 3.4, 2.5, 1.85, 1.35, 1.0];
const pillars = zs.map((z) => pillar(-1, z) + pillar(1, z)).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">
<style>
  .twinkle { animation: tw 2.6s ease-in-out infinite; }
  .blink { animation: blink 1.8s steps(1) infinite; }
  .chase { animation: chase ${r1(BEAT * 4)}s linear infinite; }
  .eq { transform-box: fill-box; transform-origin: 50% 100%; animation: eq ${BEAT}s ease-in-out infinite alternate; }
  .dj { animation: bob ${BEAT}s ease-in-out infinite alternate; }
  .djarm { transform-box: fill-box; transform-origin: 0% 100%; animation: djarm ${r1(BEAT * 16)}s ease-in-out infinite; }
  .bob { animation: bob ${BEAT}s ease-in-out infinite alternate; }
  .bob2 { animation: bob2 ${BEAT}s ease-in-out infinite alternate; }
  .sway { transform-box: fill-box; transform-origin: 50% 100%; animation: sway ${r1(BEAT * 4)}s ease-in-out infinite alternate; }
  .massA { animation: mass ${BEAT}s ease-in-out infinite alternate; }
  .massB { animation: mass ${BEAT}s ease-in-out infinite alternate-reverse; }
  .armL, .armR { transform-box: fill-box; transform-origin: 50% 100%; }
  .armL { animation: armL ${r1(BEAT * 2)}s ease-in-out infinite alternate; }
  .armR { animation: armR ${r1(BEAT * 2)}s ease-in-out infinite alternate; }
  .beam { mix-blend-mode: screen; transform-origin: 0 0; }
  .b0 { animation: sweepA 7s ease-in-out infinite alternate; }
  .b1 { animation: sweepB 9s ease-in-out infinite alternate; }
  .b2 { animation: sweepC 5.5s ease-in-out infinite alternate; }
  .fanL { animation: fanL 6s ease-in-out infinite alternate; mix-blend-mode: screen; }
  .fanR { animation: fanR 6s ease-in-out infinite alternate; mix-blend-mode: screen; }
  .fanC { animation: fanC 8s ease-in-out infinite alternate; mix-blend-mode: screen; }
  .lattice { animation: lattice ${r1(BEAT * 8)}s steps(8) infinite; mix-blend-mode: screen; }
  .web { animation: web ${r1(BEAT * 16)}s ease-in-out infinite; mix-blend-mode: screen; }
  .haze { animation: haze 12s ease-in-out infinite alternate; }
  .strobe { animation: strobe 7.2s linear infinite; }
  .strobehead { animation: strobehead 7.2s linear infinite; }
  @keyframes tw { 50% { opacity: 0.25; } }
  @keyframes blink { 50% { opacity: 0.2; } }
  @keyframes chase { 0%, 100% { opacity: 0.25; } 12% { opacity: 1; } 30% { opacity: 0.25; } }
  @keyframes eq { from { transform: scaleY(0.2); } to { transform: scaleY(1); } }
  @keyframes bob { from { transform: translateY(0); } to { transform: translateY(-7px); } }
  @keyframes bob2 { from { transform: translateY(-5px); } to { transform: translateY(2px); } }
  @keyframes mass { from { transform: translateY(0); } to { transform: translateY(-3px); } }
  @keyframes sway { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
  @keyframes armL { from { transform: rotate(-10deg); } to { transform: rotate(12deg); } }
  @keyframes armR { from { transform: rotate(10deg); } to { transform: rotate(-12deg); } }
  @keyframes djarm { 0%, 40%, 100% { transform: rotate(60deg); } 50%, 90% { transform: rotate(0deg); } }
  @keyframes sweepA { from { transform: rotate(-28deg); } to { transform: rotate(24deg); } }
  @keyframes sweepB { from { transform: rotate(30deg); } to { transform: rotate(-20deg); } }
  @keyframes sweepC { from { transform: rotate(-12deg); } to { transform: rotate(36deg); } }
  @keyframes fanL { 0% { transform: rotate(-10deg); opacity: 0.9; } 50% { opacity: 0.15; } 100% { transform: rotate(-58deg); opacity: 0.8; } }
  @keyframes fanR { 0% { transform: rotate(190deg); opacity: 0.8; } 50% { opacity: 0.15; } 100% { transform: rotate(238deg); opacity: 0.9; } }
  @keyframes fanC { 0% { transform: rotate(-60deg); opacity: 0; } 30% { opacity: 0.7; } 100% { transform: rotate(-120deg); opacity: 0.4; } }
  @keyframes lattice { 0% { opacity: 0.9; } 25% { opacity: 0.35; } 50% { opacity: 0.85; } 75% { opacity: 0.15; } 100% { opacity: 0.9; } }
  @keyframes web { 0%, 100% { opacity: 0; } 30%, 70% { opacity: 0.55; } }
  @keyframes haze { from { transform: translateX(-40px); opacity: 0.7; } to { transform: translateX(40px); opacity: 1; } }
  @keyframes strobe { 0%, 74%, 100% { opacity: 0; } 75% { opacity: 0.32; } 76% { opacity: 0; } 78% { opacity: 0.28; } 79% { opacity: 0; } 81% { opacity: 0.3; } 82% { opacity: 0; } 84% { opacity: 0.24; } 85% { opacity: 0; } }
  @keyframes strobehead { 0%, 74%, 100% { opacity: 0.15; } 75%, 78%, 81%, 84% { opacity: 1; } 76%, 79%, 82%, 85% { opacity: 0.15; } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .strobe { opacity: 0 !important; } }
</style>
<defs>
  <linearGradient id="ceil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050508"/><stop offset="1" stop-color="#14161e"/></linearGradient>
  <linearGradient id="farwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1018"/><stop offset="0.6" stop-color="#1a1d28"/><stop offset="1" stop-color="#2a1424"/></linearGradient>
  <linearGradient id="concrete" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2d36"/><stop offset="0.5" stop-color="#4a4e5a"/><stop offset="1" stop-color="#2e2230"/></linearGradient>
  <linearGradient id="crowdhaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1c48"/><stop offset="0.2" stop-color="#5a1848"/><stop offset="0.45" stop-color="#2a0e2e"/><stop offset="0.7" stop-color="#140818"/><stop offset="1" stop-color="#08050c"/></linearGradient>
  <linearGradient id="floorhaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1030" stop-opacity="0"/><stop offset="1" stop-color="#3a1030" stop-opacity="0.9"/></linearGradient>
  <radialGradient id="djglow"><stop offset="0" stop-color="#fff" stop-opacity="0.85"/><stop offset="0.35" stop-color="#ff9ad5" stop-opacity="0.55"/><stop offset="1" stop-color="#fc048c" stop-opacity="0"/></radialGradient>
  <radialGradient id="stageglow"><stop offset="0" stop-color="#fc048c" stop-opacity="0.7"/><stop offset="1" stop-color="#fc048c" stop-opacity="0"/></radialGradient>
  <radialGradient id="hazeA" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#a8b4d0" stop-opacity="0.22"/><stop offset="1" stop-color="#a8b4d0" stop-opacity="0"/></radialGradient>
  <radialGradient id="hazeP" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fc048c" stop-opacity="0.28"/><stop offset="1" stop-color="#fc048c" stop-opacity="0"/></radialGradient>
  <radialGradient id="vignette" cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.75"/></radialGradient>
  <linearGradient id="cone-pink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4fae" stop-opacity="0.55"/><stop offset="1" stop-color="#fc048c" stop-opacity="0"/></linearGradient>
  <linearGradient id="cone-cyan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ff0ff" stop-opacity="0.45"/><stop offset="1" stop-color="#00e0ff" stop-opacity="0"/></linearGradient>
  <linearGradient id="cone-white" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.4"/><stop offset="1" stop-color="#cfd8ff" stop-opacity="0"/></linearGradient>
  <pattern id="ledgrid" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="none"/><rect width="4" height="1" fill="#000"/><rect width="1" height="4" fill="#000"/></pattern>
  <pattern id="barrier" width="10" height="14" patternUnits="userSpaceOnUse"><rect width="10" height="14" fill="#0c0c12"/><rect width="2" height="14" fill="#3a3d48"/><rect width="10" height="2" fill="#3a3d48"/></pattern>
</defs>
${ceiling()}
${windows()}
<rect x="0" y="${VY}" width="${W}" height="${H - VY}" fill="#100d18"/>
${gallery(-1)}${gallery(1)}
${stage()}
${lineArray(...P(-450, 860, 3.1), 0.7, false)}${lineArray(...P(450, 860, 3.1), 0.7, true)}
<g class="haze"><ellipse cx="${VX}" cy="${VY + 40}" rx="700" ry="260" fill="url(#hazeA)"/><ellipse cx="${VX - 200}" cy="${VY + 120}" rx="500" ry="180" fill="url(#hazeP)"/></g>
${pillars}
${lasers(T.corners)}
${T.body}
${beams(T.corners)}
<g class="haze" style="animation-delay:-6s"><ellipse cx="${VX + 260}" cy="560" rx="620" ry="200" fill="url(#hazeA)"/></g>
${crowd}
${phones}
${specks}

${lineArray(...P(-560, 820, 1.4), 1.1, false)}${lineArray(...P(560, 820, 1.4), 1.1, true)}
<rect width="${W}" height="${H}" fill="url(#vignette)"/>
<rect width="${W}" height="${H}" fill="#fff" class="strobe" opacity="0"/>
</svg>
`;
fs.writeFileSync(new URL("../public/img/home-scene.svg", import.meta.url), svg);
console.log("home-scene.svg", (svg.length / 1024).toFixed(1), "KB");
