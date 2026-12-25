"""Kombinezon, plastron i naszywki z materialu ulozonego w faldy.py. Kazdy wierzcholek to wiersz tabeli: miejsce na kroju, polozenie, poprawki w stawach i wagi kosci.
Ciecie (barwy.split) miesza cale wiersze, wiec faldy i wagi zostaja dokladne takze na szwach i brzegach."""
import os

import numpy as np
from scipy.spatial import cKDTree

import krawiec
import stroj
from barwy import border, split
from cialo import warp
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
    names = [k for k in d.files if k[:-2] in ('kolano', 'biodro', 'bark', 'kostka', 'reka')]; bones = [k[5:] for k in d.files if k.startswith('waga_')]
    f = stroj.tri(d['f'].astype(np.int64))
    t = np.concatenate([a, warp(a) + d['podstawa']] + [d[k] for k in names] + [d['waga_' + k][:, None] for k in bones], 1).astype(np.float64)
    c, over = Cloth(t, f, names, bones).split(stroj.lids, 3e-4)
    c = c.keep(~over)
    # przed butem material sie sciska: na gladko, zeby lamowka i podszewka nie wychodzily na wierzch
    high = stroj.hem(c.cut); b = np.concatenate([c.f[:, [0, 1]], c.f[:, [1, 2]], c.f[:, [2, 0]]]); u, count = np.unique(np.sort(b, 1), axis=0, return_counts=True)
    calm = .5 * np.clip(1 - high / .05, 0, 1) * (c.cut[:, 2] < .3); calm[u[count == 1]] = 0; c.t[:, 3:] = relax(c.t[:, 3:], c.links(), calm, 24)
    # w przysiadzie material na boku biodra zawijal sie sam na siebie: tam poprawka stawu ma byc lagodna
    from szkielet import step
    z, wide = c.cut[:, 2], np.abs(c.cut[:, 1]); fold = .5 * step(z, .85, .9) * (1 - step(z, 1.02, 1.1)) * step(wide, .07, .11)
    for name in ('biodro_L', 'biodro_R'): i = 6 + 3 * names.index(name); c.t[:, i:i + 3] = relax(c.t[:, i:i + 3], c.links(), fold, 60)
    # schodki po cieciu znikaja, gdy brzeg wygladzi sie wzdluz samego siebie
    e = np.sort(np.concatenate([c.f[:, [0, 1]], c.f[:, [1, 2]], c.f[:, [2, 0]]]), 1); e, count = np.unique(e, axis=0, return_counts=True); e = e[count == 1]
    edge = np.zeros(len(c.t)); edge[e] = .5
    c.t = relax(c.t, e, edge, 10)
    return c


def slim(c, arm=.1, leg=.05):
    """Dzisiejszy kombinezon ma najwyzej kilka centymetrow luzu, wiec rekawy i nogawki leza blizej ciala. Przy mankiecie i przy bucie obwod zostaje."""
    from cialo import ANKLE, ELBOW, HIP, KNEE, SHOULDER, WRIST
    at = c.at.copy(); d = np.zeros_like(at); w = c.weights
    for side, s in (('_L', 1), ('_R', -1)):
        for bones, joints, k in ((('upperarm', 'forearm'), (SHOULDER, ELBOW, WRIST), arm), (('thigh', 'shin'), (HIP, KNEE, ANKLE), leg)):
            for i, bone in enumerate(bones):
                if bone + side not in w: continue
                a, b = joints[i] * V(1, s, 1), joints[i + 1] * V(1, s, 1); t = np.clip((c.cut - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
                hold = 1 - np.clip((t - .62) / .3, 0, 1) if i == 1 else np.clip(t / .3, 0, 1) if k == leg else 1
                d += ((a + np.outer(t, b - a)) - c.cut) * (k * hold * (w[bone + side] + (w['delt' + side] if bone == 'upperarm' and 'delt' + side in w else 0)))[:, None]
    out = c.copy(); out.t[:, 3:6] += relax(d, c.links(), np.full(len(d), .5), 8); return out


def anchor(c):
    """Bok klatki pod plastronem trzyma sie tulowia. Bez tego uniesiona reka ciagnela za soba caly bok i plastron robil sie trapezem z blona pod pacha. Luz oddaje dopiero spod rekawa."""
    from szkielet import step
    z = c.cut[:, 2]; k = step(krawiec.bib_edge(c.cut), -.055, .015) * (1 - step(z, 1.33, 1.42)) * step(z, 1.02, 1.1); out = c.copy(); col = 6 + 3 * len(c.names)
    for side in '_L', '_R':
        for bone in ('delt', 'upperarm', 'forearm'):
            i = col + c.bones.index(bone + side); w = out.t[:, i] * k; out.t[:, i] -= w; mid = step(z, 1.16, 1.32)
            out.t[:, col + c.bones.index('spine')] += w * (1 - mid); out.t[:, col + c.bones.index('chest')] += w * mid
        for name in ('bark', 'reka'): i = 6 + 3 * c.names.index(name + side); out.t[:, i:i + 3] *= (1 - k)[:, None]
    return out


ZIP, COLLAR = .005, 1.4        # zamek widac tylko pod szyja, nizej zakrywa go plastron


def suit(c):
    """-> { material: Cloth }: przod, drugi kolor i czarne lamowki. Na szwach i przy zamku material jest wciagniety."""
    c, _ = c.split(lambda p: stroj.lids(p) + BIND, 3e-4); c, _ = c.split(border)
    for d in (.0035, -.0035): c, _ = c.split(lambda p, d=d: border(p) - d, 4e-4)        # zeby rowek i cien szwu mialy wszedzie te sama szerokosc
    for s in (1, -1): c, _ = c.split(lambda p, s=s: p[:, 1] - ZIP * s, 2e-4)
    p, n = c.cut, c.n; edge = stroj.lids(p) + BIND
    front = (p[:, 0] > 0) * np.clip((p[:, 2] - COLLAR) / .01, 0, 1)
    seam = .002 * bump(border(p), .0018) + .0016 * front * bump(np.abs(p[:, 1]) - ZIP, .001) + .0012 * bump(edge, .0012)
    c = c.push(n * (np.clip(edge / .002, 0, 1) * .0008 - seam)[:, None])
    # w szwie zbiera sie cien, takze za kilka metrow od kamery
    c.dark = 1 - .4 * np.clip(seam / .002, 0, 1)
    m = c.mid; bind = stroj.lids(m) > -BIND; zipper = (np.abs(m[:, 1]) < ZIP) & (m[:, 0] > 0) & (m[:, 2] > COLLAR)
    return c, np.where(bind | zipper, 2, (border(m) > 0).astype(int))


def bib(c):
    """Plastron: osobna, cienka koszulka na kombinezonie, z luznym dolem. -> (Cloth, uv na rog)"""
    c, inside = c.split(lambda p: krawiec.bib_edge(p)); c = c.keep(inside)
    under, n = c.at.copy(), c.n
    links = c.links(); edge = krawiec.bib_edge(c.cut)
    # wygladza tylko w glab, zeby napisy nie plywaly
    soft = relax(under, links, np.clip(edge / .02, 0, 1) * .5, 16); soft = under + n * relax(((soft - under) * n).sum(1, keepdims=True).repeat(3, 1), links, np.full(len(under), .5), 3)
    x, y, z = c.cut.T
    # cienka koszulka z gumka w pasie: gumka lezy na ciele, nad nia zbiera sie nadmiar, a od pach ida skosne zalamania
    way, side = np.arctan2(y, x + .02), np.clip((np.abs(y) - .05) / .08, 0, 1); high = z - krawiec.HEM
    crease = np.sin(way * 9 + 1.3 * np.sin(z * 31) + 2 * np.sin(way * 3.1)) * bump(high - .035, .03) * .0022
    crease += np.sin(high * 118 + 1.7 * np.sin(way * 4 + .6) + 1.1 * np.sin(way * 7.3)) * bump(high - .085, .045) * (.35 + .65 * side) * .0028
    crease += np.sin((z + .62 * np.abs(y)) * 96 + 1.4 * np.sin(y * 23)) * bump(z - 1.235, .065) * side * .0024
    blouse = bump(high - .055, .035) * .0015 + .003 * bump(z - 1.13, .08) * side
    snug = np.clip(high / .02, 0, 1)
    out = soft + n * (.0028 + .0022 * np.clip((z - 1.33) / .04, 0, 1) + .0014 * np.clip(edge / .012, 0, 1) * snug + (crease + blouse) * snug * np.clip(edge / .03, 0, 1))[:, None]
    # nigdzie blizej kombinezonu niz 2,5 mm
    skin = tree(under, c.f)
    for _ in range(4):
        for i, p in enumerate(out):
            at, way, _, _ = skin.find_nearest(p); low = .0025 - (p - np.array(at)) @ np.array(way)
            if 0 < low < .02 and n[i] @ np.array(way) > .4: out[i] = p + n[i] * low * .7
    c.t[:, 3:6] = out
    return c, print_at(c.cut, c.f)


def print_at(p, f):
    """Miejsce nadruku plastronu (lewa polowa przod, prawa tyl) na kazdy rog trojkata, z miejsca na kroju."""
    q = p[f]; front = q.mean(1)[:, 0] > -.012
    depth = np.maximum(.08 - np.abs(q[..., 0] + .004), 0); turned = np.clip((np.abs(q[..., 1]) - .1) / .07, 0, 1) ** 2
    u = np.sign(q[..., 1]) * (np.abs(q[..., 1]) + depth * turned) * np.where(front, 1, -1)[:, None] / .56 + .5
    return np.stack([np.clip(u, .002, .998) * .5 + np.where(front, 0, .5)[:, None], ((q[..., 2] - .96) / .56).clip(.004, 1) * .75 + .25], -1).reshape(-1, 2)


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


def collar(c, n=72):
    """Stojka kombinezonu: rowny, miekki walek na poszarpanej krawedzi przy szyi. -> wierzcholki (ulozone), siatka, wagi, przesuniecia kluczy"""
    rim = c.rim(.0045, .006); k = len(rim.t) // 4; p = rim.at[:k]; p = p[(p[:, 2] > 1.48) & (np.abs(p[:, 1]) < .1)]; mid = V(-.022, 0, 0)
    turn = lambda q: np.arctan2(q[:, 1], q[:, 0] - mid[0])
    # kontur wygladzony do trzech pierwszych harmonicznych, rowno po obu stronach
    base = lambda a: np.stack([np.ones_like(a), np.cos(a), np.cos(2 * a), np.cos(3 * a)], 1)
    a = turn(p); fit = lambda y: np.linalg.lstsq(base(a), y, rcond=None)[0]; r, z = fit(np.hypot(p[:, 0] - mid[0], p[:, 1])), fit(p[:, 2])
    b = np.linspace(-np.pi, np.pi, n, endpoint=False); edge = np.stack([mid[0] + base(b) @ r * np.cos(b), base(b) @ r * np.sin(b), base(b) @ z], 1); cloth = tree(c.at, c.f)
    lay = []          # (w dol po materiale, na zewnatrz) w metrach: od spodu na wierzchu, przez zaokraglony brzeg, do srodka
    for down, out in ((.0200, .0010), (.0198, .0032), (.0175, .0048), (.011, .0046), (.005, .004), (-.002, .0032), (-.0065, .0024), (-.0082, .0004), (-.0072, -.0018), (-.002, -.003), (.008, -.0034)):
        row = []
        for q, t in zip(edge, b):
            way = np.array([np.cos(t) * .62, np.sin(t) * .62, -.78]); at = q + way * max(down, 0.0)
            near, face, _, _ = cloth.find_nearest(at); face = np.array(face); flat = V(np.cos(t), np.sin(t), .35); face = face if face @ flat > .3 else flat; face = unit(face * .5 + unit(flat) * .5)
            row.append((np.array(near) if down > .003 else at) - V(0, 0, 1) * min(down, 0.0) + face * out)
        lay.append(row)
    v = np.array(lay); links = np.arange(n)
    for _ in range(4): v = .5 * v + .25 * (np.roll(v, 1, 1) + np.roll(v, -1, 1))
    m = len(v); at = np.arange(m * n).reshape(m, n); nx = np.roll(at, -1, 1); f = np.concatenate([np.stack([at[:-1], nx[:-1], nx[1:]], -1).reshape(-1, 3), np.stack([at[:-1], nx[1:], at[1:]], -1).reshape(-1, 3)])
    v = v.reshape(-1, 3); near = cKDTree(c.at).query(v)[1]
    return v, f, {name: w[near] for name, w in c.weights.items()}, {name: d[near] for name, d in c.moves.items()}
