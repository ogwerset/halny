"""Bryla kombinezonu zdjeta z ciala: pianka idzie po udach, posladkach, talii i barkach, przeskakuje tylko drobne zaglebienia, a nad kostka przechodzi na cholewke buta."""
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

from cialo import ANKLE, ELBOW, HIP, WRIST, flip
from krawiec import normals
from sdf import V, mesh, tube, unit

STEP = .005
LO, HI = V(-.24, -.64, -.02), V(.24, .64, 1.66)
FOAM = .006           # m, grubosc pianki z podszewka
SPARE = .016         # m, naddatek materialu za krawedzia szyi, mankietow i nogawek
BRIDGE = .022        # m, promien zaglebien, ktore pianka przeskakuje
CROTCH = .765        # m nad podeszwa: ponizej uda sa osobno, wyzej pianka laczy je w krok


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
    # krok siedzi tuz pod cialem, przepisy pozwalaja na 3 cm (docs/ZRODLA.md); nizej pianka nie laczy ud, bo zostawalaby miedzy nogami blona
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
    thin, wide = gaussian_filter(both, 1.8), gaussian_filter(both, 4.) - .004
    return thin + (wide - thin) * trunk


def grid(values, offset):
    """Pole z siatki jako bryla dla sdf.mesh. offset(p): o ile m odsunac powierzchnie."""
    at = lambda p: map_coordinates(values, np.moveaxis((p - LO) / STEP, -1, 0), order=1, mode='nearest') - offset(p)
    return at, LO, HI


_FORE = unit(WRIST - ELBOW)


def slack(p):
    """Zapas materialu: stroj szyty na miare, wiec wszedzie grubosc pianki, a odrobine wiecej przy dloni."""
    x, y, z = p[..., 0], np.abs(p[..., 1]), p[..., 2]
    # rekaw nie zweza sie z reka: przy dloni jest szeroki, bo wchodzi na mankiet rekawiczki
    t = ((x - ELBOW[0]) * _FORE[0] + (y - ELBOW[1]) * _FORE[1] + (z - ELBOW[2]) * _FORE[2]) / np.linalg.norm(WRIST - ELBOW)
    cuff = .005 * np.clip((t - .35) / .5, 0, 1) * np.clip((y - .3) / .06, 0, 1)
    return FOAM + cuff


# Nogawka nad butem: lydka przechodzi gladko na cholewke i na but, tak ciasno, jak pozwala but ze sprzet.py. t liczone od biodra do kostki
LOWER = (tube(HIP, ANKLE, [[.70, .020, .026, .024, .024, -.004, 0], [.80, .040, .046, .042, .042, -.002, 0], [.86, .047, .053, .047, .047, 0, 0], [.92, .052, .058, .051, .051, 0, 0], [1.0, .064, .080, .054, .054, 0, 0], [1.1, .076, .089, .058, .058, 0, 0], [1.24, .084, .093, .062, .062, 0, 0]], n=2.2, cap=.8), .03)
COLLAR = (tube((-.036, 0, 1.43), (-.028, 0, 1.56), [[0, .066, .058, .074, .074], [1, .062, .05, .062, .062]], cap=.12), .045)


def cut_wrist(p):
    """Koniec rekawa: plaszczyzna w poprzek nadgarstka."""
    s = np.where(p[..., 1:2] > 0, 1.0, -1.0)
    plane = -((p * np.concatenate([np.ones_like(s), s, np.ones_like(s)], -1) - WRIST) @ unit(WRIST - ELBOW)) - .002
    return np.maximum(plane, .3 - np.abs(p[..., 1]))


def hem(p):
    """Dol nogawki: luk nad jezykiem buta, po bokach schodzi do podeszwy, z tylu drugi luk nad pieta (przepisy FIS: co najmniej 10 cm od dolu). Dodatnie nad brzegiem."""
    x = p[..., 0] + .012; bow = np.sqrt(x ** 2 + .0009) - .03
    return (p[..., 2] - .026 - np.where(x > 0, 1.55, 1.45) * bow) * .55


neck = lambda p: 1.514 + .3 * np.clip(-p[..., 0] - .02, -.05, .02) - p[..., 2]


def lids(p):
    """Odleglosc za plaszczyzny ciecia (dodatnia = za brzegiem): szyja, nadgarstki, dol nogawek."""
    return np.max([-neck(p), -cut_wrist(p), -hem(p)], 0)


def shell(body, f, step=.005):
    """-> wierzcholki, trojkaty zamknietej bryly kombinezonu w pozie z pliku."""
    values = field(body, f)
    everywhere = LO - .05, HI + .05
    parts = [(grid(values, slack), 0), LOWER, flip(LOWER), COLLAR]
    # material konczy sie SPARE dalej niz krawedz; rowno przycina go dopiero skoczek.py
    past = lambda rule: (lambda p: rule(p) + SPARE)
    return mesh(parts, step, box=(LO + .01, HI - .01), carve=[((past(rule), *everywhere), .002) for rule in (hem, cut_wrist, neck)])
