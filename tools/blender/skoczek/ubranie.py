"""Kombinezon, plastron i naszywki z materialu ulozonego w faldy.py. Kazdy wierzcholek to wiersz tabeli: miejsce na kroju, polozenie, poprawki w stawach i wagi kosci.
Ciecie (barwy.split) miesza cale wiersze, wiec faldy i wagi zostaja dokladne takze na szwach i brzegach."""
import os

import numpy as np

import krawiec
import stroj
from barwy import border, split
from czlowiek import relax
from krawiec import bump, normals
from sdf import V, unit
from twarz import tree

HERE = os.path.dirname(os.path.abspath(__file__))
BIND = .0085         # m, czarna lamowka na brzegach


class Cloth:
    """Tabela wierszy i trojkaty. cut: miejsce na kroju, to po nim idzie nozyczki; at: polozenie; moves: { staw: poprawka }; weights: { kosc: waga }"""

    def __init__(self, table, faces, names, bones):
        self.t, self.f, self.names, self.bones = table, faces, names, bones

    cut = property(lambda s: s.t[:, :3])
    at = property(lambda s: s.t[:, 3:6])
    n = property(lambda s: normals(s.at, s.f))
    mid = property(lambda s: s.cut[s.f].mean(1))
    moves = property(lambda s: {k: s.t[:, 6 + 3 * i:9 + 3 * i] for i, k in enumerate(s.names)})
    weights = property(lambda s: {k: s.t[:, 6 + 3 * len(s.names) + i] for i, k in enumerate(s.bones)})

    def copy(self, t=None, f=None):
        return Cloth((self.t if t is None else t).copy(), self.f if f is None else f, self.names, self.bones)

    def split(self, rule, snap=6e-4):
        """Tnie po rule(miejsce na kroju) = 0. -> (nowy material, strona kazdego trojkata)"""
        t, f, side = split(self.t, self.f, rule(self.cut), snap)
        return self.copy(t, f), side

    def keep(self, faces):
        used, at = np.unique(self.f[faces], return_inverse=True)
        return self.copy(self.t[used], at.reshape(-1, 3))

    def push(self, d):
        """Przesuwa polozenie, kroj zostaje."""
        out = self.copy(); out.t[:, 3:6] += d; return out

    def links(self):
        return np.unique(np.sort(np.concatenate([self.f[:, [0, 1]], self.f[:, [1, 2]], self.f[:, [2, 0]]]), 1), axis=0)

    def rim(self, thick, deep):
        """Podwiniety brzeg: material ma grubosc, a w srodku widac podszewke. -> osobny pasek"""
        e = np.concatenate([self.f[:, [0, 1]], self.f[:, [1, 2]], self.f[:, [2, 0]]]); key = np.sort(e, 1)
        _, first, count = np.unique(key, axis=0, return_index=True, return_counts=True); e = e[first[count == 1]]
        used, at = np.unique(e, return_inverse=True); at = at.reshape(-1, 2); n, k = self.n[used], len(used)
        inside = np.zeros_like(n)          # w glab materialu: od brzegu ku srodkom przyleglych trojkatow
        mids, faces = self.at[self.f].mean(1), self.f
        where = np.full(len(self.t), -1); where[used] = np.arange(k); w = where[faces]
        for i in range(3):
            ok = w[:, i] >= 0; np.add.at(inside, w[ok, i], mids[ok] - self.at[faces[ok, i]])
        links = np.sort(at, 1); inside = relax(inside, links, np.full(k, .5), 6); inside -= n * (inside * n).sum(1, keepdims=True)
        inside /= np.maximum(np.linalg.norm(inside, axis=1, keepdims=True), 1e-9)
        rows = [self.t[used].copy() for _ in range(4)]
        for r, (a, b) in zip(rows, ((0, 0), (.6, -.0008), (1, .002), (1, deep))): r[:, 3:6] += -n * thick * a + inside * b
        # podszewka trzyma sie pod materialem, takze tam, gdzie brzeg skreca
        cover = tree(self.at, self.f)
        for i, p in enumerate(rows[3][:, 3:6]):
            near, way, _, _ = cover.find_nearest(p); near, way = np.array(near), np.array(way); high = (p - near) @ way
            if high > -.004: rows[3][i, 3:6] = p - way * (high + .004)
        a, b = at[:, 1], at[:, 0]
        f = np.concatenate([np.concatenate([np.stack([a + k * i, b + k * i, b + k * (i + 1)], 1), np.stack([a + k * i, b + k * (i + 1), a + k * (i + 1)], 1)]) for i in range(3)])
        return self.copy(np.concatenate(rows), f)


def load():
    d = np.load(os.path.join(HERE, 'stroj.npz')); a = d['v'].astype(np.float64)
    names = [k for k in d.files if k[:-2] in ('kolano', 'biodro', 'bark')]; bones = [k[5:] for k in d.files if k.startswith('waga_')]
    f = stroj.tri(d['f'].astype(np.int64))
    t = np.concatenate([a, a + d['podstawa']] + [d[k] for k in names] + [d['waga_' + k][:, None] for k in bones], 1).astype(np.float64)
    c, over = Cloth(t, f, names, bones).split(stroj.lids, 3e-4)
    c = c.keep(~over)
    # schodki po cieciu znikaja, gdy brzeg wygladzi sie wzdluz samego siebie
    e = np.sort(np.concatenate([c.f[:, [0, 1]], c.f[:, [1, 2]], c.f[:, [2, 0]]]), 1); e, count = np.unique(e, axis=0, return_counts=True); e = e[count == 1]
    edge = np.zeros(len(c.t)); edge[e] = .5
    c.t = relax(c.t, e, edge, 10)
    return c


def slim(c, arm=.17, leg=.09):
    """Dzisiejszy kombinezon ma najwyzej kilka centymetrow luzu, wiec rekawy i nogawki leza blizej ciala. Przy mankiecie i przy bucie obwod zostaje."""
    from cialo import ANKLE, ELBOW, HIP, KNEE, SHOULDER, WRIST
    at = c.at.copy(); d = np.zeros_like(at); w = c.weights
    for side, s in (('_L', 1), ('_R', -1)):
        for bones, joints, k in ((('upperarm', 'forearm'), (SHOULDER, ELBOW, WRIST), arm), (('thigh', 'shin'), (HIP, KNEE, ANKLE), leg)):
            for i, bone in enumerate(bones):
                if bone + side not in w: continue
                a, b = joints[i] * V(1, s, 1), joints[i + 1] * V(1, s, 1); t = np.clip((c.cut - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
                hold = 1 - np.clip((t - .62) / .3, 0, 1) if i == 1 else np.clip(t / .3, 0, 1) if k == leg else 1
                d += ((a + np.outer(t, b - a)) - c.cut) * (k * hold * w[bone + side])[:, None]
    out = c.copy(); out.t[:, 3:6] += relax(d, c.links(), np.full(len(d), .5), 8); return out


ZIP = .005


def suit(c):
    """-> { material: Cloth }: przod, drugi kolor i czarne lamowki. Na szwach i przy zamku material jest wciagniety."""
    c, _ = c.split(lambda p: stroj.lids(p) + BIND, 3e-4); c, _ = c.split(border)
    for d in (.0035, -.0035): c, _ = c.split(lambda p, d=d: border(p) - d, 4e-4)        # zeby rowek i cien szwu mialy wszedzie te sama szerokosc
    for s in (1, -1): c, _ = c.split(lambda p, s=s: p[:, 1] - ZIP * s, 2e-4)
    p, n = c.cut, c.n; edge = stroj.lids(p) + BIND
    front = (p[:, 0] > 0) * np.clip((p[:, 2] - .9) / .01, 0, 1)
    seam = .002 * bump(border(p), .0018) + .0016 * front * bump(np.abs(p[:, 1]) - ZIP, .001) + .0012 * bump(edge, .0012)
    c = c.push(n * (np.clip(edge / .002, 0, 1) * .0008 - seam)[:, None])
    # w szwie zbiera sie cien, takze za kilka metrow od kamery
    c.dark = 1 - .4 * np.clip(seam / .002, 0, 1)
    m = c.mid; bind = stroj.lids(m) > -BIND; zipper = (np.abs(m[:, 1]) < ZIP) & (m[:, 0] > 0) & (m[:, 2] > .9)
    return c, np.where(bind | zipper, 2, (border(m) > 0).astype(int))


def bib(c):
    """Plastron: osobna, cienka koszulka na kombinezonie, z luznym dolem. -> (Cloth, uv na rog)"""
    c, inside = c.split(lambda p: krawiec.bib_edge(p)); c = c.keep(inside)
    under, n = c.at.copy(), c.n
    links = c.links(); edge = krawiec.bib_edge(c.cut)
    # wygladza tylko w glab, zeby napisy nie plywaly
    soft = relax(under, links, np.clip(edge / .02, 0, 1) * .5, 16); soft = under + n * relax(((soft - under) * n).sum(1, keepdims=True).repeat(3, 1), links, np.full(len(under), .5), 3)
    x, y, z = c.cut.T
    # material sciaga sie pod pachami i nad pasem
    crease = np.sin(z * 88 + 5 * np.abs(y) * np.sign(x + .01) + 1.7 * np.sin(y * 31)) * bump(z - 1.08, .06) * bump(np.abs(y) - .15, .06) * .0009
    crease += np.sin(y * 55 + z * 34 * np.sign(y)) * bump(z - 1.3, .08) * bump(np.abs(y) - .13, .045) * .0007
    loose = bump(z - 1.0, .03) * (.0035 + .0007 * np.sin(np.arctan2(y, x) * 5 + 1))
    # plastron nie jest dopasowany: od klatki zwisa prosto, wiec w pasie odstaje po bokach
    waist = .019 * bump(z - 1.12, .115) * np.clip((np.abs(y) - .05) / .07, 0, 1)
    out = soft + n * (waist[:, None] + (.004 + .003 * np.clip(edge / .012, 0, 1) + crease + loose)[:, None])
    # nigdzie blizej kombinezonu niz 3,5 mm
    skin = tree(under, c.f)
    for _ in range(4):
        for i, p in enumerate(out):
            at, way, _, _ = skin.find_nearest(p); low = .0035 - (p - np.array(at)) @ np.array(way)
            if 0 < low < .02 and n[i] @ np.array(way) > .4: out[i] = p + n[i] * low * .7
    c.t[:, 3:6] = out
    return c, print_at(under, c.f)


def print_at(p, f):
    """Miejsce nadruku plastronu (lewa polowa przod, prawa tyl) na kazdy rog trojkata, z polozenia na ciele."""
    q = p[f]; front = q.mean(1)[:, 0] > -.012
    depth = np.maximum(.08 - np.abs(q[..., 0] + .004), 0); turned = np.clip((np.abs(q[..., 1]) - .1) / .07, 0, 1) ** 2
    u = np.sign(q[..., 1]) * (np.abs(q[..., 1]) + depth * turned) * np.where(front, 1, -1)[:, None] / .56 + .5
    return np.stack([np.clip(u, .002, .998) * .5 + np.where(front, 0, .5)[:, None], ((q[..., 2] - .995) / .515).clip(.018, 1) * .75 + .25], -1).reshape(-1, 2)


def patch(c, slot, center, out, up, w, h):
    """Naszywka: prostokat wyciety z materialu, 1,4 mm nad nim. slot 0..3: pole w dolnym pasie tekstury plastronu. -> (Cloth, uv na rog)"""
    out, center = unit(V(*out)), V(*center); up = unit(V(*up) - out * np.dot(up, out)); right = np.cross(up, out)
    at = lambda p: ((p - center) @ right, (p - center) @ up)
    for i, half in ((0, w / 2), (1, h / 2)):
        for s in (1, -1): c, _ = c.split(lambda p, i=i, s=s, half=half: at(p)[i] * s - half, 1e-4)
    m = c.mid; a, b = at(m); n = normals(c.cut, c.f)
    lift = c.n
    c = c.push(lift * .0014)
    c = c.keep((np.abs(a) < w / 2) & (np.abs(b) < h / 2) & (np.abs((m - center) @ out) < .07) & (n[c.f].mean(1) @ out > .2))
    a, b = at(c.cut)
    return c, np.stack([(slot + (a / w + .5).clip(.02, .98)) / 4, (b / h + .5).clip(.03, .97) * .24], -1)[c.f].reshape(-1, 2)
