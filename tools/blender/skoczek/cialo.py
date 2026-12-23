"""Cialo w kombinezonie w pozie A. z = 0 to podeszwa buta. Proporcje zmierzone na zdjeciach zawodnikow (docs/ZRODLA.md):
barki 2,2 szerokosci kasku i prawie poziome, tulow prosty jak skrzynka, nogawka waska w kolanie i szeroka od lydki w dol."""
import numpy as np

from sdf import V, ball, mesh, smin, tube, turn

HIP, KNEE, ANKLE = V(0.0, 0.094, 0.925), V(0.012, 0.108, 0.505), V(-0.012, 0.12, 0.105)
SHOULDER, ELBOW, WRIST = V(-0.014, 0.198, 1.446), V(-0.014, 0.362, 1.209), V(0.016, 0.507, 0.999)
HEM = V(-0.02, 0.12, 0.074), 30   # dol nogawki: punkt i nachylenie w stopniach, z tylu nizej


def leg():
    """Jedna rura od biodra za kostke; kolano to przesuniecie srodka, wiec nie ma laczenia."""
    return [(tube(HIP, ANKLE, [
        # t, przod, tyl, bok zewn., bok wewn., przesuniecie w przod, w bok
        [0.0, .092, .098, .088, .08, .0, .0], [0.1, .099, .106, .093, .088, .002, .002], [0.2, .098, .101, .092, .087, .006, .003], [0.36, .085, .085, .08, .077, .012, .004],
        [0.46, .073, .07, .069, .067, .016, .003], [0.52, .068, .062, .065, .063, .016, .002], [0.58, .064, .071, .068, .066, .011, .001], [0.68, .062, .09, .078, .076, .003, .0],
        [0.8, .064, .097, .082, .08, .0, .0], [1.0, .069, .099, .084, .082, -.002, .0], [1.14, .071, .101, .085, .083, -.002, .0]], n=2.2, cap=(1, .12)), .06)]


def torso():
    return [
        (tube((0, 0, 0.84), (0, 0, 1.5), [
            # t, przod, tyl, bok, bok, przesuniecie w przod
            [0.0, .096, .104, .135, .135, 0], [0.1, .107, .118, .17, .17, .0], [0.2, .11, .116, .177, .177, .0], [0.36, .112, .106, .17, .17, .002],
            [0.5, .114, .108, .169, .169, .002], [0.66, .118, .118, .178, .178, -.002], [0.8, .112, .122, .182, .182, -.008], [0.9, .094, .112, .16, .16, -.014],
            [1.0, .066, .082, .1, .1, -.016]], n=2.6, cap=.5), .0),
    ]


def sides():
    """Czesci lewej strony; prawa powstaje przez odbicie razem z reszta."""
    return [
        (ball((-0.05, 0.08, 0.9), (0.072, 0.078, 0.092)), .06),                            # posladek
        (ball((-0.066, 0.08, 1.345), (0.06, 0.095, 0.12), turn('x', 8)), .1),            # lopatka
        (tube((-0.028, 0.045, 1.5), SHOULDER + V(-.002, .0, .02), [[0, .056, .064, .046, .05], [1, .051, .054, .038, .041]]), .06),  # kaptur
        (ball(SHOULDER + V(0, 0.0, -0.012), (0.058, 0.054, 0.062)), .07),                   # bark
        (tube(SHOULDER, WRIST, [[0, .054, .056, .051, .052, -.002], [0.16, .055, .057, .052, .052, -.005], [0.36, .05, .053, .049, .048, -.009], [0.5, .045, .046, .045, .044, -.011],
                                [0.6, .047, .047, .046, .045, -.01], [0.78, .043, .043, .043, .042, -.003], [0.92, .037, .037, .037, .037, 0], [0.97, .037, .037, .037, .037, 0]], cap=(1, .12)), .055),
    ]


def flip(part):
    (field, lo, hi), k = part
    return (lambda p: field(p * V(1, -1, 1)), V(lo[0], -hi[1], lo[2]), V(hi[0], -lo[1], hi[2])), k


def solid():
    """Wszystkie bryly kombinezonu: [(pole, miekkosc)]."""
    gusset = (tube((-0.012, 0, 0.785), (0, 0, 0.93), [[0, .06, .07, .05, .05], [1, .085, .098, .11, .11]]), .08)
    # pianka nie wchodzi w zaglebienie miedzy posladkami
    seat = (ball((-0.052, 0, 0.93), (0.058, 0.06, 0.08)), .05)
    collar = (tube((-0.018, 0, 1.47), (-0.01, 0, 1.54), [[0, .07, .075, .075, .075], [1, .064, .069, .069, .069]], cap=.12), .025)
    parts = torso()
    for part in leg() + sides():
        parts += [part, flip(part)]
    return parts + [gusset, seat, collar]


def suit(step=0.006):
    return mesh(solid(), step, carve=[(below(HEM), .002)])


def shade(v, n, extra=()):
    """Zacienienie zaglebien z pola odleglosci, 0..1. extra: inne bryly, ktore tez zaslaniaja."""
    parts, out = solid() + list(extra), np.zeros(len(v))
    for d, w in ((.012, .3), (.03, .3), (.07, .25), (.14, .15)):
        total = np.full(len(v), 9.0)
        for (field, _, _), k in parts:
            total = smin(total, field(v + n * d), k)
        out += w * np.clip(1 - total / d, 0, 1)
    return np.clip(1 - 1.15 * out, .25, 1)


def below(hem):
    """Wszystko ponizej ukosnej plaszczyzny, do rownego dolu nogawki."""
    at, slope = hem
    n = V(-np.sin(np.radians(slope)), 0, np.cos(np.radians(slope)))
    return lambda p: (p - at) @ n, V(-.2, -.25, -.05), V(.2, .25, .2)
