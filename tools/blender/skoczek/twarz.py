"""Dol twarzy, komin na szyi i rekawice: czesci zdjete wprost z ciala (czlowiek.py)."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import common
from cialo import ELBOW, WRIST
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
    """Twarz od brwi w dol, szczeka i szyja. Reszta glowy siedzi w kasku i nie powstaje."""
    x, y, z = v[:, 0], np.abs(v[:, 1]), v[:, 2]
    neck = w['neck'] + w['head'] > .3
    return pick(v, f, neck & (z > gaiter_top(.5 + .5 * np.cos(np.arctan2(y, x + .02))) - .012) & (z < 1.69) & (x > -.05) & (y < .079) & ~((y > .066) & (x < .03) & (z > 1.6)))


LIPS = .108, 1.577     # x i z ust po dopasowaniu glowy


def complexion(p, seed=3):
    """Kolor skory jako mnoznik rgb: usta, zarost, czerwone od mrozu policzki i nos."""
    x, y, z = p[:, 0], np.abs(p[:, 1]), p[:, 2]
    grain = np.random.default_rng(seed).random(len(p))
    spot = lambda c, r: np.exp(-(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2))
    out = np.ones((len(p), 3)) * (.95 + .05 * grain[:, None])
    beard = np.clip((1.605 - z) / .012, 0, 1) * np.clip((x + .005) / .03, 0, 1) * np.clip((z - 1.525) / .012, 0, 1)
    beard = np.maximum(beard, .8 * spot((LIPS[0], 0, LIPS[1] + .013), (.03, .03, .007))) * (1 - .85 * spot((LIPS[0], 0, LIPS[1]), (.03, .026, .008)))
    out *= 1 - (beard * (.45 + .55 * grain))[:, None] * V(.3, .25, .19)
    out *= 1 - spot((LIPS[0], 0, LIPS[1]), (.03, .0235, .0072))[:, None] ** .7 * V(.13, .38, .34)
    out *= 1 - spot((LIPS[0] - .02, .04, LIPS[1] + .035), (.035, .022, .022))[:, None] * V(.0, .17, .15)
    out *= 1 - spot((LIPS[0] + .012, 0, LIPS[1] + .032), (.02, .014, .014))[:, None] * V(.0, .15, .13)
    return out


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


def glove(v, f, w, relax, target):
    """Lewa rekawica: dlon ze skanu, palce troche blizej siebie, material 2,5 mm. -> wierzcholki, trojkaty, pole barwy (dodatnie = wierzch)"""
    v, f, _ = hand(v, f, w)
    d = unit(WRIST - ELBOW); x = unit(V(1, 0, 0) - d * d[0]); up = np.cross(-d, x)
    t, a = (v - WRIST) @ d, (v - WRIST) @ x
    mid = np.median(a[t > .1])
    v = v - np.outer((a - mid) * .22 * np.clip((t - .06) / .08, 0, 1), x)
    links = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)
    v = relax(v, links, np.full(len(v), .5), 5)
    v = v + normals(v, f) * (.0028 + .001 * np.clip(-(t - .02) / .02, 0, 1))[:, None]
    o = common.obj('dlon', v, f); common.apply(o, 'DECIMATE', ratio=target / len(f)); v, f = common.arrays(o); common.bpy.data.objects.remove(o)
    links = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)
    n = relax(normals(v, f), links, np.full(len(v), .6), 4)
    return v, f, n @ up, (v - WRIST) @ d


def two_tone(v, f, back, along):
    """Biale plecy dloni, czarna strona chwytna i rzep na nadgarstku, granice rowne. -> wierzcholki, trojkaty, czy czarny"""
    from barwy import split
    t = np.concatenate([v, back[:, None], along[:, None]], 1)
    for rule in (lambda t: t[:, 3] + .15, lambda t: t[:, 4] - .012, lambda t: t[:, 4] - .034): t, f, _ = split(t, f, rule(t), 3e-4)
    m = t[f].mean(1)
    return t[:, :3], f, (m[:, 3] < -.15) | (np.abs(m[:, 4] - .023) < .011)
