"""Stawy skoczka w pozie A, z = 0 to podeszwa buta. Do nich dopasowane sa cialo (czlowiek.py) i kroj stroju.
Gotowa postac ma proporcje prawdziwego zawodnika: warp() przenosi do niej kroj, cialo i kosci razem, wiec linie ciecia dalej licza sie w starym ukladzie."""
import numpy as np

from sdf import V, unit

HIP, KNEE, ANKLE = V(0.0, 0.094, 0.925), V(0.012, 0.108, 0.505), V(-0.012, 0.12, 0.105)
SHOULDER, ELBOW, WRIST = V(-0.014, 0.198, 1.446), V(-0.014, 0.362, 1.209), V(0.016, 0.507, 0.999)


def flip(part):
    (field, lo, hi), k = part
    return (lambda p: field(p * V(1, -1, 1)), V(lo[0], -hi[1], lo[2]), V(hi[0], -lo[1], hi[2])), k


# m: o ile staw jest wyzej niz w kroju. Dlugosci kosci wedlug Wintera dla 175 cm: kolano na 0,285 wzrostu, biodro na 0,53, ramie 0,172, przedramie 0,146
RISE = [0, .105, .505, .925, 1.446, 1.9], [0, 0, .028, .037, 0, 0]
# Wymiary w szerokosciach kasku (23 cm) zmierzone na zdjeciach zawodnikow (docs/ZRODLA.md): barki z rekawami 2,1, plastron pod pachami 1,5, w pasie 1,4, biodra 1,65, udo 0,85, lydka 0,65, rekaw 0,6 u gory, 0,48 za lokciem i 0,39 przy dloni
NARROW, UPPER, DROP = -.014, .02, .0     # m: o tyle wezszy bark z kazdej strony (ujemne: szerszy), dluzsze ramie i nizszy bark
HIPS = .02         # o tyle wezsze biodra i gora ud: skan ma miednice szerszego mezczyzny, skoczek w piance ma w biodrach 37-38 cm
_step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def rise(z):
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(*RISE)(np.clip(z, 0, 1.9))


def warp(p):
    """Miejsce z kroju w gotowej postaci. Glowa, dlonie i buty przesuwaja sie sztywno, wiec nic sie w nich nie rozciaga."""
    p = np.asarray(p, dtype=np.float64); x, y, z = np.moveaxis(p, -1, 0); side, wide = np.where(y < 0, -1.0, 1.0), np.abs(y)
    arm = _step(wide + (z - 1.443) * .36, .07, .17) * (z > .8) * _step(wide, .04, .09) * (1 - _step(z, 1.51, 1.56))        # nad obojczykiem jest juz szyja i kask
    slim = HIPS * np.minimum(wide, .2) * _step(z, .62, .86) * (1 - _step(z, .98, 1.14))
    trunk = np.stack([0 * z, -side * (slim + NARROW * np.clip(wide / .198, 0, 1) * _step(z, 1.15, 1.35) * (1 - _step(z, 1.5, 1.55))), rise(z) - DROP * np.clip((wide - .05) / .14, 0, 1) * _step(z, 1.25, 1.42)], -1)
    way = unit(ELBOW - SHOULDER); long = np.linalg.norm(ELBOW - SHOULDER)
    t = np.clip(((p * np.stack([0 * z + 1, side, 0 * z + 1], -1) - SHOULDER) @ way) / long, 0, 1); move = t[..., None] * way * UPPER - np.array([0, NARROW, DROP])
    return p + trunk * (1 - arm)[..., None] + move * np.stack([0 * z + 1, side, 0 * z + 1], -1) * arm[..., None]
