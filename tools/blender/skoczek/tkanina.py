"""Kombinezon w silniku tkanin Blendera. Zaczyna od gladkiego ulozenia z faldy.py w danej pozie, a wymiary pamieta z kroju:
nadmiar sam wybiera, gdzie sie zlozyc - w kroku, w lokciu, nad butem, miedzy lopatkami.
python tools/blender/skoczek/tkanina.py poza  (wola go faldy.py, w czterech pozach naraz)"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.dirname(HERE), HERE]

import bpy
import numpy as np
from scipy.spatial import cKDTree

import common
import stroj
from cialo import warp
from faldy import TEMP, bend, bend_full, bones, boots, step

# pianka: sztywna w zginaniu, wiec zalamania sa szerokie; 1,2 cm luzu na metr
CLOTH = dict(mass=.45, tension=60, compression=60, shear=30, bend=45, damp=8, bend_damp=2, slack=.012, gravity=.4, air=3, steps=6)
FRAMES = 24


def drape(name, frames=FRAMES, **over):
    """-> wierzcholki gestego kombinezonu w pozie name"""
    c = {**CLOTH, **over}; d = np.load(TEMP); f, a, b = d['f'], d['a'], d['b']; v, made = warp(d['v']), warp(a); start = np.load(f'{TEMP}.{name}.gladko.npy')
    ws = {k[3:]: d[k] for k in d.files if k.startswith('ws_')}; near = cKDTree(made).query(v)[1]; wb = {k: x[near] for k, x in ws.items()}; pose = bones(name)
    body = .5 * bend_full(v, wb, pose) + .5 * bend(v, wb, pose); bv, bf, bw = boots(); shoe = bend(bv, bw, pose)
    off = (d['wb_hand_L'] + d['wb_hand_R'] + d['wb_head'] + d['wb_foot_L'] + d['wb_foot_R']) > .6; x, z = v[:, 0], v[:, 2]
    if name == 'dojazd':        # w kucki brzuch wchodzi w udo, a udo w lydke: tam cialo wyrzucaloby material na obie strony naraz
        off |= ((x > 0) & (z > .80) & (z < 1.02)) | ((x < 0) & (z > .44) & (z < .60)) | ((np.abs(v[:, 1]) < .05) & (z > .7) & (z < .9))
    common.reset(); scene = bpy.context.scene
    for o in (common.obj('cialo', body, f[~off[f].max(1)]), common.obj('buty', shoe, bf)):
        o.modifiers.new('zderzenia', 'COLLISION'); k = o.collision; k.thickness_outer, k.thickness_inner, k.cloth_friction, k.damping = .002, .006, 6, .7
    o = common.obj('stroj', made, b); o.shape_key_add(name='kroj'); k = o.shape_key_add(name='start'); k.value = 1
    k.data.foreach_set('co', (start + np.random.default_rng(1).normal(size=start.shape) * .0003).astype(np.float32).ravel())
    hold = np.clip(1 + stroj.lids(a) / .02, 0, 1); hold = np.where(a[:, 2] < .3, hold * (.35 + .6 * step(-a[:, 0], 0, .05)), hold); pins = o.vertex_groups.new(name='trzyma')
    for i in np.flatnonzero(hold > .001): pins.add([int(i)], float(hold[i]), 'REPLACE')
    m = o.modifiers.new('tkanina', 'CLOTH'); s, hits = m.settings, m.collision_settings
    s.quality, s.mass, s.air_damping, s.bending_model = c['steps'], c['mass'], c['air'], 'ANGULAR'
    s.tension_stiffness, s.compression_stiffness, s.shear_stiffness, s.bending_stiffness = c['tension'], c['compression'], c['shear'], c['bend']
    s.tension_damping = s.compression_damping = s.shear_damping = c['damp']; s.bending_damping = c['bend_damp']
    s.vertex_group_mass, s.pin_stiffness = 'trzyma', 3; s.shrink_min = s.shrink_max = -c['slack']; s.effector_weights.gravity = c['gravity']; s.rest_shape_key = o.data.shape_keys.key_blocks['kroj']
    hits.collision_quality, hits.distance_min, hits.use_self_collision = 2, .002, False
    scene.frame_start = m.point_cache.frame_start = 1; scene.frame_end = m.point_cache.frame_end = frames
    for i in range(1, frames + 1): scene.frame_set(i)
    out = np.empty(len(a) * 3, np.float32); o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices.foreach_get('co', out); return out.reshape(-1, 3)


if __name__ == '__main__':
    np.save(f'{TEMP}.{sys.argv[1]}.npy', drape(sys.argv[1]))
