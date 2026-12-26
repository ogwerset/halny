"""Luz kombinezonu: zanim stroj.py zdejmie bryle z ciala, nogi, rece i biodra dostaja ksztalt uszytego materialu.
Skrojony stroj to prosta rura: idzie od najszerszego miejsca do najszerszego, wiec nie widac pod nim lydki, kolana ani rowka miedzy posladkami. Do tego dochodzi zapas w obwodzie z przepisow FIS (docs/ZRODLA.md).
Szerokosci porownane ze zdjeciami zawodnikow w locie, na odjezdzie i na kontroli sprzetu (raport 36)."""
import numpy as np
from scipy.ndimage import gaussian_filter

from czlowiek import relax
from cialo import ANKLE, ELBOW, HIP, KNEE, SHOULDER, WRIST
from sdf import V, unit

LEG, ARM, TRUNK = .036, .022, .026       # m zapasu w obwodzie: nogawka (przepisy 2-5 cm), rekaw i tulow (2-4 cm)
CUFF = .011                              # m: dol nogawki jest prawie tak szeroki jak lydka i luzno lezy na cholewce buta
TURNS, ALONG = 72, .006                  # na ile czesci dzieli sie obwod i co ile m w dlugosci
step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def hull(r):
    """Material napiety wzdluz rury: miedzy szerokimi miejscami idzie prosto. r: promienie wzdluz kosci. -> gorna otoczka"""
    n, keep = np.arange(len(r)), []
    for i in n:
        while len(keep) > 1 and (r[keep[-1]] - r[keep[-2]]) * (i - keep[-2]) <= (r[i] - r[keep[-2]]) * (keep[-1] - keep[-2]): keep.pop()
        keep.append(i)
    return np.interp(n, keep, r[keep])


def tube(s, a, r, long, most, round_):
    """O ile m odsunac punkty (s wzdluz, a kat, r promien), zeby powstala rura. most: najwyzej tyle m material przeskakuje nad wglebieniem, round_: ile z rownego kola."""
    rows, cols = int(np.ceil(long / ALONG)) + 1, TURNS; i = np.clip(np.rint(s / ALONG).astype(int), 0, rows - 1); j = np.rint(a / (2 * np.pi) * cols).astype(int) % cols
    total, count = np.zeros((rows, cols)), np.zeros((rows, cols)); np.add.at(total, (i, j), r); np.add.at(count, (i, j), 1)
    soft = lambda x: gaussian_filter(x, (1.2, 1.2), mode=('nearest', 'wrap')); map_ = soft(total) / np.maximum(soft(count), 1e-6)
    cover = np.stack([hull(map_[:, k]) for k in range(cols)], 1); want = map_ + most * np.tanh((cover - map_) / most)
    want = want + (want.mean(1, keepdims=True) - want) * round_; want = gaussian_filter(np.maximum(want, map_), (2.5, 2), mode=('nearest', 'wrap'))
    x, y = s / ALONG, a / (2 * np.pi) * cols; i, j = np.clip(np.floor(x).astype(int), 0, rows - 2), np.floor(y).astype(int); u, w = np.clip(x - i, 0, 1), y - j; more = want - map_
    at = lambda p, q: more[p, q % cols]
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w


def legs(v):
    """Nogawki: proste od pol uda do buta."""
    out = v.copy()
    for s in (1, -1):
        q = v * V(1, s, 1); mine = (q[:, 1] > 0) & (q[:, 2] < .86) & (q[:, 2] > .1) & (q[:, 1] < .32)
        x, y, z = q[mine].T; zs = [ANKLE[2], KNEE[2], HIP[2]]; cx, cy = np.interp(z, zs, [ANKLE[0] + .004, KNEE[0] - .004, HIP[0] + .012]), np.interp(z, zs, [ANKLE[1], KNEE[1], HIP[1] + .004])
        dx, dy = x - cx, y - cy; r = np.hypot(dx, dy).clip(1e-4); more = tube(z - .1, np.arctan2(dy, dx) % (2 * np.pi), r, .76, .0055, .2) + LEG / (2 * np.pi)
        more = more + CUFF * (1 - step(z, .2, .34)); more *= (1 - step(z, .72, .85)) * step(z, .06, .12) * (1 - .8 * np.maximum(-dy / r, 0) * step(z, .5, .68)); p = q[mine]; p[:, 0] += dx / r * more; p[:, 1] += dy / r * more
        p[:, 1] = np.where(z < .8, np.maximum(p[:, 1], np.minimum(y, .012)), p[:, 1]); out[mine] = p * V(1, s, 1)          # nogawki sie nie stykaja
    return out


def sleeves(v, w):
    """Rekawy: jedna rura od miesnia barku do nadgarstka."""
    out = v.copy(); up, fore = unit(ELBOW - SHOULDER), unit(WRIST - ELBOW); la, lb = np.linalg.norm(ELBOW - SHOULDER), np.linalg.norm(WRIST - ELBOW)
    for side, s in (('_L', 1), ('_R', -1)):
        q = v * V(1, s, 1); a, b = (q - SHOULDER) @ up, (q - ELBOW) @ fore; low = a > la
        along = np.where(low, la + b, a); mine = (w['upperarm' + side] + w['forearm' + side] + w['hand' + side] > .5) & (along > .09) & (along < la + lb + .03) & (q[:, 1] > .2)
        t, k = along[mine], low[mine][:, None]; axis = np.where(k, ELBOW + np.outer(t - la, fore), SHOULDER + np.outer(t, up)); way = np.where(k, np.cross([1., 0, 0], fore), np.cross([1., 0, 0], up)); way *= np.sign(way[:, 1:2])
        d = q[mine] - axis; dx, dy = d[:, 0], (d * way).sum(1); r = np.hypot(dx, dy).clip(1e-4); more = tube(t - .09, np.arctan2(dy, dx) % (2 * np.pi), r, la + lb - .06, .003, .25) + ARM / (2 * np.pi)
        more *= step(t, .12, .2) * (1 - .5 * step(t, la + lb - .07, la + lb)); p = q[mine]; p[:, 0] += dx / r * more; p += (way * (dy / r * more)[:, None]); out[mine] = p * V(1, s, 1)
    return out


def trunk(v, w):
    """Biodra, pas i klatka: w poziomie material opina najdalsze punkty, wiec znika rowek miedzy posladkami i wciecie krzyza."""
    arm = sum(w[k + s] for k in ('upperarm', 'forearm', 'hand') for s in ('_L', '_R')); x, y, z = v.T
    mine = (z > .76) & (z < 1.46) & (np.abs(y) < .23) & (arm < .5); dx, dy = x[mine] + .005, y[mine]; r = np.hypot(dx, dy).clip(1e-4); a = np.arctan2(dy, dx); order = np.linspace(-np.pi, np.pi, TURNS, endpoint=False)
    more = np.zeros(mine.sum()); zs = np.arange(.76, 1.47, .01); rows = []
    for h in zs:
        near = np.abs(z[mine] - h) < .008; p = np.stack([dx[near], dy[near]], 1); rows.append(np.max(p @ np.stack([np.cos(order), np.sin(order)]), 0) if near.sum() > 8 else np.full(TURNS, np.nan))       # podparcie: jak daleko siega cialo w kazda strone
    rows = np.array(rows); good = ~np.isnan(rows[:, 0]); rows = np.stack([np.interp(zs, zs[good], rows[good, k]) for k in range(TURNS)], 1)
    # otoczka wypukla z podparc: promien w kierunku b to najmniejsze h(a) / cos(a - b)
    c = np.cos(order[:, None] - order[None]); edge = np.stack([np.min(np.where(c > .15, row[:, None] / np.maximum(c, .15), 9), 0) for row in rows]); edge = gaussian_filter(edge, (3, 1), mode=('nearest', 'wrap'))
    i, j = np.clip((z[mine] - .76) / .01, 0, len(zs) - 1.001), (a + np.pi) / (2 * np.pi) * TURNS; i0, j0 = i.astype(int), np.floor(j).astype(int); u, t = i - i0, j - j0
    want = (edge[i0, j0 % TURNS] * (1 - u) + edge[i0 + 1, j0 % TURNS] * u) * (1 - t) + (edge[i0, (j0 + 1) % TURNS] * (1 - u) + edge[i0 + 1, (j0 + 1) % TURNS] * u) * t
    more = (np.clip(want - r, 0, .05) * .85 + TRUNK / (2 * np.pi)) * step(z[mine], .78 + .05 * (1 - step(np.abs(y[mine]), .04, .1)) * (x[mine] > -.02), .86) * (1 - step(z[mine], 1.36, 1.44)) * (1 - step(np.abs(y[mine]), .15, .2) * step(z[mine], 1.1, 1.2))
    out = v.copy(); out[mine, 0] += dx / r * more; out[mine, 1] += dy / r * more
    return out


def drape(v, w, links):
    """Cialo z czlowiek.py -> cialo w luznym stroju, z ktorego stroj.shell zdejmuje bryle."""
    out = legs(sleeves(trunk(v, w), w)); x, y, z = v.T
    # krok: miedzy udami a brzuchem i posladkami material idzie lagodnym lukiem
    soft = (1 - step(np.abs(y), .05, .13)) * step(z, .66, .78) * (1 - step(z, .84, .98))
    for k in (.5, -.49) * 30: out = relax(out, links, soft * k, 1)
    return out
