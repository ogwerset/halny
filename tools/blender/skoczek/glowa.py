"""Kask, gogle, pasek i zapiecie pod broda. Twarz jest w twarz.py."""
import numpy as np

from sdf import V, ball, box, mesh, tube, turn, unit
from cialo import flip

EYES = 1.664
SHELL = V(-0.008, 0, 1.692), V(0.132, 0.113, 0.108)      # prawdziwy kask: 3-4 cm nad czubkiem glowy, na szerokosc prawie tyle, co od czubka do brody


def helmet(step=0.003):
    c, r = SHELL
    # nausznik schodzi za linie szczeki, tyl konczy sie nad karkiem
    ear = (tube((-0.006, 0.076, 1.68), (0.012, 0.064, 1.572), [[0, .074, .075, .032, .035], [.5, .062, .07, .031, .034], [1, .046, .06, .026, .028]], n=2.5, cap=.55), .04)
    ear = ((ear[0][0], ear[0][1] - .07, ear[0][2] + .07), ear[1])        # laczy sie miekko z daleka: za ciasne pudelko zostawialo na czubku szew
    parts = [(ball(c, r), 0), (ball((-0.05, 0, 1.652), (0.09, 0.1, 0.08)), .05), ear, flip(ear)]
    carve = [
        (ball(c - V(0.002, 0, 0.004), r - 0.021), .004),
        (box((0.125, 0, 1.606), (0.086, 0.079, 0.1), .035, turn('y', -7)), .01),   # otwor na twarz
        (tube((-0.03, 0, 1.45), (0.0, 0, 1.64), [[0, .11, .07, .078, .078], [1, .1, .076, .085, .085]]), .012),
    ]
    return mesh(parts, step, carve=carve)


def paint(p):
    """UV kasku: obwod i wysokosc, przod w u = 0,5."""
    c, r = SHELL
    return np.arctan2(p[:, 1] - c[1], p[:, 0] - c[0]) / (2 * np.pi) + .5, (p[:, 2] - 1.55) / (c[2] + r[2] + .002 - 1.55)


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
    a, w = np.meshgrid(np.radians(np.linspace(-76, 76, 45)), np.linspace(-.011, .011, 5), indexing='ij')
    down = unit(V(.62, 0, -1)); ahead = np.cross(V(0, 1, 0), down)
    way = np.cos(a)[..., None] * down + np.sin(a)[..., None] * V(0, 1, 0)
    p, n = onto(skin, V(.012, 0, 1.604) + w[..., None] * -ahead, way, .14)
    for _ in range(12):      # pasek jest napiety, wiec nie wchodzi w kazde zaglebienie skory
        q = p.copy(); q[1:-1] = .5 * p[1:-1] + .25 * (p[:-2] + p[2:]); n[1:-1] = .5 * n[1:-1] + .25 * (n[:-2] + n[2:]); p = q
    n = n / np.linalg.norm(n, axis=-1, keepdims=True); p = p + n * .0015
    return _shell(p + n * (.0045 - .0022 * (w / .011) ** 2)[..., None], n, .0045)      # miekka podkladka: posrodku grubsza


def _shell(points, normals, thick):
    """Zamknieta plytka z siatki punktow (n x m) o grubosci thick."""
    n, m = points.shape[:2]
    front, back = points.reshape(-1, 3), (points - normals * thick).reshape(-1, 3)
    at = np.arange(n * m).reshape(n, m)
    quads = np.stack([at[:-1, :-1], at[1:, :-1], at[1:, 1:], at[:-1, 1:]], -1).reshape(-1, 4)
    edge = np.concatenate([at[:, 0], at[-1, 1:], at[::-1, -1][1:], at[0, ::-1][1:-1]])
    ring = np.stack([np.roll(edge, -1), edge, edge + n * m, np.roll(edge, -1) + n * m], -1)
    return np.concatenate([front, back]), np.concatenate([quads, quads[:, ::-1] + n * m, ring])


def _band(phi, v, low, high, out, arch=.007):
    """Punkty na gietej tasmie gogli: phi w stopniach od przodu, v od -1 do 1. arch: o ile szyba wybrzusza sie w pionie."""
    a = np.radians(phi)
    flat = np.stack([np.cos(a) / 0.084, np.sin(a) / 0.1], -1)
    rad = 1 / np.linalg.norm(flat, axis=-1)
    bulge = out + arch * (1 - v ** 2)
    n = np.stack([np.cos(a), np.sin(a), 0.25 * v], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    z = EYES + 0.004 + np.where(v > 0, v * high, v * low)
    p = np.stack([0.036 + rad * np.cos(a), rad * np.sin(a), z], -1) + n * bulge[..., None]
    return p, n


def _limits(phi, low=(.0455, .018, .021, 11), high=(.046, .015)):
    """Dolny i gorny brzeg. low: wysokosc, ile traci z boku, wyciecie na nos i jego szerokosc, high: wysokosc, ile traci z boku."""
    side = np.clip((np.abs(phi) - 38) / 32, 0, 1) ** 2
    nose = np.exp(-(phi / low[3]) ** 2)
    return low[0] - low[1] * side - low[2] * nose, high[0] - high[1] * side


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


# uv: miejsce otworu na twarz, w teksturze kasku nikt inny go nie uzywa. Napis na pasku, pasek w poprzek, ramka, akcent (klamry) i czern (gabka przy twarzy); rysuje je gogle.js
LABEL, STRAP, FRAME, ACCENT, FOAM = (.42, .58, .06, .16), (.43, .57, .22), (.50, .31), (.445, .31), (.555, .31)          # ramka lezy miedzy klamra a gabka: na zlaczu z gabka barwy sie mieszaja, a czerwona klamra dawala tam kreske
# Ksztalty gogli: te same punkty i trojkaty, tylko inaczej ulozone, wiec w pliku leza jako klucze ksztaltu, a gra wybiera jeden (gogle.js, pole shape).
# round: rogi (4,2: prostokat zaokraglony), lens: jak daleko siega szyba [stopnie, ulamek wysokosci], lift: ile m stoi nad twarza, thick: grubosc, arch: wybrzuszenie w pionie,
# ring: ramka od srodka na zewnatrz [stopnie, o ile dalej, wysokosc, o ile dalej], rows: jej przekroj [ulamek szerokosci, wysokosc], dwa ostatnie to gabka, arm: pol wysokosci ramienia przy szybie i przy pasku
CLASSIC = dict(round=4.2, lens=(66.5, .85), lift=.0085, thick=.004, arch=.007, low=(.0455, .018, .021, 11), high=(.046, .015), ring=(63.5, 8.5, .80, .27),
               rows=[(0, .0055), (.05, .0135), (.35, .0165), (.75, .0155), (.97, .0115), (1.0, .003), (1.0, -.002), (.97, -.02)], arm=(.036, .0265))
SHAPES = {
    # bez ramki: wielka kulista szyba wystaje przed cienka oprawe
    'sfera': dict(round=3.3, lens=(71, .985), lift=.0135, thick=.0034, arch=.0125, low=(.047, .020, .0215, 13), high=(.0475, .017), ring=(66, 7, .92, .115),
                  rows=[(0, .0075), (.35, .0092), (.7, .0092), (.92, .008), (1.0, .0052), (1.0, 0), (.95, -.004), (.88, -.02)], arm=(.026, .0238)),
    # cylinder: szyba zgieta tylko w poziomie, prawie prostokatna, w cienkiej, ostrej ramce
    'cylinder': dict(round=6.2, lens=(69.5, .925), lift=.0105, thick=.003, arch=.0012, low=(.0465, .012, .0225, 12), high=(.0475, .008), ring=(68, 5.5, .90, .13),
                     rows=[(0, .0062), (.08, .0112), (.4, .0118), (.85, .0108), (1.0, .0075), (1.0, 0), (.96, -.004), (.9, -.02)], arm=(.031, .0245)),
    # sportowe: mniejsza szyba gleboko w ramce ze scietym brzegiem, nizsze i szersze
    'sport': dict(round=2.9, lens=(64.5, .80), lift=.0072, thick=.004, arch=.006, low=(.0425, .019, .018, 14), high=(.041, .014), ring=(61.5, 12, .755, .33),
                  rows=[(0, .0045), (.07, .0142), (.24, .0152), (.62, .0105), (.96, .0088), (1.0, .002), (.97, -.003), (.92, -.02)], arm=(.0325, .0248)),
}


def _plate(helmet, q0, q1, half, off, thick, n=9):
    """Plytka na pasku albo na skorupie, miedzy katami q0 i q1 (stopnie od przodu). half: pol wysokosci na poczatku i na koncu, off: ile nad skorupa."""
    q, w = np.meshgrid(np.radians(np.linspace(q0, q1, n)), np.linspace(-1, 1, 5), indexing='ij')
    w = w * np.linspace(*half, n)[:, None]; z = EYES + 0.006 + w + 0.008 * np.sin((np.clip(q, np.radians(50), np.radians(310)) - np.radians(50)) / np.radians(260) * np.pi)
    p, k = onto(helmet, np.stack([np.zeros_like(q) + SHELL[0][0], np.zeros_like(q), z], -1), np.stack([np.cos(q), np.sin(q), np.zeros_like(q)], -1))
    return _shell(p + k * np.asarray(off)[..., None], k, thick)


def goggles(helmet, c=CLASSIC):
    """-> szyba i jej uv, ramka i pasek jako jedna siatka, uv na wierzcholek (pola LABEL..FOAM w teksturze kasku). helmet: BVHTree kasku, pasek lezy na skorupie, c: ksztalt"""
    ROUND, (wide, tall), limits = c['round'], c['lens'], lambda phi: _limits(phi, c['low'], c['high'])
    v, k = np.meshgrid(np.linspace(-tall, tall, 13), np.linspace(-1, 1, 33), indexing='ij')
    phi = k * wide * (1 - np.abs(v / (tall * .87 / .85)) ** ROUND) ** (1 / ROUND); low, high = limits(phi)
    lens = _shell(*_band(phi, v, low, high, np.full_like(phi, c['lift']), c['arch']), c['thick']); lens = lens[0], lens[1][:, ::-1]
    print_ = np.tile(np.stack([k, v / tall], -1).reshape(-1, 2) * .5 + .5, (2, 1))
    parts = []
    # ramka: jeden pierscien o zaokraglonym przekroju, od szyby na zewnatrz, dalej w tyl do gabki przy twarzy
    t = np.linspace(0, 2 * np.pi, 80, endpoint=False); edge = lambda x: np.sign(x) * np.abs(x) ** (2 / ROUND)
    rows, (a0, a1, b0, b1), ring = c['rows'], c['ring'], []
    for out, lift in rows:
        a, b = edge(np.cos(t)) * (a0 + a1 * out), edge(np.sin(t)) * (b0 + b1 * out); lo, hi = limits(a); ring.append(_band(a, b, lo, hi, np.full_like(a, lift), c['arch'])[0])
    n = len(t); at = np.arange(len(rows) * n).reshape(len(rows), n); nx = np.roll(at, -1, 1)
    parts.append((np.concatenate(ring), np.stack([at[:-1], at[1:], nx[1:], nx[:-1]], -1).reshape(-1, 4), np.repeat([FRAME] * 6 + [FOAM] * 2, n, 0)))
    # ramiona: ramka siega bokiem na skorupe i tam trzyma pasek
    for a, b, h in ((49, 67, c['arm']), (311, 293, c['arm'])):
        g = _plate(helmet, a, b, h, np.linspace(.0085, .0062, 9)[:, None] - .0025 * np.linspace(-1, 1, 5) ** 4, .006)
        parts.append((g[0], g[1] if b > a else g[1][:, ::-1], np.repeat([FRAME], len(g[0]), 0)))
    q, w = np.meshgrid(np.radians(np.linspace(58, 302, 61)), np.linspace(-.023, .023, 5), indexing='ij')
    z = EYES + 0.006 + w + 0.008 * np.sin((q - np.radians(50)) / np.radians(260) * np.pi)
    p, n = onto(helmet, np.stack([np.zeros_like(q) + SHELL[0][0], np.zeros_like(q), z], -1), np.stack([np.cos(q), np.sin(q), np.zeros_like(q)], -1))
    g = _shell(p + n * .0035, n, .0035); across = np.tile((w / .046 + .5).reshape(-1), 2)
    parts.append((*g, np.stack([STRAP[0] + across * (STRAP[1] - STRAP[0]), np.full_like(across, STRAP[2])], 1)))
    for a, b, at_ in ((146, 151, ACCENT), (209, 214, ACCENT), (176.5, 183.5, FOAM)):         # przesuwki regulacji i zapinka z tylu
        g = _plate(helmet, a, b, (.0255, .0255), np.full((4, 5), .0058), .004, 4); parts.append((*g, np.repeat([at_], len(g[0]), 0)))
    vs, fs, uv, at = [], [], [], 0
    for a, b, c in parts: vs.append(a); fs.append(b + at); uv.append(c); at += len(a)
    return lens, print_, (np.concatenate(vs), np.concatenate(fs)), np.concatenate(uv)


def buckle(skin):
    """Klamra paska pod broda: mala plytka z lewej strony szczeki. skin: BVHTree twarzy"""
    a, w = np.meshgrid(np.radians(np.linspace(46, 57, 5)), np.linspace(-.0125, .0125, 5), indexing='ij'); down = unit(V(.62, 0, -1)); ahead = np.cross(V(0, 1, 0), down)
    p, n = onto(skin, V(.012, 0, 1.604) + w[..., None] * -ahead, np.cos(a)[..., None] * down + np.sin(a)[..., None] * V(0, 1, 0), .14)
    n = unit(n.mean((0, 1))) + 0 * n; return _shell(p + n * (.009 - .002 * (w / .0125) ** 4)[..., None], n, .006)
