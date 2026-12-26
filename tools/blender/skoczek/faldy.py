"""Ulozenie kombinezonu w pozach z gry. Kombinezon lezy na ciele z czlowiek.py, cialo przechodzi do pozy
(pozy.json z tools/pozy.mjs), a wynik wraca do pozy z pliku jako poprawki do zwyklego uginania koscmi.
Kolejno: kroj w dwoch gestosciach (6 mm do ukladania, 11 mm do gry), gladkie ulozenie w kazdej pozie (settle), walki pianki w zgieciach (pianka.py):
duze w ksztalcie siatki gry, a dokladne w mapach (wypal.py).
python tools/blender/skoczek/faldy.py [--kroj | --mapy | --siatka]  -> stroj.npz i public/assets/skoczek/faldy-*.webp. Trwa kilka minut, wiec wynik lezy w repo."""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.dirname(HERE), HERE]

import bpy
import numpy as np
from scipy.spatial import cKDTree

import common
import czlowiek
import stroj
import sprzet
import szkielet
import cialo
import luz
import pianka
from cialo import warp
from krawiec import normals
from sdf import V
from sprzet import LIFT

step = szkielet.step
DATA = json.load(open(os.path.join(HERE, 'pozy.json')))
POSES = ('lot', 'dojazd', 'telemark', 'gora')
ORDER = list(DATA['stawy'])
# gra: x w przod, y w gore, z w prawo. Tu: x w przod, y w lewo, z w gore
axes = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)
REST = {n: axes(np.array(p)) - np.array([0, 0, LIFT]) for n, p in DATA['stawy'].items()}
quat = lambda q: np.array([q[3], q[0], -q[2], q[1]])      # w, x, y, z w ukladzie Blendera


def matrix(q):
    w, x, y, z = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])


def part_way(q, k):
    """Obrot w drodze od pozy z pliku (k = 0) do pozy docelowej (k = 1)."""
    q = q if q[0] >= 0 else -q
    a = np.arccos(np.clip(q[0], -1, 1)); s = np.sin(a)
    return np.array([1., 0, 0, 0]) if s < 1e-6 else np.concatenate([[np.cos(a * k)], q[1:] / s * np.sin(a * k)])


def bones(name, k=1.0):
    """{kosc: (kwaternion, macierz, przesuniecie)}: punkt pozy z pliku p trafia do R p + t. Biodra zostaja w miejscu."""
    out, place = {}, {}
    for n in ORDER:
        q = part_way(quat(DATA['pozy'][name]['obrot'][n]), k); R, up = matrix(q), DATA['rodzic'][n]
        place[n] = REST[n] if up is None else place[up] + out[up][1] @ (REST[n] - REST[up])
        out[n] = q, R, place[n] - R @ REST[n]
    return out


def blend(weights, b, n):
    """Zwykle uginanie koscmi, takie jak w grze. -> macierze (n, 3, 3), przesuniecia (n, 3)"""
    M, t = np.zeros((n, 3, 3)), np.zeros((n, 3))
    for k, w in weights.items():
        M += w[:, None, None] * b[k][1]; t += w[:, None] * b[k][2]
    return M, t


def bend(v, weights, b):
    M, t = blend(weights, b, len(v))
    return np.einsum('nij,nj->ni', M, v) + t


def bend_full(v, weights, b):
    """Podwojne kwaterniony: staw nie traci objetosci, wiec cialo pod tkanina jest pelne."""
    real, dual, first = np.zeros((len(v), 4)), np.zeros((len(v), 4)), None
    for k, w in weights.items():
        q, _, t = b[k]
        first = q if first is None else first
        if q @ first < 0: q = -q
        d = .5 * np.array([-t @ q[1:], *(t * q[0] + np.cross(t, q[1:]))])
        real += w[:, None] * q; dual += w[:, None] * d
    size = np.linalg.norm(real, axis=1, keepdims=True); real /= size; dual /= size
    w, r, dw, dr = real[:, :1], real[:, 1:], dual[:, :1], dual[:, 1:]
    p = v + 2 * np.cross(r, np.cross(r, v) + w * v)
    return p + 2 * (w * dr - dw * r + np.cross(r, dr))


def quads(o):
    f = np.full((len(o.data.polygons), 4), -1)
    for i, p in enumerate(o.data.polygons): f[i, :len(p.vertices)] = p.vertices[:4]
    return f


FINE, GAME = 66000, 16500        # ile czworokatow ma kroj do symulacji i siatka gry


def biggest(v, f):
    """Sama powloka: w kroku miedzy udami zostawal czasem zamkniety pecherzyk w srodku bryly."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    f = np.asarray(f); i = np.concatenate([f[:, 0]] * (f.shape[1] - 1)); j = np.concatenate([f[:, k] for k in range(1, f.shape[1])])
    part = connected_components(coo_matrix((np.ones(len(i)), (i, j)), (len(v), len(v))), directed=False)[1]; f = f[part[f[:, 0]] == np.bincount(part[f[:, 0]]).argmax()]
    used, at = np.unique(f, return_inverse=True); return np.asarray(v)[used], at.reshape(f.shape)


def cut_out(faces):
    """Kroj: otwarta powierzchnia z rownych czworokatow. -> wierzcholki, sciany, wagi kosci"""
    v, f, w, _ = czlowiek.body()
    a, b = biggest(*stroj.shell(luz.drape(v, w, czlowiek.edges(f)), f))
    common.reset(); o = common.obj('stroj', a, b); common.apply(o, 'SMOOTH', iterations=8, factor=.5)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.quadriflow_remesh(mode='FACES', target_faces=faces, use_mesh_symmetry=False, use_preserve_sharp=False, use_preserve_boundary=False, smooth_normals=True, seed=1)
    a, b = common.arrays(o)[0], quads(o)
    # zaslepki na nadgarstkach, szyi i dole nogawek znikaja, zostaja dziury na rece, glowe i buty
    lid = stroj.lids(a)[b].max(1) > stroj.SPARE - .003
    b = b[~lid]; used, at = np.unique(b, return_inverse=True); a, b = a[used], at.reshape(-1, 4)
    common.bpy.data.objects.remove(o); o = common.obj('stroj', a, b)
    # do zderzen wystarczy lzejsze cialo
    thin = common.obj('cialo', v, [[i for i in q if i >= 0] for q in f.tolist()]); common.apply(thin, 'DECIMATE', ratio=.13)
    c, d = common.arrays(thin); near = cKDTree(v).query(c)[1]
    return c, d, {k: x[near] for k, x in w.items()}, a, b, szkielet.smooth(o, szkielet.suit_weights(a))


def boots():
    """Buty do zderzen z nogawka. -> wierzcholki, trojkaty, wagi"""
    v, f = sprzet.boot(.007); f = stroj.tri(np.array([list(q) + [-1] * (4 - len(q)) for q in f])); vs, fs, ws = [], [], {}
    for side, s in (('L', 1), ('R', -1)):
        high = 1 - szkielet.cuff(v[:, 2]); fs.append(f[:, ::s] + len(v) * len(vs)); vs.append(v * V(1, s, 1))
        for bone, w in (('shin_', high), ('foot_', 1 - high)): ws[bone + side] = np.concatenate([w if k == side else 0 * w for k in 'LR'])
    return np.concatenate(vs), np.concatenate(fs), ws


def threads(f, n):
    """Nitki tkaniny z siatki czworokatow. -> pary: krawedzie, przekatne, punkty odlegle o dwie i cztery krawedzie wzdluz tej samej nitki."""
    q = f[f[:, 3] >= 0]
    e = np.unique(np.sort(np.concatenate([q[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0)
    cross = np.concatenate([q[:, [0, 2]], q[:, [1, 3]]])
    # naprzeciwko siebie leza ci sasiedzi, ktorych nie laczy zadna wspolna sciana
    near = [[] for _ in range(n)]
    for a, b in e: near[a].append(b); near[b].append(a)
    same = {(min(a, b), max(a, b)) for a, b in cross.tolist()}
    ahead = {}
    for i, around in enumerate(near):
        for a in around:
            far = [b for b in around if b != a and (min(a, b), max(a, b)) not in same]
            if len(far) == 1: ahead[a, i] = far[0]
    def walk(a, i, steps):
        for _ in range(steps):
            a, i = i, ahead.get((a, i))
            if i is None: return None
        return i
    pairs = lambda k: np.array(sorted({(min(a, z), max(a, z)) for a, i in ahead if (z := walk(a, i, k - 1)) is not None and z != a}))
    return e, cross, pairs(2), pairs(4)


SLACK = .0           # zapas materialu ponad kroj: stroj jest szyty na miare, a pianka i tak sie rozciaga
STIFF = {'krawedz': 1.0, 'przekatna': .6, 'dwie': .9, 'cztery': .8}


# m na krok ukladania: w locie powietrze wchodzi przez pianke od przodu i lekko wypycha material z tylu, od posladkow do lydek
PUFF, AWAY = {'lot': .00002}, .016         # AWAY: m, dalej od ciala material juz nie odejdzie; za kolanem idzie prosto, wiec tam moze dalej


def puff(a):
    """Gdzie material sie wydyma: tyl nogawek, siedzenie i krzyz, rekawy od spodu. 0..1"""
    x, y, z = a[:, 0], np.abs(a[:, 1]), a[:, 2]; sleeve = step(y, .26, .34) * step(z, .85, .95)
    legs = step(-x, -.03, .035) * step(z, .16, .34) * (1 - step(z, .9, 1.04)) * (1 - sleeve)
    return legs + .5 * sleeve * step(-x, -.02, .03)


def settle(name, rounds=400):
    """Kombinezon zaczyna ugiety samymi koscmi, ale pamieta wymiary z kroju: za krotkie miejsca sie rozciagaja, a nadmiar w zgieciach sklada sie w faldy.
    Pianka jest sztywna w zgieciu, dlatego trzymaja ja tez punkty odlegle o dwie i cztery krawedzie. -> gladkie ulozenie, na ktorym pianka.py kladzie walki"""
    d = np.load(TEMP); f, a, b = d['f'], d['a'], d['b']; n = len(a); v, made = warp(d['v']), warp(a)        # a: miejsce na kroju, made: uszyty stroj na gotowej postaci
    ws = {k[3:]: d[k] for k in d.files if k.startswith('ws_')}; near = cKDTree(made).query(v)[1]; wb = {k: x[near] for k, x in ws.items()}
    pose = bones(name); goal = bend(made, ws, pose); body = .5 * bend_full(v, wb, pose) + .5 * bend(v, wb, pose); out = normals(body, f)
    off = (d['wb_hand_L'] + d['wb_hand_R'] + d['wb_head'] + d['wb_foot_L'] + d['wb_foot_R']) < .5
    body, out, v0, n0 = body[off], out[off], v[off], normals(v, f)[off]
    # nogawka lezy na bucie, a nie na stopie ze skanu
    bv, bf, bw = boots(); low = v0[:, 2] > .2; bp = bend(bv, bw, pose)
    body, out, v0, n0 = np.concatenate([body[low], bp]), np.concatenate([out[low], normals(bp, bf)]), np.concatenate([v0[low], bv]), np.concatenate([n0[low], normals(bv, bf)])
    # w kroju kazde miejsce ma swoj odstep od ciala; w ruchu moze sie zmniejszyc najwyzej do grubosci pianki
    home = cKDTree(v0); reach, under = home.query(made, k=72)          # kazde miejsce zderza sie tylko z ta czescia ciala, na ktorej lezy w kroju
    d0, i0 = reach[:, 0], under[:, 0]; room = np.clip(((made - v0[i0]) * n0[i0]).sum(1) * .6, .002, .03)
    links = [(p, np.linalg.norm(made[p[:, 0]] - made[p[:, 1]], axis=1) * (1 + SLACK), k) for p, k in zip(threads(b, n), STIFF.values())]
    i, j = np.concatenate([p for p, _, _ in links]).T; long = np.concatenate([x for _, x, _ in links]); k = np.concatenate([np.full(len(p), s) for p, _, s in links])
    total = np.bincount(i, k, n) + np.bincount(j, k, n)
    hold = np.clip(1 + stroj.lids(a) / .025, 0, 1) ** 2
    # dol nogawki nie jest przyszyty do buta: z przodu podjezdza po podbiciu, z tylu trzyma go tasma pod pieta
    hold = np.where(a[:, 2] < .3, hold * (.06 + .5 * step(-a[:, 0], .0, .05)), hold); hold = np.maximum(hold, .0015)[:, None]
    x = bend_full(made, ws, pose) + np.random.default_rng(1).normal(size=a.shape) * .0004; last = x.copy()
    wind = puff(a)[:, None] * PUFF.get(name, 0); tris = stroj.tri(b); away_most = AWAY + .028 * np.exp(-((a[:, 2] - .52) / .11) ** 2); blow, free = 0, np.ones((n, 1))
    for r in range(rounds):
        if r % 8 == 0 and name in PUFF: blow = normals(x, tris) * wind * free
        gap = x[j] - x[i]; size = np.linalg.norm(gap, axis=1); push = (gap / size[:, None]) * ((size - long) * .5 * k)[:, None]
        move = np.stack([np.bincount(i, push[:, c], n) - np.bincount(j, push[:, c], n) for c in range(3)], 1) / total[:, None]
        nx = x + move * 1.7 + (x - last) * (.88 if r < rounds - 80 else .5); last = x; x = nx + (goal - nx) * hold + blow
        if r % 4 == 0:
            away = x[:, None] - body[under]; dist = np.einsum('nkc,nkc->nk', away, away); pick = np.argpartition(dist, 3, 1)[:, :3]; at = np.take_along_axis(under, pick, 1)
            deep = room - ((x[:, None] - body[at]) * out[at]).sum(2).mean(1); free = np.clip((away_most - room + deep) / .012, 0, 1)[:, None]; hit = (deep > 0) & (np.take_along_axis(dist, pick, 1).min(1) < .0036)
            side = out[at].mean(1); x[hit] += (side / np.linalg.norm(side, axis=1, keepdims=True).clip(1e-6))[hit] * np.minimum(deep[hit], .01)[:, None]
    return foam(name, tidy(name, x, a, threads(b, n)[0]), a, threads(b, n)[0], rim_links(b), body, out, under, room)


def rim_links(f):
    """Krawedzie na brzegu siatki, czyli takie, ktore maja tylko jedna sciane."""
    e = np.sort(np.concatenate([f[:, [i, (i + 1) % 4]] for i in range(4)]), 1); e, n = np.unique(e, axis=0, return_counts=True); return e[n == 1]


KEEP = {'lot': .3, 'dojazd': .5, 'telemark': .35, 'gora': .2}        # ile zostaje z faldy w samym zgieciu, pod kolanem i w pachwinie


def foam(name, x, a, links, rim, body, out, under, room):
    """Tylko sylwetka: znikaja fale krotsze niz okolo 6 cm, a uda, lydki, posladki i talia zostaja. Zgiecia doklada pianka.py."""
    py, pz = np.abs(a[:, 1]), a[:, 2]; n = len(x)
    # dol nogawki wygladza sie razem z reszta, ale jego brzeg tylko wzdluz samego siebie, wiec tasma nie zabkuje i nie ucieka w gore
    edge = np.zeros(n, bool); edge[rim] = True; edge &= pz < .3; along = rim[edge[rim].all(1)]
    src, dst = np.concatenate([links, links[:, ::-1]]).T; ok = ~edge[dst]; src, dst = np.concatenate([src[ok], along[:, 0], along[:, 1]]), np.concatenate([dst[ok], along[:, 1], along[:, 0]])
    count = np.maximum(np.bincount(dst, minlength=n), 1)[:, None]
    leg = 1 - step(py, .24, .3) * step(pz, .9, 1.0)
    fold = leg * np.maximum(np.exp(-((pz - .51) / .05) ** 2) * step(-a[:, 0], -.01, .03), np.exp(-((pz - .87) / .05) ** 2) * step(a[:, 0], .0, .04))
    free = np.where(pz < .3, 1, np.clip(-stroj.lids(a) / .02, 0, 1)); y = x.copy()
    side = np.where(a[:, 1:2] > 0, 1.0, -1.0) * np.array([0, 1, 0]) + np.array([1, 0, 1]); free = (free * (1 - .75 * np.exp(-(np.linalg.norm(a * side - cialo.ELBOW, axis=1) / .075) ** 2)))[:, None]        # lokiec zostaje kanciasty
    for r in range(150):
        near = np.stack([np.bincount(dst, y[src, i], n) for i in range(3)], 1) / count
        y = y + (near - y) * free * (.5 if r % 2 == 0 else -.514)
    y += (x - y) * (KEEP[name] * fold)[:, None]
    for _ in range(12):         # cialo dalej jest pod spodem
        away = y[:, None] - body[under]; near = np.argpartition(np.einsum('nkc,nkc->nk', away, away), 3, 1)[:, :3]; at = np.take_along_axis(under, near, 1)
        deep = np.clip(room * .7 - ((y[:, None] - body[at]) * out[at]).sum(2).mean(1), 0, .01); side = out[at].mean(1)
        lift = side / np.linalg.norm(side, axis=1, keepdims=True).clip(1e-6) * deep[:, None]; y = y + czlowiek.relax(lift, links, np.full(n, .5), 6)
    return y


def tidy(name, x, a, links):
    """Miejsca, w ktorych kosci skrecaja material tak mocno, ze petla sama sie nie rozplata. Prawdziwy zeslizguje sie, wiec sa wyrownane."""
    px, py, pz = a[:, 0], np.abs(a[:, 1]), a[:, 2]
    # krok z przodu: nogi rozchodza sie w V, a miedzy nimi kosci zmieniaja sie na kilku centymetrach
    fork = (1 - step(py, .05, .1)) * step(pz, .70, .76) * (1 - step(pz, .92, 1.0)) * step(px, -.05, .02)
    x = czlowiek.relax(x, links, fork * .5, 260)
    if name == 'lot':
        # srodek siedzenia: material napiety miedzy posladkami, bez pionowej zakladki
        middle = step(-px, -.01, .03) * (1 - step(py, .075, .12)) * step(pz, .74, .80) * (1 - step(pz, 1.06, 1.16))
        x = czlowiek.relax(x, links, middle * .5, 700)
    if name == 'dojazd':
        # bok biodra: tu obrot o ponad 100 stopni schodzi sie w jednym punkcie i robi wir
        side = step(py, .09, .14) * step(pz, .74, .84) * (1 - step(pz, 1.06, 1.15)) * step(px, -.12, -.05)
        x = czlowiek.relax(x, links, side * .5, 420)
        # pod posladkiem zostaje jedna plytka falda zamiast glebokiej bruzdy, a z boku kolana nie ma rogu
        seat = step(-px, .0, .04) * (1 - step(py, .15, .19)) * step(pz, .60, .68) * (1 - step(pz, .92, 1.0))
        knee = step(py, .12, .15) * step(pz, .42, .47) * (1 - step(pz, .60, .66))
        x = czlowiek.relax(x, links, np.maximum(seat, knee) * .5, 90)
    return x


def back(name, x, a, ws):
    """Poprawka w pozie z pliku, ktora po ugieciu koscmi daje polozenie x."""
    M, t = blend(ws, bones(name), len(a))
    d = x - np.einsum('nij,nj->ni', M, warp(a)) - t
    # w ostrym zgieciu wagi prawie sie znosza, wiec odwrotnosc jest tlumiona, a poprawka ograniczona
    MT = np.swapaxes(M, 1, 2); d = np.linalg.solve(MT @ M + np.eye(3) * .001, np.einsum('nij,nj->ni', MT, d)[..., None])[..., 0]
    size = np.linalg.norm(d, axis=1, keepdims=True)
    return d * np.minimum(1, .3 / np.maximum(size, 1e-9))


def split_up(a, lot, crouch, spread, high):
    """Faldy na staw: { nazwa: poprawka }. Podstawa to lot; kolano i biodro z dojazdu, bark z telemarku, reka z rak nad glowa, kostka z pozy stojacej. Obszary zachodza na siebie miekko."""
    y, z = a[:, 1], a[:, 2]; out, reach = {'podstawa': lot}, np.abs(y) + (z - 1.443) * .36
    limb = step(reach, .1, .2) * step(z, .9, 1.02) * step(np.abs(y), .1, .3)        # sama reka
    for side, s in (('L', 1), ('R', -1)):
        mine, leg = step(y * s, -.03, .03), 1 - limb
        out['kolano_' + side] = (crouch - lot) * (mine * leg * (1 - step(z, .68, .80)))[:, None]
        out['kostka_' + side] = -lot * (mine * leg * (1 - step(z, .22, .36)))[:, None]
        out['biodro_' + side] = (crouch - lot) * (mine * leg * step(z, .68, .80) * (1 - step(z, 1.12, 1.26)))[:, None]
        for n, d in (('bark_', spread), ('reka_', high)): out[n + side] = (d - lot) * (mine * step(z, 1.14, 1.28) * leg + mine * limb)[:, None]
    return out


def calm(x, links, rounds):
    """Znikaja fale krotsze niz kilka oczek siatki, a obwod zostaje."""
    i, j = links.T; n = len(x); count = np.maximum(np.bincount(i, minlength=n) + np.bincount(j, minlength=n), 1)[:, None]
    for r in range(rounds): x = x + (np.stack([np.bincount(i, x[j, c], n) + np.bincount(j, x[i, c], n) for c in range(3)], 1) / count - x) * (.5 if r % 2 == 0 else -.53)
    return x


def span(x, tris, links, where, rounds):
    """Napieta pianka: wygladza material w pozie, ale nigdy do srodka, wiec przeskakuje rowki i zostaje jedna gladka krzywizna."""
    y = x.copy(); up = normals(x, tris)
    for r in range(rounds):
        y = czlowiek.relax(y, links, where * .5, 6)
        if r % 5 == 4: up = normals(y, tris)
        y = y + up * np.maximum(((x - y) * up).sum(1), 0)[:, None] * (.6 * where * (r < rounds - 8))[:, None]
    return y


def seat(a):
    """Posladki, bok biodra i tyl uda pod nimi: w przysiadzie na zdjeciach to jedna wielka krzywizna od krzyza po udo."""
    x, wide, z = a[:, 0], np.abs(a[:, 1]), a[:, 2]
    return step(-x, -.045, .0) * step(z, .66, .76) * (1 - step(z, 1.06, 1.18)) * (1 - (1 - step(wide, .012, .035)) * (1 - step(z, .8, .84)))


def groin(a):
    """Pachwina i podbrzusze: w przysiadzie sa miedzy udami a brzuchem. Tam material idzie najkrotsza droga, inaczej wychodzi miedzy nogami przez siedzenie."""
    x, z = a[:, 0], a[:, 2]
    return step(x, -.03, .03) * step(z, .73, .80) * (1 - step(z, .98, 1.07))


def pit(a):
    """Bark i pacha: tu poprawka z lotu zostaje cala, bo reka wzdluz ciala sciska material tak samo w locie, na rozbiegu i w staniu."""
    wide, z = np.abs(a[:, 1]), a[:, 2]
    return step(wide, .085, .13) * (1 - step(wide, .27, .32)) * step(z, 1.16, 1.24) * (1 - step(z, 1.5, 1.56))


TEMP, MESH = (os.path.join(os.environ.get('TMPDIR', '/tmp'), f'halny-{n}.npz') for n in ('stroj', 'siatka'))
OUT = os.path.join(HERE, 'stroj.npz')
MAPS = os.path.join(HERE, '..', '..', '..', 'public', 'assets', 'skoczek')


def together(jobs):
    """Kilka krokow naraz, kazdy w swoim procesie."""
    run = [subprocess.Popen([sys.executable, *j], stdout=subprocess.DEVNULL, env={**os.environ, 'OMP_NUM_THREADS': '1'}) for j in jobs]
    if any([p.wait() for p in run]): sys.exit('ukladanie materialu padlo')


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == '--poza':
        np.save(f'{TEMP}.{sys.argv[2]}.gladko.npy', settle(sys.argv[2])); sys.exit()
    if len(sys.argv) > 2 and sys.argv[1] == '--gestosc':
        v, f, wb, a, b, ws = cut_out(int(sys.argv[2]))
        np.savez(sys.argv[3], v=v, f=f, a=a, b=b, **{f'wb_{k}': x for k, x in wb.items()}, **{f'ws_{k}': x for k, x in ws.items()}); sys.exit()
    import wypal
    if not {'--mapy', '--siatka'} & set(sys.argv):
        if '--kroj' in sys.argv or not (os.path.exists(TEMP) and os.path.exists(MESH)): together([[__file__, '--gestosc', str(FINE), TEMP], [__file__, '--gestosc', str(GAME), MESH]])
        together([[__file__, '--poza', n] for n in POSES])
    big, d = np.load(TEMP), np.load(MESH); a, b = d['a'], d['b']; ws = {k[3:]: d[k] for k in d.files if k.startswith('ws_')}; links = threads(b, len(a))[0]
    faces = stroj.tri(big['b']); hit, w = wypal.place(a, big['a'], faces); w = np.clip(w, 0, 1); w /= w.sum(1, keepdims=True)
    dense = {n: np.load(f'{TEMP}.{n}.gladko.npy').astype(float) for n in POSES}
    laid = {n: calm(np.einsum('nk,nkc->nc', w, dense[n][faces[hit]]), links, 8) for n in POSES}
    flat, tris = laid, stroj.tri(b)
    # ukladanie przesuwa material o milimetry takze wzdluz powierzchni i szwy falowaly: ta czesc przesuniecia ma byc lagodna, ksztalt zostaje
    for n in POSES:
        goal = bend(warp(a), ws, bones(n)); up = normals(flat[n], tris); d = flat[n] - goal; out = up * (d * up).sum(1, keepdims=True); flat[n] = goal + out + czlowiek.relax(d - out, links, np.full(len(a), .5), 70)
    flat['dojazd'] = span(czlowiek.relax(flat['dojazd'], links, groin(a) * .5, 500), tris, links, seat(a), 60)
    for n in POSES: flat[n] = span(flat[n], tris, links, pit(a) * .9, 20)
    # do siatki idzie to, co miesci sie w jej oczkach; reszte dorysowuja mapy
    laid = {n: flat[n] + normals(flat[n], tris) * czlowiek.relax(pianka.height(a, n)[:, None], links, np.full(len(a), .5), 2) for n in POSES}
    done = {n: czlowiek.relax(back(n, laid[n], a, ws), links, np.full(len(a), .5), 2) for n in POSES}
    # wyprostowane cialo prawie nie zgina materialu, wiec poprawka z lotu ma byc plynna: bez tego na brzuchu, plecach i przy pasze zostawaly walki po wyrownaniu skretu kosci
    ease = .5 * (1 - np.exp(-((a[:, 2] - .8) / .09) ** 2) * np.exp(-(a[:, 1] / .1) ** 2)) * np.clip(stroj.hem(a) / .06, 0, 1) * (1 - .95 * pit(a)); done['lot'] = czlowiek.relax(done['lot'], links, ease, 300)
    smooth = bend(warp(a) + done['lot'], ws, bones('lot')); done['lot'] = back('lot', smooth + normals(smooth, tris) * pianka.spans(a, 'lot')[:, None], a, ws)          # dlugie grzbiety luzu maja byc w sylwetce, a nie tylko w mapie
    parts = split_up(a, *[done[n] for n in POSES]); uv, part = wypal.unwrap(a, b)
    np.savez_compressed(OUT, v=a.astype(np.float32).round(5), f=b.astype(np.int32), uv=uv.round(5), plat=part.astype(np.int8), **{k: x.astype(np.float16) for k, x in parts.items()}, **{f'waga_{k}': x.astype(np.float16) for k, x in ws.items()})
    low = {n: bend(warp(a) + done[n], ws, bones(n)) for n in POSES}
    flat['lot'] = smooth          # w locie i w staniu mapa ma dokladac tylko walki pianki, a nie to, co wygladzilo ease
    for n in POSES: print(n, 'sredni blad po powrocie (mm):', round(float(np.linalg.norm(low[n] - laid[n], axis=1).mean()) * 1000, 2))
    print(os.path.getsize(OUT) // 1000, 'kB'); tris, corner, _ = wypal.corners(b, uv)
    if '--siatka' in sys.argv: sys.exit()          # sama siatka, bez map
    wypal.bake(a, tris, corner, low, flat, os.path.abspath(MAPS))
