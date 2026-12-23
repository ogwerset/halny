"""Bryla kombinezonu zdjeta z ciala: pianka mostkuje zaglebienia miesni, odstaje o swoja grubosc, a od lydki w dol idzie szeroko na but."""
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

from cialo import ANKLE, ELBOW, HEM, HIP, KNEE, SHOULDER, WRIST, below, flip
from krawiec import normals
from sdf import V, ball, mesh, tube, unit

STEP = .005
LO, HI = V(-.24, -.62, .02), V(.24, .62, 1.66)
FOAM = .009          # m, grubosc pianki z podszewka
BRIDGE = .05         # m, promien zaglebien, ktore pianka przeskakuje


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
    # na tulowiu nie widac miesni: gruba pianka idzie prosto od barkow do pasa i od pasa do ud
    y, z = np.abs(axes[1])[None, :, None], axes[2][None, None, :]
    trunk = np.clip((.21 - y) / .06, 0, 1) * np.clip((z - .72) / .12, 0, 1) * np.clip((1.47 - z) / .06, 0, 1)
    thin, wide = gaussian_filter(both, 2.4), gaussian_filter(both, 6.5) - .006
    return thin + (wide - thin) * trunk


def grid(values, offset):
    """Pole z siatki jako bryla dla sdf.mesh. offset(p): o ile m odsunac powierzchnie."""
    at = lambda p: map_coordinates(values, np.moveaxis((p - LO) / STEP, -1, 0), order=1, mode='nearest') - offset(p)
    return at, LO, HI


def slack(p):
    """Zapas materialu: ciasno na barkach i brzuchu, luzniej w kroku, na udach z tylu i pod pacha."""
    x, y, z = p[..., 0], np.abs(p[..., 1]), p[..., 2]
    near = lambda c, r: np.exp(-(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2))
    arm = np.clip((y - .24) / .06, 0, 1) * np.clip((z - .95) / .05, 0, 1)
    return FOAM + .004 + .007 * near((0, .04, .80), (.12, .09, .07)) + .006 * near((-.05, .1, .7), (.09, .1, .12)) + .006 * near((0, .2, 1.3), (.1, .05, .07)) + .004 * near((-.01, .11, .5), (.1, .1, .1)) + .003 * arm


# nogawka od kolana: rowna rura na but, z tylu szersza. t liczone od biodra do kostki, jak w cialo.leg
LOWER = (tube(HIP, ANKLE, [[.56, .05, .055, .05, .05, .008, 0], [.68, .063, .083, .07, .068, .002, 0], [.8, .066, .093, .079, .077, -.001, 0], [1.0, .07, .098, .083, .081, -.002, 0], [1.14, .072, .101, .085, .083, -.002, 0]], n=2.2, cap=(.6, .12)), .07)
COLLAR = (tube((-.026, 0, 1.44), (-.014, 0, 1.56), [[0, .074, .08, .08, .08], [1, .066, .07, .07, .07]], cap=.12), .04)
SEAT = (ball((-.052, 0, .93), (.05, .06, .075)), .05)


def cut_wrist(p):
    """Koniec rekawa: plaszczyzna w poprzek nadgarstka."""
    s = np.where(p[..., 1:2] > 0, 1.0, -1.0)
    plane = -((p * np.concatenate([np.ones_like(s), s, np.ones_like(s)], -1) - WRIST) @ unit(WRIST - ELBOW)) - .002
    return np.maximum(plane, .3 - np.abs(p[..., 1]))


def shell(body, f, step=.005):
    """-> wierzcholki, trojkaty zamknietej bryly kombinezonu w pozie z pliku."""
    values = field(body, f)
    neck = lambda p: 1.522 + .55 * np.clip(-p[..., 0] - .02, -.05, .03) - p[..., 2]
    everywhere = LO - .05, HI + .05
    parts = [(grid(values, slack), 0), LOWER, flip(LOWER), COLLAR, SEAT]
    return mesh(parts, step, box=(LO + .01, HI - .01), carve=[(below(HEM), .002), ((cut_wrist, *everywhere), .002), ((neck, *everywhere), .002)])
