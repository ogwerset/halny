"""Faldy kombinezonu: gruba, za duza tkanina opada na cialo w symulacji Blendera."""
import bpy
import numpy as np

from common import apply, arrays, obj
from cialo import suit


def drape(verts, faces, frames=30, grow=0.05, inset=0.016, step=0.0095, stiff=18.0):
    """grow: o ile tkanina jest wieksza od ciala, inset: ile luzu zostaje pod nia. -> obiekt z faldami"""
    body = obj('cialo', verts, faces)
    apply(body, 'SMOOTH', iterations=12, factor=0.5)
    verts = arrays(body)[0]
    normals = np.empty(len(body.data.vertices) * 3); body.data.vertices.foreach_get('normal', normals)
    body.data.vertices.foreach_set('co', (verts - normals.reshape(-1, 3) * inset).ravel()); body.data.update()
    apply(body, 'DECIMATE', ratio=0.25)
    body.modifiers.new('c', 'COLLISION')
    body.collision.thickness_outer, body.collision.cloth_friction = 0.004, 12

    cloth = obj('suit', verts, faces)
    apply(cloth, 'REMESH', mode='VOXEL', voxel_size=step, use_smooth_shade=True)
    apply(cloth, 'SMOOTH', iterations=4, factor=0.5)
    v, _ = arrays(cloth)
    # kolnierz, mankiety i dol nogawek trzymaja sie na miejscu, zamek troche usztywnia przod
    arm = (np.abs(v[:, 1]) > 0.3) & (v[:, 2] < 1.04)
    pin = np.clip((v[:, 2] - 1.45) / 0.04, 0, 1) + np.clip((0.16 - v[:, 2]) / 0.03, 0, 1) + arm * np.clip((1.03 - v[:, 2]) / 0.03, 0, 1)
    group = cloth.vertex_groups.new(name='pin')
    for i in np.nonzero(pin > 0)[0]:
        group.add([int(i)], float(min(1, pin[i])), 'REPLACE')
    # przy mankietach i kolnierzu material nie jest za duzy, inaczej marszczy sie w harmonijke
    hold = np.clip(pin + np.clip((0.24 - v[:, 2]) / 0.12, 0, 1) + (np.abs(v[:, 1]) > 0.3) * np.clip((1.12 - v[:, 2]) / 0.1, 0, 1) + np.clip((v[:, 2] - 1.38) / 0.06, 0, 1), 0, 1)
    tight = cloth.vertex_groups.new(name='tight')
    for i in np.nonzero(hold > 0)[0]:
        tight.add([int(i)], float(hold[i]), 'REPLACE')
    c = cloth.modifiers.new('cloth', 'CLOTH')
    s, k = c.settings, c.collision_settings
    s.quality, s.mass, s.air_damping = 7, 0.45, 2.0
    s.tension_stiffness = s.compression_stiffness = stiff
    s.shear_stiffness, s.bending_stiffness = stiff * 0.5, 3.0
    s.tension_damping = s.compression_damping = 12
    s.vertex_group_mass, s.pin_stiffness = 'pin', 1.0
    s.vertex_group_shrink, s.shrink_min, s.shrink_max = 'tight', -grow, 0.0
    k.collision_quality, k.distance_min = 3, 0.004
    c.point_cache.frame_end = frames
    scene = bpy.context.scene
    for f in range(1, frames + 1):
        scene.frame_set(f)
    done = cloth.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    out = np.empty(len(done.vertices) * 3); done.vertices.foreach_get('co', out)
    cloth.modifiers.remove(c)
    cloth.vertex_groups.clear()
    cloth.data.vertices.foreach_set('co', out); cloth.data.update()
    bpy.data.objects.remove(body)
    scene.frame_set(1)
    return cloth
