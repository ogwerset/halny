"""Buty, narty i wiazania. Lewa strona; prawa to odbicie."""
import numpy as np

from sdf import box, mesh, tube
from cialo import ANKLE

LIFT = 0.047          # podeszwa buta nad slizgiem narty
SKI = {'tail': -0.895, 'tip': 1.525, 'side': 0.12}   # 2,42 m przy wzroscie 1,77 m: 137%, przepis pozwala na 145% (docs/ZRODLA.md)
BONES = np.array([-0.895, -0.58, -0.32, -0.09, 0.19, 0.49, 0.82, 1.17, 1.525])   # granice osmiu kosci narty


def boot(step=0.0042):
    y = ANKLE[1]
    foot = tube((-0.075, y, 0.045), (0.2, y, 0.036), [
        # t, gora, dol, bok zewn., bok wewn.
        [0, .05, .045, .034, .034], [.2, .07, .045, .036, .036], [.42, .062, .042, .039, .038], [.62, .045, .038, .046, .043], [.82, .03, .034, .048, .044], [.96, .02, .03, .038, .034]], front=(0, 0, 1), n=2.5, cap=.8)
    shaft = tube((-0.018, y, 0.06), (-0.012, y, 0.215), [[0, .05, .054, .042, .042], [.35, .046, .046, .042, .042], [1, .036, .04, .036, .036]], n=2.3, cap=.2)
    heel = box((-0.066, y, 0.02), (0.034, 0.037, 0.022), .009)
    sole = box((0.055, y, 0.0085), (0.152, 0.047, 0.0085), .006)
    strap = tube((-0.035, y, 0.112), (0.02, y, 0.088), [[0, .07, .06, .0475, .0475], [1, .07, .06, .0475, .0475]], front=(0.4, 0, 0.9), n=2.4, cap=.1)
    toe = box((0.215, y, 0.013), (0.02, 0.03, 0.012), .005)
    v, f = mesh([(foot, 0), (shaft, .035), (heel, .012), (sole, .004), (toe, .006)], step, box=((-.13, y - .07, -.01), (.26, y + .07, .31)),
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


def ski(count=56):
    """Deska: rownolegle boki, plaski wierzch z ostra krawedzia, tepy dziob. -> { czesc: (wierzcholki, sciany, uv) }, y = 0 to os."""
    length = SKI['tip'] - SKI['tail']
    d = np.concatenate([np.linspace(0, .012, 4)[:-1], np.linspace(.012, length - .075, count), length - .075 * (1 - np.sin(np.linspace(0, np.pi / 2, 14)))[1:]])
    s = d / length
    half = _curve(s, [[0, .0505], [.12, .0515], [.45, .049], [.8, .055], [1, .0555]])
    left = np.clip((d - (length - .07)) / .07, 0, 1)
    half = half * (1 - left ** 3.4) ** (1 / 2.4) + .0005            # tepo zaokraglony dziob
    half = np.minimum(half, half * .8 + d * .9)                     # tyl prawie prosto sciety
    rise = np.clip((d - (length - .5)) / .5, 0, 1)
    base = .078 * rise ** 2.3 + .006 * np.clip((.1 - d) / .1, 0, 1) ** 2
    thick = _curve(s, [[0, .009], [.2, .015], [.42, .026], [.55, .024], [.8, .013], [.93, .009], [1, .007]])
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


def binding():
    """To, co jest przykrecone do narty: plyta, podporka pod piete i uchwyt, w ktorym siedzi czubek buta. Wspolrzedne wzgledem osi narty, z = 0 na slizgu."""
    top = LIFT
    parts = [
        box((0.06, 0, top - .012), (0.165, 0.034, 0.008), .003),
        box((0.247, 0, top + .008), (0.009, 0.04, 0.02), .006),                       # czolo: but opiera sie o nie czubkiem
        box((0.198, .051, top + .006), (0.05, 0.0035, 0.022), .0035), box((0.198, -.051, top + .006), (0.05, 0.0035, 0.022), .0035),   # policzki po bokach
        box((-0.05, 0, top - .008), (0.05, 0.028, 0.01), .004),
        box((-0.1, 0, top - .002), (0.016, 0.02, 0.016), .004),                         # gniazdo trzpienia
    ]
    return mesh([(p, .001) for p in parts], .0035)


def toe_strap_at():
    """Pasek przez czubek buta, od policzka do policzka."""
    c = ANKLE[1]; y = [-.053, -.046, -.03, 0, .03, .046, .053]; z = [.016, .044, .06, .065, .06, .044, .016]
    return mesh([(tube((0.178, c + a, h), (0.178, c + b, g), [[0, .004, .004, .013, .013], [1, .004, .004, .013, .013]], front=(0, 0, 1), cap=.1), .002) for a, h, b, g in zip(y, z, y[1:], z[1:])], .003)


ROD = [(-.1, .006), (-.128, .012), (-.146, .034), (-.148, .058), (-.136, .078), (-.112, .086)]   # x, z w butcie stojacym na narcie: od gniazda do piety


def rod(rings=26, around=8, r=.0062):
    """Wygiety trzpien miedzy gniazdem na narcie a pieta. -> (wierzcholki, sciany, 0 przy narcie .. 1 przy bucie)"""
    from scipy.interpolate import CubicSpline
    p = np.array(ROD); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); s /= s[-1]
    k = np.linspace(0, 1, rings); line = CubicSpline(s, p)(k); way = np.gradient(line, axis=0); way /= np.linalg.norm(way, axis=1, keepdims=True)
    a = np.linspace(0, 2 * np.pi, around, endpoint=False); side = np.stack([-way[:, 1], way[:, 0]], 1)
    y = ANKLE[1]; v = np.stack([line[:, None, 0] + side[:, None, 0] * np.cos(a) * r, np.broadcast_to(y + np.sin(a) * r, (rings, around)), line[:, None, 1] + side[:, None, 1] * np.cos(a) * r], -1).reshape(-1, 3)
    at = np.arange(rings * around).reshape(rings, around); n = np.roll(at, -1, 1)
    f = np.stack([at[:-1], n[:-1], n[1:], at[1:]], -1).reshape(-1, 4)
    return v, f, np.repeat(k, around)


def heel_clip():
    """Zaczep trzpienia na piecie buta."""
    return mesh([(box((-.108, ANKLE[1], .086), (.016, .017, .014), .004), .001)], .0035)
