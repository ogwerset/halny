"""Model skoczka i nart: python tools/blender/skoczek.py [--out plik.glb] [--fresh]
Wynik w public/assets/skoczek/. Tkanina liczy sie ok. pol minuty i zostaje w out/tkanina.npz; --fresh liczy ja od nowa."""
import hashlib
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
import sprzet
import szkielet
import tkanina
from sdf import mirror

arg = lambda name, default=None: sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default
COLORS = {'suit': ('#e8622f', .78), 'trim': ('#17304c', .75), 'helmet': ('#17304c', .28), 'visor': ('#1b2430', .08), 'skin': ('#d9a585', .6),
          'boots': ('#e9ebee', .5), 'gloves': ('#1a1d23', .8), 'ski_top': ('#f2c230', .32), 'ski_base': ('#20242b', .4)}


def cloth():
    """Kombinezon z faldami, z pamieci podrecznej, jesli bryla i ustawienia sie nie zmienily."""
    key = hashlib.md5(b''.join(open(os.path.join(HERE, p), 'rb').read() for p in ('sdf.py', 'skoczek/cialo.py', 'skoczek/tkanina.py'))).hexdigest()
    path = os.path.join(ROOT, 'out', 'tkanina.npz')
    if os.path.exists(path) and '--fresh' not in sys.argv:
        saved = np.load(path)
        if str(saved['key']) == key:
            return saved['v'], saved['f']
    o = tkanina.drape(*cialo.suit(0.007))
    v, f = common.arrays(o)
    common.bpy.data.objects.remove(o)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    np.savez(path, v=v, f=f, key=key)
    return v, f


def part(name, geometry, mat, target=None, relax=2, lift=True):
    o = common.obj(name, *geometry, mats[mat])
    if relax:
        common.apply(o, 'SMOOTH', iterations=relax, factor=.5)
    if target:
        common.apply(o, 'DECIMATE', ratio=min(1, target / max(1, common.triangles([o]))))
    if lift:
        o.data.transform(common.Matrix.Translation((0, 0, sprzet.LIFT)))
    return o


def rest(o):
    v = common.arrays(o)[0]
    return v - np.array([0, 0, sprzet.LIFT])


common.reset()
mats = {k: common.material(k, *v) for k, v in COLORS.items()}
rig = szkielet.body()
skis = {side: szkielet.ski(side) for side in 'LR'}

suit = part('suit', cloth(), 'suit', 17000, 1)
v, f = common.arrays(suit)
v, f, side = barwy.split(v, f, barwy.border(rest(suit)))
common.bpy.data.objects.remove(suit)
suit = common.obj('suit', v, f, mats['suit'])
suit.data.materials.append(mats['trim'])
suit.data.polygons.foreach_set('material_index', side.astype(np.int32))
szkielet.assign(suit, szkielet.smooth(suit, szkielet.suit_weights(rest(suit))))
szkielet.attach(suit, rig)

head = part('head', glowa.head(), 'skin', 4200, 1)
z = rest(head)[:, 2]
up = szkielet.step(z, 1.5, 1.59)
szkielet.assign(head, {'head': up, 'neck': 1 - up})
lens, frame = glowa.goggles()
rigid = [(head, None), (part('helmet', glowa.helmet(), 'helmet', 4200, 3), 'head'), (part('visor', lens, 'visor', relax=0), 'head'), (part('goggles', frame, 'gloves', relax=0), 'head')]
for side, flip in (('L', lambda m: m), ('R', lambda m: mirror(*m))):
    boot = part(f'boot_{side}', flip(sprzet.boot()), 'boots', 2600, 2)
    toe = szkielet.step(rest(boot)[:, 0], .11, .155)
    # cholewka idzie z piszczela, zeby nie wychodzila z nogawki
    high = szkielet.step(rest(boot)[:, 2], .1, .2)
    szkielet.assign(boot, {f'toe_{side}': toe * (1 - high), f'foot_{side}': (1 - toe) * (1 - high), f'shin_{side}': high})
    rigid += [(boot, None), (part(f'glove_{side}', flip(sprzet.glove()), 'gloves', 2600, 1), f'hand_{side}')]
    y = sprzet.SKI['side'] * (1 if side == 'L' else -1)
    top, base = sprzet.ski()
    for name, geometry, mat, relax in (('top', top, 'ski_top', 0), ('base', base, 'ski_base', 0), ('binding', sprzet.binding(), 'gloves', 1)):
        o = part(f'ski_{side}_{name}', geometry, mat, 1500 if name == 'binding' else None, relax, lift=False)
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
