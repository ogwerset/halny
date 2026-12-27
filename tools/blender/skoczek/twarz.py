"""Dol twarzy, komin na szyi i rekawice: czesci zdjete wprost z ciala (czlowiek.py)."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import common
from cialo import ELBOW, WRIST
from czlowiek import load
from krawiec import normals
from sdf import V, unit
from stroj import tri

tree = lambda v, f: BVHTree.FromPolygons(np.asarray(v).tolist(), np.asarray(f).tolist())


def pick(v, f, keep):
    """Sciany, ktorych wszystkie wierzcholki sa wybrane. -> wierzcholki, trojkaty, numery w oryginale"""
    f = tri(f) if f.shape[1] == 4 else f
    f = f[keep[f].all(1)]
    used, at = np.unique(f, return_inverse=True)
    return v[used], at.reshape(-1, 3), used


def face(v, f, w):
    """Twarz od czola w dol, szczeka i szyja. Reszta glowy siedzi w kasku i nie powstaje."""
    x, y, z = v[:, 0], np.abs(v[:, 1]), v[:, 2]
    neck = w['neck'] + w['head'] > .3
    return pick(v, f, neck & (z > gaiter_top(.5 + .5 * np.cos(np.arctan2(y, x + .02))) - .024) & (z < FACE_TOP) & (x > -.05) & (y < .079) & ~((y > .066) & (x < .03) & (z > 1.6)))


def bare(v, f, w):
    """Cala glowa z uszami i karkiem, w jednym kawalku ze skory twarzy: widac ja, gdy kask spadnie, wiec nie ma na niej zadnego szwu."""
    x, y, z = v[:, 0], np.abs(v[:, 1]), v[:, 2]
    return pick(v, f, (w['neck'] + w['head'] > .3) & (z > gaiter_top(.5 + .5 * np.cos(np.arctan2(y, x + .02))) - .024))


FACE_TOP = 1.702       # wyzej jest kask; oczy i brwi widac przez przezroczysta szybe nocna
LIPS = .108, 1.577     # x i z ust po dopasowaniu glowy


def eyes():
    """Galki oczne ze skanu, sam przod. -> (wierzcholki, trojkaty), odcien: bialko, teczowka i zrenica"""
    *_, v, f = load(); top, head = V(-.011, 0, 1.584), V(.035, 0, 1.51); v = top + (v - head) * 1.03          # tak samo jak glowa w czlowiek.fit
    f = tri(f); vs, fs, tone, at = [], [], [], 0
    for s in (1, -1):
        mine = v[:, 1] * s > 0; c = .5 * (v[mine].min(0) + v[mine].max(0)); r = .5 * np.ptp(v[mine], axis=0).min()
        a, b = np.meshgrid(np.radians([0, 13, 15, 27, 30, 55, 80]), np.linspace(0, 2 * np.pi, 14, endpoint=False), indexing='ij')      # pierscienie od zrenicy na zewnatrz
        p = c + r * np.stack([np.cos(a), np.sin(a) * np.cos(b), np.sin(a) * np.sin(b)], -1).reshape(-1, 3); n = 14; i = np.arange(6 * n).reshape(6, n); j = np.roll(i, -1, 1)
        q = np.concatenate([np.stack([i[:, :], j[:, :], j + n], -1).reshape(-1, 3), np.stack([i, j + n, i + n], -1).reshape(-1, 3)]); vs.append(p); fs.append(q + at); at += len(p)
        tone.append(np.repeat([.03, .03, .24, .2, 1., 1., .8], n))
    return (np.concatenate(vs), np.concatenate(fs)), np.concatenate(tone)


def seam(y):
    """Wysokosc szpary ust na danej szerokosci (m od osi)."""
    return LIPS[1] + .0004 - .9 * np.abs(y) ** 1.9


def detail(v):
    """Gdzie siatka ma zostac gesta: usta, nos i bruzdy przy nich. 1 = ruszac najmniej."""
    x, y, z = v[:, 0], np.abs(v[:, 1]), v[:, 2]
    near = lambda d, lo, hi: np.clip((hi - d) / (hi - lo), 0, 1)
    return near(y, .03, .05) * near(np.abs(z - 1.588), .046, .06) * np.clip((x - .055) / .02, 0, 1)


def complexion(p, seed=3):
    """Kolor skory jako mnoznik rgb: czerwone od mrozu policzki i nos, cienie w bruzdach. Usta i zarost rysuje shader (cloth.js), bo tam sa ostre."""
    x, y, z = p[:, 0], np.abs(p[:, 1]), p[:, 2]
    spot = lambda c, r: np.exp(-(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2))
    out = np.ones((len(p), 3))
    out *= 1 - spot((LIPS[0] - .02, .04, LIPS[1] + .035), (.035, .022, .022))[:, None] * V(.0, .17, .15)
    out *= 1 - spot((LIPS[0] + .012, 0, LIPS[1] + .032), (.02, .014, .014))[:, None] * V(.0, .15, .13)
    out *= 1 - spot((LIPS[0] - .002, .0105, LIPS[1] + .0275), (.014, .0046, .0036))[:, None] * V(.55, .68, .7)      # wnetrze nozdrzy
    return out


def scalp(p):
    """Ogolona glowa: tam, gdzie rosna wlosy, skora jest odrobine ciemniejsza i chlodniejsza, a granica rozmywa sie na czole, przy uszach i na karku."""
    x, y, z = p[:, 0], np.abs(p[:, 1]), p[:, 2]; ramp = lambda v, a, b: (lambda k: k * k * (3 - 2 * k))(np.clip((v - a) / (b - a), 0, 1))
    line = np.interp(x, [-.12, -.05, .0, .02, .05, .085, .1], [1.605, 1.61, 1.668, 1.69, 1.722, 1.752, 1.765]) + .012 * np.cos(y * 60)      # od karku nad uchem i skronia na czolo
    k = ramp(z - line, -.006, .02)[:, None]
    return 1 - k * V(.10, .075, .05)


gaiter_top = lambda front: 1.600 - .058 * front ** 1.5      # gorny brzeg komina: pod broda nisko, na karku wysoko


def gaiter(v, f, n=56, m=20):
    """Komin: rura wokol szyi, 5 mm nad skora, z miekkimi poprzecznymi faldami. -> wierzcholki, trojkaty"""
    from scipy.ndimage import gaussian_filter
    skin, a = tree(v, tri(f)), np.linspace(0, 2 * np.pi, n, endpoint=False)
    front = .5 + .5 * np.cos(a)
    low, high = 1.44, gaiter_top(front)
    t = np.linspace(0, 1, m)[:, None]
    z = low + (high - low) * t
    cx = np.interp(z, [1.43, 1.47, 1.6], [-.036, -.03, -.012])
    r = np.zeros_like(z)
    for i in range(m):
        for j in range(n):
            hit = skin.ray_cast(Vector((cx[i, j], 0, z[i, j])), Vector((np.cos(a[j]), np.sin(a[j]), 0)))
            r[i, j] = hit[3] if hit[3] is not None else .06
    r = gaussian_filter(np.minimum(r, .078), (2.2, 2.5), mode=('nearest', 'wrap'))
    fold = np.sin(z * 330 + 2.2 * np.sin(a * 2 + 1) + 1.3 * np.sin(a * 3)) * np.sin(np.pi * t) ** .6 + .5 * np.sin(z * 520 + 3 * np.sin(a + 2))* np.sin(np.pi * t)
    r = r + .0045 + .0035 * t + .0021 * fold
    # gorny brzeg zawija sie do srodka
    ring = lambda r, z: np.stack([cx[-1] + r * np.cos(a), r * np.sin(a), z], -1)
    rows = [np.stack([cx + r * np.cos(a), r * np.sin(a), z], -1), ring(r[-1] - .0025, z[-1] + .002)[None], ring(r[-1] - .006, z[-1] - .002)[None], ring(r[-1] - .008, z[-1] - .014)[None]]
    p = np.concatenate(rows); k = len(p); at = np.arange(k * n).reshape(k, n); nx = np.roll(at, -1, 1)
    q = np.stack([at[:-1], nx[:-1], nx[1:], at[1:]], -1).reshape(-1, 4)
    return p.reshape(-1, 3), np.concatenate([q[:, :3], q[:, [0, 2, 3]]])


def hand(v, f, w, side='_L'):
    """Dlon ze skanu, od nadgarstka."""
    s = 1 if side == '_L' else -1
    m = V(1, s, 1); d = unit(WRIST - ELBOW) * m
    return pick(v, f, ((v - WRIST * m) @ d > -.045) & (v[:, 1] * s > .4))


def shade(v, f, solid, rays=40, reach=.22, seed=1):
    """Zacienienie z promieni: jaka czesc nieba widzi wierzcholek, 0..1. solid: BVHTree calej postaci."""
    rng = np.random.default_rng(seed); n = normals(v, f); out = np.zeros(len(v))
    d = rng.normal(size=(rays, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
    for i, (p, a) in enumerate(zip(v, n)):
        q = d + a; q /= np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-6); at = Vector(p + a * .0015)
        for k in q:
            hit = solid.ray_cast(at, Vector(k), reach)[3]
            out[i] += 1 if hit is None else .25 + hit / reach * .55
    return out / rays


def loose(t, a, h, links, curl=(24, 30, 36, 42), split=.12, knuckle=.098, close=.7, short=.9):
    """Skan ma palce rozstawione i proste. Tu kazdy palec ustawia sie wzdluz dloni i zgina lukiem, a kciuk schodzi do dloni.
    t: wzdluz dloni od nadgarstka, a: w strone kciuka, h: w strone grzbietu (m)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    step = lambda x, lo, hi: (lambda k: k * k * (3 - 2 * k))(np.clip((x - lo) / (hi - lo), 0, 1))
    far = np.nonzero(t > split)[0]; keep = links[(t[links] > split).all(1)]; at = np.full(len(t), -1); at[far] = np.arange(len(far)); i, j = at[keep].T
    count, label = connected_components(coo_matrix((np.ones(len(i)), (i, j)), (len(far), len(far))), directed=False)
    fingers = sorted([far[label == k] for k in range(count) if (label == k).sum() > 40], key=lambda m: -a[m].mean())    # od wskazujacego
    assert len(fingers) == 4, f'palce: {len(fingers)}'
    lines = [np.polyfit(t[m], a[m], 1) for m in fingers]; base = [np.polyval(l, split) for l in lines]
    spread = lambda values: np.interp(a, base[::-1], np.asarray(values, float)[::-1])
    slope, bent = spread([l[0] for l in lines]), spread(curl)
    for m, l, c in zip(fingers, lines, curl): slope[m], bent[m] = l[0], c
    thumb = step(a - (.055 + .6 * (t - .063)), -.008, .014) * step(t, .015, .04) * (t < split)
    # kciuk: obrot do dloni wokol nasady
    r, p, q = np.radians(20) * thumb, t - .025, a - .035
    t, a, h = .025 + p * np.cos(r) + q * np.sin(r), .035 - p * np.sin(r) + q * np.cos(r), h - .012 * thumb
    s = np.maximum(t - knuckle, 0) * (1 - thumb) * short; a = a - slope * close * s
    k = np.radians(bent) / .085; o = k * s; mid = np.median(h[(t > .09) & (t < .115) & (thumb < .1)])
    on = s > 0; k = np.maximum(k, 1e-6)
    return np.where(on, knuckle + np.sin(o) / k + (h - mid) * np.sin(o), t), a, np.where(on, mid - (1 - np.cos(o)) / k + (h - mid) * np.cos(o), h)


# ulozenia palcow poza zwyklym, rozluznionym: chwyt krawedzi belki i dlon otwarta w locie (curl: zgiecie w stopniach, close: jak mocno palce schodza sie razem)
SHAPES = {'chwyt': {'curl': (88, 94, 98, 100), 'close': .85}, 'palce': {'curl': (9, 5, 7, 12), 'close': -.12, 'short': .98}}


def glove(v, f, w, relax, target):
    """Lewa rekawica: dlon ze skanu, palce rozluznione i prawie razem, ocieplony material 5 mm, na grzbiecie grubszy.
    -> wierzcholki (dalsze kolumny po trzy: przesuniecia do SHAPES), trojkaty, pole barwy (dodatnie = wierzch)"""
    from scipy.spatial import cKDTree
    v, f, _ = hand(v, f, w)
    d = unit(WRIST - ELBOW); x = unit(V(1, 0, 0) - d * d[0]); up = np.cross(-d, x)
    links = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)
    raw = (v - WRIST) @ d, (v - WRIST) @ x, (v - WRIST) @ up
    t0, _, _ = loose(*raw, links)
    def sewn(**way):
        t, a, h = loose(*raw, links, **way); v = WRIST + np.outer(t, d) + np.outer(a, x) + np.outer(h, up)
        v = relax(v, links, np.full(len(v), .5), 5); n = normals(v, f)
        return v, n
    v, n = sewn(); more = [sewn(**way) for way in SHAPES.values()]
    t = t0; top = np.clip(n @ up, 0, 1); finger = np.clip((t - .085) / .03, 0, 1); palm = np.clip((t - .02) / .03, 0, 1)
    # poduszki na grzbiecie dloni i szwy miedzy nimi
    pads = np.clip(np.sin((t - .03) * 150), -.2, 1) * top * palm * (1 - finger); thick = (.0038 + .0016 * finger + .0016 * top * palm + .0009 * pads)[:, None]
    v, *more = [relax(p + q * thick, links, np.full(len(v), .35), 2) for p, q in ((v, n), *more)]; full, move = v, np.concatenate([p - v for p in more], 1)
    o = common.obj('dlon', v, f); common.apply(o, 'DECIMATE', ratio=target / len(f)); v, f = common.arrays(o); common.bpy.data.objects.remove(o)
    links = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)
    n = relax(normals(v, f), links, np.full(len(v), .6), 4)
    far, near = cKDTree(full).query(v, k=4); share = 1 / (far + 1e-5); share /= share.sum(1, keepdims=True)
    return np.concatenate([v, (move[near] * share[..., None]).sum(1)], 1), f, n @ up, (v - WRIST) @ d


def two_tone(v, f, back, along):
    """Biale plecy dloni, czarna strona chwytna i rzep na nadgarstku, granice rowne. -> wierzcholki, trojkaty, czy czarny"""
    from barwy import split
    t = np.concatenate([v, back[:, None], along[:, None]], 1)
    for rule in (lambda t: t[:, -2] + .15, lambda t: t[:, -1] - .012, lambda t: t[:, -1] - .034): t, f, _ = split(t, f, rule(t), 3e-4)
    m = t[f].mean(1)
    return t[:, :-2], f, (m[:, -2] < -.15) | (np.abs(m[:, -1] - .023) < .011)
