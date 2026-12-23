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
    shaft = tube((-0.018, y, 0.06), (-0.012, y, 0.215), [[0, .05, .056, .042, .042], [.35, .048, .05, .043, .043], [1, .044, .044, .04, .04]], n=2.3, cap=.2)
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
        (tube((0, 0, .05), (0, 0, -.02), [[0, .04, .041, .041, .041], [.55, .036, .037, .035, .035], [1, .035, .034, .025, .025]], cap=.2), 0),
        (tube((0, .001, -.012), (0, -.001, -.1), [[0, .035, .034, .021, .021], [.4, .043, .041, .019, .02], [1, .044, .041, .0145, .0155]], n=2.6, cap=.6), .02),
        finger(.032, 0, .068, .0112), finger(.0105, .001, .076, .0116), finger(-.0112, 0, .07, .0112), finger(-.031, -.002, .054, .0102),
        (tube((.028, -.008, -.022), (.058, -.022, -.07), [[0, .017, .017, .016, .016], [.6, .013, .013, .0125, .0125], [1, .011, .011, .011, .011]]), .016),
    ]
    v, f = mesh(parts, step)
    d = unit(WRIST - ELBOW)
    x = unit(V(1, 0, 0) - d * d[0])
    y = np.cross(-d, x)
    return v @ np.stack([x, y, -d]) + WRIST, f


def _sheet(rows):
    """Otwarta powierzchnia z rzedow punktow wzdluz narty: (przekroje x punkty x 3)."""
    k, n = rows.shape[:2]
    at = np.arange(k * n).reshape(k, n)
    return rows.reshape(-1, 3), np.stack([at[:-1, :-1], at[:-1, 1:], at[1:, 1:], at[1:, :-1]], -1).reshape(-1, 4)


def _curve(x, pairs):
    from scipy.interpolate import PchipInterpolator
    p = np.array(pairs)
    return PchipInterpolator(p[:, 0], p[:, 1])(x)


def ski(count=64):
    """-> gora z bokami, slizg z rowkiem. y = 0 to os narty."""
    s = np.linspace(0, 1, count) ** .92
    s = np.concatenate([s, [.985, .994]]); s.sort()
    x = SKI['tail'] + s * (SKI['tip'] - SKI['tail'])
    half = _curve(s, [[0, .042], [.012, .049], [.06, .0515], [.45, .049], [.8, .0565], [.92, .0545], [.965, .043], [.988, .025], [1, .008]])
    base = _curve(s, [[0, .010], [.05, .002], [.15, 0], [.4, .0], [.78, 0], [.87, .012], [.94, .05], [1, .098]])
    thick = _curve(s, [[0, .009], [.2, .016], [.42, .031], [.55, .029], [.8, .014], [.93, .009], [1, .007]])
    slope = np.gradient(base, x)
    up = np.stack([-slope, np.zeros_like(x), np.ones_like(x)], -1); up /= np.linalg.norm(up, axis=-1, keepdims=True)
    mid = np.stack([x, np.zeros_like(x), base], -1)
    row = lambda side, h: mid + np.stack([np.zeros_like(x), half * side, np.zeros_like(x)], -1) + up * (thick * h)[:, None]
    crown = np.stack([row(1, .0), row(1, .62), row(.9, .96), row(.35, 1.0), row(-.35, 1.0), row(-.9, .96), row(-1, .62), row(-1, .0)], 1)
    groove = .0028 * np.clip((.86 - s) / .05, 0, 1) * np.clip(s / .03, 0, 1)
    dip = lambda side: mid + np.stack([np.zeros_like(x), np.full_like(x, .0055 * side) * np.minimum(1, half / .02), np.zeros_like(x)], -1)
    under = [row(-1, 0), row(-.9, -.03), dip(-1.3), dip(-1) + up * groove[:, None], dip(1) + up * groove[:, None], dip(1.3), row(.9, -.03), row(1, 0)]
    return _sheet(crown), _sheet(np.stack(under, 1))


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
