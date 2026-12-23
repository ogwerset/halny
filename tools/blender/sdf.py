"""Bryly z pol odleglosci: rury o zmiennym przekroju i elipsoidy laczone na miekko, na koncu siatka.
Uklad Blendera: przod +X, lewa strona +Y, gora +Z. Jednostki w metrach."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes

V = lambda *p: np.array(p, dtype=np.float64)
unit = lambda v: v / np.linalg.norm(v)


def smin(a, b, k):
    """Suma dwoch bryl z zaokraglonym przejsciem o szerokosci k."""
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * h * k / 6


def smax(a, b, k):
    return -smin(-a, -b, k)


def _ellipse(u, v, a, b, n):
    """Przyblizona odleglosc od (super)elipsy o polosiach a, b."""
    pu, pv = np.abs(u / a), np.abs(v / b)
    k0 = (pu ** n + pv ** n) ** (1 / n) + 1e-9
    k1 = np.sqrt((u / a ** 2) ** 2 + (v / b ** 2) ** 2) + 1e-6
    k2 = np.sqrt(pu ** 2 + pv ** 2) + 1e-9
    return k2 * (k0 - 1) / k1


def tube(a, b, rows, front=(1, 0, 0), n=2.0, cap=1.0):
    """Rura od a do b. Wiersz: t 0..1, promien przod, tyl, lewo, prawo, przesuniecie w przod, przesuniecie w lewo.
    cap: jak pelne jest zakonczenie, 1 = polkula; para liczb to osobno poczatek i koniec."""
    cap = np.broadcast_to(cap, 2)
    a, b = V(*a), V(*b)
    length = np.linalg.norm(b - a)
    d = (b - a) / length
    f = unit(np.array(front) - d * np.dot(front, d))
    s = np.cross(f, d) if d[2] < 0 else np.cross(d, f)
    rows = np.array([list(r) + [0] * (7 - len(r)) for r in rows], dtype=np.float64)
    curve = PchipInterpolator(rows[:, 0], rows[:, 1:])
    lo, hi = rows[0, 0], rows[-1, 0]

    def field(p):
        q = p - a
        t = q @ d / length
        c = curve(np.clip(t, lo, hi))
        u, v = q @ f - c[..., 4], q @ s - c[..., 5]
        ra, rb = np.where(u > 0, c[..., 0], c[..., 1]), np.where(v > 0, c[..., 2], c[..., 3])
        side = _ellipse(u, v, ra, rb, n)
        over = np.maximum(np.maximum(lo - t, t - hi), 0) * length
        full = np.where(t < lo, cap[0], cap[1])
        r = np.minimum(ra, rb) * full
        inner = np.maximum(side + r, 0)
        return np.where(over > 0, np.sqrt(inner ** 2 + (over / np.maximum(full, .05)) ** 2) - r, side)

    reach = rows[:, 1:5].max() + np.abs(rows[:, 5:]).max() + 0.03
    ends = np.array([a + d * length * lo, a + d * length * hi])
    return field, ends.min(0) - reach, ends.max(0) + reach


def ball(c, r, turn=None):
    """Elipsoida o srodku c i polosiach r. turn: macierz 3x3 obrotu."""
    c, r = V(*c), V(*r)

    def field(p):
        q = p - c
        if turn is not None:
            q = q @ turn
        k0 = np.linalg.norm(q / r, axis=-1) + 1e-9
        k1 = np.linalg.norm(q / r ** 2, axis=-1) + 1e-6
        return k0 * (k0 - 1) / k1

    m = r.max() + 0.02
    return field, c - m, c + m


def box(c, r, rim=0.01, turn=None):
    """Prostopadloscian o srodku c, polowach bokow r i zaokragleniu rim."""
    c, r = V(*c), V(*r)

    def field(p):
        q = p - c
        if turn is not None:
            q = q @ turn
        d = np.abs(q) - (r - rim)
        return np.linalg.norm(np.maximum(d, 0), axis=-1) + np.minimum(d.max(-1), 0) - rim

    m = (np.linalg.norm(r) if turn is not None else r) + 0.02
    return field, c - m, c + m


def turn(axis, degrees):
    """Macierz obrotu wokol osi x, y albo z."""
    c, s = np.cos(np.radians(degrees)), np.sin(np.radians(degrees))
    return {'x': np.array([[1, 0, 0], [0, c, -s], [0, s, c]]), 'y': np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]), 'z': np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])}[axis]


def mesh(parts, step, box=None, carve=(), warp=None):
    """parts: lista (bryla, k miekkosci). carve: bryly do odjecia. -> wierzcholki, trojkaty."""
    lo = np.min([p[0][1] for p in parts], 0) if box is None else V(*box[0])
    hi = np.max([p[0][2] for p in parts], 0) if box is None else V(*box[1])
    n = np.ceil((hi - lo) / step).astype(int) + 1
    axes = [lo[i] + np.arange(n[i]) * step for i in range(3)]
    total = np.full(n, 9.0)

    def put(shape, join):
        field, a, b = shape
        i0 = np.clip(((a - lo) / step).astype(int) - 3, 0, n - 1)
        i1 = np.clip(((b - lo) / step).astype(int) + 4, 1, n)
        cut = tuple(slice(i0[i], i1[i]) for i in range(3))
        p = np.stack(np.meshgrid(*[axes[i][cut[i]] for i in range(3)], indexing='ij'), -1)
        total[cut] = join(total[cut], field(p if warp is None else warp(p)))

    for shape, k in parts:
        put(shape, lambda t, f, k=k: smin(t, f, k))
    for shape, k in carve:
        put(shape, lambda t, f, k=k: smax(t, -f, k))
    v, f, _, _ = marching_cubes(total, 0.0, spacing=(step,) * 3)
    return v + lo, f


def mirror(verts, faces):
    return verts * V(1, -1, 1), faces[:, ::-1]


def join(*meshes):
    vs, fs, at = [], [], 0
    for v, f in meshes:
        vs.append(v); fs.append(f + at); at += len(v)
    return np.concatenate(vs), np.concatenate(fs)
