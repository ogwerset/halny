"""Model skoczka i nart: python tools/blender/skoczek.py [--out plik.glb]. Wynik w public/assets/skoczek/.
Cialo to skan CC0 (skoczek/czlowiek.py), kombinezon lezy na nim jak material (skoczek/faldy.py, wynik w stroj.npz), a sprzet jest zbudowany od zera."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path[:0] = [HERE, os.path.join(HERE, 'skoczek')]

import numpy as np
from scipy.spatial import cKDTree

import barwy
import common
import czlowiek
import glowa
import krawiec
import normalne
import sprzet
import szkielet
import twarz
import ubranie
import wypal
from cialo import ELBOW, SHOULDER, WRIST, warp
from sdf import V, unit

arg = lambda name, default=None: sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default
COLORS = {'suit': ('#262f3c', .72), 'helmet': ('#ffffff', .16), 'visor': ('#c2561a', .07, .9), 'skin': ('#d9a585', .55),
          'boots': ('#cfd3d8', .42), 'gloves': ('#c9ced5', .75), 'bib': ('#f4f5f7', .55), 'ski_top': ('#f2c230', .32), 'ski_base': ('#20242b', .4), 'black': ('#17191d', .82)}
common.reset()
UP = np.array([0, 0, sprzet.LIFT])
mats = {k: common.material(k, *v) for k, v in COLORS.items()}
rig = szkielet.body()
skis = {side: szkielet.ski(side) for side in 'LR'}
objects = []        # czesci na ciele, zacieniane na koncu razem


def paint(o, side, names):
    """Drugi i trzeci material wedlug numeru na trojkat."""
    for n in names: o.data.materials.append(mats[n])
    o.data.polygons.foreach_set('material_index', np.asarray(side).astype(np.int32))


sheet = np.load(os.path.join(ROOT, 'tools', 'blender', 'skoczek', 'stroj.npz')); tris, corner, quad = wypal.corners(sheet['f'].astype(int), sheet['uv'])


def on_sheet(c):
    """Miejsce na mapach zagniecen dla kazdego rogu."""
    return wypal.uv_at(c.cut[c.f].reshape(-1, 3), np.repeat(wypal.chart(c.mid), 3), sheet['v'].astype(float), tris, corner, sheet['plat'][quad])


def wear(name, c, mat, uv=None, side=None, more=()):
    """Czesc z materialu: siatka, faldy w stawach jako klucze ksztaltu, wagi kosci."""
    o = common.obj(name, c.at + UP, c.f, mats[mat])
    if side is not None: paint(o, side, more)
    if uv is not None: common.set_uv(o, uv, per_corner=True)
    if mat == 'bib': common.set_uv(o, on_sheet(c), per_corner=True, name='zagniecenia')       # plastron i naszywki marszcza sie razem z kombinezonem pod nimi
    o.shape_key_add(name='podstawa')
    for k, d in c.moves.items():
        o.shape_key_add(name=k, from_mix=False).data.foreach_set('co', (c.at + d + UP).ravel())
    szkielet.assign(o, c.weights); szkielet.attach(o, rig); objects.append((o, getattr(c, 'dark', None)))
    return o


def rigid(name, geometry, mat, weights, relax=0, target=None, uv=None, tint=None):
    o = common.obj(name, *geometry, mats[mat])
    if relax: common.apply(o, 'SMOOTH', iterations=relax, factor=.5)
    if target: common.apply(o, 'DECIMATE', ratio=min(1, target / max(1, common.triangles([o]))))
    return finish(o, weights, tint)


def finish(o, weights, tint=None):
    v = common.arrays(o)[0]; o.data.vertices.foreach_set('co', (warp(v) + UP).ravel())
    szkielet.assign(o, weights(v) if callable(weights) else {weights: 1.0} if isinstance(weights, str) else weights)
    szkielet.attach(o, rig); objects.append((o, tint)); return o


def cut(o, rule, mat='black'):
    """Drugi kolor wedlug (linie ciecia, regula), z rowna granica."""
    lines, dark = rule; name, first, (v, f) = o.name, o.data.materials[0], common.arrays(o)
    for line in lines: v, f, _ = barwy.split(v, f, line(v), 2e-4)
    side = dark(v[f].mean(1)); common.bpy.data.objects.remove(o)
    o = common.obj(name, v, f, first); paint(o, side, [mat]); return o


def shaped(name, geometry, mat, relax, target):
    o = common.obj(name, *geometry, mats[mat])
    if relax: common.apply(o, 'SMOOTH', iterations=relax, factor=.5)
    if target: common.apply(o, 'DECIMATE', ratio=min(1, target / max(1, common.triangles([o]))))
    return o


# --- kombinezon
cloth = ubranie.anchor(ubranie.load())
vest, uv = ubranie.bib(cloth)
wear('bib', vest, 'bib', uv); hem = vest.rim(.0015, .006); wear('bib_rim', hem, 'bib', ubranie.print_at(hem.cut, hem.f))
arm, fore = unit(ELBOW - SHOULDER), unit(WRIST - ELBOW)
for s in (1, -1):
    m = V(1, s, 1)
    for i, (slot, at, out, up, w, h) in enumerate([
            (0, SHOULDER + arm * .165 + V(0, .04, .03), V(.25, .9, .5), -arm, .06, .16), (1, ELBOW + fore * .13 + V(0, .03, .02), V(.3, .9, .5), -fore, .048, .12),
            (2, V(.07, .12, .335), V(1, .22, 0), V(0, 0, 1), .082, .041), (3, V(.05, .16, .70), V(.62, 1, 0), V(0, 0, 1), .062, .062)]):
        wear(f'patch_{i}_{s}', *(lambda c, uv: (c, 'bib', uv))(*ubranie.patch(cloth, slot, at * m, out * m, up * m, w, h)))
rim = cloth.rim(.0045, .006); rim = rim.keep(~((rim.at[:, 2] > 1.48) & (np.abs(rim.at[:, 1]) < .1))[rim.f].all(1))      # przy szyi brzeg chowa sie w stojce
v, f, weight, moves = ubranie.collar(cloth); stand = common.obj('collar', v + UP, f, mats['black']); stand.shape_key_add(name='podstawa')
for k, d in moves.items(): stand.shape_key_add(name=k, from_mix=False).data.foreach_set('co', (v + d + UP).ravel())
szkielet.assign(stand, weight); szkielet.attach(stand, rig); objects.append((stand, None))
wear('suit_rim', rim, 'black')
suit, side = ubranie.suit(cloth); side = np.where(barwy.specks(suit.f, side == 1, 60), 0, side)
seen = (krawiec.bib_edge(suit.cut) - np.where(suit.cut[:, 2] > 1.36, .003, .012))[suit.f].min(1) < 0         # pod plastronem kombinezonu nie widac
dark = suit.dark; suit.f, side = suit.f[seen], side[seen]
used, at = np.unique(suit.f, return_inverse=True); suit = suit.copy(suit.t[used], at.reshape(-1, 3)); suit.dark = dark[used]
wear('suit', suit, 'suit', on_sheet(suit), side, ['black'])

# --- glowa
body, quads, weights, _ = czlowiek.body()
near = cKDTree(body)
skin_weights = lambda names: (lambda v: {n: weights[n][near.query(v)[1]] for n in names})
v, f, _ = twarz.face(body, quads, weights)
face = shaped('head', (v, f), 'skin', 0, None); fine = face.vertex_groups.new(name='gesto')
for i, k in enumerate(1 - twarz.detail(v)): fine.add([i], float(k), 'REPLACE')
common.apply(face, 'DECIMATE', ratio=9600 / len(f), vertex_group='gesto', vertex_group_factor=8); face.vertex_groups.clear()
finish(face, skin_weights(('neck', 'head', 'chest')), twarz.complexion)
ball, tone = twarz.eyes(); rigid('eyes', ball, 'skin', 'head', tint=tone)
# glowa bez kasku: osobna siatka z cala skora i galkami oczu, gra pokazuje ja zamiast twarzy dopiero wtedy, gdy kask odleci
v, f, _ = twarz.bare(body, quads, weights); full = shaped('calosc', (v, f), 'skin', 0, None); fine = full.vertex_groups.new(name='gesto')
for i, k in enumerate(1 - twarz.detail(v)): fine.add([i], float(k), 'REPLACE')
common.apply(full, 'DECIMATE', ratio=13000 / len(f), vertex_group='gesto', vertex_group_factor=8); v, f = common.arrays(full); common.bpy.data.objects.remove(full); n = len(v)
held = {k: np.concatenate([a, np.full(len(ball[0]), float(k == 'head'))]) for k, a in skin_weights(('neck', 'head', 'chest'))(v).items()}
hue = np.concatenate([twarz.complexion(v) * twarz.scalp(v), np.repeat(tone[:, None], 3, 1)])
finish(common.obj('bare', np.concatenate([v, ball[0]]), np.concatenate([f, ball[1] + n]), mats['skin']), held, lambda v: hue)
rigid('gaiter', twarz.gaiter(body, quads), 'black', skin_weights(('neck', 'head', 'chest')))
shell = shaped('helmet', glowa.helmet(), 'helmet', 6, 5200)
v, f = common.arrays(shell); solid = twarz.tree(v, f); common.bpy.data.objects.remove(shell)
v, f, inner = glowa.trim(v, f); inner &= ~barwy.specks(f, inner, 60)
shell = common.obj('helmet', v, f, mats['helmet']); paint(shell, inner, ['black'])
round_, high = glowa.paint(v[f].reshape(-1, 3)); round_ = round_.reshape(-1, 3)
round_ = np.where((np.ptp(round_, axis=1) > .5)[:, None] & (round_ < .5), round_ + 1, round_)      # szew z tylu
common.set_uv(shell, np.where(np.repeat(inner, 3)[:, None], .01, np.stack([round_.reshape(-1), high], -1)), per_corner=True)
finish(shell, 'head')
lens, print_, frame, uv = glowa.goggles(solid)
visor = common.obj('visor', *lens, mats['visor']); common.set_uv(visor, print_); finish(visor, 'head'); o = common.obj('goggles', *frame, mats['helmet']); common.set_uv(o, uv); finish(o, 'head')       # ramka i pasek w teksturze kasku: barwe dobiera model gogli, a rysuja sie razem ze skorupa
for part in (visor, o): part.shape_key_add(name='podstawa')
for name, form in glowa.SHAPES.items():      # inne ksztalty gogli: gra przeklada na nie punkty tych samych siatek (pack.js)
    other = glowa.goggles(solid, form)
    for part, (v, _) in ((visor, other[0]), (o, other[2])): part.shape_key_add(name=f'gogle_{name}', from_mix=False).data.foreach_set('co', (warp(v) + UP).ravel())
tag, uv = glowa.labels(solid); o = common.obj('label', *tag, mats['helmet']); common.set_uv(o, uv, per_corner=True); finish(o, 'head')
jaw = twarz.tree(body, twarz.tri(quads)); clip = common.obj('buckle', *glowa.buckle(jaw), mats['helmet']); common.set_uv(clip, np.tile(glowa.ACCENT, (len(common.arrays(clip)[0]), 1))); finish(clip, 'head')
rigid('chinstrap', glowa.chinstrap(jaw), 'black', skin_weights(('neck', 'head', 'chest')))      # idzie za skora, gdy glowa sie obraca

# --- rece, nogi, narty
gv, gf, back, along = twarz.glove(body, quads, weights, czlowiek.relax, 3000)
gv, gf, tone = twarz.two_tone(gv, gf, back, along); tone &= ~barwy.specks(gf, tone, 20); gv, hold = gv[:, :3], gv[:, 3:]
for side_, s in (('L', 1), ('R', -1)):
    flip = lambda g: (g[0] * V(1, s, 1), g[1][:, ::s])
    o = common.obj(f'glove_{side_}', *flip((gv, gf)), mats['gloves']); paint(o, tone, ['black'])
    # klucze ksztaltu: palce zawiniete na belke i dlon otwarta w locie
    finish(o, f'hand_{side_}'); o.shape_key_add(name='podstawa')
    for i, k in enumerate(twarz.SHAPES): o.shape_key_add(name=f'{k}_{side_}', from_mix=False).data.foreach_set('co', (warp((gv + hold[:, 3 * i:3 * i + 3]) * V(1, s, 1)) + UP).ravel())
    boot = cut(shaped(f'boot_{side_}', flip(sprzet.boot()), 'boots', 2, 2600), sprzet.SOLE)
    def on_boot(v, side=side_):
        toe, high = 0 * v[:, 0], 1 - szkielet.cuff(v[:, 2])     # cholewka idzie z piszczela, zeby nie wychodzila z nogawki
        return {f'toe_{side}': toe * (1 - high), f'foot_{side}': (1 - toe) * (1 - high), f'shin_{side}': high}
    finish(boot, on_boot)
    # trzpien stoi na narcie, zaczep piety slizga sie po nim, wiec but nigdy nie odrywa sie od wiazania
    rigid(f'rod_{side_}', flip(sprzet.rod()), 'boots', f'toe_{side_}'); rigid(f'heelclip_{side_}', flip(sprzet.heel_clip()), 'black', f'foot_{side_}', target=160)
    y = sprzet.SKI['side'] * s; skin = {'top': 'ski_top', 'left': 'ski_base', 'right': 'ski_base', 'base': 'ski_base'}
    parts = [(name, (g[0], g[1]), skin[name], g[2]) for name, g in sprzet.ski().items()] + [('binding', sprzet.wedge(), 'ski_base', None), ('front', sprzet.front(), 'ski_base', None)]
    for name, geometry, mat, uv in parts:
        o = shaped(f'ski_{side_}_{name}', geometry, mat, 0, None)
        if uv is not None: common.set_uv(o, uv if name in ('top', 'base') else uv * 0 + .01)
        if name == 'front': common.set_uv(o, np.tile([.006, .75], (len(common.arrays(o)[0]), 1)))      # szary pasek na koncu slizgu to kolor metalu (graphics.js)
        o.data.transform(common.Matrix.Translation((0, y, 0))); x = common.arrays(o)[0][:, 0]
        w = szkielet.ski_weights(x) if name not in ('binding', 'front') else [float(i == 3) for i in range(8)]
        szkielet.assign(o, {f'ski_{side_}_{i}': w[i] for i in range(8)}); szkielet.attach(o, skis[side_])

# --- cien w zaglebieniach: kazda czesc widzi cala postac
def solid_of(skip):
    all_v, all_f, at = [], [], 0
    for o, _ in objects:
        if o.name in skip: continue
        v, f = common.arrays(o); all_v.append(v); all_f.append(f + at); at += len(v)
    return twarz.tree(np.concatenate(all_v), np.concatenate(all_f))


whole = solid_of(('visor', 'bare')); open_ = solid_of(('visor', 'head', 'eyes', 'helmet', 'goggles', 'label', 'buckle', 'chinstrap'))      # gola glowa nie jest w cieniu kasku, ktorego juz nie ma
LIGHT = {'eyes': .6, 'suit': .8, 'bib': .7, 'patch': .7, 'head': .9, 'bare': .75, 'glove': .8, 'boot': .8, 'helmet': .3, 'gaiter': .8, 'collar': .8}
for o, tint in objects:
    if o.name.startswith('rod'): common.set_color(o, np.full(len(common.arrays(o)[0]), .4))      # metal
    amount = LIGHT.get(o.name.split('_')[0])
    if amount is None: continue
    v, f = common.arrays(o); seen = twarz.shade(v, f, open_ if o.name == 'bare' else whole, 28)
    seen = 1 - amount * (1 - np.clip(seen * 1.12, 0, 1))
    common.set_color(o, tint(v - UP) * seen[:, None] if callable(tint) else seen * (1 if tint is None else tint))
out = os.path.abspath(arg('--out', os.path.join(ROOT, 'tools', 'blender', 'wynik', 'skoczek.glb')))
common.export(out); normalne.fix(out); common.slim(out)
