"""Buty, rekawice, narty i wiazania. Lewa strona; prawa to odbicie."""
import numpy as np

from sdf import V, ball, box, join, mesh, tube, turn, unit
from cialo import ANKLE, ELBOW, WRIST

LIFT = 0.047          # podeszwa buta nad slizgiem narty
SKI = {'tail': -0.925, 'tip': 1.575, 'side': 0.12}   # 2,5 m, czubek buta ok. 57% dlugosci od dziobu
BONES = np.array([-0.925, -0.6, -0.33, -0.09, 0.19, 0.5, 0.84, 1.2, 1.575])   # granice osmiu kosci narty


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


def glove(step=0.0042):
    """Dlon budowana wzdluz -Z (palce w dol, kciuk do przodu), potem obracana w osi przedramienia."""
    finger = lambda x, y, l, r: (tube((x, y, -.088), (x * 1.06, y - .02, -.088 - l), [[0, r, r, r, r], [.55, r * .95, r * .95, r, r], [1, r * .8, r * .8, r * .8, r * .8]]), .007)
    parts = [
        (tube((0, 0, .05), (0, 0, -.02), [[0, .045, .046, .046, .046], [.55, .041, .042, .039, .039], [1, .037, .036, .027, .027]], cap=.2), 0),
        (tube((0, .001, -.012), (0, -.001, -.1), [[0, .035, .034, .021, .021], [.4, .043, .041, .019, .02], [1, .044, .041, .0145, .0155]], n=2.6, cap=.6), .02),
        finger(.032, 0, .068, .0112), finger(.0105, .001, .076, .0116), finger(-.0112, 0, .07, .0112), finger(-.031, -.002, .054, .0102),
        (tube((.028, -.008, -.022), (.058, -.022, -.07), [[0, .017, .017, .016, .016], [.6, .013, .013, .0125, .0125], [1, .011, .011, .011, .011]]), .016),
    ]
    v, f = mesh(parts, step)
    d = unit(WRIST - ELBOW)
    x = unit(V(1, 0, 0) - d * d[0])
    y = np.cross(-d, x)
    return v @ np.stack([x, y, -d]) + WRIST, f


def _hand(p):
    s = np.where(p[:, 1] > 0, 1, -1)[:, None]
    q = p * np.concatenate([np.ones_like(s), s, np.ones_like(s)], 1)
    d = unit(WRIST - ELBOW)
    x = unit(V(1, 0, 0) - d * d[0])
    t = (q - WRIST) @ d
    return t, (q - WRIST) @ np.cross(-d, x) + .28 * np.maximum(t - .088, 0)      # palce sa lekko zgiete


# Ciecia na dwa kolory: lista linii ciecia i regula dla srodka trojkata.
PALM = ([lambda p: _hand(p)[0] + .024, lambda p: _hand(p)[0] + .004, lambda p: _hand(p)[1] + .006],
        lambda p: np.where(_hand(p)[0] < .0, np.abs(_hand(p)[0] + .014) < .01, _hand(p)[1] < -.006))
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
    half = _curve(s, [[0, .0545], [.12, .055], [.45, .0525], [.8, .057], [1, .0575]])
    left = np.clip((d - (length - .07)) / .07, 0, 1)
    half = half * (1 - left ** 3.4) ** (1 / 2.4) + .0005            # tepo zaokraglony dziob
    half = np.minimum(half, half * .8 + d * .9)                     # tyl prawie prosto sciety
    rise = np.clip((d - (length - .5)) / .5, 0, 1)
    base = .066 * rise ** 2.4 + .006 * np.clip((.1 - d) / .1, 0, 1) ** 2
    thick = _curve(s, [[0, .010], [.2, .017], [.42, .030], [.55, .028], [.8, .015], [.93, .011], [1, .008]])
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
    """Plytka, uchwyt na czubek buta, tylna podporka i zagiety trzpien. Wspolrzedne wzgledem osi narty, z = 0 na slizgu."""
    top = LIFT
    parts = [
        box((0.05, 0, top - .009), (0.155, 0.036, 0.009), .003),
        box((0.212, 0, top + .004), (0.024, 0.041, 0.012), .004),
        box((0.205, 0.04, top + .014), (0.022, 0.005, 0.018), .003), box((0.205, -0.04, top + .014), (0.022, 0.005, 0.018), .003),
        box((-0.085, 0, top - .004), (0.03, 0.03, 0.012), .004),
    ]
    rod = [tube((-0.105, 0, top), (-0.128, 0, top + .06), [[0, .005, .005, .005, .005], [1, .005, .005, .005, .005]]),
           tube((-0.128, 0, top + .06), (-0.1, 0, top + .088), [[0, .005, .005, .005, .005], [1, .005, .005, .005, .005]])]
    return mesh([(p, .001) for p in parts + rod], .0035)
