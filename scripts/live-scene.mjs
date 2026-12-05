// Animated home background from Phil's Canva AI photo (public/img/home-photo.webp, 2000x1129):
// the photo is embedded in an SVG, and animated light is layered on top: beat-synced truss spots,
// sweeping lasers, drifting haze, blinders and strobe bursts, a slow camera push, a bouncing crowd
// and a nodding DJ (both cut from the photo itself).
// Output: public/img/home-live.svg · Run: node scripts/live-scene.mjs
import fs from "node:fs";

const W = 2000, H = 1129;
const BEAT = 0.451; // 133 BPM
const img = fs.readFileSync(new URL("../public/img/home-photo.webp", import.meta.url)).toString("base64");
const photo = `data:image/webp;base64,${img}`;
let seed = 5;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const r1 = (n) => Math.round(n * 10) / 10;

// truss lamps in the photo (x, y)
const lamps = [[640, 108], [808, 125], [866, 122], [945, 115], [990, 115], [1035, 103], [1135, 105], [1195, 100], [1330, 95], [1357, 48], [1300, 150], [1275, 215], [1250, 250]];
const spots = lamps.map(([x, y], i) => {
  const len = 420 + rnd() * 120, w = 70 + rnd() * 40;
  const sw = i % 3 === 0 ? "swA" : i % 3 === 1 ? "swB" : "swC";
  return `<path d="M${x - 6} ${y} L${x + 6} ${y} L${r1(x + w)} ${r1(y + len)} L${r1(x - w)} ${r1(y + len)}Z" fill="url(#spot${i % 2 ? "B" : "W"})" style="transform-origin:${x}px ${y}px;animation:${sw} ${r1(BEAT * 16)}s ease-in-out ${r1(-i * BEAT * 1.5)}s infinite alternate, pulse ${r1(BEAT * 2)}s ease-in-out ${r1((i % 4) * BEAT * 0.5)}s infinite"/>`;
}).join("");
const flares = lamps.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 9 ? 46 : 34}" fill="url(#flare)" class="flare" style="animation-delay:${r1((i % 4) * BEAT * 0.5)}s"/>`).join("");

// laser fans: cyan from the upper right, amber from the left, sweeping slowly
function fan(x, y, color, n, a0, a1, len, anim, dur, delay) {
  let lines = "";
  for (let i = 0; i < n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180;
    const ex = r1(x + Math.cos(a) * len), ey = r1(y + Math.sin(a) * len);
    lines += `<line x1="${x}" y1="${y}" x2="${ex}" y2="${ey}"/>`;
  }
  return `<g style="transform-origin:${x}px ${y}px;animation:${anim} ${dur}s ease-in-out ${delay}s infinite alternate">
    <g stroke="${color}" stroke-width="9" opacity="0.18">${lines}</g><g stroke="${color}" stroke-width="2.2" opacity="0.7">${lines}</g></g>`;
}
const lasers = fan(1960, 150, "#5ff3ff", 5, 160, 205, 2300, "lzA", r1(BEAT * 12), 0) + fan(20, 260, "#ffb21a", 6, -12, 22, 2200, "lzB", r1(BEAT * 16), -2) + fan(1010, 470, "#ff3aa0", 9, 195, 345, 1400, "lzC", r1(BEAT * 8), -1);

// crowd areas (left and right of the DJ) and the DJ's head, cut from the photo
const crowdL = "0,555 470,555 430,640 410,760 255,745 0,790";
const crowdR = "1030,555 2000,555 2000,770 1760,770 1470,800 1165,785 1030,800 990,700";
const head = "650,150 830,150 835,300 645,300";
// foreground that must stay in front of the light: the DJ and the booth
const dj = "680,170 760,160 805,185 815,240 800,285 875,300 925,355 950,450 955,580 975,690 1015,740 1030,790 990,815 860,820 850,1129 420,1129 430,820 410,640 405,560 425,420 470,330 560,295 670,285 665,230";
const booth = "0,745 255,745 250,800 440,790 830,780 1500,790 1750,770 2000,770 2000,1129 0,1129";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<style>
  .cam { transform-origin: 1000px 520px; animation: cam 24s ease-in-out infinite alternate; }
  .bounceL { animation: bounce ${BEAT}s cubic-bezier(.3,0,.6,1) infinite alternate; }
  .bounceR { animation: bounce ${BEAT}s cubic-bezier(.3,0,.6,1) infinite alternate-reverse; }
  .nod { transform-origin: 740px 300px; animation: nod ${BEAT}s ease-in-out infinite alternate; }
  .flare { animation: pulse ${r1(BEAT * 2)}s ease-in-out infinite; mix-blend-mode: screen; }
  .beams, .lasers, .haze, .blind { mix-blend-mode: screen; }
  .haze { animation: haze 18s ease-in-out infinite alternate; }
  .blind { animation: blinder 9s linear infinite; }
  .led { animation: pulse ${BEAT}s ease-in-out infinite; mix-blend-mode: screen; }
  .strobe { animation: strobe 9s linear infinite; }
  @keyframes cam { from { transform: scale(1); } to { transform: scale(1.05) translate(-12px, -6px); } }
  @keyframes bounce { from { transform: translateY(0); } to { transform: translateY(-4px); } }
  @keyframes nod { from { transform: rotate(-0.8deg); } to { transform: rotate(0.8deg) translateY(2px); } }
  @keyframes pulse { 0%, 100% { opacity: 0.35; } 50% { opacity: 1; } }
  @keyframes swA { from { transform: rotate(-16deg); } to { transform: rotate(14deg); } }
  @keyframes swB { from { transform: rotate(18deg); } to { transform: rotate(-12deg); } }
  @keyframes swC { from { transform: rotate(-6deg); } to { transform: rotate(22deg); } }
  @keyframes lzA { 0% { transform: rotate(-6deg); opacity: 0.9; } 50% { opacity: 0.2; } 100% { transform: rotate(8deg); opacity: 0.8; } }
  @keyframes lzB { 0% { transform: rotate(6deg); opacity: 0.15; } 50% { opacity: 0.85; } 100% { transform: rotate(-8deg); opacity: 0.5; } }
  @keyframes lzC { 0%, 35% { transform: rotate(-10deg); opacity: 0; } 55% { opacity: 0.55; } 100% { transform: rotate(10deg); opacity: 0.05; } }
  @keyframes haze { from { transform: translateX(-80px); opacity: 0.6; } to { transform: translateX(80px); opacity: 1; } }
  @keyframes blinder { 0%, 46%, 54%, 100% { opacity: 0; } 47%, 49%, 51%, 53% { opacity: 0.9; } 48%, 50%, 52% { opacity: 0.1; } }
  @keyframes strobe { 0%, 70%, 100% { opacity: 0; } 71% { opacity: 0.28; } 72% { opacity: 0; } 74% { opacity: 0.24; } 75% { opacity: 0; } 77% { opacity: 0.28; } 78% { opacity: 0; } 80% { opacity: 0.2; } 81% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .strobe, .blind { opacity: 0 !important; } }
</style>
<defs>
  <image id="ph" width="${W}" height="${H}" href="${photo}"/>
  <clipPath id="cL"><polygon points="${crowdL}"/></clipPath>
  <clipPath id="cR"><polygon points="${crowdR}"/></clipPath>
  <clipPath id="cF"><polygon points="${dj}"/><polygon points="${booth}"/></clipPath>
  <clipPath id="cH"><polygon points="${head}"/></clipPath>
  <linearGradient id="spotW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe9ff" stop-opacity="0.45"/><stop offset="1" stop-color="#8aa8ff" stop-opacity="0"/></linearGradient>
  <linearGradient id="spotB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb4ff" stop-opacity="0.4"/><stop offset="1" stop-color="#3a5cff" stop-opacity="0"/></linearGradient>
  <radialGradient id="flare"><stop offset="0" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="0.3" stop-color="#bcd4ff" stop-opacity="0.5"/><stop offset="1" stop-color="#5a7cff" stop-opacity="0"/></radialGradient>
  <radialGradient id="hazeG"><stop offset="0" stop-color="#9ab0ff" stop-opacity="0.22"/><stop offset="1" stop-color="#9ab0ff" stop-opacity="0"/></radialGradient>
  <radialGradient id="hazeP"><stop offset="0" stop-color="#ff3aa0" stop-opacity="0.16"/><stop offset="1" stop-color="#ff3aa0" stop-opacity="0"/></radialGradient>
  <radialGradient id="blindG"><stop offset="0" stop-color="#fff"/><stop offset="0.25" stop-color="#fff6e0" stop-opacity="0.6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="ledG"><stop offset="0" stop-color="#7fe6ff" stop-opacity="0.7"/><stop offset="1" stop-color="#00e0ff" stop-opacity="0"/></radialGradient>
</defs>
<g class="cam">
  <use href="#ph"/>
  <g class="haze"><ellipse cx="1050" cy="500" rx="620" ry="200" fill="url(#hazeG)"/><ellipse cx="560" cy="430" rx="420" ry="150" fill="url(#hazeP)"/></g>
  <g class="beams">${spots}</g>
  <g class="lasers">${lasers}</g>
  <g class="bounceL"><use href="#ph" clip-path="url(#cL)"/></g>
  <g class="bounceR"><use href="#ph" clip-path="url(#cR)"/></g>
  <use href="#ph" clip-path="url(#cF)"/>
  <g class="nod"><use href="#ph" clip-path="url(#cH)"/></g>
  ${flares}
  <g class="blind"><circle cx="1005" cy="555" r="90" fill="url(#blindG)"/><circle cx="1258" cy="553" r="80" fill="url(#blindG)"/><circle cx="1088" cy="572" r="60" fill="url(#blindG)"/><circle cx="352" cy="338" r="50" fill="url(#blindG)"/></g>
  <circle cx="390" cy="884" r="70" fill="url(#ledG)" class="led"/><circle cx="1322" cy="916" r="80" fill="url(#ledG)" class="led" style="animation-delay:${r1(BEAT / 2)}s"/>
</g>
<rect width="${W}" height="${H}" fill="#fff" class="strobe" opacity="0"/>
</svg>
`;
fs.writeFileSync(new URL("../public/img/home-live.svg", import.meta.url), svg);
console.log("home-live.svg", (svg.length / 1024).toFixed(1), "KB");
