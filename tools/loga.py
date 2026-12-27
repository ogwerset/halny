"""Logotypy sponsorow na wesolo: znane nazwy w krzywym zwierciadle, zart siedzi w samych literach. Uzywa ich marki.py.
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


def razor():
    """Maszynka do golenia jako litera T: glowka z ostrzami i raczka z karbami, 100 wysoka, srodek w x = 0."""
    head = cut(box(-41, 0, 82, 27, 6), box(-34, 6.5, 68, 4.2, 2), box(-34, 14.5, 68, 4.2, 2)); neck = P('M-9 30H9L7 39H-7Z')
    grip = cut(P('M-9.5 42H9.5C12 58 11 80 8 95C7 102 -7 102 -8 95C-11 80 -12 58 -9.5 42Z'), *[box(-20, y, 40, 3.6) for y in (51, 59.5, 68, 76.5)])
    return join(head, neck, grip)


def flame(moustache=True):
    """Plomien z wasem i oczami: Wiesiek od kotlow. Ok. 100 na 132."""
    body = P('M46 -12C52 10 84 26 92 58C101 96 78 122 46 122C14 122 -8 98 1 62C5 45 16 38 19 20C28 26 33 34 33 44C44 30 48 10 46 -12Z')
    if not moustache: return body
    lip = P('M46 82C37 72 22 73 14 84C9 91 2 91 -4 86C-3 104 14 111 29 107C37 105 43 100 46 94C49 100 55 105 63 107C78 111 95 104 96 86C90 91 83 91 78 84C70 73 55 72 46 82Z')
    return join(cut(body, fat(lip, 4.5), disc(30, 60, 5.4, 7), disc(62, 60, 5.4, 7)), lip)


def skull():
    """Czaszka jako litera O, z krzyzykami zamiast oczu, 118 wysoka."""
    face = join(P('M54 -9C88 -9 108 14 108 46C108 62 101 73 90 80V103C90 107 87 109 83 109H25C21 109 18 107 18 103V80C7 73 0 62 0 46C0 14 20 -9 54 -9Z')); eye = lambda x: join(line(f'M{x - 10} 38L{x + 10} 58', 8.5, 'BUTT_CAP'), line(f'M{x + 10} 38L{x - 10} 58', 8.5, 'BUTT_CAP'))
    return cut(face, eye(32), eye(76), P('M54 64L61 77H47Z'), *[box(x, 90, 4.6, 30) for x in (34, 51.7, 69.4)])


def wild(n):
    """Los zawsze taki sam, 0..1."""
    v = math.sin(n * 127.1 + 11.7) * 43758.5453; return v - math.floor(v)


def hairs(shape, count, long, seed=0):
    """Wlosy na literze: kreski sterczace z obrysu na zewnatrz, kazda w inna strone."""
    x0, y0, x1, y1 = shape.bounds; out, mx, my, i = [], (x0 + x1) / 2, (y0 + y1) / 2, 0
    while len(out) < count and i < count * 60:
        i += 1; x, y = x0 + (x1 - x0) * wild(i + seed), y0 + (y1 - y0) * wild(i * 1.7 + seed + 40)
        if not shape.contains((x, y)): continue
        a = math.atan2(y - my, x - mx) + 1.3 * (wild(i * 2.3 + seed) - .5); far = 0
        while shape.contains((x + math.cos(a) * far, y + math.sin(a) * far)): far += 2
        if far > 14: continue
        l, b = far + long * (.6 + .8 * wild(i + 9 + seed)), a + .5 * (wild(i + 3) - .5); out.append(line(f'M{pt(x, y)}Q{pt(x + math.cos(a) * l * .7, y + math.sin(a) * l * .7)} {pt(x + math.cos(b) * l, y + math.sin(b) * l)}', 3))
    return out


def pile():
    """Kupa jako litera A: trzy zwoje, czubek z zawijasem i oczy, 104 wysoka, 112 szeroka."""
    body = join(P('M58 -10C74 0 80 14 74 26H36C30 14 42 8 48 2C52 -2 56 -6 58 -10Z'), box(24, 20, 66, 34, 17), box(10, 46, 94, 34, 17), box(-2, 71, 118, 33, 16.5))
    return cut(body, disc(42, 52, 11.5, 13), disc(73, 52, 11.5, 13), P('M34 78H81C78 94 38 94 34 78Z')), join(disc(45, 54, 5.4, 6.4), disc(70, 54, 5.4, 6.4))


def fly(x, y, k=1):
    return move(join(disc(0, 0, 5, 4), move(disc(0, 0, 7, 3.6), -5, -6, turn=40), move(disc(0, 0, 7, 3.6), 5, -6, turn=-40)), x, y, k)


def plunger():
    """Przepychacz jako litera I, 100 wysoki."""
    return join(box(-5.5, -16, 11, 70, 5.5), P('M-9 50H9L11 60C28 64 31 78 31 92H-31C-31 78 -28 64 -11 60Z'), box(-35, 90, 70, 11, 5.5))


def bottom():
    """Dwie polkule jako litera u: siedza, z rowkiem posrodku, 92 szerokie, od y = 24 do 104."""
    both = join(P('M3 30C-13 52 -12 104 26 104C38 104 45 98 48 90C51 98 58 104 70 104C108 104 109 52 93 30Z')); return cut(both, line('M48 104V52', 6), line('M20 88Q28 95 38 92', 4.4), line('M76 88Q68 95 58 92', 4.4))


def slice_():
    """Plaster salcesonu jako litera o: nierowna skorka, a w srodku kawalki, promien 42."""
    rim = lambda r, k: P('M' + 'L'.join(pt((r + k * math.sin(3 * t + 1) + k * .6 * math.sin(5 * t)) * math.cos(t), (r + k * math.sin(3 * t + 1) + k * .6 * math.sin(5 * t)) * math.sin(t)) for t in (i * math.pi / 40 for i in range(80))) + 'Z')
    bits = [move(rim(r, r * .22), x, y, turn=a) for x, y, r, a in ((-13, -12, 9, 0), (10, -16, 7, 70), (17, 4, 9, 150), (-3, 8, 7.5, 40), (-19, 9, 6, 200), (4, 22, 7, 100), (-12, 24, 4.4, 10), (25, -13, 3.6, 0), (0, -26, 4, 60))]
    return join(cut(rim(43, 2.2), rim(37.5, 2)), cut(rim(34, 1.8), *bits))


def make(folder):
    L = lambda *a, **k: letters(folder, *a, **k); BALOO, KANIT, TITAN = ('baloo-2/files/baloo-2-latin-800-normal.woff', 'kanit/files/kanit-latin-900-italic.woff', 'titan-one/files/titan-one-latin-400-normal.woff'); mid = lambda q: (q.bounds[0] + q.bounds[2]) / 2
    def out(name, ink, accent, colors, icon, slogan):
        x0, y0, x1, y1 = join(ink, accent).bounds; a, b, c, d = icon.bounds
        return name, svg(ink), svg(accent), (x0, y0, x1, y1), colors, {'icon': {'box': [round(a, 1), round(b, 1), round(c - a, 1), round(d - b, 1)], 'path': svg(icon)}, 'slogan': slogan}

    # Naplett, maszynki: na poczatku litery sa zarosniete, im blizej maszynek (oba T), tym gladsze
    w = L('exo-2/files/exo-2-latin-900-italic.woff', 'NAPLE', track=5, wide=1.12, kern={'AP': -8, 'PL': 6, 'LE': 2}); x = w[-1].bounds[2]; t = [move(razor(), x + 53 + i * 92, 0, 1.06, slant=10, about=(0, 100)) for i in (0, 1)]
    fur = [h for q, n, l, s in zip(w, (46, 34, 17, 5), (17, 12, 8, 6), (3, 70, 150, 260)) for h in hairs(q, n, l, s)]
    yield out('naplett', join(*w, *fur), join(*t), ('#0f4757', '#ffffff', '#ff8a4c'), razor(), 'GOLIMY DO SAMEGO KOŃCA')

    # Zgonster, energetyk: czaszka z jezorem zamiast O, a dalej litery po kolei padaja, ostatnia juz lezy
    font = 'russo-one/files/russo-one-latin-400-normal.woff'; w = L(font, 'ZG', slant=6, wide=1.12, track=6); x = w[-1].bounds[2] + 7; tongue = cut(P('M64 82H92V112C92 130 64 130 64 112Z'), box(76.6, 88, 3, 26, 1.5)); head = join(cut(skull(), fat(tongue, 4)), tongue); s = move(head, x, 0)
    y, r = x + 118, []
    for q, a, down in zip(L(font, 'NSTER', wide=1.12), (3, 9, 17, 30, 97), (0, 1, 3, 6, 0)): q = move(q, turn=a, about=(q.bounds[0], 100)); q = move(q, y - q.bounds[0], 102 + down - q.bounds[3]); r.append(q); y = q.bounds[2] + (1 if a < 10 else -7 if a < 30 else -3)
    crack = lambda x, y, k: P(f'M{pt(x, y)}L{pt(x + 13 * k, y + 27 * k)}L{pt(x + 5 * k, y + 30 * k)}L{pt(x + 17 * k, y + 62 * k)}L{pt(x + 1 * k, y + 33 * k)}L{pt(x + 9 * k, y + 29 * k)}L{pt(x - 5 * k, y)}Z')
    yield out('zgonster', cut(join(*w, *r), crack(w[0].bounds[0] + 58, -3, .9), crack(r[0].bounds[0] + 72, 0, 1)), s, ('#1a1024', '#ffffff', '#d6ff2e'), head, 'WSTANIESZ. KIEDYŚ.')

    # Wiesiekmann, kotly: Wiesiek ma plomien zamiast glowy i was, a kropki nad i to plomyki
    w = L(BALOO, 'Wıesıekmann', cap=104, track=-2); dots = []
    for i in (1, 4): a, b, c, d = w[i].bounds; dots.append(move(flame(False), (a + c) / 2 - 14, b - 44, .3))
    face = move(flame(), w[0].bounds[0] - 132, -30, 1.24)
    yield out('wiesiekmann', join(*w), join(face, *dots), ('#363c42', '#ffffff', '#ffa928'), flame(), 'JAK NIE GRZEJE, TO PUKNIJ')

    # Pierdlen, gaz: napis odlatuje na wlasnym odrzucie, z tylu zostaje chmura
    w = L(KANIT, 'PIERDLEN', slant=6, track=6, wide=1.16); w = [move(q, turn=-3) for q in w]; x = w[0].bounds[0]
    cloud = join(*[disc(x - a, b, r) for a, b, r in ((34, 66, 23), (60, 42, 25), (70, 82, 27), (100, 60, 33), (128, 88, 20), (134, 40, 18), (100, 26, 14))]); curl = [line('M' + 'L'.join(pt(x - a + r * (1 - i / 34) * math.cos(i * .29 + t), b + r * (1 - i / 34) * math.sin(i * .29 + t)) for i in range(30)), 4.6) for a, b, r, t in ((98, 60, 21, .4), (62, 80, 14, 2.4), (58, 44, 13, 4))]
    puff = [disc(x - 160, 66, 8), disc(x - 154, 102, 5.4), disc(x - 161, 24, 5)]; jets = [line(f'M{pt(w[0].bounds[0] + a, b)}H{pt(w[0].bounds[0] + a + l, 0).split()[0]}', 6) for a, b, l in ((10, 122, 96), (128, 116, 150), (300, 107, 70))]
    cloud = cut(cloud, *curl); yield out('pierdlen', join(*w), cut(join(cloud, *puff, *jets), fat(join(*w), 5)), ('#00694a', '#ffffff', '#dff266'), cloud, 'PUŚĆ GAZ')

    # Dziurex, sita i durszlaki: litery cale w dziurkach, a dolem z nich kapie
    w = join(*L('archivo-black/files/archivo-black-latin-400-normal.woff', 'DZIUREX', track=6, wide=1.1)); x0, _, x1, _ = w.bounds; holes = [disc(x0 + 7 + i * 12.4 + (j % 2) * 6.2, 9 + j * 11.2, 3.4) for j in range(9) for i in range(int((x1 - x0) / 12.4) + 1)]
    drop = lambda x, y, k: move(P('M0 -20C4 -10 10 -5 10 3A10 10 0 0 1 -10 3C-10 -5 -4 -10 0 -20Z'), x, y, k); wet = [drop(x0 + (x1 - x0) * f, y, k) for f, y, k in ((.05, 128, 1), (.12, 152, .6), (.24, 134, .8), (.37, 126, .7), (.43, 150, 1), (.56, 130, .9), (.63, 154, .5), (.71, 128, .7), (.84, 144, 1), (.95, 128, .7))]
    pot = cut(join(P('M-8 20H108C108 66 84 92 50 92C16 92 -8 66 -8 20Z'), box(-34, 14, 168, 12, 6), box(34, 88, 32, 12, 4)), *[disc(10 + i * 16 + (j % 2) * 8, 38 + j * 13, 4) for j in range(4) for i in range(-1 + 0, 6) if 6 + j * 9 < 10 + i * 16 + (j % 2) * 8 < 94 - j * 9])
    yield out('dziurex', cut(w, *holes), join(*wet), ('#eaf2f6', '#164a9c', '#18a3dc'), join(pot, *[drop(x, y, 1.1) for x, y in ((22, 126), (50, 134), (78, 124))]), 'DZIURA PRZY DZIURZE')

    # Kalfland, nawozy: pierwsze A to swiezy produkt, z muchami
    font = 'bowlby-one/files/bowlby-one-latin-400-normal.woff'; w = L(font, 'K', wide=.98); x = w[0].bounds[2] + 6; r = L('titan-one/files/titan-one-latin-400-normal.woff', 'ŁFLAND', track=8, wide=1.02); k = L('titan-one/files/titan-one-latin-400-normal.woff', 'K', wide=1.02); x = k[0].bounds[2] + 6
    body, eyes = pile(); heap = join(body, eyes); r = [move(q, x + 120 - r[0].bounds[0]) for q in r]; buzz = [fly(x + 104, -8, 1.3), fly(x + 6, 6, 1.1), fly(x + 78, -34, .9)]; trail = line(f'M{pt(x + 14, -2)}Q{pt(x + 28, -30)} {pt(x + 44, -22)}T{pt(x + 68, -34)}', 2.6)
    yield out('kalfland', join(*k, *r), join(move(heap, x), *buzz, trail), ('#ffe37a', '#2c6b1f', '#7a4318'), join(heap, fly(100, 2, 1.3), fly(8, 8, 1.1)), 'CODZIENNIE ŚWIEŻA DOSTAWA')

    # Rosolmann, rosol: oka rosolu patrza kazde w swoja strone, a spod liter zwisa makaron
    font = 'titan-one/files/titan-one-latin-400-normal.woff'; w, eyes, x = [], [], 0
    for chunk in ('R', 0, 's', 1, 'łmann'):
        if isinstance(chunk, int): a = (2.5, .35)[chunk]; eyes.append(join(cut(disc(x + 46, 56, 46), disc(x + 46, 56, 35)), move(cut(disc(0, 0, 17), disc(5, -6, 5)), x + 46 + 16 * math.cos(a), 56 + 16 * math.sin(a)))); x += 97; continue
        q = L(font, chunk, cap=112, track=8); q = [move(g, x - q[0].bounds[0]) for g in q] if x else q; w += q; x = q[-1].bounds[2] + 5
    x0, x1 = w[0].bounds[0], w[-1].bounds[2]; y = lambda t: 138 + 9 * math.sin(t * 25) + 4 * math.sin(t * 11); noodle = line('M' + 'L'.join(pt(x0 + (x1 - x0) * t, y(t)) for t in (i / 120 for i in range(121))), 8); ends = [line(f'M{pt(x0 + (x1 - x0) * t, y(t))}q{pt(a, 16)} {pt(-a * .4, 30)}t{pt(a, 24)}', 8) for t, a in ((.16, 12), (.52, -12), (.86, 11))]
    look = join(eyes[0], move(eyes[1], eyes[0].bounds[2] - eyes[1].bounds[0] + 8), line(f'M{pt(eyes[0].bounds[0] + 20, 124)}Q{pt(eyes[0].bounds[2] + 4, 160)} {pt(eyes[0].bounds[2] + 76, 124)}', 9))
    yield out('rosolmann', join(*w), join(*eyes, noodle, *ends), ('#c8102e', '#fff6d8', '#ffc928'), look, 'PATRZY NA CIEBIE TYSIĄC OK')

    # Kibel Bang, do toalet: wybuch, w nim dwa rzedy skaczacych liter, a I to przepychacz
    def jump(text, x, y, k, turns): q = L('bowlby-one/files/bowlby-one-latin-400-normal.woff', text, track=6); return [move(g, x, y + d, k, turn=a, about=(0, 0)) for g, (a, d) in zip(q, turns)]
    row = L('bowlby-one/files/bowlby-one-latin-400-normal.woff', 'K', track=6); a = row[0].bounds[2] + 40; rest = L('bowlby-one/files/bowlby-one-latin-400-normal.woff', 'BEL', track=8); row = [move(row[0], turn=-6, about=(40, 50))] + [move(q, a + 40 - rest[0].bounds[0], d, turn=t, about=(mid(q), 50)) for q, t, d in zip(rest, (4, -5, 6), (-4, 3, -3))]; stick = move(plunger(), a, 0, 1.06, turn=5, about=(0, 50))
    low = L('bowlby-one/files/bowlby-one-latin-400-normal.woff', 'BANG!', track=6); low = [move(q, row[-1].bounds[2] + 26 - low[0].bounds[0], d, 1.12, turn=t, about=(mid(q), 100)) for q, t, d in zip(low, (-7, 4, -4, 6, 10), (8, -3, 7, -2, 2))]; low = [move(q, i * 9) for i, q in enumerate(low)]
    words = join(*row, *low); x0, y0, x1, y1 = join(words, stick).bounds; mx, my = (x0 + x1) / 2, (y0 + y1) / 2; n = 26; star = P('M' + 'L'.join(pt(mx + ((x1 - x0) / 2 + (52 if i % 2 else 4) + 16 * wild(i)) * math.copysign(abs(math.cos(t)) ** .62, math.cos(t)), my + ((y1 - y0) / 2 + (44 if i % 2 else 10) + 14 * wild(i + 50)) * math.copysign(abs(math.sin(t)) ** .8, math.sin(t))) for i, t in ((i, 2 * math.pi * (i + .5) / (2 * n)) for i in range(2 * n))) + 'Z')
    small = P('M' + 'L'.join(pt((74 if i % 2 else 104 + 14 * wild(i)) * math.cos(i * math.pi / 11), 42 + (74 if i % 2 else 104 + 14 * wild(i)) * math.sin(i * math.pi / 11)) for i in range(22)) + 'Z'); tool = move(plunger(), 0, 0, 1.15, turn=16, about=(0, 45))
    yield out('kibelbang', join(words, stick), cut(star, fat(join(words, stick), 7)), ('#c2185b', '#ffffff', '#ffd21f'), cut(small, tool), 'BANG I NIE MA KIBLA')

    # Salcesson, telefony: o to plaster salcesonu, ktory lapie zasieg
    w = L('comfortaa/files/comfortaa-latin-700-normal.woff', 'salcess', cap=112, track=0); w = [fat(q, 3.6) for q in w]; w = [move(q, i * 6) for i, q in enumerate(w)]; x = w[-1].bounds[2] + 8; q = L('comfortaa/files/comfortaa-latin-700-normal.woff', 'n', cap=112); n = move(fat(q[0], 3.6), x + 100 - q[0].bounds[0]); wave = [line(f'M{pt(x + 46 - r * .66, 22 - r * .5)}A{r} {r} 0 0 1 {pt(x + 46 + r * .66, 22 - r * .5)}', 8) for r in (22, 42, 62)]
    ham = move(slice_(), x + 46, 70); yield out('salcesson', join(*w, n), join(ham, *wave), ('#1f2f6b', '#ffffff', '#ff9fae'), join(ham, *wave), 'ZASIĘG W GALARECIE')

    # Adidupas, poduszki na belke: u siedzi na belce, ktora idzie pod calym napisem
    w = L(BALOO, 'adid', cap=112, track=-2); x = w[-1].bounds[2] + 16; r = L(BALOO, 'pas', cap=112, track=-2); r = [move(q, x + 104 - r[0].bounds[0]) for q in r]; seat = move(bottom(), x, 8); x0, x1 = w[0].bounds[0] - 14, r[-1].bounds[2] + 14; legs = r[0]
    beam = cut(box(x0, 118, x1 - x0, 17, 5), fat(join(*w, *r), 5)); pillow = move(bottom(), 0, 8); yield out('adidupas', join(*w, *r), join(seat, beam), ('#ff6f4d', '#ffffff', '#ffd9a8'), join(pillow, box(-34, 118, 164, 17, 5)), 'SIADAJ JAK CZŁOWIEK')
