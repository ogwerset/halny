"""Glowa, kask i gogle. Widac tylko dol twarzy i szyje, wiec czubek glowy jest uproszczony."""
import numpy as np

from sdf import V, ball, box, mesh, tube, turn, unit
from cialo import flip

EYES = 1.664


def head(step=0.0035):
    half = [
        (ball((0.056, 0.04, 1.632), (0.03, 0.022, 0.022)), .025),              # policzek
        (ball((0.101, 0.0105, 1.6205), (0.0095, 0.0075, 0.0075)), .008),        # skrzydelko nosa
        (tube((0.012, 0.056, 1.605), (0.06, 0.028, 1.566), [[0, .014, .014, .014, .014], [1, .013, .013, .013, .013]], front=(0, 0, 1)), .03),  # zuchwa
        (tube((-0.03, 0.05, 1.6), (0.012, 0.012, 1.485), [[0, .012, .012, .012, .012], [1, .009, .009, .009, .009]]), .03),                      # miesien szyi
    ]
    parts = [
        (ball((-0.012, 0, 1.69), (0.098, 0.077, 0.084)), 0),
        (ball((0.03, 0, 1.635), (0.062, 0.06, 0.085)), .03),
        (ball((0.04, 0, 1.588), (0.05, 0.046, 0.034)), .03),
        (ball((0.077, 0, 1.564), (0.017, 0.02, 0.0145)), .022),
        (tube((0.084, 0, 1.672), (0.109, 0, 1.6235), [[0, .008, .012, .0085, .0085], [.6, .0085, .014, .0085, .0085], [1, .0095, .012, .01, .01]]), .012),
        (tube((0.0885, -0.021, 1.6), (0.0885, 0.021, 1.6), [[0, .003, .008, .003, .003], [.5, .0075, .01, .0045, .005], [1, .003, .008, .003, .003]]), .006),
        (tube((0.0865, -0.018, 1.589), (0.0865, 0.018, 1.589), [[0, .003, .008, .003, .003], [.5, .0078, .01, .0055, .0055], [1, .003, .008, .003, .003]]), .006),
        (tube((-0.026, 0, 1.44), (-0.004, 0, 1.6), [[0, .058, .062, .062, .062], [.5, .052, .058, .056, .056], [1, .05, .06, .056, .056]]), .035),
        (ball((0.031, 0, 1.522), (0.012, 0.011, 0.014)), .02),                  # krtan
    ]
    for part in half:
        parts += [part, flip(part)]
    slit = (tube((0.0965, -0.024, 1.5948), (0.0965, 0.024, 1.5948), [[0, .004, .008, .0008, .0008], [1, .004, .008, .0008, .0008]]), .003)
    return mesh(parts, step, carve=[slit])


SHELL = V(-0.008, 0, 1.694), V(0.136, 0.113, 0.125)


def helmet(step=0.003):
    c, r = SHELL
    # nausznik schodzi za linie szczeki, tyl konczy sie nad karkiem
    ear = (tube((-0.006, 0.076, 1.68), (0.012, 0.064, 1.572), [[0, .074, .075, .032, .035], [.5, .062, .07, .031, .034], [1, .046, .06, .026, .028]], n=2.5, cap=.55), .04)
    parts = [(ball(c, r), 0), (ball((-0.05, 0, 1.652), (0.09, 0.1, 0.08)), .05), ear, flip(ear)]
    carve = [
        (ball(c - V(0.002, 0, 0.004), r - 0.021), .004),
        (box((0.125, 0, 1.606), (0.086, 0.079, 0.1), .035, turn('y', -7)), .01),   # otwor na twarz
        (tube((-0.03, 0, 1.45), (0.0, 0, 1.64), [[0, .11, .07, .078, .078], [1, .1, .076, .085, .085]]), .012),
    ]
    return mesh(parts, step, carve=carve)


def complexion(p):
    """Kolor skory jako mnoznik rgb: usta, zarost, policzki czerwone od mrozu."""
    x, y, z = p[:, 0], np.abs(p[:, 1]), p[:, 2]
    spot = lambda c, r: np.exp(-(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2))
    out = np.ones((len(p), 3))
    beard = np.clip((1.61 - z) / .02, 0, 1) * np.clip((x + .0) / .03, 0, 1)
    out *= 1 - beard[:, None] * V(.17, .13, .1)
    out *= 1 - spot((.094, 0, 1.594), (.02, .02, .0085))[:, None] * V(.12, .3, .27)
    out *= 1 - spot((.06, .045, 1.63), (.04, .022, .02))[:, None] * V(.0, .14, .13)
    out *= 1 - .3 * np.clip((z - 1.635) / .02, 0, 1)[:, None]
    return out


def paint(p):
    """UV kasku: obwod i wysokosc, przod w u = 0,5."""
    c, r = SHELL
    return np.arctan2(p[:, 1] - c[1], p[:, 0] - c[0]) / (2 * np.pi) + .5, (p[:, 2] - 1.55) / (c[2] + r[2] + .002 - 1.55)


def cover():
    """Kask jako jedna bryla, do zacienienia karku i barkow."""
    return ball(*SHELL)


def lining(v, f):
    """Ktore trojkaty kasku to czarna wysciolka: te od strony glowy."""
    c, r = SHELL
    m = v[f].mean(1)
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    axis = np.stack([c[0] + 0 * m[:, 0], 0 * m[:, 1], np.maximum(m[:, 2], 1.62)], -1)
    return ((axis - m) * n).sum(1) > 0


def trim(v, f, wide=.008):
    """Wysciolka i gumowa krawedz kasku sa czarne. Granica idzie rowno, wide od brzegu skorupy. -> wierzcholki, trojkaty, czy czarny"""
    from scipy.spatial import cKDTree
    from barwy import split
    from czlowiek import relax
    inner = lining(v, f); at = cKDTree(v[np.unique(f[inner])])
    links = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)
    far = relax((at.query(v)[0] - wide)[:, None], links, np.full(len(v), .5), 5)
    t, f, _ = split(np.concatenate([v, far], 1), f, far[:, 0], 4e-4)
    return t[:, :3], f, t[f, 3].mean(1) < 0


def onto(solid, start, way, reach=.3):
    """Punkty na zewnatrz bryly: promienie z daleka w strone start. -> (punkty, normalne)"""
    from mathutils import Vector
    p, n = np.zeros_like(way), np.zeros_like(way)
    for i in np.ndindex(way.shape[:2]):
        d = way[i] / np.linalg.norm(way[i]); hit = solid.ray_cast(Vector(start[i] + d * reach), Vector(-d))
        p[i], n[i] = (hit[0], hit[1]) if hit[0] is not None else (start[i] + d * .1, d)
        if n[i] @ d < 0: n[i] = -n[i]
    return p, n


def chinstrap(skin):
    """Czarny pasek od nausznika pod broda, lezy na skorze. skin: BVHTree twarzy"""
    a, w = np.meshgrid(np.radians(np.linspace(-68, 68, 41)), np.linspace(-.008, .008, 4), indexing='ij')
    down = unit(V(.62, 0, -1)); ahead = np.cross(V(0, 1, 0), down)
    way = np.cos(a)[..., None] * down + np.sin(a)[..., None] * V(0, 1, 0)
    p, n = onto(skin, V(.012, 0, 1.604) + w[..., None] * -ahead, way, .14)
    return _shell(p + n * .0035, n, .003)


def _shell(points, normals, thick):
    """Zamknieta plytka z siatki punktow (n x m) o grubosci thick."""
    n, m = points.shape[:2]
    front, back = points.reshape(-1, 3), (points - normals * thick).reshape(-1, 3)
    at = np.arange(n * m).reshape(n, m)
    quads = np.stack([at[:-1, :-1], at[1:, :-1], at[1:, 1:], at[:-1, 1:]], -1).reshape(-1, 4)
    edge = np.concatenate([at[:, 0], at[-1, 1:], at[::-1, -1][1:], at[0, ::-1][1:-1]])
    ring = np.stack([np.roll(edge, -1), edge, edge + n * m, np.roll(edge, -1) + n * m], -1)
    return np.concatenate([front, back]), np.concatenate([quads, quads[:, ::-1] + n * m, ring])


def _band(phi, v, low, high, out):
    """Punkty na gietej tasmie gogli: phi w stopniach od przodu, v od -1 do 1."""
    a = np.radians(phi)
    flat = np.stack([np.cos(a) / 0.086, np.sin(a) / 0.102], -1)
    rad = 1 / np.linalg.norm(flat, axis=-1)
    bulge = out + 0.007 * (1 - v ** 2)
    n = np.stack([np.cos(a), np.sin(a), 0.25 * v], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    z = EYES + 0.004 + np.where(v > 0, v * high, v * low)
    p = np.stack([0.036 + rad * np.cos(a), rad * np.sin(a), z], -1) + n * bulge[..., None]
    return p, n


def _limits(phi):
    side = np.clip((np.abs(phi) - 38) / 32, 0, 1) ** 2
    nose = np.exp(-(phi / 11) ** 2)
    return 0.043 - 0.018 * side - 0.017 * nose, 0.044 - 0.015 * side


def labels(helmet):
    """Napis na pasku gogli z obu stron: dwie latki tuz nad paskiem. -> (wierzcholki, trojkaty), uv na rog z pola LABEL w helmetTexture"""
    vs, fs, uv = [], [], []
    for i, mid in enumerate((108, 252)):
        q, w = np.meshgrid(np.radians(mid + np.linspace(-25, 25, 17)), np.linspace(-.0165, .0165, 4), indexing='ij')
        z = EYES + 0.006 + w + 0.008 * np.sin((q - np.radians(50)) / np.radians(260) * np.pi)
        flat = np.stack([np.cos(q), np.sin(q), np.zeros_like(q)], -1)
        p, n = onto(helmet, np.stack([np.zeros_like(q) + SHELL[0][0], np.zeros_like(q), z], -1), flat)
        a = np.arange(q.size).reshape(q.shape); f = np.stack([a[:-1, :-1], a[1:, :-1], a[1:, 1:], a[:-1, 1:]], -1).reshape(-1, 4); f = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
        s, t = np.meshgrid(np.linspace(0, 1, 17), np.linspace(0, 1, 4), indexing='ij')
        at = np.stack([LABEL[0] + s * (LABEL[1] - LABEL[0]), LABEL[2] + t * (LABEL[3] - LABEL[2])], -1).reshape(-1, 2)
        vs.append((p + n * .0042).reshape(-1, 3)); fs.append(f + i * q.size); uv.append(at[f].reshape(-1, 2))
    return (np.concatenate(vs), np.concatenate(fs)), np.concatenate(uv)


LABEL = (.42, .58, .06, .16)        # uv: miejsce otworu na twarz, w teksturze kasku nikt inny go nie uzywa


def goggles(helmet):
    """-> szyba, (ramka, pasek). helmet: BVHTree kasku, pasek lezy na skorupie"""
    phi, v = np.meshgrid(np.linspace(-68, 68, 41), np.linspace(-1, 1, 11), indexing='ij')
    low, high = _limits(phi)
    lens = _shell(*_band(phi * .97, v, low - .004, high - .004, np.full_like(phi, .0095)), .004)
    rim = []
    for part in ((-1.0, -.8), (.8, 1.0)):
        q, w = np.meshgrid(np.linspace(-70, 70, 41), np.linspace(*part, 4), indexing='ij')
        lo, hi = _limits(q)
        rim.append(_shell(*_band(q, w, lo, hi, np.full_like(q, .0125)), .017))
    for part in ((-72, -66), (66, 72)):
        q, w = np.meshgrid(np.linspace(*part, 4), np.linspace(-1, 1, 9), indexing='ij')
        lo, hi = _limits(q)
        rim.append(_shell(*_band(q, w, lo, hi, np.full_like(q, .0125)), .017))
    q, w = np.meshgrid(np.radians(np.linspace(50, 310, 65)), np.linspace(-.023, .023, 5), indexing='ij')
    z = EYES + 0.006 + w + 0.008 * np.sin((q - np.radians(50)) / np.radians(260) * np.pi)
    flat = np.stack([np.cos(q), np.sin(q), np.zeros_like(q)], -1)
    p, n = onto(helmet, np.stack([np.zeros_like(q) + SHELL[0][0], np.zeros_like(q), z], -1), flat)
    p = p + n * .0035
    vs, fs, at = [], [], 0
    for a, b in rim:
        vs.append(a); fs.append(b + at); at += len(a)
    return lens, ((np.concatenate(vs), np.concatenate(fs)), _shell(p, n, .0035))
