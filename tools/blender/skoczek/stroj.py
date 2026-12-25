"""Bryla kombinezonu zdjeta z ciala: pianka mostkuje zaglebienia miesni, odstaje o swoja grubosc, a od lydki w dol idzie szeroko na but."""
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

from cialo import ANKLE, ELBOW, HIP, WRIST, flip
from krawiec import normals
from sdf import V, ball, mesh, tube, unit

STEP = .005
LO, HI = V(-.24, -.64, -.02), V(.24, .64, 1.66)
FOAM = .009          # m, grubosc pianki z podszewka
SPARE = .016         # m, naddatek materialu za krawedzia szyi, mankietow i nogawek
BRIDGE = .05         # m, promien zaglebien, ktore pianka przeskakuje
CROTCH = .79         # m nad podeszwa: najnizszy punkt kroku


def tri(f):
    """Czworokaty z trojkatami (-1 na koncu) na same trojkaty."""
    return np.concatenate([f[:, :3], f[f[:, 3] >= 0][:, [0, 2, 3]]])


def field(v, f):
    """Pole odleglosci od ciala z wypelnionymi zaglebieniami, na siatce co STEP."""
    n = normals(v, tri(f)); shape = np.ceil((HI - LO) / STEP).astype(int) + 1
    axes = [LO[i] + np.arange(shape[i]) * STEP for i in range(3)]
    p = np.stack(np.meshgrid(*axes, indexing='ij'), -1).reshape(-1, 3)
    d, i = cKDTree(v).query(p, workers=-1)
    side = ((p - v[i]) * n[i]).sum(1)
    # tuz przy skorze liczy sie odleglosc od plaszczyzny, dalej od punktu
    d = np.where(d < .012, side, np.sign(side) * d).reshape(shape)
    closed = BRIDGE - distance_transform_edt(d < BRIDGE) * STEP
    # pianka nie laczy reki z bokiem ani nog ze soba glebiej niz kilka cm
    both = np.minimum(d, np.where(d < .035, closed, d))
    # krok siedzi 3 cm pod cialem, tyle pozwalaja przepisy (docs/ZRODLA.md); nizej pianka nie laczy ud, bo zostawalaby miedzy nogami blona
    y, z = np.abs(axes[1])[None, :, None], axes[2][None, None, :]
    inner = np.clip((.115 - y) / .03, 0, 1) * np.clip((CROTCH + .035 - z) / .03, 0, 1)
    both += (d - both) * inner
    # miedzy szyja a barkiem i pod pacha material lezy na ciele: zalane zaglebienia robily byczy kark i blone pod reka
    cape = np.clip((y - .05) / .03, 0, 1) * np.clip((z - 1.36) / .05, 0, 1); pit = np.clip((y - .11) / .04, 0, 1) * np.clip((z - 1.02) / .05, 0, 1) * np.clip((1.42 - z) / .04, 0, 1)
    snug = np.maximum(cape, pit); both += (d - both) * snug
    # na tulowiu nie widac miesni: gruba pianka idzie prosto od barkow do pasa i od pasa do ud
    trunk = np.clip((.21 - y) / .06, 0, 1) * np.clip((z - .72) / .12, 0, 1) * np.clip((1.47 - z) / .06, 0, 1)
    trunk = trunk * (1 - np.maximum(cape, pit * np.clip((y - .15) / .03, 0, 1)))
    trunk = trunk * (1 - np.clip((.12 - y) / .05, 0, 1) * np.clip((CROTCH + .10 - z) / .06, 0, 1))
    thin, wide = gaussian_filter(both, 2.4), gaussian_filter(both, 6.5) - .009
    return thin + (wide - thin) * trunk


def grid(values, offset):
    """Pole z siatki jako bryla dla sdf.mesh. offset(p): o ile m odsunac powierzchnie."""
    at = lambda p: map_coordinates(values, np.moveaxis((p - LO) / STEP, -1, 0), order=1, mode='nearest') - offset(p)
    return at, LO, HI


_FORE = unit(WRIST - ELBOW)


def slack(p):
    """Zapas materialu: przepisy daja kilka centymetrow w obwodzie, wiec lezy blisko ciala, a luzniej tylko w kroku i na udach z tylu."""
    x, y, z = p[..., 0], np.abs(p[..., 1]), p[..., 2]
    near = lambda c, r: np.exp(-(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2))
    # rekaw nie zweza sie z reka: przy dloni jest szeroki, bo wchodzi na mankiet rekawiczki
    t = ((x - ELBOW[0]) * _FORE[0] + (y - ELBOW[1]) * _FORE[1] + (z - ELBOW[2]) * _FORE[2]) / np.linalg.norm(WRIST - ELBOW)
    cuff = .0055 * np.clip((t - .35) / .5, 0, 1) * np.clip((y - .3) / .06, 0, 1)
    return FOAM + .001 + .006 * near((-.05, .12, .7), (.09, .07, .12)) + .004 * near((-.01, .11, .5), (.1, .1, .1)) + cuff


# nogawka: lydka jak u czlowieka, a rura rozszerza sie dopiero na but, z tylu mocniej. t liczone od biodra do kostki, jak w cialo.leg
LOWER = (tube(HIP, ANKLE, [[.56, .034, .038, .034, .034, .008, 0], [.7, .043, .05, .044, .043, .002, 0], [.82, .049, .061, .053, .052, -.001, 0], [.92, .056, .073, .061, .06, -.002, 0], [1.0, .062, .083, .068, .067, -.002, 0], [1.24, .068, .096, .078, .076, -.002, 0]], n=2.2, cap=(.9, .12)), .04)
COLLAR = (tube((-.036, 0, 1.43), (-.028, 0, 1.56), [[0, .066, .058, .074, .074], [1, .062, .05, .062, .062]], cap=.12), .03)
SEAT = (ball((-.052, 0, .93), (.05, .06, .075)), .05)


def cut_wrist(p):
    """Koniec rekawa: plaszczyzna w poprzek nadgarstka."""
    s = np.where(p[..., 1:2] > 0, 1.0, -1.0)
    plane = -((p * np.concatenate([np.ones_like(s), s, np.ones_like(s)], -1) - WRIST) @ unit(WRIST - ELBOW)) - .002
    return np.maximum(plane, .3 - np.abs(p[..., 1]))


def hem(p):
    """Dol nogawki: z przodu wysoko nad jezykiem buta, po bokach schodzi do podeszwy, na piecie znow w gore. Dodatnie nad brzegiem."""
    x = p[..., 0] + .03
    rise = np.where(x > 0, .92 * (np.sqrt(x ** 2 + .0009) - .03), .6 * (np.sqrt(x ** 2 + .0009) - .03))
    return (p[..., 2] - .03 - rise) * .75


neck = lambda p: 1.514 + .3 * np.clip(-p[..., 0] - .02, -.05, .02) - p[..., 2]


def lids(p):
    """Odleglosc za plaszczyzny ciecia (dodatnia = za brzegiem): szyja, nadgarstki, dol nogawek."""
    return np.max([-neck(p), -cut_wrist(p), -hem(p)], 0)


def shell(body, f, step=.005):
    """-> wierzcholki, trojkaty zamknietej bryly kombinezonu w pozie z pliku."""
    values = field(body, f)
    everywhere = LO - .05, HI + .05
    parts = [(grid(values, slack), 0), LOWER, flip(LOWER), COLLAR, SEAT]
    # material konczy sie SPARE dalej niz krawedz; rowno przycina go dopiero skoczek.py
    past = lambda rule: (lambda p: rule(p) + SPARE)
    return mesh(parts, step, box=(LO + .01, HI - .01), carve=[((past(rule), *everywhere), .002) for rule in (hem, cut_wrist, neck)])
