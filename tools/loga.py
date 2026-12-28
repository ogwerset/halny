"""Logotypy sponsorow z nazwami od Adama (28.12.2026). Zart jest w nazwie, a logo ma byc powazne, jak u prawdziwej firmy. Uzywa ich marki.py.
Litery z krojow OFL ciete i laczone przez skia-pathops, wiec logo w jednej barwie tez jest czytelne: nic nie lezy na niczym, tylko ma wyciete miejsce."""
import math
import pathops
from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

num = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
pt = lambda x, y: f'{x:.2f} {y:.2f}'


def P(d):
    p = pathops.Path(); parse_path(d, p.getPen()); return p


def move(p, x=0, y=0, k=1, turn=0, slant=0, about=(0, 0), ky=None):
    """Przesuniecie, skala, obrot w stopniach (zgodnie z zegarem) i pochylenie, wokol punktu about."""
    t = Transform().translate(about[0] + x, about[1] + y).rotate(math.radians(turn)).transform((1, 0, -math.tan(math.radians(slant)), 1, 0, 0)).scale(k, ky or k).translate(-about[0], -about[1])
    q = pathops.Path(); p.draw(TransformPen(q.getPen(), t)); return q


def join(*ps):
    q = pathops.Path()
    for p in ps: q = pathops.op(q, p, pathops.PathOp.UNION)
    q.convertConicsToQuads(); return q


def cut(a, *b): q = pathops.op(a, join(*b), pathops.PathOp.DIFFERENCE); q.convertConicsToQuads(); return q
def meet(a, b): q = pathops.op(a, b, pathops.PathOp.INTERSECTION); q.convertConicsToQuads(); return q


def fat(p, by):
    """Ksztalt pogrubiony o by z kazdej strony."""
    q = pathops.Path(p); q.stroke(2 * by, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4); q.convertConicsToQuads(); return join(p, q)


def solid(p, least):
    """Bez okruchow: znikaja kawalki mniejsze niz least."""
    q = pathops.Path(); pen = q.getPen(); [c.draw(pen) for c in p.contours if abs(c.area) > least]; return q


def line(d, wide, cap='ROUND_CAP'):
    q = P(d); q.stroke(wide, getattr(pathops.LineCap, cap), pathops.LineJoin.ROUND_JOIN, 4); q.convertConicsToQuads(); return join(q)


disc = lambda x, y, r, ry=None: P(f'M{pt(x - r, y)}A{r} {ry or r} 0 1 1 {pt(x + r, y)}A{r} {ry or r} 0 1 1 {pt(x - r, y)}Z')
box = lambda x, y, w, h, r=0: P(f'M{pt(x + r, y)}H{x + w - r:.2f}' + (f'A{r} {r} 0 0 1 {pt(x + w, y + r)}' if r else '') + f'V{y + h - r:.2f}' + (f'A{r} {r} 0 0 1 {pt(x + w - r, y + h)}' if r else '') + f'H{x + r:.2f}' + (f'A{r} {r} 0 0 1 {pt(x, y + h - r)}' if r else '') + f'V{y + r:.2f}' + (f'A{r} {r} 0 0 1 {pt(x + r, y)}' if r else '') + 'Z')


def letters(folder, font, text, cap=100, track=0, slant=0, wide=1, kern={}):
    """Litery osobno, kazda jako ksztalt: wielka ma wysokosc cap, linia pisma na y = cap. Znaki z kreska biora sie z pliku latin-ext."""
    files = [TTFont(f) for f in (folder / font, folder / font.replace('-latin-', '-latin-ext-')) if f.exists()]; up = files[0]['head'].unitsPerEm; b = BoundsPen(files[0].getGlyphSet()); files[0].getGlyphSet()[files[0].getBestCmap()[ord('H')]].draw(b); k = cap / b.bounds[3]; x, out = 0, []
    for i, c in enumerate(text):
        f = next(f for f in files if ord(c) in f.getBestCmap()); g = f.getGlyphSet(); n = f.getBestCmap()[ord(c)]; q = pathops.Path(); g[n].draw(TransformPen(q.getPen(), (k * wide, 0, k * math.tan(math.radians(slant)), -k, x, cap))); q.simplify(); out.append(q)
        x += (f['hmtx'][n][0] + (track + kern.get(text[i:i + 2], 0)) * up / 1000) * k * wide
    return out


def svg(p):
    pen = SVGPathPen(None, ntos=num); p.draw(pen); return pen.getCommands()


def smooth(*runs):
    """Zamkniety ksztalt z gladkich odcinkow (Catmull-Rom); miedzy odcinkami zostaje ostry rog. Koniec jednego laczy sie z poczatkiem nastepnego."""
    d = ''
    for run in runs:
        d += ('L' if d else 'M') + pt(*run[0])
        for i in range(len(run) - 1):
            a, b, c, e = run[max(0, i - 1)], run[i], run[i + 1], run[min(len(run) - 1, i + 2)]
            d += f'C{pt(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6)} {pt(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6)} {pt(*c)}'
    return P(d + 'Z')


def taper(points, wide, thin, n=24):
    """Kreska przez punkty, ktora zweza sie od wide do thin: ogon, wasy, odnoza."""
    way = []
    for i in range(len(points) - 1):
        a, b, c, e = points[max(0, i - 1)], points[i], points[i + 1], points[min(len(points) - 1, i + 2)]
        for k in range(n):
            t = k / n; way.append(tuple(.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t ** 3) for q in (0, 1)))
    way.append(points[-1]); m = len(way) - 1; out = [disc(*way[0], wide / 2), disc(*way[-1], thin / 2)]
    for i in range(m):
        (x0, y0), (x1, y1) = way[i], way[i + 1]; r = (wide + (thin - wide) * i / m) / 2; l = math.hypot(x1 - x0, y1 - y0) or 1; u, v = -(y1 - y0) / l * r, (x1 - x0) / l * r
        out += [P(f'M{pt(x0 + u, y0 + v)}L{pt(x1 + u, y1 + v)}L{pt(x1 - u, y1 - v)}L{pt(x0 - u, y0 - v)}Z'), disc(x1, y1, r)]
    return join(*out)


def pig():
    """Swinia hodowlana z profilu, wedlug proporcji dlugiej bialej rasy: grzbiet, szynka, podgardle, racice i zakrecony ogonek. Ok. 415 na 250."""
    near = smooth([(50, 64), (74, 45), (110, 32), (160, 25), (215, 24), (264, 28), (300, 35), (330, 42), (348, 55), (361, 74), (374, 90), (392, 100), (408, 102)], [(408, 102), (415, 105), (418, 116), (416, 128), (409, 133)], [(409, 133), (396, 135), (380, 141), (362, 150), (340, 158), (322, 164), (311, 174), (306, 190), (302, 206), (300, 218), (299, 230), (303, 240)], [(303, 240), (309, 252)],
        [(309, 252), (283, 252)], [(283, 252), (283, 240), (280, 226), (278, 210), (272, 194), (262, 181)], [(262, 181), (236, 186), (200, 188), (164, 185), (138, 176)], [(138, 176), (130, 188), (117, 200), (107, 212), (103, 224), (103, 234), (106, 241)], [(106, 241), (112, 252)], [(112, 252), (86, 252)], [(86, 252), (87, 241), (84, 228), (77, 217), (69, 209), (65, 196), (58, 176), (48, 150), (40, 120), (39, 90), (50, 64)])
    far = join(smooth([(262, 178), (258, 200), (257, 222), (259, 238)], [(259, 238), (264, 247)], [(264, 247), (241, 247)], [(241, 247), (242, 232), (238, 210), (228, 182)]), smooth([(168, 178), (160, 196), (149, 211), (145, 224), (147, 238)], [(147, 238), (152, 247)], [(152, 247), (129, 247)], [(129, 247), (129, 234), (124, 221), (119, 208), (134, 176)]))
    ear = smooth([(318, 39), (322, 24), (337, 10), (356, 2)], [(356, 2), (361, 20), (357, 40), (344, 56), (330, 54), (318, 39)])
    cuts = [taper(p, a, b) for p, a, b in (([(112, 62), (131, 88), (139, 118), (134, 148)], 1.4, 5), ([(292, 80), (280, 104), (279, 132), (288, 158)], 1.4, 5), ([(318, 122), (329, 138), (344, 146)], 1.2, 4), ([(409, 119), (396, 121), (384, 127)], 4, 1.2))]
    tail = taper([(52, 72), (36, 66), (22, 52), (20, 34), (32, 24), (44, 32), (42, 48), (26, 56), (8, 48), (0, 32)], 11, 4.5)
    loop = taper([(20, 34), (32, 24), (44, 32), (42, 48), (26, 56)], 13, 13)
    body = cut(near, fat(ear, 5.5), disc(362, 90, 4.2), *cuts); return join(body, cut(far, fat(near, 5)), ear, tail)


def hat():
    """Dzokerek: czapka blazna z trzech klinow i dzwonkow, w jednej barwie, jak wytloczona na masce maszyny. Ok. 250 na 190."""
    left = [(-60, 58), (-67, 36), (-80, 24), (-95, 25), (-108, 42)], [(-108, 42), (-115, 12), (-104, -17), (-78, -31), (-50, -22), (-30, 6)], [(-30, 6), (-25, -28), (-14, -58), (0, -86)]; flip = lambda run: [(-x, y) for x, y in run[::-1]]
    cap = smooth(*left, *(flip(r) for r in left[::-1]), [(60, 58), (30, 64), (0, 66), (-30, 64), (-60, 58)]); band = smooth([(-61, 68), (-30, 74), (0, 76), (30, 74), (61, 68)], [(61, 68), (61, 88)], [(61, 88), (30, 94), (0, 96), (-30, 94), (-61, 88)], [(-61, 88), (-61, 68)])
    return join(cut(cap, *(taper([(s * 30, 0), (s * 27, 26), (s * 22, 70)], 4, 7) for s in (-1, 1))), band, *(disc(x, y, 13) for x, y in ((-109, 60), (109, 60), (0, -102))))


def roach():
    """Karaluch z gory: tarczka, skrzydla zachodzace na siebie, dlugie czulki i odnoza z kolanami. Ok. 130 na 170."""
    wings = smooth([(0, -34), (15, -30), (22, -8), (22, 20), (15, 46), (0, 64), (-15, 46), (-22, 20), (-22, -8), (-15, -30), (0, -34)]); shield = smooth([(0, -60), (15, -56), (22, -43), (13, -32), (0, -29), (-13, -32), (-22, -43), (-15, -56), (0, -60)]); head = smooth([(0, -70), (8, -67), (9, -58), (0, -54), (-9, -58), (-8, -67), (0, -70)])
    half = [taper(*q) for q in (([(5, -66), (16, -84), (40, -86), (60, -64), (66, -34)], 3.6, 1.6), ([(12, -36), (32, -48), (42, -66)], 6.5, 3), ([(17, -14), (40, -20), (52, -2), (62, 6)], 7, 2.6), ([(17, 8), (40, 14), (48, 42), (58, 62)], 7.5, 2.6), ([(6, 58), (13, 72)], 4.5, 2))]; both = half + [move(q, k=-1, ky=1) for q in half]
    seams = [taper([(-7, -30), (1, -4), (5, 28), (3, 62)], 2, 3.4), taper([(9, -22), (14, 4), (12, 34)], 1.2, 2.6), taper([(-14, -20), (-13, 8), (-7, 38)], 1.2, 2.6)]
    return join(cut(wings, fat(shield, 2.6), *seams), cut(join(*both), fat(wings, 2.4), fat(shield, 2.4)), shield, cut(head, fat(shield, 2.2)))


def cap():
    """Lakukaracza: kapsel z 21 zabkami, w nim karaluch jak herb na butelce. Promien 60, srodek w 0, 0."""
    n = 21; rim = P('M' + 'L'.join(pt((57.4 + 2.6 * math.tanh(2.2 * math.cos(n * t))) * math.cos(t), (57.4 + 2.6 * math.tanh(2.2 * math.cos(n * t))) * math.sin(t)) for t in (i * math.pi / 420 for i in range(840))) + 'Z')
    return cut(rim, cut(disc(0, 0, 51), disc(0, 0, 48.6)), move(roach(), 0, 6, .53))


def make(folder):
    L = lambda *a, **k: letters(folder, *a, **k)
    def out(name, ink, sign, icon, colors, what):
        x0, y0, x1, y1 = join(ink, sign).bounds; i = icon.bounds
        return name, svg(ink), svg(sign), (x0, y0, x1, y1), colors, {'icon': {'box': [round(i[0], 1), round(i[1], 1), round(i[2] - i[0], 1), round(i[3] - i[1], 1)], 'path': svg(icon)}, 'what': what}
    # hodowla: zwierze jak na tablicy przed ferma i spokojny, gesty napis
    w = join(*L('poppins/files/poppins-latin-700-normal.woff', 'Pig Squeal', track=-22)); x0, y0, x1, y1 = w.bounds; animal = pig(); a, b, c, d = animal.bounds; k = 158 / (d - b)
    animal = move(animal, x0 - 30 - c * k, 118 - d * k, k); yield out('pigsqueal', w, animal, pig(), ('#12382b', '#ffffff', '#f3a6b0'), 'ROZWIĄZANIA DLA HODOWLI TRZODY CHLEWNEJ')
    # maszyny: szeroki, ciezki i ciasny napis, jedna farba na zoltej blasze
    w = join(*L('archivo-black/files/archivo-black-latin-400-normal.woff', 'DŻOKEREK', track=-34, wide=1.22)); x0, y0, x1, y1 = w.bounds; sign = hat(); a, b, c, d = sign.bounds; k = 150 / (d - b)
    yield out('dzokerek', w, move(sign, x0 - 34 - c * k, 104 - d * k, k), hat(), ('#ffb000', '#14161a', '#14161a'), 'SPRZĘT BUDOWLANY')
    # napoje: pismo jak z etykiety z lat 50., ostatnia litera wraca pod spodem, a cien jest z drugiej farby
    word = join(*L('oleo-script/files/oleo-script-latin-700-normal.woff', 'Lakukaracza', cap=112, track=2)); a, b, c, d = word.bounds
    word = move(join(word, taper([(c - 14, 104), (c + 14, 104), (c + 22, 124), (c - 20, 138), (c - 150, 137), (a + 230, 137), (a + 70, 152)], 14, 6)), turn=-6)
    shade = join(*(move(word, i, i) for i in range(1, 10))); yield out('lakukaracza', word, solid(cut(shade, fat(word, 2.4)), 40), cap(), ('#00686e', '#fff3d6', '#ffb52e'), 'PRODUCENT NAPOI')
