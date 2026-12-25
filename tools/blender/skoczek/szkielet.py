"""Kosci o nazwach z docs/INTERFEJSY.md i wagi. Kazda narta to osobny szkielet, wiec da sie ja wypiac."""
import bpy
import numpy as np

from cialo import ANKLE, ELBOW, HIP, KNEE, SHOULDER, WRIST, warp
from sdf import V, unit
from sprzet import BONES, LIFT, PIVOT, SKI

UP = V(0, 0, LIFT)
TOE = V(PIVOT[0], 0.12, PIVOT[1])   # but obraca sie sztywno wokol czubka podeszwy, jak w prawdziwym wiazaniu


def _armature(name, bones):
    data = bpy.data.armatures.new(name)
    o = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
        bpy.ops.object.mode_set(mode='EDIT')
        for bone, parent, head, tail in bones:
            b = data.edit_bones.new(bone)
            b.head, b.tail = head, tail
            if parent:
                b.parent = data.edit_bones[parent]
        bpy.ops.object.mode_set(mode='OBJECT')
    return o


def body():
    """Stawy z kroju przeniesione do gotowej postaci (cialo.warp)."""
    spine = [('hips', None, (0, 0, .945), (0, 0, 1.07)), ('spine', 'hips', (0, 0, 1.07), (0, 0, 1.24)), ('chest', 'spine', (0, 0, 1.24), (-.016, 0, 1.47)),
             ('neck', 'chest', (-.016, 0, 1.47), (-.004, 0, 1.575)), ('head', 'neck', (-.004, 0, 1.575), (0, 0, 1.79))]
    bones = [(n, p, warp(V(*a)) + UP, warp(V(*b)) + UP) for n, p, a, b in spine]
    for side, s in (('_L', 1), ('_R', -1)):
        at = lambda p: warp(V(p[0], p[1] * s, p[2])) + UP
        hand = WRIST + unit(WRIST - ELBOW) * .17
        for n, p, a, b in [
            ('shoulder', 'chest', V(-.012, .03, 1.44), SHOULDER), ('delt', 'shoulder' + side, SHOULDER, SHOULDER + unit(ELBOW - SHOULDER) * .1), ('upperarm', 'shoulder' + side, SHOULDER, ELBOW), ('forearm', 'upperarm' + side, ELBOW, WRIST), ('hand', 'forearm' + side, WRIST, hand),
            ('thigh', 'hips', HIP, KNEE), ('shin', 'thigh' + side, KNEE, ANKLE), ('foot', 'shin' + side, ANKLE, TOE), ('toe', 'foot' + side, TOE, TOE + V(.08, 0, -.005))]:
            bones.append((n + side, p, at(a), at(b)))
    return _armature('body', bones)


def ski(side):
    """Lancuch rozchodzi sie od wiazania (kosc 3) w strone tylu i dziobu, wiec ugiecie sumuje sie na zewnatrz."""
    name, y = f'ski_{side}', SKI['side'] * (1 if side == 'L' else -1)
    ends = lambda i: ((BONES[i], y, .012), (BONES[i + 1], y, .012)) if i >= 3 else ((BONES[i + 1], y, .012), (BONES[i], y, .012))
    order = [(3, None), (2, 3), (1, 2), (0, 1), (4, 3), (5, 4), (6, 5), (7, 6)]
    return _armature(name, [(f'{name}_{i}', None if p is None else f'{name}_{p}', *ends(i)) for i, p in order])


def assign(o, weights):
    """weights: { kosc: tablica wag albo liczba }. Zostaja cztery najwieksze, suma 1."""
    n = len(o.data.vertices)
    names = list(weights)
    w = np.stack([np.broadcast_to(np.asarray(weights[k], dtype=np.float64), n) for k in names], 1)
    if len(names) > 4:
        cut = np.sort(w, 1)[:, -4][:, None]
        w = np.where(w >= cut, w, 0)
    w /= w.sum(1, keepdims=True)
    for j, k in enumerate(names):
        g = o.vertex_groups.new(name=k)
        for i in np.nonzero(w[:, j] > 1e-3)[0]:
            g.add([int(i)], float(w[i, j]), 'REPLACE')


def attach(o, rig):
    o.parent = rig
    o.modifiers.new('rig', 'ARMATURE').object = rig


step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def cuff(z, x=0.0):
    """Jak mocno okolica kostki idzie za stopa. Nogawka z przodu (x > 0) trzyma sie goleni i zjezdza po bucie, zamiast lamac sie na podbiciu."""
    return 1 - step(z + .7 * np.clip(x, 0, .1), .1, .2)


def suit_weights(v):
    """Wagi z polozenia: kazdy staw ma plaszczyzne i szerokosc przejscia. v bez podniesienia o LIFT."""
    x, y, z = v.T
    out = {}
    left = y > 0
    arm_at = lambda s: (v - SHOULDER * V(1, s, 1)) @ (unit(WRIST - SHOULDER) * V(1, s, 1))
    trunk = np.ones(len(v))
    for side, s in (('_L', 1), ('_R', -1)):
        mine = left if s > 0 else ~left
        ys = y * s
        # reka: od barku na zewnatrz, z pominieciem boku klatki
        t, long, elbow = arm_at(s), np.linalg.norm(WRIST - SHOULDER), np.linalg.norm(ELBOW - SHOULDER)
        off = np.linalg.norm((v - SHOULDER * V(1, s, 1)) - np.outer(t, unit(WRIST - SHOULDER) * V(1, s, 1)), axis=1)
        reach = ys + (z - 1.443) * .36                                      # skos linii pachy
        arm = mine * step(reach, .115, .245) * (z > .85) * (z < 1.6)
        arm = np.where((z < 1.05) & (ys < .3), 0, arm)
        fore = step(t, elbow - .028, elbow + .03)        # lokiec ma kant, a nie luk
        # w srodku przejscia material idzie za koscia obrocona o polowe (delt), wiec rekaw nad glowa nie skreca sie w sznurek
        half = 1 - np.abs(2 * arm - 1); full = np.clip(2 * arm - 1, 0, 1); arm = half + full
        clav = mine * step(ys, .04, .14) * step(z, 1.3, 1.42) * (1 - arm)
        out['delt' + side], out['upperarm' + side], out['forearm' + side] = half, full * (1 - fore), full * fore
        out['shoulder' + side] = clav * .7
        trunk = trunk - arm - clav * .7
        # noga: linia pachwiny z przodu, faldu posladka z tylu
        line = np.minimum(.925 + .32 * (ys - .12), .80 + 1.05 * np.clip(ys, 0, .12)) + np.clip(-x, 0, .1) * -.35      # pachwina schodzi do krocza stromo, dalej na bok plasko
        # z tylu przejscie szersze, zeby posladek sie nie zapadal, a z boku jeszcze szersze: przy osi biodra material skrecalby sie w wir
        wide = 1 + .55 * np.clip(-x / .08, 0, 1) + 1.1 * step(ys, .095, .165)
        # w kroku obie nogi po polowie; przejscie tak szerokie, jak material miedzy udami, bo w V nogi rozchodza sie tam o 10 cm. Nizej nogawki sa osobne
        fork = .012 + .06 * step(z, .74, .84)
        leg = step(ys, -fork, fork) * (1 - step(z, line - .085 * wide, line + .075 * wide)) * (1 - arm)
        shin = 1 - step(z, KNEE[2] - .06, KNEE[2] + .06)
        foot = cuff(z, x)
        out['thigh' + side] = leg * (1 - shin)
        out['shin' + side], out['foot' + side] = leg * shin * (1 - foot), leg * shin * foot
        trunk = trunk - leg
    trunk = np.clip(trunk, 0, 1)
    low, mid, top = step(z, 1.0, 1.14), step(z, 1.16, 1.32), step(z, 1.455, 1.53)
    out['hips'], out['spine'], out['chest'], out['neck'] = trunk * (1 - low), trunk * low * (1 - mid), trunk * mid * (1 - top), trunk * top
    return {k: np.clip(w, 0, 1) for k, w in out.items()}


def smooth(o, weights, rounds=6):
    """Rozmywa wagi po krawedziach siatki, zeby stawy nie mialy ostrych zalaman."""
    n = len(o.data.vertices)
    e = np.empty(len(o.data.edges) * 2, dtype=np.int64); o.data.edges.foreach_get('vertices', e)
    a, b = e.reshape(-1, 2).T
    count = np.bincount(a, minlength=n) + np.bincount(b, minlength=n)
    done = {}
    for k, w in weights.items():
        w = np.broadcast_to(w, n).astype(np.float64)
        for _ in range(rounds):
            w = .5 * w + .5 * (np.bincount(a, w[b], n) + np.bincount(b, w[a], n)) / np.maximum(count, 1)
        done[k] = w
    return done


def ski_weights(x):
    """Gladkie przejscie miedzy srodkami sasiednich kosci."""
    mid = (BONES[1:] + BONES[:-1]) / 2
    t = np.interp(x, mid, np.arange(8))
    return [np.clip(1 - np.abs(t - i), 0, 1) for i in range(8)]
