"""Zgiecia kombinezonu jako mapy: roznica miedzy pianka z pianka.py a siatka gry w tej samej pozie. Kazdy piksel mapy ma swoj punkt na kroju, wiec nic nie trzeba rzutowac.
Wola go faldy.py (same mapy od nowa: faldy.py --mapy)  -> public/assets/skoczek/faldy-{lot,dojazd,telemark}.webp (r, g: kierunek; b: ile swiatla dochodzi w glab zgiecia)"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.dirname(HERE), HERE]

import bpy
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter

import barwy
import common
import pianka
from krawiec import normals
from twarz import tree

SIZE = 1024
MAPS = ('lot', 'dojazd', 'telemark')
SHOULDER, ALONG = np.array([.198, 1.446]), np.array([.569, -.823])


def chart(p):
    """Ktory plat rozwiniecia: nogi, tulow i rece, kazde na przod i tyl. Granica idzie po szwie bocznym i wewnetrznym, wiec jej nie widac."""
    x, y, z = p.T; wide = np.abs(y); g = np.stack([wide, z], 1) - SHOULDER; down, out = g @ ALONG, g @ np.array([.823, .569])
    arm, leg = (out > -.062) & (down > .0) & (z > .85), z < .80
    back = np.interp(z, barwy.SEAM[:, 0], barwy.SEAM[:, 1]) > x
    kind = np.where(arm, 2, np.where(leg, 1, 0)); rear = np.where(arm, x < -.014 - .03 * np.clip(down / .54, 0, 1), back)
    return kind * 4 + rear * 2 + np.where(kind > 0, y < 0, False)


def unwrap(a, f):
    """Rozwiniecie siatki gry na kwadrat. -> uv (sciana, 4 rogi, 2), plat na sciane"""
    mid = np.where((f >= 0)[..., None], a[f], 0).sum(1) / (f >= 0).sum(1)[:, None]; part = chart(mid)
    common.reset(); o = common.obj('rozwiniecie', a, f); m = o.data
    at = {}
    for i, p in enumerate(m.polygons):
        for k in p.edge_keys: at.setdefault(k, set()).add(int(part[i]))
    for e in m.edges: e.use_seam = len(at[e.key]) > 1
    m.uv_layers.new(name='uv'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.004)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.012, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.zeros((len(m.loops), 2), np.float32); m.uv_layers['uv'].uv.foreach_get('vector', uv.reshape(-1))
    out = np.zeros((len(f), 4, 2), np.float32)
    for i, p in enumerate(m.polygons): out[i, :p.loop_total] = uv[p.loop_start:p.loop_start + p.loop_total]
    return out, part


def corners(f, uv):
    """Czworokaty z uv na rogach jako trojkaty."""
    four = f[:, 3] >= 0
    return np.concatenate([f[:, :3], f[four][:, [0, 2, 3]]]), np.concatenate([uv[:, :3], uv[four][:, [0, 2, 3]]]), np.concatenate([np.arange(len(f)), np.flatnonzero(four)])


def weights(p, t):
    """Wspolrzedne barycentryczne p (n, 3) w trojkatach t (n, 3, 3)."""
    e, g, d = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0], p - t[:, 0]
    ee, eg, gg, de, dg = (e * e).sum(1), (e * g).sum(1), (g * g).sum(1), (d * e).sum(1), (d * g).sum(1); k = ee * gg - eg * eg; k = np.where(np.abs(k) < 1e-20, 1e-20, k)
    v, w = (gg * de - eg * dg) / k, (ee * dg - eg * de) / k
    return np.stack([1 - v - w, v, w], 1)


def place(p, a, tris):
    """Gdzie na siatce (a, tris) leza punkty kroju p. -> trojkat, wagi rogow"""
    t = tree(a, tris); hit = np.array([t.find_nearest(q)[2] for q in p]); w = weights(p, a[tris[hit]])
    return hit, w


def uv_at(p, part, a, tris, uv, parts):
    """uv dla punktow kroju p, kazdy na swoim placie."""
    out = np.zeros((len(p), 2), np.float32)
    for k in np.unique(part):
        mine, faces = part == k, np.flatnonzero(parts == k)
        hit, w = place(p[mine], a, tris[faces]); out[mine] = np.einsum('nk,nkc->nc', np.clip(w, -1.5, 2.5), uv[faces[hit]])
    return out


def raster(uv):
    """Ktory trojkat i ktore jego miejsce widac w kazdym pikselu mapy. -> trojkat (-1: nic), wagi"""
    which, bary = np.full((SIZE, SIZE), -1), np.zeros((SIZE, SIZE, 3), np.float32); q = uv * SIZE - .5
    for i, t in enumerate(q):
        lo, hi = np.floor(t.min(0) - .5).astype(int).clip(0, SIZE - 1), np.ceil(t.max(0) + .5).astype(int).clip(0, SIZE - 1)
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); (ax, ay), (bx, by), (cx, cy) = t
        d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9: continue
        u, v = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; w = np.stack([u, v, 1 - u - v], -1)
        ok = w.min(-1) > -.08 / max(1, np.sqrt(abs(d)) / 8); ok &= (which[y, x] < 0) | (w.min(-1) >= 0); which[y[ok], x[ok]] = i; bary[y[ok], x[ok]] = w[ok]
    return which, bary


def hollow(v, f, n, rays=20, far=.05):
    """Ile swiatla dochodzi do dna faldy: promienie krotsze niz far. -> 0..1 na wierzcholek"""
    t = tree(v, f); rng = np.random.default_rng(3); d = rng.normal(size=(rays, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); out = np.zeros(len(v))
    for i, (p, m) in enumerate(zip(v + n * .0012, n)):
        way = d + m * 1.02; way /= np.linalg.norm(way, axis=1, keepdims=True)
        for r in way:
            at = t.ray_cast(p, r, far)
            out[i] += 1 if at[0] is None else at[3] / far
    return np.maximum(out / rays, .3)          # gdzie dwie warstwy weszly w siebie, promien trafia od razu: to nie jest czarna dziura


def bake(a, tris, uv, low, flat, out):
    """low: siatka gry w kazdej pozie, flat: ta sama siatka bez walkow. { poza: wierzcholki }"""
    from PIL import Image
    which, bary = raster(uv); ok = which >= 0; t, w = which[ok], bary[ok].astype(float); p = np.einsum('nk,nkc->nc', w, a[tris[t]]); unit = lambda q: q / np.linalg.norm(q, axis=1, keepdims=True).clip(1e-9)
    fill = distance_transform_edt(~ok, return_distances=False, return_indices=True); du, dv = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; area = du[:, 0] * dv[:, 1] - du[:, 1] * dv[:, 0]; area = np.where(np.abs(area) < 1e-12, 1e-12, area)[:, None]

    def ways(x):
        """O ile metrow przesuwa sie punkt siatki x na jednostke u i v, na trojkat."""
        e, g = x[tris[:, 1]] - x[tris[:, 0]], x[tris[:, 2]] - x[tris[:, 0]]; return (e * dv[:, 1:2] - g * du[:, 1:2]) / area, (g * du[:, :1] - e * dv[:, :1]) / area
    cu, cv = (k[t] for k in ways(a)); lu, lv = (np.linalg.norm(k, axis=1, keepdims=True).clip(1e-6) for k in (cu, cv)); EPS = .0009
    for name in MAPS:
        # nachylenie walkow liczone na kroju, metr na metr, w dwoch kierunkach mapy
        rise = [(pianka.height(p + k / l * EPS, name) - pianka.height(p - k / l * EPS, name)) / (2 * EPS) for k, l in ((cu, lu), (cv, lv))]
        x = flat[name]; n = unit(np.einsum('nk,nkc->nc', w, normals(x, tris)[tris[t]])); pu, pv = (unit(k[t]) for k in ways(x)); c = (pu * pv).sum(1); d = (1 - c * c).clip(.05)
        want = unit(n - pu * ((rise[0] - c * rise[1]) / d)[:, None] - pv * ((rise[1] - c * rise[0]) / d)[:, None])
        # ta sama podstawa, ktora gra liczy z pochodnych: kierunki, w ktorych na powierzchni rosnie u i v
        x = low[name]; m = unit(np.einsum('nk,nkc->nc', w, normals(x, tris)[tris[t]])); e, g = x[tris[:, 1]] - x[tris[:, 0]], x[tris[:, 2]] - x[tris[:, 0]]; face = np.cross(e, g); d = (face ** 2).sum(1, keepdims=True).clip(1e-18)
        up = lambda k: ((du[:, k:k + 1] * np.cross(g, face) + dv[:, k:k + 1] * np.cross(face, e)) / d)[t]
        T, B = (q - m * (q * m).sum(1, keepdims=True) for q in (up(0), up(1))); size = np.sqrt(np.maximum((T ** 2).sum(1), (B ** 2).sum(1)))[:, None].clip(1e-9); T, B = T / size, B / size
        tilt = np.linalg.solve(np.stack([T, B, m], 2) + np.eye(3) * 1e-9, want[..., None])[..., 0]; tilt = unit(tilt)
        most = np.minimum(.9, np.hypot(*rise)[:, None] * 1.1 + .14); tilt[:, :2] /= np.maximum(1, np.linalg.norm(tilt[:, :2], axis=1, keepdims=True) / most)        # gdzie material wchodzi sam w siebie (pacha, krok), kierunek nie ma sensu
        shade = hollow(x, tris, normals(x, tris)); deep = pianka.height(p, name); shade = np.einsum('nk,nk->n', w, shade[tris[t]]) * (1 - .6 * np.clip((-deep - .002) / .005, 0, 1))
        # pod kolanem w pelnym przysiadzie material znika w zgieciu, a w stojacej pozie zostawalaby po nim ciemna plama
        pit = .8 * np.exp(-((p[:, 2] - .5) / .06) ** 2) * np.clip((.02 - p[:, 0]) / .03, 0, 1); tilt[:, :2] *= (1 - pit)[:, None]; shade = shade + (1 - shade) * pit
        image = np.zeros((SIZE, SIZE, 3)); image[ok] = np.concatenate([tilt[:, :2] * .5 + .5, shade[:, None]], 1); image = image[fill[0], fill[1]]; image = np.stack([gaussian_filter(image[..., i], .4) for i in range(3)], -1)
        Image.fromarray((np.clip(image, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).save(os.path.join(out, f'faldy-{name}.webp'), quality=90, method=6)
        print(name, 'nachylenie', np.round(np.percentile(np.linalg.norm(tilt[:, :2], axis=1), [50, 90, 99]), 3), 'cien', np.round(np.percentile(shade, [5, 50]), 2), os.path.getsize(os.path.join(out, f'faldy-{name}.webp')) // 1000, 'kB', flush=True)
