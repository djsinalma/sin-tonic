// Generates the gear drawings shown on the reveal (public/img/art/<key>.svg).
// Same look as the avatars: bold ink outlines, flat cel colours, synthwave disc behind.
// Run: node scripts/gear.mjs
import fs from "node:fs";

const INK = "#121212";
const PINK = "#fc048c";
const CYAN = "#00e0ff";
const O = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

function frame(id, label, body, [c1, c2] = [PINK, "#3b0a45"]) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="${label}">
  <defs><linearGradient id="g-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <rect width="200" height="200" rx="24" fill="${INK}"/>
  <circle cx="100" cy="96" r="78" fill="url(#g-${id})" opacity="0.55"/>
  <g stroke="${c1}" stroke-width="1" opacity="0.25">${[150, 164, 180].map((y) => `<line x1="0" y1="${y}" x2="200" y2="${y}"/>`).join("")}</g>
  ${body}
</svg>`;
}

const knob = (x, y, r = 7, fill = "#2a2a2a", tick = "#fff", ang = -40) => {
  const a = (ang * Math.PI) / 180;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${O(2.5)}/><line x1="${x}" y1="${y}" x2="${(x + Math.sin(a) * r * 0.75).toFixed(1)}" y2="${(y - Math.cos(a) * r * 0.75).toFixed(1)}" stroke="${tick}" stroke-width="2" stroke-linecap="round"/>`;
};
const fader = (x, y1, y2, pos, vertical = true) => vertical
  ? `<rect x="${x - 3}" y="${y1}" width="6" height="${y2 - y1}" rx="3" fill="${INK}"/><rect x="${x - 9}" y="${pos - 5}" width="18" height="10" rx="2" fill="#e6e6ee" ${O(2.5)}/><line x1="${x - 6}" y1="${pos}" x2="${x + 6}" y2="${pos}" stroke="${INK}" stroke-width="1.5"/>`
  : `<rect x="${y1}" y="${x - 3}" width="${y2 - y1}" height="6" rx="3" fill="${INK}"/><rect x="${pos - 5}" y="${x - 9}" width="10" height="18" rx="2" fill="#e6e6ee" ${O(2.5)}/>`;

function record(cx, cy, r, label = PINK) {
  const grooves = [0.86, 0.74, 0.62, 0.5].map((f) => `<circle cx="${cx}" cy="${cy}" r="${(r * f).toFixed(1)}" fill="none" stroke="#2e2e34" stroke-width="1.4"/>`).join("");
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#151517" ${O(3)}/>${grooves}
  <path d="M${cx - r * 0.7} ${cy - r * 0.45} A ${r * 0.82} ${r * 0.82} 0 0 1 ${cx - r * 0.1} ${cy - r * 0.8}" fill="none" stroke="#fff" stroke-width="3" opacity="0.18" stroke-linecap="round"/>
  <circle cx="${cx}" cy="${cy}" r="${(r * 0.32).toFixed(1)}" fill="${label}" ${O(2.5)}/><circle cx="${cx}" cy="${cy}" r="2.6" fill="#ddd" stroke="${INK}" stroke-width="1.2"/>`;
}

const ART = {
  sl1200: frame("sl1200", "Technics SL-1200 turntable", `
  <rect x="14" y="36" width="172" height="130" rx="10" fill="#c9c9d3" ${O(4)}/>
  <rect x="14" y="36" width="172" height="10" rx="5" fill="#e4e4ec" opacity="0.8"/>
  <circle cx="80" cy="101" r="56" fill="#55555e" ${O(3.5)}/>
  <circle cx="80" cy="101" r="52" fill="none" stroke="#9a9aa8" stroke-width="3" stroke-dasharray="2 3"/>
  ${record(80, 101, 46)}
  <circle cx="160" cy="58" r="11" fill="#8d8d98" ${O(3)}/><circle cx="160" cy="58" r="4" fill="${INK}"/>
  <rect x="155" y="34" width="10" height="14" rx="3" fill="#3a3a40" ${O(2.5)}/>
  <path d="M160 58 L156 128 L138 142" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M160 58 L156 128 L138 142" fill="none" stroke="#ececf2" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="126" y="136" width="18" height="11" rx="2" fill="#2a2a2a" transform="rotate(-38 135 141)" ${O(2.5)}/>
  ${fader(174, 96, 156, 126)}
  <rect x="22" y="144" width="26" height="14" rx="3" fill="#ececf2" ${O(2.5)}/>
  <circle cx="26" cy="48" r="4" fill="${PINK}" stroke="${INK}" stroke-width="1.5"/>
  <circle cx="26" cy="48" r="9" fill="${PINK}" opacity="0.25"/>`),

  tb303: frame("tb303", "Roland TB-303 bass synthesizer", `
  <rect x="12" y="56" width="176" height="96" rx="8" fill="#c8c8cd" ${O(4)}/>
  <rect x="12" y="56" width="176" height="34" rx="8" fill="#b4b4ba"/><rect x="12" y="56" width="176" height="96" rx="8" fill="none" ${O(4)}/>
  ${[0, 1, 2, 3, 4, 5].map((i) => knob(32 + i * 27, 73, 8, "#2a2a2a", "#fff", -60 + i * 25)).join("")}
  <rect x="22" y="98" width="38" height="12" rx="2" fill="${INK}"/><circle cx="68" cy="104" r="4" fill="${PINK}" stroke="${INK}" stroke-width="1.5"/>
  ${Array.from({ length: 13 }, (_, i) => `<rect x="${22 + i * 12}" y="118" width="9" height="${[1, 3, 6, 8, 10].includes(i) ? 14 : 22}" rx="1.5" fill="${[1, 3, 6, 8, 10].includes(i) ? "#2a2a2a" : "#f2f2f6"}" ${O(2)}/>`).join("")}
  <rect x="160" y="96" width="20" height="14" rx="3" fill="${PINK}" ${O(2.5)}/>
  <path d="M30 152 Q 100 186 172 160" fill="none" stroke="${CYAN}" stroke-width="3" stroke-dasharray="6 5" opacity="0.8"/>`, [CYAN, "#3b0a45"]),

  tr808: frame("tr808", "Roland TR-808 drum machine", `
  <rect x="8" y="52" width="184" height="100" rx="8" fill="#2c2c30" ${O(4)}/>
  ${Array.from({ length: 10 }, (_, i) => knob(22 + i * 17.5, 68, 5.5, i % 3 === 0 ? "#ff9a3c" : "#f2ead3", INK, -50 + i * 15)).join("")}
  ${Array.from({ length: 10 }, (_, i) => knob(22 + i * 17.5, 88, 5.5, "#f2ead3", INK, 30 - i * 12)).join("")}
  <rect x="14" y="102" width="172" height="12" rx="2" fill="#f2ead3" stroke="${INK}" stroke-width="2"/>
  ${Array.from({ length: 16 }, (_, i) => `<rect x="${15 + i * 10.6}" y="122" width="8" height="20" rx="1.5" fill="${["#d7263d", "#ff9a3c", "#ffd84a", "#f2ead3"][Math.floor(i / 4)]}" stroke="${INK}" stroke-width="2"/>`).join("")}
  ${[2, 6, 10, 13].map((i) => `<circle cx="${19 + i * 10.6}" cy="118" r="2" fill="#ff3b3b"/>`).join("")}`, ["#ff9a3c", "#3b0a45"]),

  tr909: frame("tr909", "Roland TR-909 drum machine", `
  <rect x="8" y="52" width="184" height="100" rx="8" fill="#bdbdc4" ${O(4)}/>
  <rect x="8" y="52" width="184" height="46" rx="8" fill="#9fa0a8"/><rect x="8" y="52" width="184" height="100" rx="8" fill="none" ${O(4)}/>
  ${Array.from({ length: 9 }, (_, i) => knob(24 + i * 19, 68, 6, "#2a2a2a", "#fff", -40 + i * 18)).join("")}
  ${Array.from({ length: 9 }, (_, i) => knob(24 + i * 19, 86, 5, "#ff9a3c", INK, 40 - i * 14)).join("")}
  <rect x="14" y="104" width="60" height="10" rx="2" fill="${INK}"/><rect x="18" y="106" width="22" height="6" fill="${PINK}" opacity="0.8"/>
  ${Array.from({ length: 16 }, (_, i) => `<rect x="${15 + i * 10.6}" y="124" width="8" height="18" rx="1.5" fill="#e6e6ec" stroke="${INK}" stroke-width="2"/><circle cx="${19 + i * 10.6}" cy="129" r="1.8" fill="${[0, 4, 8, 12].includes(i) ? PINK : "#7a7a82"}"/>`).join("")}`),

  cdj: frame("cdj", "Pioneer DJ CDJ player", `
  <rect x="38" y="12" width="124" height="176" rx="12" fill="#2a2a30" ${O(4)}/>
  <rect x="52" y="24" width="96" height="42" rx="4" fill="#0b2630" ${O(3)}/>
  <path d="M56 46 ${Array.from({ length: 22 }, (_, i) => `L${58 + i * 4} ${46 + (i % 2 ? -1 : 1) * (3 + ((i * 7) % 9))}`).join(" ")}" fill="none" stroke="${CYAN}" stroke-width="2"/>
  <line x1="88" y1="28" x2="88" y2="62" stroke="#fff" stroke-width="1.5"/>
  <circle cx="100" cy="118" r="42" fill="#1a1a1e" ${O(3.5)}/>
  <circle cx="100" cy="118" r="34" fill="none" stroke="#3a3a42" stroke-width="5"/>
  <circle cx="100" cy="118" r="34" fill="none" stroke="${CYAN}" stroke-width="2" stroke-dasharray="40 174" opacity="0.9"/>
  <circle cx="100" cy="118" r="16" fill="#33333a" ${O(2.5)}/><circle cx="100" cy="110" r="3" fill="${PINK}"/>
  <circle cx="56" cy="172" r="8" fill="#ff9a3c" ${O(2.5)}/><circle cx="76" cy="172" r="8" fill="#3dffa2" ${O(2.5)}/>
  <path d="M73 168 L81 172 L73 176Z" fill="${INK}"/>
  ${fader(150, 96, 168, 130)}`, [CYAN, "#2a1f38"]),

  mixer: frame("mixer", "DJ mixer", `
  <rect x="34" y="12" width="132" height="176" rx="10" fill="#2a2a30" ${O(4)}/>
  ${[64, 136].map((x) => [36, 56, 76].map((y, j) => knob(x, y, 7.5, "#3a3a42", j === 0 ? PINK : "#fff", [-30, 20, 50][j])).join("")).join("")}
  ${Array.from({ length: 9 }, (_, i) => `<rect x="${92}" y="${82 - i * 7}" width="7" height="5" rx="1" fill="${i > 6 ? PINK : i > 4 ? "#ffd84a" : "#3dffa2"}" opacity="${i < 6 ? 1 : 0.85}"/><rect x="${101}" y="${82 - i * 7}" width="7" height="5" rx="1" fill="${i > 6 ? PINK : i > 4 ? "#ffd84a" : "#3dffa2"}" opacity="${i < 5 ? 1 : 0.35}"/>`).join("")}
  ${fader(64, 98, 152, 112)}${fader(136, 98, 152, 120)}
  ${fader(170, 64, 136, 100, false)}`),

  vinyl: frame("vinyl", "Vinyl record", `
  ${record(124, 100, 60, CYAN)}
  <rect x="22" y="36" width="104" height="128" rx="4" fill="${PINK}" ${O(4)}/>
  <circle cx="74" cy="100" r="18" fill="${INK}" stroke="${INK}" stroke-width="2"/><circle cx="74" cy="100" r="14" fill="#151517"/>
  <path d="M34 52 L114 52" stroke="#fff" stroke-width="3" opacity="0.35" stroke-linecap="round"/>
  <text x="74" y="150" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="12" fill="${INK}">45 RPM</text>`, [CYAN, "#3b0a45"]),
};

fs.mkdirSync("public/img/art", { recursive: true });
for (const [k, svg] of Object.entries(ART)) fs.writeFileSync(`public/img/art/${k}.svg`, svg);
console.log("wrote", Object.keys(ART).join(", "));
