// Generates the Who Am I reveal portraits (public/img/art/p-<slug>.svg) in the avatar style,
// drawn after reference photos Phil sent (2026-12-07). Original cartoon art, no logos.
// Run: node scripts/portraits.mjs
import fs from "node:fs";
import { bust, background, INK, Ow, shade } from "./avatars.mjs";

const O = Ow();
const neutral = `<path d="M91 118 C96 120 104 120 109 118" fill="none" ${Ow(3.5)}/>`;
const lips = (c) => `<path d="M90 117 C95 113 99 115 100 115.5 C101 115 105 113 110 117 C105 122 95 122 90 117Z" fill="${c}" ${Ow(2.5)}/>`;
const brows = (c, stern = false) => stern
  ? `<path d="M76 80 L94 84 M106 84 L124 80" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>`
  : `<path d="M77 80 C82 77 90 77 95 80 M105 80 C110 77 118 77 123 80" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const irisEyes = (iris, browC = INK, stern = false) => `<ellipse cx="86" cy="90" rx="6" ry="4.5" fill="#fff" ${Ow(2.5)}/><ellipse cx="114" cy="90" rx="6" ry="4.5" fill="#fff" ${Ow(2.5)}/><circle cx="86.5" cy="90" r="3" fill="${iris}"/><circle cx="113.5" cy="90" r="3" fill="${iris}"/><circle cx="86.5" cy="90" r="1.3" fill="${INK}"/><circle cx="113.5" cy="90" r="1.3" fill="${INK}"/><circle cx="87.6" cy="88.8" r="0.9" fill="#fff"/><circle cx="114.6" cy="88.8" r="0.9" fill="#fff"/>${brows(browC, stern)}`;
const silverChain = (y = 150, w = 18) => `<path d="M${100 - w} ${y - 6} C${100 - w + 4} ${y + 16} ${100 + w - 4} ${y + 16} ${100 + w} ${y - 6}" fill="none" stroke="#e2e2ea" stroke-width="3.5" stroke-dasharray="4 2.5"/>`;
const skinBody = (skin) => `<path d="M18 210 C18 165 52 140 100 140 C148 140 182 165 182 210Z" fill="${skin}" ${O}/>`;

const P = {
  mikaheggemann: {
    name: "Mika Heggemann", skin: "#f0c9a8", hair: "none", hairColor: "#f1e3a8", eyes: "none", top: "#f0c9a8", acc: [], mouth: "none", bg: ["#ffd84a", "#fc048c"],
    back: `<path d="M58 92 C54 54 76 34 100 34 C124 34 146 54 142 92 L146 128 L134 120 L132 132 L122 118 L78 118 L68 132 L66 120 L54 128Z" fill="#f1e3a8" ${O}/>`,
    body: `<path d="M56 150 C70 144 84 142 100 142 C116 142 130 144 144 150 L150 210 L50 210Z" fill="#161616" ${O}/><path d="M60 176 C64 168 70 166 74 170 C70 172 66 178 66 186" stroke="#3a3a3a" stroke-width="2" fill="none"/>${silverChain(150, 20)}${silverChain(160, 26)}<path d="M92 176 L100 170 L108 176 L100 180Z" fill="#e2e2ea" ${Ow(1.5)}/><path d="M40 182 C42 176 46 176 46 180 C46 184 42 190 40 192 C38 190 34 184 34 180 C34 176 38 176 40 182Z" fill="none" stroke="${INK}" stroke-width="1.8" opacity="0.7"/>`,
    face: `<path d="M64 82 C80 78 120 78 136 82 L134 92 C122 98 108 96 100 90 C92 96 78 98 66 92Z" fill="${INK}" ${Ow(3)}/><path d="M72 85 L90 85 M110 85 L126 85" stroke="#6b7a8f" stroke-width="2.5" stroke-linecap="round"/>${neutral}`,
    front: `<path d="M64 90 C60 56 80 38 100 38 C122 38 140 56 136 90 L131 72 L126 84 L119 66 L112 80 L104 62 L96 80 L88 64 L82 80 L76 68 L70 82Z" fill="#f1e3a8" ${O}/><path d="M84 46 L90 60 M104 44 L106 58 M118 48 L114 60" stroke="#c9b26a" stroke-width="2" stroke-linecap="round"/>`,
  },
  kobosil: {
    name: "Kobosil", skin: "#e8c0a0", hair: "none", hairColor: "#3a2a1e", eyes: "none", top: "#1a1a1e", acc: [], mouth: "none", bg: ["#9b6bff", "#121212"],
    body: `<path d="M74 138 C80 150 120 150 126 138 L132 150 C120 160 80 160 68 150Z" fill="#26262c" ${Ow(3)}/><path d="M100 152 L100 210" stroke="#555" stroke-width="2.5"/><path d="M40 166 C56 156 70 150 80 148 M160 166 C144 156 130 150 120 148" stroke="#f2f2f2" stroke-width="3" fill="none"/><path d="M24 196 C60 176 140 176 176 196 L180 212 L20 212Z" fill="#222228" ${O}/><path d="M60 186 C80 180 120 180 140 186" stroke="#3a3a42" stroke-width="2" fill="none"/><ellipse cx="62" cy="190" rx="10" ry="8" fill="#e8c0a0" ${Ow(3)}/><ellipse cx="138" cy="190" rx="10" ry="8" fill="#e8c0a0" ${Ow(3)}/>`,
    face: `<path d="M68 98 C70 124 86 140 100 140 C114 140 130 124 132 98 C128 112 122 118 112 118 C106 114 94 114 88 118 C78 118 72 112 68 98Z" fill="#8a6440" ${Ow(2.5)}/><path d="M88 112 C94 108 106 108 112 112 C106 114 94 114 88 112Z" fill="#8a6440"/>${irisEyes("#6b8a9a", "#3a2a1e", true)}<path d="M92 121 L108 121" ${Ow(3.5)}/>`,
    front: `<path d="M67 82 C64 54 82 40 100 40 C118 40 136 54 133 82 C130 74 128 70 126 64 L74 64 C72 70 70 74 67 82Z" fill="#c8a88e" ${Ow(3)}/><path d="M72 66 C72 48 86 38 100 38 C114 38 128 48 128 66 C120 58 112 56 100 56 C88 56 80 58 72 66Z" fill="#3a2a1e" ${O}/><path d="M84 46 L88 52 M96 42 L98 50 M108 44 L108 50 M118 48 L116 54" stroke="#5a4232" stroke-width="2" stroke-linecap="round"/>`,
  },
  klangkuenstler: {
    name: "Klangkuenstler", skin: "#efc6a6", hair: "none", hairColor: "#a07850", eyes: "none", top: "#151515", acc: [], mouth: "none", bg: ["#00e0ff", "#2a5bd7"],
    back: `<ellipse cx="63" cy="96" rx="10" ry="14" fill="#efc6a6" ${O}/><ellipse cx="137" cy="96" rx="10" ry="14" fill="#efc6a6" ${O}/>`,
    body: silverChain(152, 20),
    face: `${irisEyes("#6b8aa0", "#8a6440")}${neutral}`,
    front: `<path d="M67 82 C65 60 76 48 86 46 L114 46 C124 48 135 60 133 82 C131 76 130 72 128 70 L72 70 C70 72 69 76 67 82Z" fill="#d9b89a" ${Ow(3)}/><path d="M74 70 C72 52 86 42 100 42 C114 42 128 52 126 70Z" fill="#a07850" ${O}/><path d="M76 70 L124 70" stroke="#7a5a3a" stroke-width="2"/>`,
  },
  ikkimel: {
    name: "Ikkimel", skin: "#f3d0b6", hair: "none", hairColor: "#7a4a2a", eyes: "none", top: "#ff6ec7", acc: [], mouth: "none", bg: ["#ff9ad5", "#fc048c"],
    back: `<path d="M64 62 C38 84 40 150 52 200 L72 200 C64 150 64 104 74 76Z" fill="#7a4a2a" ${O}/><path d="M136 62 C162 84 160 150 148 200 L128 200 C136 150 136 104 126 76Z" fill="#7a4a2a" ${O}/>`,
    body: `<g clip-path="url(#body-ikkimel)"><path d="M40 150 C60 146 80 146 100 146 C120 146 140 146 160 150" stroke="${INK}" stroke-width="0"/></g><text x="100" y="180" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="15" fill="#fff" stroke="#ffd1ec" stroke-width="0.6" letter-spacing="1">CUTE</text><path d="M86 134 C94 140 106 140 114 134" stroke="#d9d9e6" stroke-width="6" fill="none" stroke-dasharray="2 2"/>`,
    face: `${irisEyes("#5a3a2a", "#5a3a2a")}<path d="M68 86 C76 80 92 82 98 88 C96 96 80 98 72 96 C68 94 66 90 68 86Z M132 86 C124 80 108 82 102 88 C104 96 120 98 128 96 C132 94 134 90 132 86Z" fill="#ff7ab8" fill-opacity="0.55" stroke="#e05a9a" stroke-width="1.5"/><path d="M98 88 L102 88" stroke="#e05a9a" stroke-width="1.5"/>${lips("#e8909c")}`,
    front: `<path d="M66 88 C64 56 80 42 100 42 C120 42 136 56 134 88 C128 68 114 56 100 50 C86 56 72 68 66 88Z" fill="#7a4a2a" ${O}/><path d="M100 44 L100 52" stroke="#4a2a14" stroke-width="2.5"/><circle cx="68" cy="56" r="12" fill="#7a4a2a" ${O}/><circle cx="132" cy="56" r="12" fill="#7a4a2a" ${O}/><circle cx="74" cy="64" r="4" fill="#fc048c" ${Ow(2)}/><circle cx="126" cy="64" r="4" fill="#fc048c" ${Ow(2)}/>`,
  },
  ihatemodels: {
    name: "I Hate Models", skin: "#f0cdb4", hair: "none", hairColor: "#4a2e1e", eyes: "none", top: "#1b1b1b", acc: [], mouth: "none", bg: ["#ff9a3c", "#6a0d2b"],
    back: `<path d="M60 98 C54 56 80 34 100 34 C124 34 148 56 140 100 L134 114 L128 94 L72 94 L66 114Z" fill="#4a2e1e" ${O}/>`,
    body: `<path d="M64 142 L84 180 L100 150 L116 180 L136 142 C150 148 160 156 166 166 L130 200 L100 160 L70 200 L34 166 C40 156 50 148 64 142Z" fill="#262626" ${Ow(3)}/><path d="M50 160 C56 154 62 152 68 152" stroke="#fff" stroke-width="2.5" opacity="0.35" fill="none" stroke-linecap="round"/><path d="M90 148 C94 160 106 160 110 148" stroke="#d9d9e6" stroke-width="1.5" fill="none"/>`,
    face: `${irisEyes("#7a4a24", "#4a2e1e")}<path d="M68 98 C80 94 120 94 132 98 C132 120 118 136 100 136 C82 136 68 120 68 98Z" fill="#161616" ${Ow(3)}/><g stroke="#4a4a52" stroke-width="1.6" fill="none">${Array.from({ length: 6 }, (_, i) => `<path d="M${72 + i * 10} 100 C${76 + i * 10} 110 ${70 + i * 10} 120 ${76 + i * 10} 130"/>`).join("")}<path d="M70 108 C90 112 110 112 130 108 M72 120 C90 124 110 124 128 120"/></g><circle cx="114" cy="112" r="1.8" fill="#e2e2ea"/><circle cx="118" cy="116" r="1.8" fill="#e2e2ea"/><circle cx="112" cy="118" r="1.8" fill="#e2e2ea"/>`,
    front: `<path d="M64 94 C58 58 80 38 100 38 C122 38 142 58 136 94 L130 78 L124 90 L116 74 L108 90 L100 72 L92 90 L84 76 L76 90 L70 80Z" fill="#4a2e1e" ${O}/><path d="M86 48 C92 44 100 44 106 46" stroke="#7a5a4a" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  },
  paracek: {
    name: "Paraçek", skin: "#f2c8a6", hair: "none", hairColor: "#e0c080", eyes: "none", top: "#f2f2f2", acc: [], mouth: "bigsmile", bg: ["#3dffa2", "#00a6c8"],
    body: `<g clip-path="url(#body-paracek)"><path d="M18 182 L70 160 L74 172 L18 196Z M182 182 L130 160 L126 172 L182 196Z" fill="${INK}"/><path d="M84 142 L100 166 L116 142" fill="#1a1a1a" ${Ow(3)}/></g><g transform="translate(150 150) rotate(-20)"><rect x="-6" y="-26" width="12" height="30" rx="6" fill="#f2c8a6" ${Ow(3)}/><circle cx="0" cy="12" r="15" fill="#f2c8a6" ${Ow(3)}/><rect x="-7" y="-4" width="14" height="4" rx="2" fill="#d9d9e6" ${Ow(1.5)}/><rect x="-8" y="10" width="16" height="4" rx="2" fill="#d9d9e6" ${Ow(1.5)}/></g>`,
    face: `<path d="M68 84 L132 84 L130 96 C126 102 110 102 104 94 L96 94 C90 102 74 102 70 96Z" fill="#ff9a3c" fill-opacity="0.8" stroke="#a0521d" stroke-width="2.5"/><circle cx="86" cy="91" r="2.6" fill="#5a2a0a"/><circle cx="114" cy="91" r="2.6" fill="#5a2a0a"/>`,
    front: `<path d="M66 84 C64 56 80 42 100 42 C120 42 136 56 134 84 C131 76 129 72 127 70 L73 70 C71 72 69 76 66 84Z" fill="#e0c080" ${O}/><path d="M80 52 L84 66 M96 48 L96 66 M112 50 L110 66" stroke="#b8975a" stroke-width="2" stroke-linecap="round"/>`,
  },
  charleenherzig: {
    name: "Charleen Herzig", skin: "#f6dac8", hair: "none", hairColor: "#a0522d", eyes: "none", top: "#c9c9d6", acc: [], mouth: "none", bg: ["#9b6bff", "#00e0ff"],
    back: `<path d="M62 80 C46 110 48 170 56 210 L80 210 L84 120 L116 120 L120 210 L144 210 C152 170 154 110 138 80Z" fill="#a0522d" ${O}/>`,
    body: `<g clip-path="url(#body-charleenherzig)"><path d="M30 160 C40 150 56 146 64 148 M140 150 C150 150 160 156 168 164" stroke="#fff" stroke-width="5" opacity="0.7" fill="none" stroke-linecap="round"/><path d="M100 150 L100 210" stroke="${INK}" stroke-width="3"/></g><path d="M80 134 L84 152 L100 150 L116 152 L120 134 C110 140 90 140 80 134Z" fill="#dcdce6" ${Ow(3)}/>`,
    face: `${irisEyes("#5aa0e0", "#8a4a2a")}<path d="M78 86 L74 83 M122 86 L126 83" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>${lips("#b0182e")}<path d="M64 104 L64 122 M136 104 L136 122" stroke="#e2e2ea" stroke-width="2"/><circle cx="64" cy="124" r="3" fill="#e2e2ea" ${Ow(1.5)}/><circle cx="136" cy="124" r="3" fill="#e2e2ea" ${Ow(1.5)}/>`,
    front: `<path d="M64 92 C62 56 80 42 100 42 C120 42 138 56 136 92 C128 72 114 58 100 54 C86 58 72 72 64 92Z" fill="#a0522d" ${O}/><path d="M100 44 L100 56" stroke="#6a3418" stroke-width="2.5"/><path d="M86 46 C82 52 80 58 78 64 M114 46 C118 52 120 58 122 64" stroke="#6a3418" stroke-width="3" stroke-dasharray="3 2" fill="none"/>`,
  },
  charlixcx: {
    name: "Charli XCX", skin: "#f0c8aa", hair: "none", hairColor: "#1a1414", eyes: "none", top: "#f0c8aa", acc: [], mouth: "none", bg: ["#9bff3d", "#3a7a1a"],
    back: `<path d="M100 22 C152 18 176 56 170 104 C168 136 160 160 148 170 L52 170 C40 160 32 136 30 104 C24 56 48 18 100 22Z" fill="#1a1414" ${O}/><g fill="none" stroke="#3a3030" stroke-width="2.5" stroke-linecap="round">${Array.from({ length: 16 }, (_, i) => { const x = 40 + (i % 8) * 17; const y = 50 + Math.floor(i / 8) * 60 + (i % 3) * 10; return `<path d="M${x} ${y} c4 -6 10 -2 6 4 c-4 6 4 10 8 4"/>`; }).join("")}</g>`,
    body: `<g clip-path="url(#body-charlixcx)"><rect x="0" y="176" width="200" height="40" fill="#141414"/><path d="M0 176 L200 176" stroke="${INK}" stroke-width="3"/></g>`,
    face: `${irisEyes("#4a2a14", "#1a1414")}<path d="M76 80 C82 75 90 75 96 79 M104 79 C110 75 118 75 124 80" stroke="#1a1414" stroke-width="5.5" fill="none" stroke-linecap="round"/>${lips("#d88a80")}`,
    front: `<path d="M62 96 C56 60 80 38 104 40 C128 42 144 62 138 96 C132 76 120 62 104 58 C94 70 74 76 62 96Z" fill="#1a1414" ${O}/><g fill="none" stroke="#3a3030" stroke-width="2.2" stroke-linecap="round"><path d="M78 54 c4 -6 10 -2 6 4"/><path d="M110 50 c4 -6 10 -2 6 4"/><path d="M124 66 c4 -6 10 -2 6 4"/></g>`,
  },
  kiki: {
    name: "KI/KI", skin: "#f6dccb", hair: "none", hairColor: "#e6d3a0", eyes: "none", top: "#f6dccb", acc: [], mouth: "none", bg: ["#00e0ff", "#9b6bff"],
    back: `<path d="M62 96 C56 58 78 38 100 38 C124 38 146 58 138 96 L136 118 L126 118 L74 118 L64 118Z" fill="#e6d3a0" ${O}/>`,
    body: `<path d="M84 124 L84 146 C76 150 70 158 66 172 L58 210 L142 210 L134 172 C130 158 124 150 116 146 L116 124Z" fill="#141414" ${O}/><ellipse cx="100" cy="176" rx="12" ry="9" fill="#f6dccb" ${Ow(3)}/><path d="M146 168 C150 162 158 160 162 164 C158 166 160 172 166 172 C162 178 152 178 148 174" fill="none" stroke="#3a3a3a" stroke-width="2"/><path d="M148 178 C152 176 158 176 164 180" stroke="#3a3a3a" stroke-width="1.8" fill="none"/>`,
    face: `${irisEyes("#6aa8e0", "#9a8460")}${lips("#e0a090")}`,
    front: `<path d="M66 94 C62 58 80 40 100 40 C122 40 140 56 136 90 C130 78 124 72 120 70 C104 74 86 84 72 100 C70 98 68 96 66 94Z" fill="#e6d3a0" ${O}/><path d="M82 52 C94 46 112 46 124 56" stroke="#b8a06a" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M86 46 C90 52 92 56 92 60" stroke="#8a7a5a" stroke-width="2" fill="none"/>`,
  },
  saralandry: {
    name: "Sara Landry", skin: "#ecc3a4", hair: "none", hairColor: "#3a2418", eyes: "none", top: "#1e1e1e", acc: ["spikes"], mouth: "none", bg: ["#ff9a3c", "#3b0a45"],
    back: `<path d="M126 70 C146 80 148 110 140 140 C134 164 140 190 150 210 L130 210 C122 186 124 160 128 138 C134 112 130 92 120 80Z" fill="#3a2418" ${O}/>`,
    body: `<g clip-path="url(#body-saralandry)"><path d="M84 142 L100 210 L116 142Z" fill="#ecc3a4" ${Ow(3)}/><path d="M30 170 C44 160 56 162 62 176 C52 178 44 186 40 200 M170 170 C156 160 144 162 138 176 C148 178 156 186 160 200" fill="#ff9a3c" ${Ow(3)}/><path d="M66 150 L84 196 M134 150 L116 196" stroke="#3a3a3a" stroke-width="2"/></g>`,
    face: `${irisEyes("#7a4a24", "#3a2418")}<path d="M76 88 L70 84 M124 88 L130 84" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>${lips("#b8605a")}<circle cx="64" cy="112" r="6" fill="none" stroke="#e2e2ea" stroke-width="3"/><circle cx="136" cy="112" r="6" fill="none" stroke="#e2e2ea" stroke-width="3"/>`,
    front: `<path d="M66 82 C64 54 82 40 100 40 C118 40 136 54 134 82 C128 64 114 56 100 56 C86 56 72 64 66 82Z" fill="#3a2418" ${O}/><path d="M82 50 C90 46 98 46 104 48 M86 56 C94 52 104 52 112 54" stroke="#6a4a38" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  },
  badboombox: {
    name: "Bad Boombox", skin: "#ecc0a0", hair: "none", hairColor: "#c9a06a", eyes: "none", top: "#f4efe6", acc: [], mouth: "none", bg: ["#ffd84a", "#d7263d"],
    back: `<path d="M64 76 C58 90 60 104 66 110 L72 86Z M136 76 C142 90 140 104 134 110 L128 86Z" fill="#c9a06a" ${O}/>`,
    body: `<g clip-path="url(#body-badboombox)"><path d="M82 140 L100 186 L118 140Z" fill="#ecc0a0"/><path d="M82 140 L100 186 L118 140" fill="none" stroke="${INK}" stroke-width="3"/><path d="M76 140 L90 160 L82 140 M124 140 L110 160 L118 140" fill="#fff" ${Ow(2.5)}/><path d="M40 170 L40 210 M60 162 L60 210 M140 162 L140 210 M160 170 L160 210" stroke="#e2dccc" stroke-width="2"/></g><path d="M88 146 C92 162 108 162 112 146" fill="none" stroke="#e6c24a" stroke-width="2.5"/>`,
    face: `${irisEyes("#6a5a40", "#a07a4a")}<path d="M82 112 C86 104 94 104 100 108 C106 104 114 104 118 112 C112 110 106 112 100 112 C94 112 88 110 82 112Z" fill="#a07a4a" ${Ow(2.5)}/>${neutral}`,
    front: `<path d="M66 78 C64 52 82 38 100 38 C118 38 136 52 134 78 C120 70 80 70 66 78Z" fill="#d9573a" ${O}/><path d="M66 78 C80 72 120 72 134 78 C140 80 140 86 132 86 C116 82 84 82 68 86 C60 86 60 80 66 78Z" fill="#c04428" ${O}/><path d="M76 52 C84 46 94 44 102 46" stroke="#f08a6a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="100" cy="40" r="3.5" fill="#d9573a" ${Ow(2.5)}/>`,
  },
  kettama: {
    name: "Kettama", skin: "#efc6a6", hair: "none", hairColor: "#4a3020", eyes: "none", top: "#efc6a6", acc: [], mouth: "none", bg: ["#3dffa2", "#121212"],
    back: `<path d="M60 96 C54 56 78 36 100 36 C124 36 146 56 140 96 L144 130 C136 134 130 130 128 124 L72 124 C70 130 64 134 56 130Z" fill="#4a3020" ${O}/>`,
    body: `<path d="M62 150 C74 146 86 144 100 144 C114 144 126 146 138 150 L146 210 L54 210Z" fill="#141414" ${O}/><g stroke="#2a3a4a" stroke-width="1.8" fill="none" opacity="0.8"><path d="M34 170 C38 162 46 162 48 170 C50 178 42 182 38 188"/><path d="M154 168 C160 164 166 168 164 176 M158 186 L170 182"/><circle cx="44" cy="196" r="4"/></g>${silverChain(150, 16)}<path d="M100 164 L100 178 M95 168 L105 168" stroke="#e2e2ea" stroke-width="2.5" stroke-linecap="round"/>`,
    face: `<path d="M66 84 L134 84 L132 92 C126 98 110 98 104 90 L96 90 C90 98 74 98 68 92Z" fill="${INK}" ${Ow(3)}/><path d="M74 87 L88 87 M112 87 L126 87" stroke="#6b7a8f" stroke-width="2.5" stroke-linecap="round"/>${neutral}<path d="M74 108 C80 124 90 130 100 130 C110 130 120 124 126 108" fill="none" stroke="#6a4a3a" stroke-width="1.6" opacity="0.4" stroke-dasharray="1 3"/>`,
    front: `<path d="M64 88 C60 54 82 38 100 38 C120 38 140 54 136 88 C130 70 120 58 106 54 C96 60 78 66 64 88Z" fill="#4a3020" ${O}/><path d="M82 48 C94 44 110 44 122 52 M78 58 C88 52 100 50 110 52" stroke="#7a5a40" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  },
  marlonhoffstadt: {
    name: "Marlon Hoffstadt", skin: "#f0c8a8", hair: "none", hairColor: "#d8e6a0", eyes: "none", top: "#1a2a3a", acc: [], mouth: "none", bg: ["#00e0ff", "#121212"],
    body: `<g clip-path="url(#body-marlonhoffstadt)"><path d="M0 162 C30 154 50 170 80 162 C110 154 130 172 160 162 C180 156 190 160 200 164 L200 186 C180 180 160 190 130 182 C100 174 80 192 50 184 C30 178 10 186 0 182Z" fill="#f2f2f6"/><path d="M0 172 C40 166 60 180 100 172 C140 164 160 178 200 172" stroke="#9ab8d0" stroke-width="3" fill="none"/></g>`,
    face: `<path d="M66 84 L134 84 L132 92 C126 98 110 98 104 90 L96 90 C90 98 74 98 68 92Z" fill="${INK}" ${Ow(3)}/><path d="M74 87 L88 87 M112 87 L126 87" stroke="#6b7a8f" stroke-width="2.5" stroke-linecap="round"/><path d="M84 112 C88 106 96 106 100 109 C104 106 112 106 116 112 C110 111 104 112 100 112 C96 112 90 111 84 112Z" fill="#7a5a3a" ${Ow(2.5)}/>${neutral}`,
    front: `<path d="M68 80 C66 58 82 44 100 44 C118 44 134 58 132 80 C128 72 126 68 124 66 L76 66 C74 68 72 72 68 80Z" fill="#c8b098" ${Ow(3)}/><path d="M74 68 C72 50 86 40 100 40 C114 40 128 50 126 68 C116 60 108 58 100 58 C92 58 84 60 74 68Z" fill="#d8e6a0" ${O}/><path d="M86 48 L90 54 M100 44 L100 52 M112 46 L110 54" stroke="#a8b870" stroke-width="2" stroke-linecap="round"/>`,
  },
  alarico: {
    name: "Alarico", skin: "#eec4a2", hair: "none", hairColor: "#1e1612", eyes: "none", top: "#1c1c1c", acc: [], mouth: "none", bg: ["#9b6bff", "#121212"],
    body: `<path d="M50 152 L80 146 L92 196 L60 210 L24 210 C24 182 34 162 50 152Z M150 152 L120 146 L108 196 L140 210 L176 210 C176 182 166 162 150 152Z" fill="#2a2a2e" ${Ow(3)}/><path d="M86 142 C92 150 108 150 114 142" stroke="#3a3a3e" stroke-width="3" fill="none"/>`,
    face: `${irisEyes("#3a2418", "#1e1612")}<path d="M76 79 C82 75 90 75 96 79 M104 79 C110 75 118 75 124 79" stroke="#1e1612" stroke-width="5.5" fill="none" stroke-linecap="round"/><path d="M90 112 C94 109 106 109 110 112" stroke="#3a2a20" stroke-width="2.5" fill="none" opacity="0.6"/>${neutral}<circle cx="136" cy="110" r="4.5" fill="none" stroke="#e2e2ea" stroke-width="2.5"/>`,
    front: `<path d="M64 88 C60 58 76 40 98 38 C122 36 140 54 136 88 C132 72 126 62 118 58 C108 66 92 60 86 54 C78 62 70 72 64 88Z" fill="#1e1612" ${O}/><path d="M84 46 C92 40 106 40 116 46 M94 50 C100 46 110 46 118 52" stroke="#4a3a30" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  },
};

// Brutalismus 3000: a duo, two smaller busts in one disc.
const theo = { id: "b3k-theo", skin: "#f0caa8", hair: "none", hairColor: "#d9b77a", eyes: "shades", top: "#8a7a5a", acc: [], mouth: "none",
  body: `<g clip-path="url(#body-b3k-theo)" stroke="#5a4a32" stroke-width="2" opacity="0.8">${Array.from({ length: 10 }, (_, i) => `<line x1="${20 + i * 18}" y1="140" x2="${20 + i * 18}" y2="210"/><line x1="0" y1="${150 + i * 8}" x2="200" y2="${150 + i * 8}" stroke="#a03a3a" stroke-width="1"/>`).join("")}</g><path d="M80 140 L100 176 L120 140" fill="#7a9ab8" ${Ow(3)}/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${84 + i * 4}" cy="${146 + Math.sin((i / 8) * Math.PI) * 10}" r="2.6" fill="#fff" ${Ow(1)}/>`).join("")}`,
  face: neutral,
  front: `<path d="M64 88 C62 56 80 42 100 42 C120 42 138 56 136 88 C132 80 130 74 128 72 L72 72 C70 74 66 80 64 88Z" fill="#d9b77a" ${O}/>` };
const vic = { id: "b3k-vic", skin: "#f6dcc8", hair: "none", hairColor: "#141414", eyes: "shades", top: "#1a1a2e", acc: [], mouth: "none",
  back: `<path d="M58 92 C54 54 76 38 100 38 C124 38 146 54 142 92 L144 120 L56 120Z" fill="#141414" ${O}/>`,
  body: Array.from({ length: 13 }, (_, i) => { const t = i / 12; return `<circle cx="${34 + t * 132}" cy="${168 - Math.sin(t * Math.PI) * 18}" r="15" fill="${i % 2 ? "#f2f2ff" : "#cdbfff"}" ${Ow(2.5)}/>`; }).join(""),
  face: lips("#d88a90"),
  front: `<path d="M64 86 C62 56 80 42 100 42 C120 42 138 56 136 86 L136 80 C128 76 120 78 116 80 L100 76 L84 80 C80 78 72 76 64 80Z" fill="#141414" ${O}/>` };
const duoBg = { bg: ["#fc048c", "#121212"] };
const duo = `<g transform="translate(-14 40) scale(0.72)">${bust(theo)}<path d="M28 150 C18 110 20 70 30 40" stroke="${INK}" stroke-width="22" stroke-linecap="round" fill="none"/><path d="M28 150 C18 110 20 70 30 40" stroke="#8a7a5a" stroke-width="15" stroke-linecap="round" fill="none"/><circle cx="31" cy="34" r="10" fill="#f0caa8" ${Ow(3)}/></g><g transform="translate(70 46) scale(0.68)">${bust(vic)}</g>`;

// ---- Batch 2 (2026-12-07 afternoon): a small kit of parts, then one spec per artist ----
const K = {
  shades: (lens = "#6b7a8f") => `<path d="M66 84 L134 84 L132 92 C126 98 110 98 104 90 L96 90 C90 98 74 98 68 92Z" fill="${INK}" ${Ow(3)}/><path d="M74 87 L88 87 M112 87 L126 87" stroke="${lens}" stroke-width="2.5" stroke-linecap="round"/>`,
  wrap: () => `<path d="M64 82 C80 78 120 78 136 82 L134 92 C122 98 108 96 100 90 C92 96 78 98 66 92Z" fill="${INK}" ${Ow(3)}/><path d="M72 85 L90 85 M110 85 L126 85" stroke="#6b7a8f" stroke-width="2.5" stroke-linecap="round"/>`,
  tint: (fill, frame, iris = "#4a2a14") => `<circle cx="86" cy="90" r="2.6" fill="${iris}"/><circle cx="114" cy="90" r="2.6" fill="${iris}"/><path d="M66 84 C78 80 90 82 98 86 C96 96 80 100 70 94 C66 92 64 88 66 84Z M134 84 C122 80 110 82 102 86 C104 96 120 100 130 94 C134 92 136 88 134 84Z" fill="${fill}" fill-opacity="0.72" stroke="${frame}" stroke-width="3"/><path d="M98 86 L102 86" stroke="${frame}" stroke-width="3"/>`,
  aviator: (fill) => `<path d="M64 80 L136 80 L134 90 C132 102 112 104 104 92 L96 92 C88 104 68 102 66 90Z" fill="${fill}" fill-opacity="0.85" ${Ow(3.5)}/><path d="M72 84 L84 84" stroke="#fff" stroke-width="2.5" opacity="0.6" stroke-linecap="round"/>`,
  beard: (c) => `<path d="M68 100 C70 124 86 140 100 140 C114 140 130 124 132 100 C128 112 122 118 112 118 C106 114 94 114 88 118 C78 118 72 112 68 100Z" fill="${c}" ${Ow(2.5)}/><path d="M88 112 C94 108 106 108 112 112 C106 114 94 114 88 112Z" fill="${c}"/>`,
  stubble: (c) => `<path d="M70 104 C74 124 88 136 100 136 C112 136 126 124 130 104 C124 118 112 126 100 126 C88 126 76 118 70 104Z" fill="${c}" opacity="0.35"/>`,
  stache: (c) => `<path d="M84 112 C88 106 96 106 100 109 C104 106 112 106 116 112 C110 111 104 112 100 112 C96 112 90 111 84 112Z" fill="${c}" ${Ow(2.5)}/>`,
  hoops: (c = "#e2e2ea") => `<circle cx="64" cy="110" r="5" fill="none" stroke="${c}" stroke-width="2.5"/><circle cx="136" cy="110" r="5" fill="none" stroke="${c}" stroke-width="2.5"/>`,
  stud: () => `<circle cx="136" cy="104" r="2.5" fill="#e2e2ea" ${Ow(1)}/>`,
  chain: (c = "#e2e2ea", w = 18) => `<path d="M${100 - w} 144 C${104 - w} 166 ${96 + w} 166 ${100 + w} 144" fill="none" stroke="${c}" stroke-width="3.5" stroke-dasharray="4 2.5"/>`,
  pearls: () => Array.from({ length: 11 }, (_, i) => `<circle cx="${82 + i * 3.6}" cy="${146 + Math.sin((i / 10) * Math.PI) * 12}" r="2.6" fill="#fff" ${Ow(1)}/>`).join(""),
  tank: (c, skin) => `<path d="M18 210 C18 165 52 140 100 140 C148 140 182 165 182 210Z" fill="${skin}" ${O}/><path d="M60 152 C66 160 70 170 70 180 C80 168 120 168 130 180 C130 170 134 160 140 152 L148 210 L52 210Z" fill="${c}" ${O}/>`,
  tee: (c) => `<path d="M84 142 C90 152 110 152 116 142" fill="none" stroke="${shade(c, 0.6)}" stroke-width="4"/>`,
  shirtTie: () => `<path d="M80 140 L92 158 L100 146 L108 158 L120 140" fill="#fff" ${Ow(3)}/><path d="M100 146 L95 154 L98 200 L102 200 L105 154Z" fill="#1a1a1a" ${Ow(2.5)}/>`,
  collar: (c) => `<path d="M78 140 L90 162 L100 146 L110 162 L122 140" fill="${c}" ${Ow(3)}/>`,
  puffer: (c) => `<g stroke="${shade(c, 0.8)}" stroke-width="2.5" fill="none"><path d="M24 178 C60 170 140 170 176 178"/><path d="M20 196 C60 188 140 188 180 196"/></g><path d="M74 136 C80 154 120 154 126 136 L130 150 C120 160 80 160 70 150Z" fill="${c}" ${Ow(3)}/>`,
  lapels: (c) => `<path d="M64 142 L84 182 L100 152 L116 182 L136 142 C150 148 160 156 166 166 L130 204 L100 162 L70 204 L34 166 C40 156 50 148 64 142Z" fill="${c}" ${Ow(3)}/>`,
  vest: (c) => `<path d="M56 152 L80 146 L100 196 L120 146 L144 152 L150 210 L50 210Z" fill="${c}" ${O}/><g stroke="${shade(c, 0.8)}" stroke-width="1.5">${[160, 172, 184, 196].map((y) => `<path d="M58 ${y} L86 ${y + 4} M114 ${y + 4} L142 ${y}"/>`).join("")}</g>`,
  cap: (c, logoless = true) => `<path d="M66 78 C64 52 82 38 100 38 C118 38 136 52 134 78 C120 70 80 70 66 78Z" fill="${c}" ${O}/><path d="M66 78 C80 72 120 72 134 78 C140 80 140 86 132 86 C116 82 84 82 68 86 C60 86 60 80 66 78Z" fill="${shade(c, 0.8)}" ${O}/><circle cx="100" cy="40" r="3.5" fill="${c}" ${Ow(2.5)}/>${logoless ? "" : ""}`,
  capBack: (c) => `<path d="M66 76 C64 52 82 40 100 40 C118 40 136 52 134 76 C120 70 80 70 66 76Z" fill="${c}" ${O}/><path d="M86 74 L114 74 L112 66 L88 66Z" fill="${shade(c, 0.8)}" ${Ow(2)}/>`,
  beanie: (c) => `<path d="M64 80 C62 50 80 34 100 34 C120 34 138 50 136 80Z" fill="${c}" ${O}/><path d="M62 70 L138 70 L138 84 L62 84Z" fill="${shade(c, 1.15)}" ${O}/><g stroke="${shade(c, 0.7)}" stroke-width="2">${[72, 82, 92, 102, 112, 122, 130].map((x) => `<line x1="${x}" y1="72" x2="${x}" y2="82"/>`).join("")}</g>`,
  visor: (c) => `<path d="M64 62 C80 54 120 54 136 62 L136 72 C120 64 80 64 64 72Z" fill="${c}" ${O}/><path d="M118 58 C132 44 150 40 160 44 C150 52 140 58 130 62Z" fill="${c}" ${O}/>`,
};
const H = { // hair: [back, front]
  crop: (c) => ["", `<path d="M68 82 C66 56 82 42 100 42 C118 42 134 56 132 82 C128 72 122 66 112 64 C104 68 90 66 82 62 C76 68 70 74 68 82Z" fill="${c}" ${O}/>`],
  fringe: (c) => ["", `<path d="M64 92 C60 56 80 38 100 38 C122 38 140 56 136 92 C132 84 128 80 124 80 C112 84 94 86 80 82 C72 82 66 86 64 92Z" fill="${c}" ${O}/><path d="M84 50 L82 78 M100 46 L98 82 M116 50 L114 80" stroke="${shade(c, 1.5)}" stroke-width="2" stroke-linecap="round"/>`],
  slick: (c) => ["", `<path d="M66 82 C64 54 82 40 100 40 C118 40 136 54 134 82 C128 64 114 56 100 56 C86 56 72 64 66 82Z" fill="${c}" ${O}/><path d="M82 50 C90 46 98 46 104 48 M86 56 C94 52 104 52 112 54" stroke="${shade(c, 1.6)}" stroke-width="2" fill="none" stroke-linecap="round"/>`],
  long: (c) => [`<path d="M60 84 C44 116 46 170 54 210 L80 210 L84 120 L116 120 L120 210 L146 210 C154 170 156 116 140 84Z" fill="${c}" ${O}/>`, `<path d="M64 94 C62 56 80 42 100 42 C120 42 138 56 136 94 C128 72 114 58 100 54 C86 58 72 72 64 94Z" fill="${c}" ${O}/><path d="M100 44 L100 56" stroke="${shade(c, 1.6)}" stroke-width="2.5"/>`],
  wavy: (c) => [`<path d="M58 90 C50 120 52 150 60 170 C70 160 72 140 74 124 L126 124 C128 140 130 160 140 170 C148 150 150 120 142 90Z" fill="${c}" ${O}/>`, `<path d="M64 92 C60 56 80 40 100 40 C120 40 140 56 136 92 C130 74 118 60 100 56 C84 60 70 72 64 92Z" fill="${c}" ${O}/><path d="M80 52 C86 60 84 70 80 78 M120 52 C114 60 116 70 120 78" stroke="${shade(c, 1.5)}" stroke-width="2" fill="none" stroke-linecap="round"/>`],
  curly: (c) => ["", `<path d="M62 90 C54 74 58 56 68 50 C66 38 80 32 88 38 C92 28 108 28 112 36 C122 30 134 38 134 48 C146 56 144 74 138 90 C132 78 126 70 120 66 C116 72 108 72 104 66 C98 72 88 72 84 66 C76 72 68 80 62 90Z" fill="${c}" ${O}/><g fill="none" stroke="${shade(c, 0.6)}" stroke-width="2.5" stroke-linecap="round"><path d="M74 52 c4 -4 10 -2 9 3"/><path d="M96 40 c4 -4 10 -2 9 3"/><path d="M118 48 c4 -4 9 -1 8 4"/><path d="M68 66 c3 -3 7 -2 8 1"/></g>`],
  buzz: (c) => ["", `<path d="M68 80 C66 56 82 44 100 44 C118 44 134 56 132 80 C126 66 114 62 100 62 C86 62 74 66 68 80Z" fill="${c}" ${Ow(3)}/><g fill="${shade(c, 0.7)}">${Array.from({ length: 14 }, (_, i) => `<circle cx="${76 + (i * 37) % 48}" cy="${52 + (i * 11) % 10}" r="0.9"/>`).join("")}</g>`],
  spiky: (c) => ["", `<path d="M66 84 C64 64 70 54 76 50 L74 38 L84 46 L88 32 L96 44 L102 30 L108 44 L116 34 L118 48 L128 42 L126 54 C134 62 136 72 134 84 C128 72 118 64 100 64 C84 64 72 72 66 84Z" fill="${c}" ${O}/>`],
  messy: (c) => ["", `<path d="M62 92 C56 60 76 36 102 36 C126 36 144 56 138 92 C134 80 130 74 126 72 L122 80 L116 70 L108 82 L100 68 L92 80 L84 70 L78 80 L72 74 C68 78 64 84 62 92Z" fill="${c}" ${O}/><path d="M84 46 C94 42 108 42 118 48" stroke="${shade(c, 1.4)}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`],
  bob: (c) => [`<path d="M58 92 C54 54 76 36 100 36 C124 36 146 54 142 92 L146 128 C132 134 122 130 118 122 L82 122 C78 130 68 134 54 128Z" fill="${c}" ${O}/>`, `<path d="M64 88 C62 56 80 40 100 40 C120 40 138 56 136 88 C126 78 120 66 116 60 C104 70 84 76 64 88Z" fill="${c}" ${O}/>`],
  undercut: (c, side = "#9aa0aa") => ["", `<path d="M68 84 C66 62 72 52 80 48 L80 74 C74 76 70 80 68 84Z M132 84 C134 62 128 52 120 48 L120 74 C126 76 130 80 132 84Z" fill="${side}" opacity="0.7"/><path d="M76 72 C72 50 86 38 102 38 C118 38 130 50 124 72 C116 62 108 58 100 58 C92 58 84 62 76 72Z" fill="${c}" ${O}/>`],
};
function person(o) {
  const [hb, hf] = o.hair ? H[o.hair[0]](o.hair[1]) : ["", ""];
  return {
    name: o.name, skin: o.skin, hair: "none", hairColor: "#000", eyes: "none", top: o.top ?? "#1a1a1a", acc: [], mouth: "none", bg: o.bg ?? ["#fc048c", "#121212"],
    back: (o.back ?? "") + hb,
    body: o.body ?? "",
    face: (o.eyes ?? irisEyes(o.iris ?? "#4a2a14", o.brow ?? INK)) + (o.facial ?? "") + (o.mouth ?? neutral) + (o.faceOver ?? ""),
    front: hf + (o.hat ?? ""),
    over: o.over ?? "",
  };
}
const P2 = {
  lillypalmer: person({ name: "Lilly Palmer", skin: "#ecc3a4", bg: ["#d7263d", "#121212"], top: "#d7263d", hair: ["slick", "#2a1a12"], back: `<path d="M126 70 C146 80 148 110 140 140 C134 164 140 190 150 210 L130 210 C122 186 124 160 128 138 C134 112 130 92 120 80Z" fill="#2a1a12" ${O}/>`,
    body: `<path d="M84 120 L84 150 L116 150 L116 120" fill="#d7263d" ${O}/><g fill="#e2e2ea">${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="76" cy="${156 + i * 9}" r="1.8"/><circle cx="124" cy="${156 + i * 9}" r="1.8"/>`).join("")}</g><path d="M60 160 C70 152 80 150 88 154" stroke="#fff" stroke-width="4" opacity="0.4" fill="none" stroke-linecap="round"/>`,
    eyes: irisEyes("#7a4a24", "#2a1a12") + `<path d="M78 87 L70 82 M122 87 L130 82" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`, mouth: lips("#c88a7a"),
    faceOver: `<path d="M64 106 L64 112 M136 106 L136 112" stroke="#e2e2ea" stroke-width="2"/><path d="M61 112 C61 122 64 130 66 132 C66 124 67 116 67 112Z M133 112 C133 122 136 130 138 132 C138 124 139 116 139 112Z" fill="#f4ecd8" ${Ow(1.8)}/>` }),
  southstar: person({ name: "southstar", skin: "#f0caa8", bg: ["#00e0ff", "#2a5bd7"], top: "#efe9dc", hair: ["crop", "#3a2a1e"], body: K.puffer("#efe9dc"), iris: "#4a3020" }),
  trancemasterkrause: person({ name: "Trancemaster Krause", skin: "#f0c8a8", bg: ["#ffd84a", "#fc048c"], top: "#161616", hair: ["spiky", "#efe6b0"], eyes: K.wrap(), mouth: `<path d="M86 114 C92 126 108 126 114 114 Z" fill="#fff" ${Ow(3)}/><path d="M90 117 L110 117" stroke="#c9c9d6" stroke-width="3"/>`, body: K.puffer("#161616") }),
  vladimirdubyshkin: person({ name: "Vladimir Dubyshkin", skin: "#ecc0a0", bg: ["#9b6bff", "#fc048c"], top: "#e8e4ea", hair: ["wavy", "#4a3020"], eyes: K.shades(), facial: K.beard("#4a3020"), body: K.tee("#e8e4ea") }),
  adrianmills: person({ name: "Adrian Mills", skin: "#e2b48e", bg: ["#c9c9d6", "#121212"], top: "#f2f2f2", hair: ["curly", "#1e1612"], back: `<path d="M64 96 C56 112 58 128 64 136 L74 120Z M136 96 C144 112 142 128 136 136 L126 120Z" fill="#1e1612" ${O}/>`, iris: "#3a2418", brow: "#1e1612", facial: K.stache("#1e1612") + K.stubble("#3a2a20"), hat: K.visor("#3a3a3a"), body: K.collar("#f2f2f2") + `<path d="M100 150 L100 172" stroke="#e2e2ea" stroke-width="2"/><rect x="95" y="170" width="10" height="16" rx="2" fill="#e2e2ea" ${Ow(2)}/>` }),
  lzwo: person({ name: "L.zwo", skin: "#f3d0b6", bg: ["#2a5bd7", "#121212"], top: "#2a4a8a", hair: ["curly", "#b5652d"], iris: "#5a9ad0", brow: "#a0522d", body: `<g stroke="#6a8ac8" stroke-width="2" opacity="0.7" fill="none"><path d="M30 180 C50 170 70 176 80 190"/><path d="M120 186 C140 170 160 172 172 182"/></g>${K.collar("#2a4a8a")}`, over: `<g transform="translate(138 52) rotate(20)"><rect x="-8" y="0" width="22" height="34" rx="10" fill="#f3d0b6" ${Ow(3)}/><rect x="-6" y="12" width="18" height="5" rx="2" fill="#d9d9e6" ${Ow(1.5)}/></g>` }),
  caraelizabeth: person({ name: "Cara Elizabeth", skin: "#f3d6c4", bg: ["#9b6bff", "#121212"], top: "#141414", hair: ["long", "#121212"], iris: "#4a2a14", brow: "#121212", mouth: lips("#d8a090"), body: `<path d="M84 124 L84 150 L116 150 L116 124" fill="#141414" ${O}/><ellipse cx="100" cy="182" rx="14" ry="8" fill="#d9d9e6" ${Ow(2.5)}/><ellipse cx="100" cy="182" rx="7" ry="3.5" fill="#141414"/>` }),
  krlmx: person({ name: "Krl Mx", skin: "#f2d0b8", bg: ["#ff9a3c", "#121212"], top: "#141414", hair: ["wavy", "#b5652d"], iris: "#5a7a8a", brow: "#a0522d", facial: K.beard("#b5652d"), body: K.tee("#141414") + K.stud() }),
  bitschubatschu: person({ name: "Bitschu Batschu", skin: "#f2c8a6", bg: ["#ffd84a", "#d7263d"], top: "#141414", hair: ["crop", "#efd890"], iris: "#6a5a40", brow: "#b09050", facial: K.beard("#b08a50"), body: K.tee("#141414"), faceOver: K.stud() }),
  davidloehlein: person({ name: "David Löhlein", skin: "#f3d0b6", bg: ["#ff9ad5", "#2a5bd7"], top: "#1e2a4a", hair: ["messy", "#8a6440"], eyes: K.tint("#ff9ad5", "#fc048c", "#7a6aa0"), mouth: `<ellipse cx="100" cy="118" rx="5" ry="3" fill="#a05050" ${Ow(2.5)}/>`, body: K.tee("#1e2a4a") + K.chain("#e6c24a", 16) }),
  renewise: person({ name: "Rene Wise", skin: "#ecc3a4", bg: ["#d7263d", "#3b0a45"], top: "#f2f2f2", hair: ["undercut", "#2a2a3a", "#6a7a9a"], iris: "#4a3020", facial: K.beard("#3a2a20"), faceOver: K.hoops(), body: K.tank("#f2f2f2", "#ecc3a4") + Array.from({ length: 9 }, (_, i) => `<path d="M${80 + i * 5} ${148 + Math.sin((i / 8) * Math.PI) * 10} l2 8 l2 -8z" fill="#3a3a42" ${Ow(1)}/>`).join("") + `<g fill="#3a3a42" ${Ow(1)}>${[0, 1, 2, 3].map((i) => `<rect x="96" y="${160 + i * 8}" width="8" height="5" rx="2"/>`).join("")}</g>` }),
  djdiscostoff: person({ name: "DJ Discostoff", skin: "#ecc0a0", bg: ["#ff9ad5", "#6a1b9a"], top: "#1e2440", hair: ["fringe", "#2a1e18"], iris: "#3a2418", facial: K.stache("#2a1e18"),
    over: `<circle cx="100" cy="176" r="30" fill="#c9c9d6" ${O}/><g stroke="#8a8a98" stroke-width="1.5">${[-20, -10, 0, 10, 20].map((d) => `<line x1="${72}" y1="${176 + d}" x2="${128}" y2="${176 + d}"/><line x1="${100 + d}" y1="148" x2="${100 + d}" y2="204"/>`).join("")}</g><rect x="84" y="158" width="9" height="7" fill="#fff"/><rect x="104" y="168" width="9" height="7" fill="#fff" opacity="0.8"/><ellipse cx="70" cy="196" rx="10" ry="8" fill="#ecc0a0" ${Ow(3)}/><ellipse cx="130" cy="196" rx="10" ry="8" fill="#ecc0a0" ${Ow(3)}/>` }),
  malugi: person({ name: "Malugi", skin: "#ecc3a4", bg: ["#ff9a3c", "#3a5a2a"], top: "#4a4a2a", hair: ["slick", "#8a6440"], eyes: K.aviator("#ff9a3c"), facial: K.stubble("#6a4a30"), mouth: `<path d="M91 118 C96 121 104 120 110 116" fill="none" ${Ow(3.5)}/>`,
    body: `<g fill="#6a6a3a" opacity="0.9"><ellipse cx="44" cy="176" rx="12" ry="7"/><ellipse cx="150" cy="170" rx="14" ry="8"/><ellipse cx="70" cy="200" rx="10" ry="6"/><ellipse cx="136" cy="198" rx="12" ry="6"/></g><g fill="#2a2a1a" opacity="0.6"><ellipse cx="60" cy="160" rx="8" ry="5"/><ellipse cx="160" cy="192" rx="9" ry="5"/></g>${K.collar("#b8c8e0")}${K.pearls()}` }),
  pegassi: person({ name: "Pegassi", skin: "#f0caa8", bg: ["#00e0ff", "#121212"], top: "#141414", hair: ["crop", "#6a4a30"], iris: "#4a3020", hat: K.cap("#141414"), body: `<path d="M76 134 C82 150 118 150 124 134 L128 148 C118 158 82 158 72 148Z" fill="#141414" ${Ow(3)}/><path d="M100 150 L100 210" stroke="#3a3a3a" stroke-width="2.5"/>`,
    over: `<g transform="translate(102 120)"><rect x="-6" y="0" width="12" height="40" rx="6" fill="#f0caa8" ${Ow(3)}/><circle cx="0" cy="44" r="12" fill="#f0caa8" ${Ow(3)}/></g>` }),
  funktribu: person({ name: "Funk Tribu", skin: "#c99272", bg: ["#ffd84a", "#6a3a1a"], top: "#6a5a4a", hair: ["curly", "#141010"], iris: "#3a2418", brow: "#141010", facial: K.stache("#141010"),
    body: `<g clip-path="url(#body-funktribu)" stroke="#4a3a2a" stroke-width="2" fill="none">${Array.from({ length: 8 }, (_, i) => `<path d="M${20 + i * 22} 150 l8 8 l-8 8 l-8 -8z"/>`).join("")}${Array.from({ length: 8 }, (_, i) => `<path d="M${30 + i * 22} 180 l8 8 l-8 8 l-8 -8z"/>`).join("")}</g>${K.collar("#6a5a4a")}` }),
  djhyperdrive: person({ name: "DJ Hyperdrive", skin: "#7a4a2e", bg: ["#c9c9d6", "#9b6bff"], top: "#f2e6d0", hair: ["buzz", "#1a1210"], iris: "#2a1810", brow: "#1a1210", facial: K.stache("#1a1210"), body: K.vest("#e6c98e") + K.collar("#f2e6d0") }),
  mcrt: person({ name: "MCR-T", skin: "#d8a888", bg: ["#c9c9d6", "#121212"], top: "#f4f4f4", hat: K.beanie("#1a1a1a"), iris: "#3a2418", facial: K.stubble("#3a2a20"), body: K.shirtTie() }),
  ueberrest: person({ name: "Ueberrest", skin: "#ecc3a4", bg: ["#9b6bff", "#121212"], top: "#141414", hair: ["buzz", "#8a7a6a"], iris: "#6a8090", brow: "#7a6a5a", facial: K.stubble("#7a6a5a"), faceOver: K.hoops("#e6c24a"), body: K.tee("#141414") + K.chain("#e6c24a", 16) + K.chain("#e2e2ea", 22) + `<path d="M100 168 L100 184 M95 172 L105 172" stroke="#e6c24a" stroke-width="2.5"/>` }),
  nicomoreno: person({ name: "Nico Moreno", skin: "#e8b896", bg: ["#3dffa2", "#2a5a4a"], top: "#f4f4f4", hat: K.capBack("#f4f4f4"), iris: "#4a3020", facial: K.stubble("#5a4030"), mouth: `<path d="M84 114 C90 128 110 128 116 114 C104 118 96 118 84 114Z" fill="#fff" ${Ow(3)}/>`, body: K.tank("#f4f4f4", "#e8b896") + K.chain("#e2e2ea", 16) + K.chain("#e2e2ea", 22) + `<g stroke="#3a4a5a" stroke-width="1.8" fill="none" opacity="0.8"><path d="M32 176 C36 168 44 168 46 176 C48 184 40 188 36 194"/><path d="M156 172 C162 168 168 172 166 180"/></g>` }),
  novah: person({ name: "NOVAH", skin: "#f0caa8", bg: ["#ff9ad5", "#9b6bff"], top: "#ece6f2", hair: ["bob", "#c9c4dc"], eyes: `<path d="M79 91 C82 85 90 85 93 91" fill="none" ${O}/><path d="M107 91 C110 85 118 85 121 91" fill="none" ${O}/>`, mouth: `<path d="M84 112 C88 128 112 128 116 112 C106 116 94 116 84 112Z" fill="#fff" ${Ow(3)}/>`,
    hat: `<path d="M66 70 C80 60 120 60 134 70 L134 78 C120 68 80 68 66 78Z" fill="#141414" ${Ow(3)}/>`, body: `<path d="M70 140 C76 160 124 160 130 140" fill="none" stroke="${INK}" stroke-width="8"/><rect x="56" y="134" width="22" height="18" rx="7" fill="#2a2a2a" ${O} transform="rotate(-20 67 143)"/><rect x="122" y="134" width="22" height="18" rx="7" fill="#2a2a2a" ${O} transform="rotate(20 133 143)"/><g stroke="#c9c4dc" stroke-width="1.5">${[170, 180, 190, 200].map((y) => `<path d="M40 ${y} C80 ${y - 6} 120 ${y - 6} 160 ${y}"/>`).join("")}</g>` }),
};
// Duos and the Sachsentrance crest.
const duoSvg = (a, b, sa, sb) => `<g transform="translate(-14 44) scale(0.7)">${bust(a, sa)}</g><g transform="translate(70 48) scale(0.68)">${bust(b, sb)}</g>`;
const DUOS = {
  testpress: { name: "testpress", bg: ["#3dffa2", "#121212"],
    a: person({ skin: "#f0caa8", top: "#141414", hair: ["crop", "#c9a06a"], iris: "#5a7a8a", facial: K.beard("#b08a50"), body: K.tee("#141414") }),
    b: person({ skin: "#e8b896", top: "#cfe8f0", hat: K.cap("#c8b090"), iris: "#3a2418", facial: K.beard("#2a1e18"), body: `<g stroke="#2a5bd7" stroke-width="5"><line x1="40" y1="160" x2="40" y2="210"/><line x1="160" y1="160" x2="160" y2="210"/></g>` }) },
  baugruppe90: { name: "BAUGRUPPE90", bg: ["#ffd84a", "#2a2a3a"],
    a: person({ skin: "#f3d6c4", top: "#ccd84a", hair: ["crop", "#8a6440"], iris: "#6a7a5a", facial: K.stubble("#8a6440") + K.stud(), body: `<path d="M84 128 L84 152 L116 152 L116 128" fill="#b8b8c0" ${O}/><path d="M100 134 L100 152" stroke="${INK}" stroke-width="2.5"/>` }),
    b: person({ skin: "#f0caa8", top: "#2a2e3a", hair: ["slick", "#8a6440"], iris: "#6a8090", body: `<path d="M84 140 L100 162 L116 140" fill="#2a8ad0" ${Ow(3)}/><path d="M60 150 L84 140 M140 150 L116 140" stroke="#9aa0aa" stroke-width="4"/>` }) },
  djheartstring: { name: "DJ Heartstring", bg: ["#3dffa2", "#00a6c8"],
    a: person({ skin: "#f0caa8", top: "#ff9a3c", hat: K.cap("#f4f4f4"), eyes: K.shades(), body: K.puffer("#ff9a3c"), faceOver: `<g transform="translate(100 118)"><circle r="7" fill="#ff9a3c" ${Ow(2)}/><circle r="3" fill="#7a3a0a"/></g>` }),
    b: person({ skin: "#f3d0b6", top: "#f4f4f4", hair: ["crop", "#efd890"], eyes: K.tint("#ff9a3c", "#7a4a1a"), body: Array.from({ length: 12 }, (_, i) => `<circle cx="${30 + i * 13}" cy="${170 + (i % 2) * 10}" r="12" fill="${i % 3 ? "#f4f4f4" : "#ff9a3c"}" ${Ow(2)}/>`).join("") }) },
};
const crest = `<g transform="translate(100 104)">
  <path d="M-58 -62 L58 -62 L58 6 C58 44 30 66 0 76 C-30 66 -58 44 -58 6Z" fill="#ffd84a" ${O}/>
  <clipPath id="crest-clip"><path d="M-58 -62 L58 -62 L58 6 C58 44 30 66 0 76 C-30 66 -58 44 -58 6Z"/></clipPath>
  <g clip-path="url(#crest-clip)">${[-50, -26, -2, 22, 46].map((y) => `<rect x="-60" y="${y}" width="120" height="12" fill="${INK}"/>`).join("")}
    <path d="M-70 -70 L70 70" stroke="#3dbb3d" stroke-width="18"/><path d="M-70 -70 L70 70" stroke="${INK}" stroke-width="18" fill="none" opacity="0" />
    ${[-40, -16, 8, 32].map((t) => `<circle cx="${t + 6}" cy="${t - 6}" r="6" fill="#3dbb3d" ${Ow(2)}/>`).join("")}
  </g>
  <path d="M-58 -62 L58 -62 L58 6 C58 44 30 66 0 76 C-30 66 -58 44 -58 6Z" fill="none" ${O}/>
  <circle cx="30" cy="-34" r="20" fill="#ffd84a" ${Ow(3)}/><ellipse cx="23" cy="-40" rx="2.5" ry="5" fill="${INK}"/><ellipse cx="37" cy="-40" rx="2.5" ry="5" fill="${INK}"/><path d="M18 -30 C24 -20 36 -20 42 -30" fill="none" ${Ow(3)}/>
</g>`;

function svg(slug, a, inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="${a.name}">
  ${background(a, `p-${slug}`)}
  <g clip-path="url(#disc-p-${slug})">${inner}</g>
  <circle cx="100" cy="100" r="96" fill="none" stroke="${a.bg[0]}" stroke-width="4"/>
</svg>
`;
}

fs.mkdirSync("public/img/art", { recursive: true });
for (const [slug, a] of Object.entries(P)) fs.writeFileSync(`public/img/art/p-${slug}.svg`, svg(slug, a, bust(a, slug)));
fs.writeFileSync("public/img/art/p-brutalismus3000.svg", svg("brutalismus3000", { name: "Brutalismus 3000", ...duoBg }, duo));
for (const [slug, a] of Object.entries(P2)) fs.writeFileSync(`public/img/art/p-${slug}.svg`, svg(slug, a, bust(a, slug)));
for (const [slug, d] of Object.entries(DUOS)) fs.writeFileSync(`public/img/art/p-${slug}.svg`, svg(slug, d, duoSvg(d.a, d.b, `${slug}-a`, `${slug}-b`)));
fs.writeFileSync("public/img/art/p-sachsentrance.svg", svg("sachsentrance", { name: "Sachsentrance", bg: ["#3dbb3d", "#121212"] }, crest));
console.log("wrote", Object.keys(P).length + Object.keys(P2).length + Object.keys(DUOS).length + 2, "portraits");
void shade;
