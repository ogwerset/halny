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

num = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
pt = lambda x, y: f'{x:.2f} {y:.2f}'


def raw(p, pen):
    """Kazda krzywa osobno. Zwykle draw() skleja sasiednie krzywe i gubi punkty miedzy nimi, przez co luki robia sie kanciaste."""
    names = {pathops.PathVerb.MOVE: 'moveTo', pathops.PathVerb.LINE: 'lineTo', pathops.PathVerb.QUAD: 'qCurveTo', pathops.PathVerb.CUBIC: 'curveTo'}
    for verb, pts in p:
        if verb == pathops.PathVerb.CLOSE: pen.closePath()
        else: getattr(pen, names[verb])(*pts)


def P(d):
    p = pathops.Path(); parse_path(d, p.getPen()); return p


def move(p, x=0, y=0, k=1, turn=0, slant=0, about=(0, 0), ky=None):
    """Przesuniecie, skala, obrot w stopniach (zgodnie z zegarem) i pochylenie, wokol punktu about."""
    t = Transform().translate(about[0] + x, about[1] + y).rotate(math.radians(turn)).transform((1, 0, -math.tan(math.radians(slant)), 1, 0, 0)).scale(k, ky or k).translate(-about[0], -about[1])
    q = pathops.Path(); raw(p, TransformPen(q.getPen(), t)); return q


BIG = 64  # Skia liczy z dokladnoscia do cwierci jednostki, wiec dzialania ida na ksztalcie 64 razy wiekszym, inaczej luki robia sie kanciaste


def op(a, b, how):
    q = pathops.op(move(a, k=BIG), move(b, k=BIG), how); q.convertConicsToQuads(); return move(q, k=1 / BIG)


def join(*ps):
    q = pathops.Path()
    for p in ps: q = op(q, p, pathops.PathOp.UNION)
    return q


def cut(a, *b): return op(a, join(*b), pathops.PathOp.DIFFERENCE)
def meet(a, b): return op(a, b, pathops.PathOp.INTERSECTION)


def outline(p, wide, cap='ROUND_CAP', corner='ROUND_JOIN'):
    q = move(p, k=BIG); q.stroke(wide * BIG, getattr(pathops.LineCap, cap), getattr(pathops.LineJoin, corner), 4); q.convertConicsToQuads(); return join(move(q, k=1 / BIG))


def fat(p, by):
    """Ksztalt pogrubiony o by z kazdej strony."""
    return join(p, outline(p, 2 * by))


def solid(p, least):
    """Bez okruchow: znikaja kawalki mniejsze niz least."""
    q = pathops.Path(); pen = q.getPen(); [raw(c, pen) for c in p.contours if abs(c.area) > least]; return q


def line(d, wide, cap='ROUND_CAP'):
    return outline(P(d), wide, cap)


disc = lambda x, y, r, ry=None: P(f'M{pt(x - r, y)}A{r} {ry or r} 0 1 1 {pt(x + r, y)}A{r} {ry or r} 0 1 1 {pt(x - r, y)}Z')
box = lambda x, y, w, h, r=0: P(f'M{pt(x + r, y)}H{x + w - r:.2f}' + (f'A{r} {r} 0 0 1 {pt(x + w, y + r)}' if r else '') + f'V{y + h - r:.2f}' + (f'A{r} {r} 0 0 1 {pt(x + w - r, y + h)}' if r else '') + f'H{x + r:.2f}' + (f'A{r} {r} 0 0 1 {pt(x, y + h - r)}' if r else '') + f'V{y + r:.2f}' + (f'A{r} {r} 0 0 1 {pt(x + r, y)}' if r else '') + 'Z')


def letters(folder, font, text, cap=100, track=0, slant=0, wide=1, kern={}):
    """Litery osobno, kazda jako ksztalt: wielka ma wysokosc cap, linia pisma na y = cap. Znaki z kreska biora sie z pliku latin-ext."""
    files = [TTFont(f) for f in (folder / font, folder / font.replace('-latin-', '-latin-ext-')) if f.exists()]; up = files[0]['head'].unitsPerEm; b = BoundsPen(files[0].getGlyphSet()); files[0].getGlyphSet()[files[0].getBestCmap()[ord('H')]].draw(b); k = cap / b.bounds[3]; x, out = 0, []
    for i, c in enumerate(text):
        f = next(f for f in files if ord(c) in f.getBestCmap()); g = f.getGlyphSet(); n = f.getBestCmap()[ord(c)]; q = pathops.Path(); g[n].draw(TransformPen(q.getPen(glyphSet=g), (k * wide, 0, k * math.tan(math.radians(slant)), -k, x, cap))); q.simplify(); out.append(q)
        x += (f['hmtx'][n][0] + (track + kern.get(text[i:i + 2], 0)) * up / 1000) * k * wide
    return out


def svg(p):
    pen = SVGPathPen(None, ntos=num); raw(p, pen); return pen.getCommands()


def smooth(*runs):
    """Zamkniety ksztalt z gladkich odcinkow (Catmull-Rom); miedzy odcinkami zostaje ostry rog. Koniec jednego laczy sie z poczatkiem nastepnego."""
    d = ''
    for run in runs:
        d += ('L' if d else 'M') + pt(*run[0])
        for i in range(len(run) - 1):
            a, b, c, e = run[max(0, i - 1)], run[i], run[i + 1], run[min(len(run) - 1, i + 2)]
            d += f'C{pt(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6)} {pt(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6)} {pt(*c)}'
    return P(d + 'Z')


def brush(points, n=12):
    """Pociagniecie pedzla przez punkty (x, y, grubosc): jeden gladki obrys po obu stronach drogi, konce zaokraglone."""
    way = []
    for i in range(len(points) - 1):
        a, b, c, e = points[max(0, i - 1)], points[i], points[i + 1], points[min(len(points) - 1, i + 2)]
        for k in range(n):
            t = k / n; way.append([.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t ** 3) for q in range(3)])
    way.append(points[-1]); far = [0]
    for a, b in zip(way, way[1:]): far.append(far[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    many = max(6, round(far[-1] / 5)); even, k = [], 0  # rowno co ok. 5 jednostek, potem os wygladzona, zeby nigdzie nie bylo zalamania
    for i in range(many + 1):
        d = far[-1] * i / many
        while k < len(far) - 2 and far[k + 1] < d: k += 1
        t = (d - far[k]) / ((far[k + 1] - far[k]) or 1); even.append([way[k][q] + (way[k + 1][q] - way[k][q]) * t for q in range(3)])
    for _ in range(3): even = [even[0], *([(even[i - 1][q] + 2 * even[i][q] + even[i + 1][q]) / 4 for q in range(3)] for i in range(1, many)), even[-1]]
    way = even; left, right, last = [], [], len(way) - 1
    for i, (x, y, w) in enumerate(way):
        p, q = way[max(0, i - 1)], way[min(last, i + 1)]; l = math.hypot(q[0] - p[0], q[1] - p[1]) or 1; u, v = (q[1] - p[1]) / l * w / 2, (q[0] - p[0]) / l * w / 2; left.append((x - u, y + v)); right.append((x + u, y - v))
        if i in (0, last): d = -1 if i == 0 else 1; tip = (x + d * v, y + d * u); (first := tip) if i == 0 else (end := tip)
    out = smooth([*left, end, *right[::-1], first, left[0]]); return join(out)


def taper(points, wide, thin):
    """Kreska, ktora zweza sie rowno od wide do thin."""
    return brush([(x, y, wide + (thin - wide) * i / (len(points) - 1)) for i, (x, y) in enumerate(points)])


def pig():
    """Pig Squeal: swinia z kilku pociagniec pedzla, a grzbiet przechodzi w zakrecony ogonek. -> (zwierze, linia brzucha). Ok. 330 na 215."""
    back = brush([(-20, 30, 2), (-6, 56, 6), (18, 62, 9), (36, 44, 10), (28, 20, 10), (7, 20, 10), (2, 43, 10), (24, 63, 11), (58, 62, 13), (104, 41, 19), (160, 31, 23), (212, 38, 19), (244, 54, 9), (258, 66, 1)])
    face = brush([(257, 77, 1), (277, 85, 8), (300, 95, 15), (320, 106, 17), (316, 121, 15), (292, 130, 12), (267, 144, 13), (253, 166, 16), (247, 192, 13), (243, 222, 2)])
    ear = smooth([(244, 48), (258, 22), (294, 2)], [(294, 2), (297, 34), (275, 62)], [(275, 62), (257, 62), (244, 48)]); ham = brush([(50, 80, 1), (42, 106, 14), (52, 138, 24), (72, 166, 20), (76, 192, 12), (70, 222, 2)])
    return join(back, face, ear, ham), brush([(92, 160, 1), (132, 181, 13), (182, 185, 15), (234, 166, 1)])


def slab(x0, y0, x1, y1, lean):
    return P(f'M{pt(x0 + lean, y0)}H{x1 + lean:.2f}L{pt(x1 - lean, y1)}H{x0 - lean:.2f}Z')


def hat():
    """Dzokerek: sygnet na maszyne. Czarna, scieta tabliczka, w niej czapka blazna z plaskich blach, trzy kliny jak zeby lyzki. Ok. 190 na 170."""
    half = P('M0 -66L15 -20L25 -6L43 -34L66 -24L80 16L59 1L49 36H0Z'); cap = join(half, move(half, k=-1, ky=1), P('M-49 45H49V60H-49Z')); return cut(slab(-92, -88, 92, 82, 14), move(cap, slant=9))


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
    # hodowla: znak z kilku kresek i pochyly, czytelny napis na bialym, jak na worku paszy
    w = join(*L('merriweather-sans/files/merriweather-sans-latin-800-italic.woff', 'Pig Squeal', track=-8)); x0, y0, x1, y1 = w.bounds; animal, belly = pig(); a, b, c, d = join(animal, belly).bounds; k = 172 / (d - b)
    place = lambda p: move(p, x0 - 26 - c * k, 120 - d * k, k); yield out('pigsqueal', join(w, place(belly)), place(animal), join(animal, belly), ('#ffffff', '#00573a', '#e0416d'), 'ROZWIĄZANIA DLA HODOWLI TRZODY CHLEWNEJ')
    # maszyny: kanciasty napis wyciety w scietej tabliczce, jedna farba na zoltej blasze
    w = join(*L('russo-one/files/russo-one-latin-400-normal.woff', 'DŻOKEREK', track=-12, slant=10, wide=1.14)); x0, y0, x1, y1 = w.bounds
    yield out('dzokerek', cut(slab(x0 - 22, y0 - 17, x1 + 20, 118, 13), w), pathops.Path(), hat(), ('#ffb800', '#141414', '#141414'), 'SPRZĘT BUDOWLANY')
    # napoje: pismo jak z etykiety z lat 50., ostatnia litera wraca pod spodem, a cien jest z drugiej farby
    word = join(*L('oleo-script/files/oleo-script-latin-700-normal.woff', 'Lakukaracza', cap=112, track=2)); a, b, c, d = word.bounds
    word = move(join(word, taper([(c - 14, 104), (c + 14, 104), (c + 22, 124), (c - 20, 138), (c - 150, 137), (a + 230, 137), (a + 70, 152)], 14, 6)), turn=-6)
    shade = join(*(move(word, i, i) for i in range(1, 10))); yield out('lakukaracza', word, solid(cut(shade, fat(word, 2.4)), 40), cap(), ('#00686e', '#fff3d6', '#ffb52e'), 'PRODUCENT NAPOI')
