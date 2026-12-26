"""Cialo czlowieka: skan z Human Base Meshes 1.4.1 (Blender Studio, CC0) dopasowany do naszych stawow i wyszczuplony.
Zrodlo lezy w czlowiek.npz (wyciaga je czlowiek_wyjmij.py). Uklad jak wszedzie: x w przod, y w lewo, z w gore, z = 0 to podeszwa buta."""
import os

import bpy
import numpy as np

from cialo import ANKLE, ELBOW, HIP, KNEE, SHOULDER, WRIST
from sdf import V, unit

HERE = os.path.dirname(os.path.abspath(__file__))
# stawy zmierzone na przekrojach skanu (lewa strona)
SCAN = {'hip': V(.004, .088, .865), 'knee': V(-.006, .132, .468), 'ankle': V(-.045, .177, .075), 'toe': V(.06, .222, .02),
        'shoulder': V(-.012, .172, 1.375), 'elbow': V(-.006, .287, 1.09), 'wrist': V(.06, .372, .882), 'tip': V(.1, .428, .715), 'clav': V(-.01, .03, 1.375)}
OURS = {'hip': HIP, 'knee': KNEE, 'ankle': ANKLE, 'toe': V(.135, .12, .055), 'shoulder': SHOULDER, 'elbow': ELBOW, 'wrist': WRIST,
        'tip': WRIST + unit(WRIST - ELBOW) * .185, 'clav': V(-.012, .03, 1.44)}
# kregoslup: (z w skanie, z u nas, przesuniecie w przod)
SPINE = [(.60, .67, 0), (.885, .945, -.008), (1.0, 1.07, -.012), (1.16, 1.24, -.016), (1.39, 1.47, -.012), (1.51, 1.584, -.04), (1.70, 1.782, -.046)]
BONES = [('hips', (.885, 1.0)), ('spine', (1.0, 1.16)), ('chest', (1.16, 1.39)), ('neck', (1.39, 1.51)), ('head', (1.51, 1.68))]
LIMBS = [('shoulder', 'chest', 'clav', 'shoulder'), ('upperarm', 'shoulder', 'shoulder', 'elbow'), ('forearm', 'upperarm', 'elbow', 'wrist'), ('hand', 'forearm', 'wrist', 'tip'),
         ('thigh', 'hips', 'hip', 'knee'), ('shin', 'thigh', 'knee', 'ankle'), ('foot', 'shin', 'ankle', 'toe')]
# ile zostaje z obwodu skanu (72 kg przy 1,69 m). Tulow: (glebokosc, szerokosc), konczyny: wzdluz kosci od gornego stawu do dolnego.
# Cel to wymiary ze zdjec w szerokosciach kasku (raport 31): udo 0,75-0,85, kolano 0,55-0,6, lydka 0,6-0,65, biodra 1,6-1,8, pas 1,4-1,5
GIRTH = {'hips': (1.05, 1.08), 'spine': (1.01, 1.05), 'chest': (.96, 1.05), 'neck': (.97, .97), 'head': (1.03, 1.03),
         'shoulder': (.98, .98), 'upperarm': (1.12, 1.07, 1.03), 'forearm': (1.03, 1.08, 1.06), 'hand': (1.03, 1.03),
         'thigh': (1.05, 1.12, 1.18, 1.19, 1.19), 'shin': (1.18, 1.15, 1.15, 1.17, 1.04), 'foot': (1.03, 1.03)}
FORK, SOFT = .011, .02        # m: tyle od srodka zaczyna sie udo pod krokiem, zeby nogawki sie nie zlewaly, i na ilu m sie do tego uklada
BACK = .10           # o tyle glebsze plecy na wysokosci lopatek: pod pianka grzbiet jest zaokraglony, a nie plaski


def heat(v, f):
    """Wagi z ciepla (Blender) policzone na skanie, z koscmi w jego stawach."""
    me = bpy.data.meshes.new('skan'); me.from_pydata(v.tolist(), [], [[i for i in q if i >= 0] for q in f.tolist()]); me.update()
    o = bpy.data.objects.new('skan', me); bpy.context.collection.objects.link(o)
    data = bpy.data.armatures.new('skan'); rig = bpy.data.objects.new('skan_rig', data); bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    with bpy.context.temp_override(object=rig, active_object=rig, selected_objects=[rig]):
        bpy.ops.object.mode_set(mode='EDIT')
        def bone(n, a, b, parent):
            e = data.edit_bones.new(n); e.head, e.tail = a, b
            if parent: e.parent = data.edit_bones[parent]
        last = None
        for n, (a, b) in BONES:
            x = lambda z: np.interp(z, [.88, 1.0, 1.16, 1.39, 1.51, 1.7], [.01, .02, .0, -.02, .02, .04])
            bone(n, (x(a), 0, a), (x(b), 0, b), last); last = n
        for side, s in (('_L', 1), ('_R', -1)):
            for n, parent, a, b in LIMBS:
                m = V(1, s, 1); bone(n + side, SCAN[a] * m, SCAN[b] * m, parent if parent in dict(BONES) else parent + side)
        bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
    with bpy.context.temp_override(object=rig, active_object=rig, selected_objects=[o, rig], selected_editable_objects=[o, rig]):
        bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    w = np.zeros((len(v), len(o.vertex_groups)))
    for i, x in enumerate(me.vertices):
        for g in x.groups: w[i, g.group] = g.weight
    names = [g.name for g in o.vertex_groups]
    bpy.data.objects.remove(o); bpy.data.objects.remove(rig)
    empty = w.sum(1) < 1e-4
    if empty.any():
        from scipy.spatial import cKDTree
        w[empty] = w[np.nonzero(~empty)[0][cKDTree(v[~empty]).query(v[empty])[1]]]
    return dict(zip(names, (w / w.sum(1, keepdims=True)).T))


def turn(a, b):
    """Najkrotszy obrot kierunku a na b."""
    a, b = unit(a), unit(b); c = np.cross(a, b); k = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]])
    return np.eye(3) + k + k @ k / (1 + a @ b)


def fit(v, w):
    """Przenosi skan do naszej pozy: kazda kosc ma swoje przeksztalcenie, a wagi je mieszaja."""
    zs, zt, fx = (np.array(c) for c in zip(*SPINE))
    out = np.zeros_like(v)
    mid = lambda z: np.interp(z, [.6, .9, 1.06, 1.2, 1.36, 1.46, 1.6], [.0, .012, .03, .012, -.015, .01, .035])   # os tulowia w skanie
    trunk = {}
    for n, _ in BONES:
        gx, gy = GIRTH[n]; c = mid(v[:, 2]); gx = gx * (1 + BACK * (v[:, 0] < c) * np.exp(-((v[:, 2] - 1.27) / .1) ** 2))
        trunk[n] = np.stack([c + (v[:, 0] - c) * gx + np.interp(v[:, 2], zs, fx), v[:, 1] * gy, np.interp(v[:, 2], zs, zt)], 1)
    head = V(.035, 0, 1.51); top = V(-.011, 0, 1.584)          # glowa nad barkami, a nie wysunieta jak u patrzacego w telefon
    trunk['head'] = top + (v - head) * 1.03
    for n, p in trunk.items(): out += w[n][:, None] * p
    for side, s in (('_L', 1), ('_R', -1)):
        m = V(1, s, 1)
        for n, _, a, b in LIMBS:
            A, B, C, D = SCAN[a] * m, SCAN[b] * m, OURS[a] * m, OURS[b] * m
            u, r, g = unit(B - A), turn(B - A, D - C), np.array(GIRTH[n])
            along = np.linalg.norm(D - C) / np.linalg.norm(B - A) if n != 'foot' else 1.03
            t = (v - A) @ u; g = np.interp(t / np.linalg.norm(B - A), np.linspace(0, 1, len(g)), g)[:, None]
            p = C + ((np.outer(t * along, u) + (v - A - np.outer(t, u)) * g) @ r.T)
            out += w[n + side][:, None] * p
    return out


def load():
    d = np.load(os.path.join(HERE, 'czlowiek.npz'))
    return d['v'].astype(np.float64), d['f'].astype(np.int64), d['oko'].astype(np.float64), d['oko_f'].astype(np.int64)


def edges(f):
    """Krawedzie siatki z trojkatow i czworokatow."""
    e = np.concatenate([np.stack([f[:, i], np.where(f[:, (i + 1) % 4] < 0, f[:, 0], f[:, (i + 1) % 4])], 1)[f[:, i] >= 0] for i in range(4)])
    return np.unique(np.sort(e, 1), axis=0)


def relax(v, e, amount, rounds):
    """Wygladza polozenia po krawedziach; amount: ile na wierzcholek, 0..1."""
    n, (a, b) = len(v), e.T
    count = np.maximum(np.bincount(a, minlength=n) + np.bincount(b, minlength=n), 1)[:, None]
    k = np.asarray(amount)[:, None]
    for _ in range(rounds):
        near = np.stack([np.bincount(a, v[b, i], n) + np.bincount(b, v[a, i], n) for i in range(v.shape[1])], 1) / count
        v = v + (near - v) * k
    return v


# promien ramienia wzdluz kosci od barku (0) do lokcia (1), m. Skan ma rece w innej pozie, a po przeniesieniu klatka i plecy ciagnely za soba bark: przy pasze wychodzila plyta 20 na 9 cm
DELTOID = [-.3, 0, .2, .4, .6, .85], [.056, .060, .0615, .0575, .054, .050]


def shoulder(v, s):
    """Okragle ramie z miesniem nad stawem: po zewnetrznej stronie kolo, a od strony ciala przod i tyl nie szersze niz ono."""
    q = v * V(1, s, 1); way = unit(ELBOW - SHOULDER); out = np.array([0, -way[2], way[1]]); long = np.linalg.norm(ELBOW - SHOULDER); smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    d = q - SHOULDER; a = d @ way; t = a / long; x, o = d[:, 0] + .002, d @ out; r = np.interp(t, *DELTOID)
    mine = smooth(q[:, 1] + (q[:, 2] - 1.443) * .36, .105, .185) * (1 - smooth(t, .6, .95)) * smooth(q[:, 2], 1.0, 1.1) * (1 - smooth(q[:, 2], 1.5, 1.55)) * smooth(t, -.5, .0) * (q[:, 1] > 0)
    top = np.minimum(a, 0)          # nad stawem miesien zamyka sie jak kula
    far = np.sqrt(x ** 2 + np.maximum(o, 0) ** 2 + top ** 2).clip(1e-4); outer = smooth(o, -.03, .01)
    grow = np.clip(r / far - 1, -.3, .5) * outer * smooth(far, .02, .04)                       # zewnetrzna polowa: na kolo
    wide = np.abs(x); lim = r * .72; squeezed = np.where(wide > lim, lim + (r - lim) * np.tanh((wide - lim) / (r - lim)), wide); inner = (squeezed / wide.clip(1e-4) - 1) * (1 - outer)
    nx, no, na = x * (1 + (grow + inner) * mine), o + np.maximum(o, 0) * grow * mine, a + top * grow * mine
    q = q + np.outer(nx - x, [1., 0, 0]) + np.outer(no - o, out) + np.outer(na - a, way)
    return q * V(1, s, 1)


def body():
    """-> (wierzcholki u nas, sciany po cztery, wagi {kosc: tablica}, skan)"""
    v, f, *_ = load()
    w = heat(v, f)
    out = fit(v, w)
    for side, s in (('_L', 1), ('_R', -1)):
        ys, near = out[:, 1] * s, (w['thigh' + side] + w['shin' + side] > .3) * np.clip((.82 - out[:, 2]) / .03, 0, 1)
        out[:, 1] += s * near * np.where(ys < FORK + SOFT, FORK + SOFT * np.exp(np.minimum((ys - FORK) / SOFT, 1) - 1) - ys, 0)
    for s in (1, -1): out = shoulder(out, s)
    near = np.linalg.norm(out * [1, 0, 1] + np.abs(out) * [0, 1, 0] - SHOULDER - V(0, -.02, .02), axis=1); ball = np.clip((.15 - near) / .09, 0, 1)
    out = relax(out, edges(f), ball * .5, 22)        # miesien przechodzi w obojczyk i lopatke bez progu, a nie maleje
    # krocze na gladko: pod pianka i tak nic tam nie widac
    x, y, z = out.T
    soft = np.clip(1 - np.abs(y) / .075, 0, 1) * np.clip((z - .76) / .05, 0, 1) * np.clip((1.02 - z) / .06, 0, 1) * np.clip((x + .02) / .04, 0, 1)
    return relax(out, edges(f), np.minimum(1, soft * 1.6), 160), f, w, v
