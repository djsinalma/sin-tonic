# Builds the SIN & TONIC wordmark: Bungee (SIL Open Font License) letters as paths, a highball glass as the "&".
# Usage: python3 scripts/logo/make-logo.py scripts/logo/Bungee-Regular.ttf public/img/sintonic-logo.svg
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

def text_path(fontfile, text, size, x0, y0, spacing=0):
    f = TTFont(fontfile); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm
    s = size / upm; x = x0; d = []
    for ch in text:
        g = cmap.get(ord(ch))
        if g is None: continue
        pen = SVGPathPen(gs); tp = TransformPen(pen, (s, 0, 0, -s, x, y0)); gs[g].draw(tp)
        d.append(pen.getCommands()); x += gs[g].width * s + spacing
    return " ".join(d), x - x0 - spacing

font, out = sys.argv[1], sys.argv[2]
W, H = 640, 236
SIZE = 96
_, sw = text_path(font, "SIN", SIZE, 0, 0, 2)
_, tw = text_path(font, "TONIC", SIZE, 0, 0, 2)
GLASS = 92  # width reserved for the glass
total = sw + GLASS + tw
x0 = (W - total) / 2
BASE = 150
sin, _ = text_path(font, "SIN", SIZE, x0, BASE, 2)
ton, _ = text_path(font, "TONIC", SIZE, x0 + sw + GLASS, BASE, 2)
gx = x0 + sw + GLASS / 2  # glass centre
_, tgw = text_path(font, "THE UNDERGROUND PUB QUIZ", 16, 0, 0, 1.5)
tag, _ = text_path(font, "THE UNDERGROUND PUB QUIZ", 16, -tgw / 2, 6, 1.5)
amp, aw = text_path(font, "&", 34, 0, 0)
amp, _ = text_path(font, "&", 34, gx - aw / 2, BASE - 22)

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="SIN &amp; TONIC">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6cc0"/><stop offset=".55" stop-color="#fc048c"/><stop offset="1" stop-color="#b0005f"/></linearGradient>
    <linearGradient id="tonic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9fbff" stop-opacity=".9"/><stop offset="1" stop-color="#00e0ff" stop-opacity=".75"/></linearGradient>
    <clipPath id="glassclip"><path d="M{gx-30:.1f} {BASE-104} L{gx+30:.1f} {BASE-104} L{gx+26:.1f} {BASE+4} Q{gx:.1f} {BASE+10} {gx-26:.1f} {BASE+4}Z"/></clipPath>
    <path id="word" d="{sin} {ton}"/>
  </defs>
  <!-- laser fan behind the word -->
  <g opacity=".55" stroke-linecap="round">
    {''.join(f'<path d="M{gx:.1f} {BASE+30} L{gx + (i-6)*70:.1f} -10" stroke="{"#00e0ff" if i % 3 == 0 else "#fc048c"}" stroke-width="{1.6 if i % 2 else 2.4}" opacity="{0.35 + (i%3)*0.15:.2f}"/>' for i in range(13))}
  </g>
  <use href="#word" transform="translate(6 7)" fill="#121212"/>
  <use href="#word" fill="url(#g)" stroke="#121212" stroke-width="3.5" paint-order="stroke"/>
  <path d="{sin} {ton}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".25" transform="translate(-1.5 -1.5)"/>
  <!-- highball glass as the ampersand: tonic, ice, bubbles, lime -->
  <g transform="translate(5 6)"><path d="M{gx-30:.1f} {BASE-104} L{gx+30:.1f} {BASE-104} L{gx+26:.1f} {BASE+4} Q{gx:.1f} {BASE+10} {gx-26:.1f} {BASE+4}Z" fill="#121212"/></g>
  <g clip-path="url(#glassclip)">
    <rect x="{gx-34:.1f}" y="{BASE-104}" width="68" height="120" fill="#1a1a22"/>
    <rect x="{gx-34:.1f}" y="{BASE-78}" width="68" height="100" fill="url(#tonic)"/>
    <rect x="{gx-20:.1f}" y="{BASE-74}" width="22" height="20" rx="4" fill="#fff" opacity=".55" transform="rotate(-12 {gx-9:.1f} {BASE-64})"/>
    <rect x="{gx+2:.1f}" y="{BASE-60}" width="20" height="18" rx="4" fill="#fff" opacity=".45" transform="rotate(14 {gx+12:.1f} {BASE-51})"/>
    {''.join(f'<circle cx="{gx + dx:.1f}" cy="{BASE + dy}" r="{r}" fill="#fff" opacity=".85"/>' for dx, dy, r in [(-16,-8,2.6),(-6,-22,2),(12,-14,2.8),(18,-34,1.8),(-14,-40,2.2),(4,-4,1.8),(-20,-26,1.6)])}
    <path d="{amp}" fill="#fc048c" stroke="#121212" stroke-width="2" paint-order="stroke"/>
  </g>
  <path d="M{gx-30:.1f} {BASE-104} L{gx+30:.1f} {BASE-104} L{gx+26:.1f} {BASE+4} Q{gx:.1f} {BASE+10} {gx-26:.1f} {BASE+4}Z" fill="none" stroke="#121212" stroke-width="4" stroke-linejoin="round"/>
  <path d="M{gx-23:.1f} {BASE-96} L{gx-20:.1f} {BASE-6}" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/>
  <!-- lime wheel on the rim and a straw -->
  <path d="M{gx+8:.1f} {BASE-104} L{gx+30:.1f} {BASE-146}" stroke="#121212" stroke-width="9" stroke-linecap="round"/>
  <path d="M{gx+8:.1f} {BASE-104} L{gx+30:.1f} {BASE-146}" stroke="#00e0ff" stroke-width="5" stroke-linecap="round"/>
  <g transform="translate({gx-30:.1f} {BASE-104})">
    <circle r="21" fill="#121212"/><circle r="18" fill="#b6ff3d"/><circle r="14" fill="#e9ffc2"/>
    {''.join(f'<path d="M0 0 L{14*__import__("math").cos(i*0.785):.1f} {14*__import__("math").sin(i*0.785):.1f}" stroke="#b6ff3d" stroke-width="2"/>' for i in range(8))}
    <circle r="3" fill="#b6ff3d"/>
  </g>
  <!-- sparkles -->
  <path d="M{W-34} 46 l4 -11 l4 11 l11 4 l-11 4 l-4 11 l-4 -11 l-11 -4z" fill="#fff"/>
  <path d="M28 172 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3z" fill="#00e0ff"/>
  <!-- tagline plate -->
  <g transform="translate({W/2} {BASE+46})">
    <rect x="{-tgw/2-18:.1f}" y="-17" width="{tgw+36:.1f}" height="34" rx="6" fill="#121212" stroke="#00e0ff" stroke-width="2.5"/>
    <path d="{tag}" fill="#f4f4f4"/>
  </g>
</svg>'''
open(out, "w").write(svg)
print("glass at", gx, "word width", total)
