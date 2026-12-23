"""Wspolne dla modeli: czysta scena, siatki z tablic, materialy, zapis GLB i liczenie trojkatow."""
import os
import sys

import bpy
from mathutils import Matrix  # noqa: F401, uzywane przez skrypty modeli
import numpy as np


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, rough=0.7, metal=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    rgb = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    b.inputs['Base Color'].default_value = [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in rgb] + [1]
    b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = rough, metal
    return m


def obj(name, verts, faces, mat=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.asarray(verts).tolist(), [], faces.tolist() if hasattr(faces, "tolist") else [list(f) for f in faces])
    me.validate(); me.update()
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if mat:
        me.materials.append(mat)
    return o


def set_uv(o, values, per_corner=False):
    """values: uv na wierzcholek albo na rog sciany."""
    layer = o.data.uv_layers.new(name='uv')
    if not per_corner:
        at = np.empty(len(o.data.loops), dtype=np.int64); o.data.loops.foreach_get('vertex_index', at)
        values = values[at]
    layer.uv.foreach_set('vector', np.asarray(values, dtype=np.float32).ravel())


def set_color(o, values):
    """values: jasnosc 0..1 albo rgb na wierzcholek. Trafia do COLOR_0, gra mnozy przez nia kolor materialu."""
    layer = o.data.color_attributes.new(name='shade', type='FLOAT_COLOR', domain='POINT')
    v = np.clip(np.asarray(values, dtype=np.float32), 0, 1)
    v = v if v.ndim == 2 else np.repeat(v[:, None], 3, 1)
    layer.data.foreach_set('color', np.concatenate([v, np.ones((len(v), 1), np.float32)], 1).ravel())
    o.data.color_attributes.active_color = layer


def arrays(o):
    me = o.data
    me.calc_loop_triangles()
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v)
    f = np.empty(len(me.loop_triangles) * 3, dtype=np.int64); me.loop_triangles.foreach_get('vertices', f)
    return v.reshape(-1, 3), f.reshape(-1, 3)


def apply(o, kind, **values):
    """Dodaje modyfikator i od razu go utrwala."""
    m = o.modifiers.new(kind, kind)
    for k, v in values.items():
        setattr(m, k, v)
    bpy.context.view_layer.objects.active = o
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
        bpy.ops.object.modifier_apply(modifier=m.name)
    return o


def triangles(objects=None):
    return sum(len(arrays(o)[1]) for o in (objects or bpy.data.objects) if o.type == 'MESH')


def export(path, objects=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for o in bpy.data.objects:
        o.select_set(objects is None or o in objects)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_skins=True, export_morph=False,
                              export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True)
    print(f'{os.path.basename(path)}: {os.path.getsize(path) / 1e6:.2f} MB, {triangles(objects)} trojkatow', file=sys.stderr)
