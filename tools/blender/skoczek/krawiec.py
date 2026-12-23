"""Kroj kombinezonu: faldy tylko tam, gdzie pianka sie zgina, szwy na granicy kolorow, zamek i golf."""
import numpy as np

from barwy import border, split
from cialo import ANKLE, ELBOW, HIP, KNEE, SHOULDER, WRIST
from sdf import V, unit


def normals(v, f):
    n = np.zeros_like(v)
    face = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for i in range(3):
        np.add.at(n, f[:, i], face)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


bump = lambda x, width: np.exp(-(x / width) ** 2)


def folds(v, n):
    """Wysokosc fald w metrach: pod kolanem, w zgieciu lokcia, w pachwinie, pod posladkiem i pod pacha."""
    p = v * V(1, 0, 1) + np.abs(v[:, 1:2]) * V(0, 1, 0)
    side = np.where(v[:, 1] > 0, 1, -1)
    x, y, z = p.T
    ny = n[:, 1] * side
    # lekko krzywe i niesymetryczne, zeby nie wygladaly jak zeberka
    wander = .005 * np.sin(p[:, 1] * 70 + side * 1.3) + .004 * np.sin(p[:, 0] * 90 + p[:, 2] * 22 + side)
    wave = lambda d, length, count: np.cos(2 * np.pi * (d + wander) / length) * bump(d, length * count / 2)
    out = np.zeros(len(v))
    # nogi: z tylu wyraznie, z przodu prawie nic
    leg = (z < .85) & (y < .25)
    k = z - KNEE[2] + .02 * np.clip(y - .108, -.05, .05) / .05 * side
    out += leg * wave(k, .05, 2.2) * (.0042 * np.clip(-n[:, 0], 0, 1) + .0007)
    out += leg * wave(z - ANKLE[2] - .13, .06, 1.6) * .0014 * np.clip(n[:, 0] + .3, 0, 1)
    # rece: zgiecie lokcia od przodu
    axis = unit(WRIST - SHOULDER)
    t = (p - SHOULDER) @ axis - np.linalg.norm(ELBOW - SHOULDER)
    arm = (y > .24) & (z > .95)
    out += arm * wave(t + .012 * ny, .042, 2.4) * (.0038 * np.clip(n[:, 0], 0, 1) + .0006)
    # pachwina: dwie linie od kroku do biodra, tylko z przodu
    d = (y - .02) * -.62 + (z - .85) * .78
    out += (z > .78) * (z < 1.08) * wave(d, .05, 1.8) * .003 * np.clip(n[:, 0], 0, 1) * bump(y - .08, .07)
    # pod posladkiem i pod pacha
    out += (y < .2) * wave(z - .815 - .1 * (y - .09), .05, 1.4) * .0032 * np.clip(-n[:, 0], 0, 1) * bump(y - .09, .06)
    out += (y < .26) * wave((z - 1.33) * .8 + (y - .16) * .6, .034, 1.8) * .0018 * bump(z - 1.33, .07) * bump(y - .165, .05)
    return out


ZIP = .0055


def pleat(v, f):
    """Faldy na gestej siatce, przed uproszczeniem."""
    n = normals(v, f)
    return v + n * folds(v, n)[:, None]


def sew(v, f):
    """-> wierzcholki, trojkaty, numer koloru. Granice kolorow i zamek dostaja rowek szwu."""
    v, f, _ = split(v, f, border(v))
    for s in (1, -1):
        v, f, _ = split(v, f, v[:, 1] - ZIP * s, 2e-4)
    mid = v[f].mean(1)
    zipper = (np.abs(mid[:, 1]) < ZIP) & (mid[:, 0] > 0) & (mid[:, 2] > .93)
    front = (v[:, 0] > 0) * np.clip((v[:, 2] - .93) / .01, 0, 1)
    n = normals(v, f)
    v = v - n * (.0017 * bump(border(v), .0016) + .0014 * front * bump(np.abs(v[:, 1]) - ZIP, .0008))[:, None]
    return v, f, (border(mid) > 0) | zipper


def collar(v, f, top=1.572):
    """Czarny golf na szyi: dol siatki glowy, lekko odstajacy. -> wierzcholki, trojkaty, czy to golf"""
    edge = lambda p: top + .10 * np.clip(-p[:, 0] - .0, -.05, .06) - p[:, 2]
    v, f, _ = split(v, f, edge(v))
    n = normals(v, f)
    ring = .5 + .5 * np.sin(v[:, 2] * 420 + 2 * np.sin(v[:, 1] * 38) + v[:, 0] * 30)
    v = v + n * ((.006 + .0022 * ring) * np.clip(edge(v) / .006, 0, 1))[:, None]
    return v, f, edge(v[f].mean(1)) > 0


def bib_edge(p):
    """Dodatnie pod plastronem, w metrach od jego brzegu."""
    x, y, z = p[:, 0], np.abs(p[:, 1]), p[:, 2]
    arm = np.interp(z, [.9, 1.2, 1.31, 1.4, 1.5], [.26, .24, .188, .167, .16]) - y
    neck = (np.hypot(y / .086, (z - 1.535 + .018 * np.clip(x / .05 + .5, 0, 1)) / .062) - 1) * .062
    return np.minimum(np.minimum(z - 1.0, arm), neck)


def bib(v, f):
    """Plastron: wycinek kombinezonu odsuniety na zewnatrz, cienki material z kilkoma faldami.
    -> wierzcholki, trojkaty, uv na rog trojkata (lewa polowa przod, prawa tyl)"""
    v, f, inside = split(v, f, bib_edge(v))
    f = f[inside]
    used, at = np.unique(f, return_inverse=True)
    v, f = v[used], at.reshape(-1, 3)
    n = normals(v, f)
    x, y, z = v.T
    crease = np.sin(z * 95 + 5 * np.abs(y) * np.sign(x + .01) + 1.7 * np.sin(y * 31)) * bump(z - 1.07, .06) * bump(np.abs(y) - .15, .06) * .0022
    crease = crease + np.sin(y * 60 + z * 25) * bump(z - 1.3, .09) * bump(np.abs(y) - .12, .045) * .0014
    v = v + n * (.0012 + .004 * np.clip(bib_edge(v) / .005, 0, 1) + crease)[:, None]
    front = n[f].mean(1)[:, 0] > 0
    p = v[f]
    # dlugosc po obwodzie: po plaskim przodzie y, na boku dochodzi droga w glab
    depth = np.maximum(.08 - np.abs(p[..., 0] + .004), 0)
    turned = np.clip((np.abs(p[..., 1]) - .1) / .07, 0, 1) ** 2
    u = np.sign(p[..., 1]) * (np.abs(p[..., 1]) + depth * turned) * np.where(front, 1, -1)[:, None] / .56 + .5
    uv = np.stack([np.clip(u, .002, .998) * .5 + np.where(front, 0, .5)[:, None], ((p[..., 2] - .995) / .515).clip(0, 1) * .75 + .25], -1)
    return v, f, uv.reshape(-1, 2)


def patch(v, f, slot, center, out, up, w, h):
    """Naszywka: prostokat wyciety z materialu, 1 mm nad nim. slot 0..3 to pole w dolnym pasie tekstury plastronu."""
    out, center = unit(V(*out)), V(*center)
    up = unit(V(*up) - out * np.dot(up, out))
    right = np.cross(up, out)
    at = lambda p: ((p - center) @ right, (p - center) @ up)
    for i, half in ((0, w / 2), (1, h / 2)):
        for s in (1, -1):
            v, f, _ = split(v, f, at(v)[i] * s - half, 1e-4)
    n = normals(v, f)
    m = v[f].mean(1)
    a, b = at(m)
    f = f[(np.abs(a) < w / 2) & (np.abs(b) < h / 2) & (np.abs((m - center) @ out) < .07) & (n[f].mean(1) @ out > .2)]
    used, idx = np.unique(f, return_inverse=True)
    v, f = v[used] + n[used] * .0016, idx.reshape(-1, 3)
    a, b = at(v)
    return v, f, np.stack([(slot + (a / w + .5).clip(.02, .98)) / 4, (b / h + .5).clip(.03, .97) * .24], -1)[f].reshape(-1, 2)


def wrap(v, f, scale=.12):
    """UV dla faktury materialu: rzut na te os, na ktora patrzy trojkat. Na rog trojkata, w jednostkach plytki."""
    p = v[f]
    n = np.abs(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]))
    axis = np.argmax(n * V(1, 1, .6), 1)
    pick = np.array([(1, 2), (0, 2), (0, 1)])[axis]
    return np.stack([np.take_along_axis(p, pick[:, None, i:i + 1].repeat(3, 1), 2)[..., 0] for i in (0, 1)], -1).reshape(-1, 2) / scale
