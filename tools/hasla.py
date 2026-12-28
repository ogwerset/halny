"""Hasla reklamowe na bandy skoczni sponsorow, zlozone jak na prawdziwej reklamie i zamienione na sciezki. Uzycie: python tools/hasla.py <katalog node_modules/@fontsource> <src/game/hasla.js>
Kroj: Rubik Black Italic (OFL 1.1). Kazde haslo ma dwie barwy: glowna i akcent. Litery w "przyrost" rosna, a w "daleko" ciagna sie coraz szerzej, jak ser."""
import json, sys
from pathlib import Path
from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

FONTS = [TTFont(Path(sys.argv[1]) / f'rubik/files/rubik-{s}-900-italic.woff') for s in ('latin', 'latin-ext')]
SETS = [(f, f.getGlyphSet(), f.getBestCmap()) for f in FONTS]


def line(words, y=0.0, x=0.0, track=-0.018, hang=0.0):
    """words: [(tekst, barwa 0 albo 1, rozmiar od, rozmiar do, szerokosc od, szerokosc do)] na jednej linii pisma. -> ([(sciezka, barwa)], koniec)"""
    out = []
    for text, tone, a, b, wide, wider in words:
        for i, c in enumerate(text):
            k = (i / max(1, len(text) - 1)) ** 1.1; size = a + (b - a) * k; sx = wide + (wider - wide) * k
            font, glyphs, cmap = next(s for s in SETS if ord(c) in s[2]); name = cmap[ord(c)]; unit = font['head'].unitsPerEm
            t = Transform(size * sx / unit, 0, 0, -size / unit, x, y + (size - a) * hang); pen = SVGPathPen(glyphs, ntos=lambda v: str(round(v))); glyphs[name].draw(TransformPen(pen, t))
            box = BoundsPen(glyphs); glyphs[name].draw(TransformPen(box, t)); out.append((pen.getCommands(), tone, box.bounds)); x += (glyphs[name].width / unit + track) * size * sx
        x += 0.02 * size
    return out, x


def lockup(*lines):
    parts = [p for l in lines for p in l]; box = [p[2] for p in parts if p[2]]; x0, y0, x1, y1 = min(b[0] for b in box), min(b[1] for b in box), max(b[2] for b in box), max(b[3] for b in box)
    return {'box': [round(x0, 1), round(y0, 1), round(x1 - x0, 1), round(y1 - y0, 1)], 'paths': [''.join(p[0] for p in parts if p[1] == tone) for tone in (0, 1)]}


def vial(x0, x1, y, h):
    """Kreska pod slowem, ktora jest poziomica: w srodku szklana rurka z babelkiem miedzy dwiema kreskami."""
    s = h * 0.17; lean = lambda q: (y - q) * 0.21; box = lambda a, b, c, d: f'M{a + lean(b):.0f} {b:.1f}L{c + lean(b):.0f} {b:.1f}L{c + lean(d):.0f} {d:.1f}L{a + lean(d):.0f} {d:.1f}Z'; m = (x0 + x1) / 2; r = h * 0.27
    oval = lambda cx, rx, ry: f'M{cx - rx:.0f} {y:.0f}A{rx:.0f} {ry:.0f} 0 0 1 {cx + rx:.0f} {y:.0f}A{rx:.0f} {ry:.0f} 0 0 1 {cx - rx:.0f} {y:.0f}Z'
    return (box(x0, y - h / 2, m - 74, y + h / 2) + box(m + 74, y - h / 2, x1, y + h / 2) + box(m - 74, y - h / 2, m + 74, y - h / 2 + s) + box(m - 74, y + h / 2 - s, m + 74, y + h / 2) + oval(m, 26, r) + box(m - 41, y - h / 2, m - 34, y + h / 2) + box(m + 34, y - h / 2, m + 41, y + h / 2), 1, (x0, y - h / 2, x1, y + h / 2))


HASLA = {
    'przyrost': ('Przyrost, który widać', lockup(line([('przyrost', 0, 104, 244, 1, 1), (', ', 0, 200, 200, 1, 1), ('który widać', 1, 152, 152, 1, 1)])[0])),
    'trzoda': ('Rozwiązania dla hodowli trzody chlewnej', lockup(line([('rozwiązania dla hodowli', 1, 100, 100, 1, 1)], -128)[0], line([('trzody chlewnej', 0, 164, 164, 1, 1)], 24, 68)[0])),
    'poziom': ('Trzyma poziom', lockup(line([('trzyma ', 0, 168, 168, 1, 1), ('poziom', 0, 168, 168, 1, 1)])[0] + [vial(708, 1250, 40, 38)])),
    'glebiej': ('Kopie głębiej', lockup(line([('kopie ', 0, 150, 150, 1, 1), ('głębiej', 1, 150, 262, 1, 1)], hang=0.7)[0])),
    'daleko': ('Ciągnie się daleko', lockup(line([('ciągnie się ', 0, 152, 152, 1, 1), ('daleko', 1, 160, 160, 0.8, 1.95)])[0])),
}
if __name__ == '__main__':
    rows = ',\n'.join(f"  '{k}': {{ text: '{t}', box: {json.dumps(v['box'])}, paths: {json.dumps(v['paths'])} }}" for k, (t, v) in HASLA.items())
    Path(sys.argv[2]).write_text('// Hasla na bandy jako sciezki: [barwa glowna, akcent]. Plik robi tools/hasla.py, nie poprawiaj go recznie.\nexport const HASLA = {\n' + rows + ',\n};\n'); print({k: v['box'] for k, (t, v) in HASLA.items()})
