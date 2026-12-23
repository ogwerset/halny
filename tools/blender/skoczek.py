"""Model skoczka i nart: python tools/blender/skoczek.py [--out plik.glb]
Wynik w public/assets/skoczek/."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path[:0] = [HERE, os.path.join(HERE, 'skoczek')]

import numpy as np

import barwy
import cialo
import common
import glowa
import krawiec
import sprzet
import szkielet
from scipy.spatial import cKDTree

from cialo import ELBOW, SHOULDER, WRIST
from sdf import V, mirror, unit

arg = lambda name, default=None: sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default
COLORS = {'suit': ('#262f3c', .72), 'trim': ('#b92d1c', .72), 'helmet': ('#ffffff', .24), 'visor': ('#c2561a', .1, .85), 'skin': ('#d9a585', .6),
          'boots': ('#cfd3d8', .42), 'gloves': ('#c9ced5', .75), 'bib': ('#f4f5f7', .6), 'ski_top': ('#f2c230', .32), 'ski_base': ('#20242b', .4)}


def part(name, geometry, mat, target=None, relax=2, lift=True):
    o = common.obj(name, *geometry, mats[mat])
    if relax:
        common.apply(o, 'SMOOTH', iterations=relax, factor=.5)
    if target:
        common.apply(o, 'DECIMATE', ratio=min(1, target / max(1, common.triangles([o]))))
    if lift:
        o.data.transform(common.Matrix.Translation((0, 0, sprzet.LIFT)))
    return o


def cut(o, rule, mat='ski_base'):
    """Drugi kolor wedlug (linie ciecia, regula), z rowna granica."""
    lines, dark = rule
    name, first, (v, f) = o.name, o.data.materials[0], common.arrays(o)
    v = v - UP
    for line in lines:
        v, f, _ = barwy.split(v, f, line(v), 2e-4)
    side = dark(v[f].mean(1))
    common.bpy.data.objects.remove(o)
    o = common.obj(name, v + UP, f, first)
    o.data.materials.append(mats[mat])
    o.data.polygons.foreach_set('material_index', side.astype(np.int32))
    return o


def rest(o):
    v = common.arrays(o)[0]
    return v - UP


common.reset()
UP = np.array([0, 0, sprzet.LIFT])
mats = {k: common.material(k, *v) for k, v in COLORS.items()}
rig = szkielet.body()
skis = {side: szkielet.ski(side) for side in 'LR'}

v, f = cialo.suit(.006)
suit = part('suit', (krawiec.pleat(v, f), f), 'suit', 12500, 2)
v, f = common.arrays(suit)
v = v - UP
# wagi liczone raz na calym kombinezonie; plastron i naszywki biora je stad, wiec w ruchu nie odstaja
tree, base = cKDTree(v), szkielet.smooth(suit, szkielet.suit_weights(v))


def follow(o):
    d, i = tree.query(rest(o), k=3)
    w = 1 / (d + 1e-5); w /= w.sum(1, keepdims=True)
    szkielet.assign(o, {k: (x[i] * w).sum(1) for k, x in base.items()})
    szkielet.attach(o, rig)


v0, f0 = v, f
bv, bf, buv = krawiec.bib(v, f)
bib = common.obj('bib', bv + UP, bf, mats['bib'])
common.set_uv(bib, buv, per_corner=True)
arm, fore = unit(ELBOW - SHOULDER), unit(WRIST - ELBOW)
for s in (1, -1):
    m = V(1, s, 1)
    for i, (slot, at, out, up, w, h) in enumerate([
            (0, SHOULDER + arm * .15 + V(0, .04, .03), V(.25, .9, .5), -arm, .06, .13), (1, ELBOW + fore * .12 + V(0, .03, .02), V(.3, .9, .5), -fore, .05, .1),
            (2, V(.09, .1, .79), V(1, .25, 0), V(0, 0, 1), .1, .05), (3, V(.06, .125, .37), V(1, .35, 0), V(0, 0, 1), .07, .07)]):
        pv, pf, puv = krawiec.patch(v0, f0, slot, at * m, out * m, up * m, w, h)
        o = common.obj(f'patch_{i}_{s}', pv + UP, pf, mats['bib'])
        common.set_uv(o, puv, per_corner=True)
        follow(o)
v, f, side = krawiec.sew(v, f)
seen = krawiec.bib_edge(v)[f].min(1) < .014          # pod plastronem kombinezonu nie widac
f, side = f[seen], side[seen]
common.bpy.data.objects.remove(suit)
suit = common.obj('suit', v + UP, f, mats['suit'])
suit.data.materials.append(mats['trim'])
suit.data.polygons.foreach_set('material_index', side.astype(np.int32))
common.set_uv(suit, krawiec.wrap(v, f), per_corner=True)
near = [(glowa.cover(), 0)]
common.set_color(suit, cialo.shade(v, krawiec.normals(v, f), near))
common.set_color(bib, cialo.shade(bv, krawiec.normals(bv, bf), near) * .5 + .5)
for o in (suit, bib):
    follow(o)

head = part('head', glowa.head(), 'skin', 2800, 1)
v, f, side = krawiec.collar(rest(head), common.arrays(head)[1])
common.bpy.data.objects.remove(head)
head = common.obj('head', v + UP, f, mats['skin'])
head.data.materials.append(mats['ski_base'])
head.data.polygons.foreach_set('material_index', side.astype(np.int32))
z = rest(head)[:, 2]
common.set_color(head, glowa.complexion(rest(head)))
up = szkielet.step(z, 1.5, 1.59)
szkielet.assign(head, {'head': up, 'neck': 1 - up})
lens, frame = glowa.goggles()
rim, strap = frame
helmet = part('helmet', glowa.helmet(), 'helmet', 3000, 3)
helmet.data.materials.append(mats['ski_base'])
v, f = common.arrays(helmet)
helmet.data.polygons.foreach_set('material_index', glowa.lining(v - UP, f).astype(np.int32))
round_, high = glowa.paint((v - UP)[f].reshape(-1, 3))
round_ = round_.reshape(-1, 3)
round_ = np.where((np.ptp(round_, axis=1) > .5)[:, None] & (round_ < .5), round_ + 1, round_)      # szew z tylu
dark = np.repeat(glowa.lining(v - UP, f), 3)[:, None]
common.set_uv(helmet, np.where(dark, .01, np.stack([round_.reshape(-1), high], -1)), per_corner=True)
rigid = [(head, None), (helmet, 'head'), (part('visor', lens, 'visor', relax=0), 'head'), (part('goggles', rim, 'boots', relax=0), 'head'),
         (part('strap', strap, 'ski_base', relax=0), 'head'), (part('chinstrap', glowa.chinstrap(), 'ski_base', 400, 0), 'head')]
for side, flip in (('L', lambda m: m), ('R', lambda m: mirror(*m))):
    boot = part(f'boot_{side}', flip(sprzet.boot()), 'boots', 1800, 2)
    boot = cut(boot, sprzet.SOLE)
    toe = szkielet.step(rest(boot)[:, 0], .11, .155)
    # cholewka idzie z piszczela, zeby nie wychodzila z nogawki
    high = 1 - szkielet.cuff(rest(boot)[:, 2])
    szkielet.assign(boot, {f'toe_{side}': toe * (1 - high), f'foot_{side}': (1 - toe) * (1 - high), f'shin_{side}': high})
    rigid += [(boot, None), (cut(part(f'glove_{side}', flip(sprzet.glove()), 'gloves', 1700, 1), sprzet.PALM), f'hand_{side}')]
    y = sprzet.SKI['side'] * (1 if side == 'L' else -1)
    skin = {'top': 'ski_top', 'left': 'ski_base', 'right': 'ski_base', 'base': 'ski_base'}
    parts = [(name, (g[0], g[1]), skin[name], g[2]) for name, g in sprzet.ski().items()] + [('binding', sprzet.binding(), 'ski_base', None)]
    for name, geometry, mat, uv in parts:
        o = part(f'ski_{side}_{name}', geometry, mat, None if uv is not None else 1200, 0 if uv is not None else 1, lift=False)
        if uv is not None:
            common.set_uv(o, uv if name in ('top', 'base') else uv * 0 + .01)
        o.data.transform(common.Matrix.Translation((0, y, 0)))
        x = common.arrays(o)[0][:, 0]
        w = szkielet.ski_weights(x) if name != 'binding' else [float(i == 3) for i in range(8)]
        szkielet.assign(o, {f'ski_{side}_{i}': w[i] for i in range(8)})
        szkielet.attach(o, skis[side])
for o, bone in rigid:
    if bone:
        szkielet.assign(o, {bone: 1.0})
    szkielet.attach(o, rig)
common.export(os.path.abspath(arg('--out', os.path.join(ROOT, 'public', 'assets', 'skoczek', 'skoczek.glb'))))
