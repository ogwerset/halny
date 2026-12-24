"""Kibice i obsluga: szesc osob w zimowych ubraniach, kazda w czterech pozach i z pieciu stron, jako obrazy na atlas.
Glowa to skan CC0 (skoczek/czlowiek.py), ubrania sa zbudowane od zera z pol odleglosci (sdf.py), juz w docelowej pozie.
Uzycie: python kibic.py <katalog wyjsciowy> [osoba ...]   (bez numerow: wszystkie). Atlas sklada kibic_atlas.py.
Trzy obrazy na kafel: kolor z zacienieniem, normalna z maska czapki, maska kurtki. Gra barwi czapki i kurtki osobno dla kazdego."""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'skoczek')]

import bpy
import numpy as np

import common
import czlowiek
from sdf import V, ball, mesh, tube, turn, unit

VIEWS = (0, 35, 70, 110, 180)                       # stopnie od przodu, reszte stron daje odbicie
POSES = ('stoi', 'klaszcze', 'rozklada', 'w_gore')  # piata, "za_glowe", ma tylko widok z przodu
TALL, WIDE, CELL = 2.3, 1.15, (128, 256)            # metry i piksele kafla
OVER = 3                                            # nadprobkowanie
STEP = .011

# rece: lokiec i nadgarstek lewej strony dla postaci o barkach na 1,44 m
ARMS = {'stoi': ((-.065, .275, 1.155), (.12, .205, .965)), 'klaszcze': ((.10, .30, 1.17), (.335, .035, 1.33)), 'rozklada': ((.07, .345, 1.19), (.32, .25, 1.36)),
        'w_gore': ((.07, .335, 1.63), (.10, .40, 1.90)), 'za_glowe': ((.13, .375, 1.56), (.02, .155, 1.735))}
SKIN, LIP, HAIR = (.62, .40, .29), (.45, .20, .17), ((.05, .032, .022), (.17, .095, .045), (.36, .24, .11), (.03, .025, .022), (.24, .13, .06), (.09, .055, .035))

PEOPLE = [
    # krotka puchowka, czapka z pomponem, dzinsy
    dict(coat='puch', hem=.86, bulk=1.12, legs=(.045, .07, .125), boots=(.10, .065, .04), hat='pompon', gloves=(.03, .03, .035), size=1.0, scarf=None),
    # dlugi plaszcz, szal, rozpuszczone wlosy
    dict(coat='plaszcz', hem=.56, bulk=.93, legs=(.025, .025, .03), boots=(.05, .035, .028), hat='gladka', gloves=(.09, .02, .02), size=.95, scarf=(.55, .55, .55), hair=True),
    # kurtka narciarska dwukolorowa, szerokie spodnie, gogle na czapce
    dict(coat='narciarska', hem=.80, bulk=1.05, legs=(.05, .052, .058), boots=(.14, .14, .145), hat='gogle', gloves=(.025, .025, .028), size=1.02, scarf=None, wide=1.22),
    # parka z futrem przy kapturze, uszatka, broda
    dict(coat='parka', hem=.70, bulk=1.16, legs=(.075, .06, .045), boots=(.13, .085, .045), hat='uszatka', gloves=(.10, .065, .035), size=1.03, scarf=None, beard=True),
    # dziecko w kombinezonie
    dict(coat='puch', hem=.84, bulk=1.16, legs=None, boots=(.06, .07, .10), hat='pompon', gloves=(.35, .06, .05), size=.76, scarf=(.72, .72, .72), head=1.24, wide=1.18),
    # kibic klubowy: szalik nad glowa
    dict(coat='gladka', hem=.84, bulk=1.0, legs=(.03, .033, .04), boots=(.035, .033, .033), hat='pasy', gloves=(.045, .045, .05), size=.98, scarf='pasy', raised=True),
]


def wobble(p, seed, scale):
    """Tani szum: kilka skosnych fal, wartosci ok. -1..1."""
    r = np.random.default_rng(seed); s = 0
    for k in range(5):
        d = unit(r.normal(size=3)) * scale * (1 + .55 * k); s = s + np.sin(p @ d + r.uniform(0, 6.3) + 1.7 * np.sin(p @ (d[[1, 2, 0]] * .6))) / (1 + .4 * k)
    return s / 2.6


def swell(shape, how, room=.03):
    """Bryla napuchnieta o how(p) metrow."""
    field, lo, hi = shape
    return (lambda p: field(p) - how(p)), lo - room, hi + room


def quilt(a, b, gap, deep):
    """Pikowanie: poprzeczne waleczki puchu miedzy szwami co gap metrow."""
    a, b = V(*a), V(*b); d = unit(b - a)
    return lambda p: deep * (np.sqrt(np.abs(np.sin(((p - a) @ d) * math.pi / gap))) - .75)


def creases(seed, deep, scale=26):
    """Zalamania materialu: ostre z jednej strony, lagodne z drugiej."""
    return lambda p: deep * (1 - 2 * np.abs(wobble(p, seed, scale)) ** .7)


class Figure:
    """Zbiera czesci: wierzcholki, trojkaty, kolor i maski (kurtka, czapka) na wierzcholek."""
    def __init__(self): self.v, self.f, self.c, self.m, self.n = [], [], [], [], 0

    def add(self, geometry, color, coat=0., hat=0.):
        v, f = geometry; k = len(v)
        full = lambda x, w: np.broadcast_to(np.asarray(x(v) if callable(x) else x, float).reshape((-1, w) if callable(x) else (1, w)), (k, w))
        self.v.append(v); self.f.append(np.asarray(f) + self.n); self.c.append(full(color, 3)); self.m.append(np.hstack([full(coat, 1), full(hat, 1)])); self.n += k


def head_scan():
    v, f, w, _ = czlowiek.body()
    keep = (w['head'] + w['neck']) > .5
    tri = np.concatenate([f[:, [0, 1, 2]], f[f[:, 3] >= 0][:, [0, 2, 3]]]); tri = tri[keep[tri].all(1)]
    used, at = np.unique(tri, return_inverse=True)
    return v[used], at.reshape(-1, 3)


def face_paint(p, beard):
    """Skora, usta, brwi i cien oczu; policzki i nos czerwiensze od mrozu."""
    x, y, z = p.T; c = np.tile(np.array(SKIN), (len(p), 1)); at = lambda cy, cz, ry, rz: np.exp(-(((np.abs(y) - cy) / ry) ** 2 + ((z - cz) / rz) ** 2)) * (x > .02)
    c *= (1 + .16 * at(.045, 1.622, .02, .016) + .2 * at(0, 1.622, .012, .012))[:, None] * np.array([1.08, .93, .9]) ** (at(.045, 1.622, .022, .018) + at(0, 1.62, .014, .014))[:, None]
    mix = lambda k, to: c * (1 - k[:, None]) + np.array(to) * k[:, None]
    c = mix(np.clip(1.2 * at(0, 1.588, .024, .0065), 0, .85), LIP)
    c = mix(np.clip(1.1 * at(.034, 1.651, .015, .0065), 0, .8), (.06, .045, .04))
    c = mix(np.clip(1.2 * at(.034, 1.673, .02, .0055), 0, .75), (.09, .055, .035))
    if beard is not None:
        k = np.clip((1.605 - z) / .012, 0, 1) * np.clip((z - 1.525) / .02, 0, 1) * np.clip((x + .02) / .03, 0, 1) * (1 - np.clip(1.4 * at(0, 1.588, .022, .006), 0, 1))
        k = np.maximum(k, np.clip((np.abs(y) - .055) / .01, 0, 1) * np.clip((1.64 - z) / .02, 0, 1) * (x > -.01) * (z > 1.53)); c = mix(k * .92, beard)
    return c


def build(who, pose, scan):
    q, r = PEOPLE[who], Figure(); seed = who * 31 + 7; wide, bulk = q.get('wide', 1), q['bulk']
    hair = HAIR[who]; rng = np.random.default_rng(seed + sorted(ARMS).index(pose))
    # kazda poza troche krzywa, bo nikt nie stoi jak zolnierz
    jitter = lambda a, k=.018: np.array(a) + rng.uniform(-k, k, 3)
    # --- nogi i buty ---
    legs = []
    for s, (kx, ax) in ((1, (.05, .02)), (-1, (.0, -.05))):
        hip, knee, ankle = V(0, s * .092, .90), V(kx, s * .122, .50), V(ax, s * .145, .10)
        legs += [(tube(hip, knee, [(-.1, .105 * wide, .115 * wide, .10 * wide, .10 * wide), (.45, .085 * wide, .088 * wide, .082 * wide, .082 * wide), (1, .064 * wide, .066 * wide, .064 * wide, .064 * wide)]), .02),
                 (tube(knee, ankle, [(0, .064 * wide, .066 * wide, .064 * wide, .064 * wide), (.45, .06 * wide, .072 * wide, .064 * wide, .064 * wide), (1.02, .078 * wide, .088 * wide, .076 * wide, .076 * wide)]), .03)]
        boot = [(tube(ankle + V(0, 0, .11), ankle + V(0, 0, -.03), [(0, .05, .056, .05, .05), (1, .06, .066, .053, .053)]), .02),
                (tube(ankle + V(-.055, 0, -.05), ankle + V(.155, s * .03, -.062), [(0, .045, .04, .045, .045), (.5, .05, .036, .05, .05), (1, .032, .034, .042, .042)], front=(0, 0, 1)), .03)]
        r.add(mesh(boot, STEP * .8), lambda p, b=q['boots']: np.where(p[:, 2:3] < .022, .03, 1) * np.array(b))
    fold = creases(seed, .008 * wide, 30)
    one = q['legs'] is None                                      # kombinezon: nogi w barwie kurtki
    under = ((lambda p: q['hem'] + .035 - p[..., 2]), V(-1, -1, 0), V(1, 1, 2))   # pod kurtka nog nie ma, wiec nic jej nie przebija
    r.add(mesh([(swell(s, fold), k) for s, k in legs], STEP, carve=[(under, .002)]), (.55, .55, .55) if one else q['legs'], coat=1. if one else 0.)

    # --- kurtka ---
    hem, kind = q['hem'], q['coat']; long = hem < .7
    puff = kind == 'puch'; B = lambda *a: [x * bulk for x in a]
    body = [(-.02, *B(.152, .158, .205 + .03 * long, .205 + .03 * long)), (.32, *B(.142, .14, .178, .178)), (.62, *B(.15, .142, .192, .192)), (.86, *B(.125, .13, .195, .195)), (1, *B(.08, .085, .105, .105))]
    if long: body = [(0, *B(.185, .18, .235, .235)), (.42, *B(.155, .16, .205, .205)), (.60, *B(.138, .135, .172, .172)), (.80, *B(.148, .14, .19, .19)), (.93, *B(.122, .128, .193, .193)), (1, *B(.08, .085, .105, .105))]
    lean = {'stoi': 0, 'klaszcze': .02, 'rozklada': .015, 'w_gore': -.03, 'za_glowe': .035}[pose]
    lo, hi = V(0, 0, hem), V(lean, 0, 1.50); trunk = tube(lo, hi, body, n=2.3, cap=(.12, .5))
    fat = quilt(lo, hi, .088, .017) if puff else creases(seed + 1, .007, 20)
    soft = creases(seed + 2, .004, 40); parts = [(swell(trunk, lambda p: fat(p) + soft(p)), 0)]; ends = []
    raised = pose == 'w_gore'
    for s in (1, -1):
        e, w = (jitter(x) * V(1, s, 1) for x in ARMS[pose]); sh = V(lean, s * .175 * bulk ** .5, 1.425 + .045 * raised)
        t = .058 * bulk
        for a, b, rows in ((sh, e, [(0, t * 1.38, t * 1.38, t * 1.3, t * 1.3), (1, t * 1.12, t * 1.12, t * 1.12, t * 1.12)]), (e, w, [(0, t * 1.12, t * 1.12, t * 1.12, t * 1.12), (.5, t * 1.08, t * 1.08, t * 1.08, t * 1.08), (1, t * .78, t * .78, t * .78, t * .78)])):
            how = quilt(a, b, .075, .013) if puff else creases(seed + 3 + s, .0065, 34)
            parts.append((swell(tube(a, b, rows, front=(0, 0, 1) if abs((b - a)[2]) < .1 else (1, 0, 0), cap=(1, .35)), how), .035))
        ends.append((e, w))
    neck = V(lean + .005, 0, 1.52); parts.append((tube(neck + V(-.005, 0, -.06), neck + V(.008, 0, .055), [(0, .09, .092, .09, .09), (1, .083, .08, .078, .078)], cap=.3), .02))
    if kind in ('parka', 'narciarska', 'gladka'):                # kaptur na plecach
        parts.append((swell(ball(neck + V(-.115, 0, -.015), (.062, .125, .075)), creases(seed + 9, .006, 40)), .03))
    skin_cut = [(tube(neck + V(.01, 0, -.02), neck + V(.02, 0, .2), [(0, .062, .062, .062, .062), (1, .085, .08, .08, .08)]), .01)]

    def coat_color(p):
        x, y, z = p.T; c = np.full(len(p), .62); on = np.abs(y) < .2; front = (x > .02) & on
        zip_ = np.exp(-((y - .004 * np.sin(z * 30)) / .006) ** 2) * front; c *= 1 - .75 * zip_
        if puff: c *= 1 - .3 * np.exp(-(np.sin((z - hem) * math.pi / .088) / .16) ** 2) * on                       # szwy
        for h, y0 in ((hem + .13, .105), (hem + .13, -.105)):                                                       # kieszenie
            c *= 1 - .45 * np.exp(-(((np.abs(y) - .115) / .008) ** 2)) * front * (np.abs(z - h) < .055)
        if kind == 'narciarska': c = np.where((z > 1.33) | (np.abs(y) > .215), c * .42, c)
        if kind == 'gladka': c = np.where((z < 1.30) & (z > 1.235) & on, 1.0, c)
        if kind == 'plaszcz': c *= 1 - .6 * np.exp(-((z - 1.075) / .016) ** 2) * on                                  # pasek
        return np.repeat(np.clip(c, 0, 1)[:, None], 3, 1)
    r.add(mesh(parts, STEP, carve=skin_cut), coat_color, coat=1.)
    if kind == 'parka':                                          # futro przy kapturze
        ring = lambda p: .012 * wobble(p, seed + 4, 120)
        a = [neck + V(-.10, s * .0, .055) for s in (1,)]; pts = [neck + V(.055, s * .075, -.035) for s in (1, -1)]
        r.add(mesh([(swell(tube(a[0], p, [(0, .034, .034, .034, .034), (.5, .036, .036, .036, .036), (1, .026, .026, .026, .026)], front=(0, 0, 1)), ring), .03) for p in pts], STEP * .8), lambda p: (.30 + .12 * wobble(p, 3, 150))[:, None] * np.array([1.05, .88, .66]))

    # --- rekawice ---
    for (e, w), s in zip(ends, (1, -1)):
        d = unit(w - e); palm = w + d * .065
        if pose == 'stoi' and who in (0, 5): continue             # rece w kieszeniach
        up = V(0, 0, 1) if pose in ('klaszcze', 'rozklada') else d
        flat = tube(w - d * .01, w + unit(d + up * .8 * (pose in ('klaszcze', 'rozklada'))) * .15, [(0, .036, .036, .036, .036), (.45, .05, .05, .034, .034), (1, .036, .036, .026, .026)], front=(1, 0, 0) if raised else (0, 0, 1))
        thumb = ball(palm + V(.02, -s * .03, .02), (.02, .02, .036))
        r.add(mesh([(swell(flat, lambda p: .003 * wobble(p, seed, 60)), 0), (thumb, .025)], STEP * .7), q['gloves'])

    # --- glowa ---
    big = q.get('head', 1); v, f = scan; base = V(-.011, 0, 1.53); tip = {'w_gore': -9, 'za_glowe': 7, 'stoi': 2}.get(pose, -2) + rng.uniform(-3, 3); yaw = rng.uniform(-9, 9)
    R = turn('z', yaw) @ turn('y', tip); put = lambda p: (p - base) @ R.T * big + base + V(lean, 0, .01)
    back = lambda p: ((p - base - V(lean, 0, .01)) / big) @ R + base                                                # z powrotem do ukladu glowy
    r.add((put(v), f), lambda p: face_paint(back(p), hair if q.get('beard') else None))
    hd = lambda *parts, step=STEP * .75: (lambda g: (put(g[0]), g[1]))(mesh(list(parts), step))
    c, dome = V(-.006, 0, 1.688), (.121, .104, .10)
    kind = q['hat']
    if kind == 'uszatka': c, dome = V(-.006, 0, 1.69), (.126, .11, .105)
    cap = [(ball(c, dome), 0)]
    if kind == 'gladka': cap.append((ball(c + V(-.06, 0, .02), (.09, .085, .085)), .05))
    low = V(.0, 0, 1.672); rib = lambda p: .0028 * np.sin(np.arctan2(p[..., 1], p[..., 0] + .006) * 44)
    cap = [(swell(s, rib), k) for s, k in cap]
    cutter = [((lambda p: (p - V(0, 0, 1.690)) @ V(.16, 0, 1)), c - 1, c + 1)]      # wszystko pod linia czapki
    r_hat = mesh(cap, STEP * .75, carve=[(cutter[0], .004)])
    stripes = lambda p: np.repeat(np.where(np.sin((back(p)[:, 2] - 1.69) * math.pi / .022) > 0, .85, .32)[:, None], 3, 1)
    r.add((put(r_hat[0]), r_hat[1]), stripes if kind == 'pasy' else (.6, .6, .6), hat=1.)
    brim = [(swell(tube(V(.003, 0, 1.676), V(-.004, 0, 1.712), [(0, .124, .117, .108, .108), (.5, .129, .122, .113, .113), (1, .124, .117, .108, .108)], cap=.3), rib), 0)]
    inner = [(tube(V(.004, 0, 1.62), V(-.002, 0, 1.75), [(0, .105, .10, .09, .09), (1, .105, .10, .09, .09)]), .004)]
    g = mesh(brim, STEP * .7, carve=inner); r.add((put(g[0]), g[1]), (.42, .42, .42) if kind != 'pasy' else (.85, .85, .85), hat=1.)
    if kind == 'pompon': r.add(hd((swell(ball(c + V(-.01, 0, .118), (.038, .038, .036)), lambda p: .009 * wobble(p, seed, 170)), 0)), (.86, .86, .84))
    if kind == 'gogle':
        g = mesh([(tube(V(.06, 0, 1.728), V(.118, 0, 1.722), [(0, .036, .034, .078, .078), (1, .03, .028, .068, .068)], front=(0, 0, 1), n=2.6, cap=.25), 0)], STEP * .7); r.add((put(g[0]), g[1]), lambda p: np.where(back(p)[:, :1] > .112, (.75, .30, .05), (.03, .03, .035)))
    if kind == 'uszatka':
        fur = lambda p: .008 * wobble(p, seed + 5, 130)
        for s in (1, -1): r.add(hd((swell(tube(V(-.008, s * .099, 1.70), V(.012, s * .088, 1.565), [(0, .045, .045, .02, .02), (.6, .04, .04, .018, .018), (1, .024, .024, .014, .014)]), fur), 0)), lambda p: (.36 + .1 * wobble(p, 3, 150))[:, None] * np.array([1.05, .9, .7]))
        r.add(hd((swell(ball((.098, 0, 1.728), (.03, .075, .034)), fur), 0)), lambda p: (.36 + .1 * wobble(p, 3, 150))[:, None] * np.array([1.05, .9, .7]))
    if q.get('hair'):
        lock = lambda p: .006 * np.sin(np.arctan2(p[..., 1], p[..., 0] + .03) * 34 + 9 * p[..., 2])
        r.add(hd((swell(ball((-.045, 0, 1.655), (.082, .098, .09)), lock), 0), (swell(tube(V(-.075, 0, 1.64), V(-.085, 0, 1.36), [(0, .05, .05, .092, .092), (.6, .035, .05, .10, .10), (1, .02, .03, .07, .07)]), lock), .04),
                 *[(swell(tube(V(-.01, s * .088, 1.66), V(.035, s * .098, 1.40), [(0, .03, .03, .018, .018), (.6, .03, .03, .022, .022), (1, .016, .016, .012, .012)]), lock), .03) for s in (1, -1)]),
              lambda p: (1 + .35 * np.sin(np.arctan2(p[:, 1], p[:, 0] + .03) * 50))[:, None] * np.array(hair) * 1.4)
    else: r.add(hd((ball((-.035, 0, 1.662), (.078, .0925, .075)), 0)), hair)

    # --- szalik ---
    if q['scarf'] is not None:
        club = q['scarf'] == 'pasy'; wool = lambda p: .006 * wobble(p, seed + 6, 55); up = q.get('raised') and raised
        tone = lambda along: (lambda p: np.where((np.sin(along(p) * math.pi / .07) > 0)[:, None], (.80, .78, .74), (.50, .05, .05))) if club else q['scarf']
        if up:                                                   # rozpiety nad glowa miedzy dlonmi
            a, b = (w + unit(w - e) * .07 for e, w in ends); mid = (a + b) / 2 + V(0, 0, -.03)
            band = [(tube(p, k, [(0, .014, .014, .075, .075), (1, .014, .014, .08, .08)], front=(1, 0, 0), n=3), .03) for p, k in ((a + V(0, .09, .01), mid), (b + V(0, -.09, .01), mid))]
            r.add(mesh([(swell(s, lambda p: .003 * wobble(p, 8, 40)), k) for s, k in band], STEP * .7), tone(lambda p: p[:, 1]))
        else:
            ring = [neck + V(.075 * math.cos(t) - .01, .088 * math.sin(t), .012 + .012 * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 9)]
            loop = [(swell(tube(a, b, [(0, .042, .042, .036, .036), (1, .042, .042, .036, .036)], front=(0, 0, 1)), wool), .03) for a, b in zip(ring[:-1], ring[1:])]
            tail = [(swell(tube(neck + V(.105, .03, .0), V(.165 * bulk + lean, .055, 1.22), [(0, .02, .02, .05, .05), (1, .016, .016, .055, .055)], cap=.3), wool), .03), (swell(tube(neck + V(.105, -.02, .0), V(.165 * bulk + lean, -.045, 1.30), [(0, .02, .02, .05, .05), (1, .016, .016, .052, .052)], cap=.3), wool), .03)]
            r.add(mesh(loop + tail, STEP * .8), tone(lambda p: p[:, 2]), hat=0. if club else 1.)      # zwykly szalik jest pod kolor czapki
    return np.concatenate(r.v) * q['size'], np.concatenate(r.f), np.concatenate(r.c), np.concatenate(r.m)


def look():
    """Material bez swiatla, wezel 'tryb' wybiera: 0 kolor z zacienieniem, 1 normalna i maska czapki, 2 maska kurtki."""
    m = bpy.data.materials.new('kibic'); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    new = lambda kind, **v: (n := t.nodes.new(kind), [setattr(n, k, x) for k, x in v.items()])[0]; link = t.links.new
    paint, mask = new('ShaderNodeAttribute', attribute_name='shade'), new('ShaderNodeAttribute', attribute_name='maska')
    ao = new('ShaderNodeAmbientOcclusion', samples=8); ao.inputs['Distance'].default_value = .22
    dark = new('ShaderNodeMapRange'); dark.inputs['To Min'].default_value = .22; link(ao.outputs['AO'], dark.inputs['Value'])
    tone = new('ShaderNodeVectorMath', operation='SCALE'); link(paint.outputs['Color'], tone.inputs[0]); link(dark.outputs[0], tone.inputs['Scale'])
    cam = new('ShaderNodeVectorTransform', vector_type='NORMAL', convert_from='WORLD', convert_to='CAMERA'); link(new('ShaderNodeNewGeometry').outputs['Normal'], cam.inputs[0])
    half = new('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); half.inputs[1].default_value = half.inputs[2].default_value = (.5, .5, .5); link(cam.outputs[0], half.inputs[0])
    a, b, pack, coat = new('ShaderNodeSeparateXYZ'), new('ShaderNodeSeparateXYZ'), new('ShaderNodeCombineXYZ'), new('ShaderNodeCombineXYZ')
    link(half.outputs[0], a.inputs[0]); link(mask.outputs['Vector'], b.inputs[0])
    link(a.outputs[0], pack.inputs[0]); link(a.outputs[1], pack.inputs[1]); link(b.outputs[1], pack.inputs[2])
    for i in range(3): link(b.outputs[0], coat.inputs[i])
    mode = new('ShaderNodeValue', name='tryb'); last = tone.outputs[0]
    for k, s in ((1, pack.outputs[0]), (2, coat.outputs[0])):
        near = new('ShaderNodeMath', operation='COMPARE'); near.inputs[1].default_value, near.inputs[2].default_value = k, .1; link(mode.outputs[0], near.inputs[0])
        mix = new('ShaderNodeMix', data_type='VECTOR'); link(near.outputs[0], mix.inputs[0]); link(last, mix.inputs[4]); link(s, mix.inputs[5]); last = mix.outputs[1]
    glow = new('ShaderNodeEmission'); link(last, glow.inputs[0]); link(glow.outputs[0], new('ShaderNodeOutputMaterial').inputs['Surface'])
    return m, mode


def studio():
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.max_bounces = 0; s.cycles.use_denoising = False
    s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Raw'
    s.render.use_persistent_data = True; s.render.resolution_x, s.render.resolution_y = CELL[0] * OVER, CELL[1] * OVER; s.world = bpy.data.worlds.new('pusty')
    c = bpy.data.objects.new('kamera', bpy.data.cameras.new('kamera')); s.collection.objects.link(c); s.camera = c
    c.data.type = 'ORTHO'; c.data.ortho_scale = TALL; c.data.sensor_fit = 'VERTICAL'
    return s, c


if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); common.reset(); scan = head_scan(); common.reset()
    scene, cam = studio(); mat, mode = look()
    for who in [int(a) for a in sys.argv[2:]] or range(len(PEOPLE)):
        for pose in (*POSES, 'za_glowe'):
            v, f, c, m = build(who, pose, scan); o = common.obj('kibic', v, f, mat); common.set_color(o, c)
            layer = o.data.attributes.new('maska', 'FLOAT_VECTOR', 'POINT'); layer.data.foreach_set('vector', np.hstack([m, np.zeros((len(m), 1))]).ravel().astype(np.float32))
            for i, angle in enumerate(VIEWS if pose != 'za_glowe' else VIEWS[:1]):
                a = math.radians(angle); cam.location = (20 * math.cos(a), 20 * math.sin(a), TALL / 2 - .03); cam.rotation_euler = (math.pi / 2, 0, a + math.pi / 2)
                for k, (name, spp) in enumerate((('kolor', 10), ('normal', 4), ('maska', 4))):
                    mode.outputs[0].default_value = k; scene.cycles.samples = spp; scene.render.filepath = os.path.join(out, f'{who}-{pose}-{i}-{name}.png'); bpy.ops.render.render(write_still=True)
            bpy.data.objects.remove(o)
            print('gotowe', who, pose, len(f), flush=True)
