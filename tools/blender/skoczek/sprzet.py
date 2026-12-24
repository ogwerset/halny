"""Buty, narty i wiazania. Lewa strona; prawa to odbicie."""
import numpy as np

from sdf import box, mesh, tube
from cialo import ANKLE

LIFT = 0.047          # podeszwa buta nad slizgiem narty
# Wymiary z przepisow FIS 2026/27 (docs/ZRODLA.md): 1,77 m i 58,5 kg daje narte 2,40 m, przed czubkiem buta moze byc najwyzej 57% dlugosci.
SKI = {'tail': -0.817, 'tip': 1.583, 'side': 0.12}
BONES = np.array([-0.817, -0.55, -0.31, -0.09, 0.19, 0.5, 0.85, 1.21, 1.583])   # granice osmiu kosci narty


def boot(step=0.0042):
    y = ANKLE[1]
    foot = tube((-0.07, y, 0.045), (0.186, y, 0.034), [
        # t, gora, dol, bok zewn., bok wewn.
        [0, .05, .045, .034, .034], [.2, .07, .045, .036, .036], [.42, .062, .042, .039, .038], [.62, .045, .038, .044, .041], [.8, .029, .032, .040, .038], [.95, .017, .028, .031, .030]], front=(0, 0, 1), n=2.5, cap=.8)
    shaft = tube((-0.018, y, 0.06), (-0.012, y, 0.215), [[0, .05, .054, .042, .042], [.35, .046, .046, .042, .042], [1, .036, .04, .036, .036]], n=2.3, cap=.2)
    heel = box((-0.056, y, 0.02), (0.03, 0.035, 0.022), .009)
    sole = box((0.03, y, 0.0085), (0.115, 0.043, 0.0085), .006)
    tip = box((0.165, y, 0.0085), (0.048, 0.034, 0.0085), .006)     # czubek podeszwy: na niego zachodza ramiona wiazania
    strap = tube((-0.035, y, 0.112), (0.02, y, 0.088), [[0, .07, .06, .0475, .0475], [1, .07, .06, .0475, .0475]], front=(0.4, 0, 0.9), n=2.4, cap=.1)
    v, f = mesh([(foot, 0), (shaft, .035), (heel, .012), (sole, .004), (tip, .006)], step, box=((-.13, y - .07, -.01), (.26, y + .07, .31)),
                carve=[(box((0.05, y, -0.05), (0.3, 0.2, 0.0505), .0005), 0)])
    return v, f


# Ciecia na dwa kolory: lista linii ciecia i regula dla srodka trojkata.
_instep = lambda p: p[:, 0] - (p[:, 2] - .07) * .55
SOLE = ([lambda p: p[:, 2] - .019] + [lambda p, c=c: _instep(p) - c for c in (.04, .062, .1, .118)],
        lambda p: (p[:, 2] < .019) | (p[:, 2] > .03) & ((np.abs(_instep(p) - .051) < .011) | (np.abs(_instep(p) - .109) < .009)))


def _sheet(rows):
    """Otwarta powierzchnia z rzedow punktow wzdluz narty: (przekroje x punkty x 3)."""
    k, n = rows.shape[:2]
    at = np.arange(k * n).reshape(k, n)
    return rows.reshape(-1, 3), np.stack([at[:-1, :-1], at[:-1, 1:], at[1:, 1:], at[1:, :-1]], -1).reshape(-1, 4)


def _curve(x, pairs):
    from scipy.interpolate import PchipInterpolator
    p = np.array(pairs)
    return PchipInterpolator(p[:, 0], p[:, 1])(x)


THICK = [[0, .009], [.2, .015], [.4, .028], [.5, .027], [.75, .015], [.92, .009], [1, .007]]      # tyl najwyzej 10 mm


def ski(count=56):
    """Deska: 101 mm pod butem, do 112 mm przy dziobie i tyle, plaski wierzch z ostra krawedzia, dziob ze scietymi rogami, lagodnie podniesiony. -> { czesc: (wierzcholki, sciany, uv) }, y = 0 to os."""
    length = SKI['tip'] - SKI['tail']
    d = np.concatenate([np.linspace(0, .012, 4)[:-1], np.linspace(.012, length - .06, count), np.linspace(length - .05, length, 8)])
    s = d / length
    half = _curve(s, [[0, .054], [.0625, .054], [.43, .0505], [.875, .056], [1, .056]])
    corner = np.clip((d - (length - .05)) / .05, 0, 1)
    half = half - .031 * corner ** 1.5                              # rogi dzioba sciete o 3 cm
    half = np.minimum(half, half * .9 + d * .9)                     # tyl prosto sciety
    rise = np.clip((d - (length - .42)) / .42, 0, 1)
    base = .056 * rise ** 2.1 + .003 * np.clip((.06 - d) / .06, 0, 1) ** 2
    thick = _curve(s, THICK)
    x = SKI['tail'] + d
    up = np.stack([-np.gradient(base, x), np.zeros_like(x), np.ones_like(x)], -1); up /= np.linalg.norm(up, axis=-1, keepdims=True)
    mid = np.stack([x, np.zeros_like(x), base], -1)
    at = lambda side, h: mid + np.stack([np.zeros_like(x), half * side, np.zeros_like(x)], -1) + up * h[:, None]
    zero = np.zeros_like(thick)
    groove = .003 * np.clip((length - .5 - d) / .04, 0, 1) * np.clip((d - .02) / .04, 0, 1)
    bottom = [(-1, zero)] + [q for c in (-.4, .4) for q in ((c - .13, zero), (c - .11, groove), (c + .11, groove), (c + .13, zero))] + [(1, zero)]
    strips = {
        'top': [(1, thick * .94), (.965, thick), (.5, thick), (0, thick), (-.5, thick), (-.965, thick), (-1, thick * .94)],
        'left': [(1, zero), (1, thick * .94)], 'right': [(-1, thick * .94), (-1, zero)], 'base': bottom,
    }
    out = {}
    for name, rows in strips.items():
        v, f = _sheet(np.stack([at(c, h) for c, h in rows], 1))
        across = np.array([c for c, _ in rows]) * .5 + .5
        uv = np.stack([np.repeat(s, len(rows)), np.tile(across if name != 'base' else 1 - across, len(s))], -1)
        out[name] = v, f, uv
    return out


PIVOT = np.array([.165, .012])     # x, z: czubek podeszwy, wokol ktorego but obraca sie w wiazaniu
REACH = .262                       # m od PIVOT do zaczepu na piecie
MOST = 22                          # stopni: tyle pozwala piecie trzpien


def _plate(outline, low, high, inset=.0016):
    """Plaska czesc z obrysu (x, y) widzianego z gory: low i high to wysokosci albo funkcje polozenia. Gorna krawedz lekko sfazowana. -> (wierzcholki, sciany)"""
    from mathutils.geometry import tessellate_polygon
    from mathutils import Vector
    p = np.array(outline, float); n = len(p); near, far = np.roll(p, 1, 0), np.roll(p, -1, 0)
    way = far - near; out = np.stack([way[:, 1], -way[:, 0]], -1); out /= np.linalg.norm(out, axis=1, keepdims=True); q = p - out * inset
    val = lambda f, a: np.array([f(*t) for t in a]) if callable(f) else np.full(len(a), f)
    lo, hi = val(low, p), val(high, p)
    v = np.concatenate([np.c_[p, lo], np.c_[p, hi - inset], np.c_[q, val(high, q)]]); at = np.arange(n); nx = np.roll(at, -1)
    sides = [np.stack([at + n * k, nx + n * k, nx + n * (k + 1), at + n * k, nx + n * (k + 1), at + n * (k + 1)], -1).reshape(-1, 3) for k in (0, 1)]
    cap = np.array(tessellate_polygon([[Vector((a, b, 0)) for a, b in q]])); a, b, c = q[cap[:, 0]], q[cap[:, 1]], q[cap[:, 2]]
    back = (b - a)[:, 0] * (c - a)[:, 1] - (b - a)[:, 1] * (c - a)[:, 0] < 0; cap[back] = cap[back][:, ::-1]
    return v, np.concatenate(sides + [cap + 2 * n])


def _join(parts):
    v, f, at = [], [], 0
    for a, b in parts: v.append(a); f.append(b + at); at += len(a)
    return np.concatenate(v), np.concatenate(f)


def deck(x):
    """Wysokosc wierzchu narty nad slizgiem przy wiazaniu."""
    s = (np.asarray(x, float) - SKI['tail']) / (SKI['tip'] - SKI['tail']); return _curve(s, THICK)


def front():
    """Przod wiazania jak na rysunku FIS: niska podkowa z zaokraglonym nosem, ramiona obejmuja czubek buta. Nigdzie nie wystaje poza narte (2.3)."""
    half = [(.272, .013), (.267, .021), (.256, .029), (.240, .035), (.222, .040), (.204, .0435), (.186, .045), (.166, .0455), (.158, .043)]
    inside = [(.158, .0385), (.186, .0375), (.208, .035), (.2175, .030)]
    ring = half + inside; ring = [(x, -y) for x, y in ring] + [(x, y) for x, y in reversed(ring)]
    nose = lambda x, y: LIFT + .013 - .028 * np.clip((x - .218) / .054, 0, 1) ** 1.8 - .003 * np.clip((.18 - x) / .022, 0, 1)
    lip = lambda s: _plate([(.166, s * .0385), (.166, s * .031), (.205, s * .029), (.205, s * .0375)][::-s], LIFT + .0085, LIFT + .013, .0008)
    return _join([_plate(ring, lambda x, y: float(deck(x)) - .001, nose), lip(1), lip(-1)])


def wedge():
    """Klin pod butem i stopka trzpienia za pieta."""
    y = .036
    plate = _plate([(-.07, -y), (.146, -y), (.146, y), (-.07, y)], lambda x, _: float(deck(x)) - .001, LIFT - .0005)
    foot = _plate([(-.135, -.017), (-.078, -.021), (-.078, .021), (-.135, .017)], lambda x, _: float(deck(x)) - .001, lambda x, _: float(deck(x)) + .011, .003)
    return _join([plate, foot])


def rod(rings=18, around=10, r=.0042):
    """Trzpien: luk dokladnie po torze piety, wiec zaczep buta slizga sie po nim przy kazdym uniesieniu. Na koncu ogranicznik. Wspolrzedne buta (z = 0 to podeszwa)."""
    k = np.linspace(np.radians(-6.5), np.radians(MOST + 2.5), rings); c = np.stack([PIVOT[0] - REACH * np.cos(k), PIVOT[1] + REACH * np.sin(k)], -1)
    side = np.stack([-np.cos(k), np.sin(k)], -1); size = np.full(rings, r); size[-3:] = r * np.array([1.9, 1.9, 1.1]); a = np.linspace(0, 2 * np.pi, around, endpoint=False)
    y = ANKLE[1]; v = np.stack([c[:, None, 0] + side[:, None, 0] * np.cos(a) * size[:, None], y + np.sin(a) * size[:, None], c[:, None, 1] + side[:, None, 1] * np.cos(a) * size[:, None]], -1).reshape(-1, 3)
    at = np.arange(rings * around).reshape(rings, around); n = np.roll(at, -1, 1)
    f = np.stack([at[:-1], at[1:], n[1:], n[:-1]], -1).reshape(-1, 4); f = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
    top = np.arange(1, around - 1); f = np.concatenate([f, np.stack([np.full_like(top, at[-1, 0]), at[-1, top + 1], at[-1, top]], -1)])
    return v, f


def heel_clip():
    """Zaczep na piecie buta, w ktorym chodzi trzpien."""
    x, z = PIVOT[0] - REACH, PIVOT[1]; y = ANKLE[1]
    return mesh([(box((x + .006, y, z), (.013, .0095, .0065), .003), .001), (box((x + .024, y, z + .002), (.010, .017, .009), .003), .002)], .003)
