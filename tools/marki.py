"""Logotypy zmyslonych sponsorow. Uzycie: python tools/marki.py <katalog z node_modules/@fontsource> [podglad.svg]
Litery sa z krojow OFL (npm: @fontsource/...), zamienione na sciezki i przerobione, sygnety narysowane tutaj. Wynik: src/game/marki.js.
Nazwy wymyslone i sprawdzone w wyszukiwarce 25.12.2026: nie znalazla firmy ani marki o takiej nazwie."""
import json, math, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

FONTS = Path(sys.argv[1]); num = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
def word(text, font, cap=100, track=0, slant=0, wide=1, kern={}):
    """Napis: wysokosc wielkiej litery cap, linia pisma na y = cap, y w dol. track: odstep w tysiecznych firetu."""
    f = TTFont(FONTS / font); g, cmap, hm = f.getGlyphSet(), f.getBestCmap(), f['hmtx']; bp = BoundsPen(g); g[cmap[ord('H')]].draw(bp); k = cap / bp.bounds[3]
    x, out, lo, hi = 0, [], 1e9, -1e9
    for i, c in enumerate(text):
        n = cmap[ord(c)]; pen = SVGPathPen(g, ntos=num); s = math.tan(math.radians(slant)); g[n].draw(TransformPen(pen, (k * wide, 0, k * s, -k, x, cap))); out.append(pen.getCommands())
        b = BoundsPen(g); g[n].draw(b)
        if b.bounds: lo, hi = min(lo, x + b.bounds[0] * k * wide), max(hi, x + b.bounds[2] * k * wide + b.bounds[3] * k * s)
        x += (hm[n][0] + (track + kern.get(text[i:i + 2], 0)) * f['head'].unitsPerEm / 1000) * k * wide
    return ''.join(out), lo, hi
poly = lambda *p: 'M' + 'L'.join(f'{num(x)} {num(y)}' for x, y in p) + 'Z'
def ring(cx, cy, r, back=False): return f'M{num(cx - r)} {num(cy)}a{num(r)} {num(r)} 0 1 {int(not back)} {num(2 * r)} 0a{num(r)} {num(r)} 0 1 {int(not back)} {num(-2 * r)} 0Z'
def shift(path_fn, *a): return path_fn(*a)

def make():
    # id, nazwa, napis, sygnet (sciezka w jednym kolorze z napisem), akcent (drugi kolor), pole: [lewo, gora, prawo, dol], barwy [tlo, napis, akcent]
    w, a, b = word('TERMAVIK', 'archivo-black/files/archivo-black-latin-400-normal.woff', track=-22, wide=1.08, kern={'AV': -60, 'MA': -10})
    bars = ''.join(poly((x, 100), (x + 17, 100), (x + 17 + 0.36 * h, 100 - h), (x + 0.36 * h, 100 - h)) for x, h in ((a - 118, 52), (a - 91, 76), (a - 64, 100)))
    yield 'termavik', w + bars, None, (a - 118, 0, b, 100), ('#c4161c', '#ffffff', None)
    w, a, b = word('HELVARD', 'zilla-slab/files/zilla-slab-latin-700-normal.woff', track=28, kern={'VA': -40})
    x = a - 118; shield = f'M{num(x)} -6h92v56c0 32-20 50-46 62c-26-12-46-30-46-62Z' + f'M{num(x + 13)} 7v41c0 5 .6 9 1.8 13L{num(x + 79)} 20V7ZM{num(x + 79)} 38L{num(x + 23)} 74c5 8 13 14 23 19c20-10 33-22 33-45Z'
    yield 'helvard', w + shield, None, (x, -6, b, 112), ('#0b2a5b', '#ffffff', None)
    w, a, b = word('enelvo', 'comfortaa/files/comfortaa-latin-700-normal.woff', cap=112, track=-34)
    x = a - 126; bolt = ring(x + 50, 74, 52) + poly((x + 62, 34), (x + 24, 82), (x + 46, 82), (x + 38, 116), (x + 77, 66), (x + 54, 66))
    yield 'enelvo', w, bolt, (x - 2, 20, b, 128), ('#ffffff', '#1b3a2c', '#3fa535')
    w, a, b = word('NORDRAK', 'kanit/files/kanit-latin-800-italic.woff', track=-14, wide=1.12)
    tread = ''.join(poly((x, 0), (x + 24, 0), (x + 44, 50), (x + 12, 100), (x - 12, 100), (x + 18, 50)) for x in (b + 12, b + 48, b + 84))
    yield 'nordrak', w + tread, None, (a, 0, b + 132, 100), ('#ffd400', '#111417', None)
    w, a, b = word('Kvikla', 'oleo-script/files/oleo-script-latin-700-normal.woff', cap=120, track=-6, slant=4)
    swoosh = f'M{num(a + 60)} 143c{num((b - a) * 0.3)}-20 {num((b - a) * 0.62)}-22 {num(b - a - 40)}-15c-{num((b - a) * 0.25)} 0-{num((b - a) * 0.55)} 4-{num(b - a - 40)} 15Z'
    yield 'kvikla', w, swoosh, (a, -4, b + 20, 145), ('#0a63b8', '#ffffff', '#ffe04a')
    w, a, b = word('bankvara', 'montserrat/files/montserrat-latin-700-normal.woff', cap=112, track=-30)
    x = a - 122; leaf = f'M{num(x)} 24h46a46 46 0 0 1 0 0v0a46 46 0 0 1-46 46ZM{num(x + 54)} 24h46v46a46 46 0 0 1-46-46ZM{num(x)} 78a46 46 0 0 1 46 46h-46ZM{num(x + 100)} 78v46h-46a46 46 0 0 1 46-46Z'
    yield 'bankvara', w, leaf, (x, 6, b, 124), ('#00573f', '#ffffff', '#9bd84b')
    w, a, b = word('DACHOVAR', 'barlow-condensed/files/barlow-condensed-latin-800-normal.woff', track=26, wide=1.1, kern={'VA': -30})
    x = a - 150; roof = poly((x, 74), (x + 64, 8), (x + 128, 74), (x + 100, 74), (x + 64, 36), (x + 28, 74)) + poly((x + 28, 100), (x + 64, 62), (x + 100, 100), (x + 72, 100), (x + 64, 91), (x + 56, 100))
    yield 'dachovar', w, roof, (x, 0, b, 100), ('#23272d', '#ffffff', '#f07d1a')
    w, a, b = word('FLUVIK', 'racing-sans-one/files/racing-sans-one-latin-400-normal.woff', track=4, wide=1.2)
    yield 'fluvik', w, None, (a, 0, b, 100), ('#f2d21f', '#15181c', None)
    w, a, b = word('GLACIVO', 'exo-2/files/exo-2-latin-800-normal.woff', track=30, wide=1.18)
    yield 'glacivo', w, None, (a, 0, b, 100), ('#f4f6f8', '#15181c', None)

marks = {}
for name, path, extra, (l, t, r, d), (back, ink, accent) in make():
    marks[name] = {'box': [round(l, 1), round(t, 1), round(r - l, 1), round(d - t, 1)], 'back': back, 'ink': ink, 'path': path}
    if extra: marks[name] |= {'accent': accent, 'sign': extra}
lines = ',\n'.join(f"  {k}: {json.dumps(v)}" for k, v in marks.items())
Path('src/game/marki.js').write_text(f"""// Zmysleni sponsorzy. Plik robi tools/marki.py: litery z krojow OFL zamienione na sciezki, sygnety wlasne. back, ink, accent: barwy firmowe.
/* eslint-disable max-len */
export const MARKI = {{
{lines},
}};
""")
if len(sys.argv) > 2:
    y, svg = 0, ''
    for k, v in marks.items(): b = v['box']; s = 90 / b[3]; s = min(s, 620 / b[2]); svg += f'<rect y="{y}" width="720" height="150" fill="{v["back"]}"/><g transform="translate({360 - b[2] * s / 2} {y + 75 - b[3] * s / 2}) scale({s}) translate({-b[0]} {-b[1]})"><path fill="{v["ink"]}" d="{v["path"]}"/>' + (f'<path fill="{v["accent"]}" fill-rule="evenodd" d="{v["sign"]}"/>' if 'sign' in v else '') + '</g>'; y += 150
    Path(sys.argv[2]).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="720" height="{y}">{svg}</svg>')
