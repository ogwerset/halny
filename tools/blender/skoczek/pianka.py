"""Wysokosc powierzchni pianki: miekkie walki w zgieciach i ledwo widoczne falowanie. Stroj skoczka to 4-6 mm laminatu (przepisy FIS, docs/ZRODLA.md),
wiec nie gniecie sie jak bawelna: gladkie rury, a w lokciu, kolanie, pachwinie i nad butem kilka pelnych walkow z cienka bruzda miedzy nimi.
Miejsca i dlugosci bruzd sa ze zdjec z rozbiegu, lotu i kontroli sprzetu. Wszystko liczy sie z miejsca na kroju."""
import numpy as np

from cialo import ANKLE, ELBOW, HIP, KNEE, SHOULDER, WRIST
from sdf import V, unit

# czesc, wzdluz (m: wysokosc na nodze i tulowiu, od barku na rece), kat (0 przod, 90 na zewnatrz albo gora reki, 180 tyl), przechyl, pol dlugosci, glebokosc wzgledna i pol szerokosci w mm, wygiecie koncow (1/m)
LOT = [('noga', .505, 180, 0, .052, 2.6, 13, 2), ('noga', .535, 172, 4, .045, 2.0, 13, 1), ('noga', .472, 188, -4, .042, 1.8, 14, 0),
       ('noga', .152, 8, 0, .058, 4.2, 13, -5), ('noga', .184, 4, 3, .052, 3.4, 15, -4), ('noga', .222, 14, -3, .040, 2.0, 17, -3),
       ('noga', .800, -62, 42, .062, 2.6, 15, 1), ('noga', .762, -72, 24, .050, 2.0, 15, 0), ('noga', .848, -38, 56, .052, 1.8, 16, 0),
       ('noga', .806, 162, 5, .040, 1.5, 22, 5),
       ('reka', .262, 4, 6, .040, 3.0, 12, 2), ('reka', .290, -2, 0, .046, 3.6, 12, 0), ('reka', .320, 6, -7, .040, 2.6, 13, -2),
       ('reka', .060, -84, 24, .042, 2.6, 15, 0), ('reka', .505, 40, 4, .046, 1.4, 12, 0), ('reka', .482, -120, -5, .040, 1.2, 13, 0),
       ('tulow', .978, 58, 3, .075, 3.0, 15, .5), ('tulow', .950, 74, -3, .060, 2.4, 15, .5), ('tulow', 1.004, 96, 2, .055, 1.8, 16, 0)]
DOJAZD = [('noga', .452, 182, 0, .058, 4.6, 13, 3), ('noga', .480, 178, 2, .070, 5.4, 13, 2), ('noga', .509, 184, -1, .072, 5.4, 13, 0), ('noga', .540, 176, 3, .060, 4.0, 14, -2),
          ('noga', .500, 104, 26, .044, 2.8, 14, 0), ('noga', .528, 98, 2, .040, 2.4, 14, 0), ('noga', .505, -104, -22, .042, 2.6, 14, 0),
          ('noga', .148, 6, 0, .062, 5.0, 12, -5), ('noga', .176, 2, 3, .060, 4.8, 13, -5), ('noga', .207, 10, -3, .052, 3.6, 14, -4), ('noga', .243, 0, 4, .040, 2.0, 16, -3),
          ('noga', .884, 6, 84, .036, 3.6, 12, 0), ('noga', .890, 32, 96, .042, 4.2, 12, 0), ('noga', .894, 58, 86, .044, 4.2, 12, 0), ('noga', .902, 84, 98, .040, 3.4, 12, 0), ('noga', .872, -24, 78, .032, 3.0, 12, 0),
          ('reka', .040, 172, 10, .046, 3.0, 15, 0), ('reka', .078, 180, 0, .050, 3.2, 15, 0), ('reka', .116, 186, -8, .042, 2.2, 16, 0),
          ('reka', .286, 176, 4, .038, 1.8, 14, 0), ('reka', .505, 30, 4, .046, 1.4, 12, 0),
          ('tulow', .960, 0, 0, .100, 4.6, 15, 0), ('tulow', .992, 20, 3, .090, 4.0, 15, 0), ('tulow', .940, 60, -4, .060, 3.4, 14, 0)]
TELEMARK = [('noga', .172, 4, 3, .074, 3.6, 16, -3), ('noga', .204, 176, -4, .066, 2.8, 17, 2), ('noga', .236, 58, 6, .058, 2.2, 18, 0), ('noga', .146, 150, 5, .050, 2.4, 14, 0),
            ('noga', .500, 180, 0, .056, 3.2, 14, 2), ('noga', .532, 172, 5, .048, 2.6, 14, 1), ('noga', .470, 190, -4, .040, 1.8, 15, 0), ('noga', .562, 22, -5, .040, 1.6, 15, 0),
            ('noga', .806, 162, 5, .044, 2.0, 20, 5), ('noga', .802, -54, 36, .062, 3.2, 15, 0), ('noga', .842, -34, 52, .054, 2.4, 15, 0), ('noga', .764, -120, -20, .046, 2.2, 15, 0),
            ('reka', .028, 88, 0, .048, 4.2, 15, 0), ('reka', .062, 94, 5, .054, 4.0, 15, 0), ('reka', .098, 84, -6, .042, 2.6, 16, 0),
            ('reka', .264, 2, 5, .042, 3.4, 12, 2), ('reka', .292, -4, 0, .048, 3.8, 12, 0), ('reka', .322, 6, -6, .040, 2.6, 13, -2), ('reka', .505, 40, 4, .046, 1.4, 12, 0),
            ('tulow', .958, 66, 3, .082, 3.8, 16, .5), ('tulow', .988, 78, -3, .076, 3.4, 16, .5), ('tulow', 1.015, 60, 4, .050, 2.0, 16, 0)]
DEEP = .0026         # m na jednostke glebokosci z tabel
# dlugie, miekkie grzbiety luznego materialu miedzy miejscami, ktore go trzymaja: od kroku do kolana, od kolana do buta, od pachy na ramie i skret na przedramieniu. Kolumny jak wyzej, ale grzbiet zamiast bruzdy, a wysokosc w mm
LONG = [('noga', .690, -28, -62, .130, 4.2, 20, .6), ('noga', .640, 34, -72, .110, 3.4, 20, -.5), ('noga', .700, 128, 68, .110, 3.6, 22, .5), ('noga', .650, -150, 74, .100, 3.2, 20, 0),
        ('noga', .330, 168, 82, .125, 5.2, 21, .4), ('noga', .300, 112, -74, .110, 4.2, 20, -.4), ('noga', .320, 26, 78, .100, 3.2, 18, .4), ('noga', .310, -96, -80, .110, 3.8, 20, 0),
        ('noga', .570, 108, -48, .062, 4.4, 13, 1), ('noga', .448, 104, 42, .064, 4.4, 13, -1), ('noga', .562, -112, 46, .056, 3.6, 13, 0),
        ('reka', .105, -48, 52, .062, 4.4, 14, 1), ('reka', .165, 8, 68, .085, 3.4, 15, .5), ('reka', .190, 158, -66, .080, 3.4, 15, 0), ('reka', .130, 112, 60, .060, 3.0, 15, 0),
        ('reka', .405, 128, 60, .075, 3.4, 13, .6), ('reka', .420, -22, -62, .075, 3.4, 13, 0), ('reka', .390, 46, 66, .070, 2.8, 13, 0)]
PULL = {'lot': .75, 'dojazd': .9, 'telemark': 1., 'gora': .8}       # w locie powietrze naciaga material
FOLDS = {'lot': LOT, 'dojazd': DOJAZD, 'telemark': TELEMARK, 'gora': TELEMARK}

step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def limbs(p):
    """{czesc: (wzdluz, kat w radianach, promien, ile punkt do niej nalezy)}"""
    x, y, z = p.T; wide = np.abs(y); reach = wide + (z - 1.443) * .36
    arm = step(reach, .13, .19) * step(z, .82, .90) * step(wide, .16, .22)
    q = np.stack([x, wide, z], 1); upper, fore = unit(ELBOW - SHOULDER), unit(WRIST - ELBOW); long = np.linalg.norm(ELBOW - SHOULDER)
    a, b = (q - SHOULDER) @ upper, (q - ELBOW) @ fore; low = a > long
    s = np.where(low, long + np.maximum(b, 0), a); axis = np.where(low[:, None], ELBOW + np.outer(np.maximum(b, 0), fore), SHOULDER + np.outer(a, upper))
    way = np.where(low[:, None], np.cross([1., 0, 0], fore), np.cross([1., 0, 0], upper)); way = way * np.sign(way[:, 1:2]); d = q - axis
    leg = (1 - step(z, .90, .96)) * (1 - arm)
    cx = np.interp(z, [ANKLE[2], KNEE[2], HIP[2]], [ANKLE[0], KNEE[0], .03]); cy = np.interp(z, [ANKLE[2], KNEE[2], .75, HIP[2]], [ANKLE[1], KNEE[1], .098, .09])
    return {'noga': (z, np.arctan2(wide - cy, x - cx), .072, leg), 'reka': (s, np.arctan2((d * way).sum(1), d[:, 0]), .056, arm),
            'tulow': (z, np.arctan2(wide, x + .02), .15, step(z, .88, .93) * (1 - arm))}


_rng = np.random.default_rng(7)
_WAVES = [(v / np.linalg.norm(v) * 2 * np.pi / size, _rng.uniform(0, 6.28), weight) for size, weight, n in ((.17, .55, 9), (.095, .45, 13), (.055, .12, 13)) for v in _rng.normal(size=(n, 3)) * [1, 1, .6]]


def swell(p):
    """Falowanie rownej pianki: polysk na niej nigdy nie jest prosta smuga. m"""
    return sum(w * np.sin(p @ k + a) for k, a, w in _WAVES) * .00105


def spans(p, pose):
    """Dlugie grzbiety luzu z tabeli LONG. -> m"""
    out, parts, side = np.zeros(len(p)), limbs(p), np.where(p[:, 1] < 0, 1, 0); shift = np.random.default_rng(23).uniform(-1, 1, (len(LONG), 2, 4)); slow = np.sin(p @ [31., 17., 23.]) * .004
    for (part, s0, turn, tilt, half, tall, wide, bow), j in zip(LONG, shift):
        s, a, r, mine = parts[part]; j = j[side]; du = ((a - np.radians(turn + 14 * j[:, 0]) + np.pi) % (2 * np.pi) - np.pi) * r; ds = s - s0 - .012 * j[:, 1]; t = np.radians(tilt + 7 * j[:, 2])
        u, v = du * np.cos(t) + ds * np.sin(t), -du * np.sin(t) + ds * np.cos(t) + slow; v = v - bow * u ** 2; end = np.clip(1 - (u / half) ** 2, 0, 1) ** 2
        out += tall * .001 * (1 + .25 * j[:, 3]) * end * mine * (np.exp(-(v / (wide * .001)) ** 2) - .45 * np.exp(-((np.abs(v) - wide * .0019) / (wide * .0009)) ** 2))       # obok grzbietu material opada
    return out * PULL[pose]


def height(p, pose):
    """-> m: ujemne w bruzdach. Lewa i prawa strona roznia sie o kilka milimetrow, zeby stroj nie byl lustrzany."""
    out = swell(p) + spans(p, pose); parts = limbs(p); side = np.where(p[:, 1] < 0, 1, 0); shift = np.random.default_rng(11).uniform(-1, 1, (len(FOLDS[pose]), 2, 4))
    slow = np.sin(p @ [61., 23., 37.]) * .6 + np.sin(p @ [-29., 71., 53.] + 1.3) * .4
    for (part, s0, turn, tilt, half, deep, wide, bow), j in zip(FOLDS[pose], shift):
        s, a, r, mine = parts[part]; j = j[side]
        du = ((a - np.radians(turn + 7 * j[:, 0]) + np.pi) % (2 * np.pi) - np.pi) * r; ds = s - s0 - .004 * j[:, 1]; t = np.radians(tilt + 5 * j[:, 2])
        u, v = du * np.cos(t) + ds * np.sin(t), -du * np.sin(t) + ds * np.cos(t); v = v - bow * u ** 2 + .0016 * slow
        end = np.clip(1 - (u / (half * (1 + .15 * j[:, 3]))) ** 2, 0, 1) ** 1.5; k = np.clip(1 - np.abs(v) / (wide * .001), 0, 1) * .985
        out = out - deep * DEEP * end * mine * (1 - np.sqrt(1 - k * k)) + .0009 * end * mine * np.exp(-((np.abs(v) - wide * .0014) / (wide * .0009)) ** 2)
    return out
