# Builds the SIN & TONIC wordmark: a heavy, monochrome club-broadcast style (bold grotesk, round badge).
# Letters are Inter Display Black / Inter Bold (SIL Open Font License) converted to paths, so no font loads.
# Usage: python3 scripts/logo/make-logo.py public/img/sintonic-logo.svg
import sys, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

HERE = os.path.dirname(__file__)
BLACK = os.path.join(HERE, "InterDisplay-Black.otf")
BOLD = os.path.join(HERE, "Inter-Bold.otf")

def text_path(fontfile, text, size, x0, y0, spacing=0):
    f = TTFont(fontfile); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm
    s = size / upm; x = x0; d = []
    for ch in text:
        g = cmap.get(ord(ch))
        if g is None: continue
        pen = SVGPathPen(gs); tp = TransformPen(pen, (s, 0, 0, -s, x, y0)); gs[g].draw(tp)
        d.append(pen.getCommands()); x += gs[g].width * s + spacing
    return " ".join(d), x - x0 - spacing

out = sys.argv[1]
W, H = 640, 236
# round badge on the left: a highball with a straw, knocked out of a solid disc
CX, CY, R = 112, 112, 96
glass = (f"M{CX-30} {CY-44} L{CX+30} {CY-44} L{CX+25} {CY+48} Q{CX} {CY+56} {CX-25} {CY+48}Z")
tonic = (f"M{CX-28.6} {CY-18} L{CX+28.6} {CY-18} L{CX+25} {CY+48} Q{CX} {CY+56} {CX-25} {CY+48}Z")
straw = f"M{CX+8} {CY-18} L{CX+30} {CY-74} L{CX+40} {CY-70} L{CX+19} {CY-18}Z"
# wordmark
S1 = 92
x0 = 230
sin, sw = text_path(BLACK, "SIN", S1, x0, 104, -3)
amp, aw = text_path(BLACK, "&", S1, x0 + sw + 14, 104, 0)
ton, tw = text_path(BLACK, "TONIC", S1, x0, 190, -3)
tag, tgw = text_path(BOLD, "THE UNDERGROUND PUB QUIZ", 15.5, x0 + 3, 222, 2.6)

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="SIN &amp; TONIC – The Underground Pub Quiz">
  <defs>
    <mask id="cut" maskUnits="userSpaceOnUse" x="0" y="0" width="{W}" height="{H}"><rect width="{W}" height="{H}" fill="#fff"/><path d="{glass}" fill="#000"/><path d="{straw}" fill="#000"/>
      <circle cx="{CX-12}" cy="{CY-30}" r="5" fill="#000"/><circle cx="{CX+12}" cy="{CY-36}" r="3.5" fill="#000"/></mask>
  </defs>
  <g transform="translate({round((W - (x0 + max(tw, tgw, sw + aw + 14) - (CX - R - 12))) / 2 - (CX - R - 12), 1)} 0)">
  <circle cx="{CX}" cy="{CY}" r="{R}" fill="#fff" mask="url(#cut)"/>
  <path d="{tonic}" fill="#fc048c"/>
  <rect x="{CX-16}" y="{CY-2}" width="18" height="18" rx="3" fill="#fff" opacity=".85" transform="rotate(14 {CX-7} {CY+7})"/>
  <rect x="{CX+2}" y="{CY+18}" width="16" height="16" rx="3" fill="#fff" opacity=".7" transform="rotate(-10 {CX+10} {CY+26})"/>
  <circle cx="{CX}" cy="{CY}" r="{R+9}" fill="none" stroke="#fff" stroke-width="3"/>
  <path d="{sin}" fill="#fff"/>
  <path d="{amp}" fill="#fc048c"/>
  <path d="{ton}" fill="#fff"/>
  <path d="{tag}" fill="#fff" opacity=".85"/>
  </g>
</svg>
'''
open(out, "w").write(svg)
print(out, len(svg), "bytes; words", round(sw + aw + 14), round(tw))
