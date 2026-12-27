// The living start photo of SIN & TONIC (kit/backdrop.js): behind the decks.
// Spotlights and lasers follow the pointer, the floor jumps where you point, a tap is the drop.
const px = (x, y) => [x / 1280, y / 720];
const RIG = [[555, 83], [634, 70], [727, 70], [853, 60]].map(([x, y]) => px(x, y));
const COLD = [150, 185, 255], CYAN = [95, 243, 255], AMBER = [255, 178, 26], PINK = [255, 58, 160];
const aim = RIG.map(() => ({ x: 0.55, y: 0.6 }));
let drop = 0;

const ball = { hops: -1 };

export default {
  bpm: 133,
  torch: { color: [150, 180, 255], size: 0.24, power: 0.85 },
  photos: {
    "home-photo": {
      eggs: [[0.05, 0.73, 0.06], [0.32, 0.095, 0.035]], // the monitor speaker on the left, on phones the first lamp of the rig
      nod: [0.367, 0.2, 0.1, 0.0035],
      lamps: [[409, 68], [430, 95], [555, 83], [634, 70], [727, 70], [853, 60], [868, 32], [831, 105]].map(([x, y]) => ({ x: x / 1280, y: y / 720, r: 0.025, c: COLD, kind: "spot" }))
        .concat([[643, 353], [805, 352], [696, 366]].map(([x, y]) => ({ x: x / 1280, y: y / 720, r: 0.03, c: [255, 226, 180], kind: "blinder" })), [[237, 562], [845, 586]].map(([x, y]) => ({ x: x / 1280, y: y / 720, r: 0.03, c: CYAN, kind: "deck" }))),
    },
  },
  sounds: { acid: (t, k) => { [98, 98, 196, 117, 98, 233, 98, 147].forEach((f, i) => k.blip("sawtooth", f, t + i * 0.113, 0.1, 0.13, f * (i % 3 ? 1 : 2))); }, scratchy: (t, k) => { k.noise(t, 0.09, 0.3, 900, 3800, 3); k.noise(t + 0.11, 0.08, 0.26, 3400, 800, 3); k.noise(t + 0.22, 0.14, 0.3, 700, 4200, 3); } },
  tick(s, dt) {
    const p = s.ptr, on = p.on, pump = s.calm ? 0.5 : 0.5 + 0.5 * Math.cos(s.beat * Math.PI * 2); drop = Math.max(0, drop - dt * 0.7);
    RIG.forEach(([x, y], i) => {
      const a = aim[i], idle = [x + Math.sin(s.t * (0.4 + i * 0.07) + i * 1.9) * 0.28, 0.64], fan = (i - 1.5) * (0.04 + drop * 0.22), k = 1 - Math.exp(-dt * (3.4 - i * 0.4));
      a.x += (idle[0] + (p.x + fan - idle[0]) * on - a.x) * k; a.y += (idle[1] + (Math.max(0.3, p.y + 0.12) - idle[1]) * on - a.y) * k;
      s.beam(x, y, a.x, a.y, 5 + drop * 5, i % 2 ? COLD : [205, 220, 255], 0.2 + 0.14 * pump + drop * 0.4);
    });
    const tx = 0.5 + (p.x - 0.5) * on, ty = 0.42 + (p.y - 0.42) * on * 0.7;
    for (let i = -2; i <= 2; i++) {
      const w = s.calm ? 0 : Math.sin(s.t * 0.9 + i) * 0.03, sp = i * (0.05 + drop * 0.13), a = 0.3 + drop * 0.45;
      s.beam(0.98, 0.133, tx - (0.98 - tx) * 1.2, ty + sp + w, 0.25, CYAN, a); s.beam(0.01, 0.23, tx + tx * 1.3, ty - sp + w, 0.25, drop > 0.15 ? PINK : AMBER, a * 0.9);
    }
    s.behind(0.62);
  },
  // Easter egg: rest the pointer on the monitor speaker on the left. The crowd throws a giant acid smiley around, 1989 says hello.
  egg: {
    life: 9, sound: "acid",
    start() { ball.hops = -1; },
    draw(s, k, dt) {
      const { g } = s, [l, r] = s.span, w = r - l, n = 5, q = k * n, hop = Math.floor(q), f = q - hop, x = l + w * (1.08 - k * 1.16), y = 0.53 - Math.sin(f * Math.PI) * (0.34 - (hop % 2) * 0.1), R = s.unit * 8.5, squash = Math.max(0, 1 - Math.min(f, 1 - f) * 14) * 0.18;
      if (hop !== ball.hops) { ball.hops = hop; if (hop) { s.pulse("stir", x, 0.6, { r: 0.08, v: 1, life: 1, grow: 0.5 }); s.burst(x, 0.55, 18, { speed: 34, up: 18, colors: [[255, 225, 40], [182, 255, 61]] }); s.sfx("select"); } }
      const [px, py] = s.at(x, y, 0.3); s.glow(px, py, R * 2, [255, 220, 40], 0.3); g.globalCompositeOperation = "source-over";
      g.save(); g.translate(px, py); g.scale(1 + squash, 1 - squash); g.rotate(-k * 9);
      const c = g.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R); c.addColorStop(0, "#fff68a"); c.addColorStop(0.6, "#ffe01b"); c.addColorStop(1, "#d99a00"); g.fillStyle = c; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
      g.fillStyle = "#121212"; g.beginPath(); g.ellipse(-R * 0.3, -R * 0.28, R * 0.1, R * 0.24, 0, 0, 7); g.fill();
      if (f > 0.35 && f < 0.6) { g.fillRect(R * 0.14, -R * 0.3, R * 0.34, R * 0.08); } else { g.beginPath(); g.ellipse(R * 0.3, -R * 0.28, R * 0.1, R * 0.24, 0, 0, 7); g.fill(); }
      g.strokeStyle = "#121212"; g.lineWidth = R * 0.1; g.lineCap = "round"; g.beginPath(); g.arc(0, R * 0.02, R * 0.62, 0.25, Math.PI - 0.25); g.stroke();
      g.restore(); s.behind(0.62);
    },
  },
  click(s, x, y) {
    if (s.depth(x, y) > 0.62) { for (const l of s.spec.lamps) if (l.kind === "deck") l.hit = 1.5; s.pulse("stir", 0.5, 0.6, { r: 0.1, v: 0.7, life: 1.4, grow: 0.7 }); s.burst(x, y, 24, { colors: [CYAN, [182, 255, 61], [255, 255, 255]] }); return "scratchy"; }
    drop = 1; s.flash([150, 180, 255], 0.35); for (const l of s.spec.lamps) l.hit = 1.4;
    s.pulse("stir", x, 0.6, { r: 0.15, v: 1, life: 1.8, grow: 0.8 });
    s.burst(x, y, 60, { speed: 75, up: 35, g: 60, life: 1.5, colors: [CYAN, PINK, AMBER, [182, 255, 61]] });
    return "impact";
  },
};
