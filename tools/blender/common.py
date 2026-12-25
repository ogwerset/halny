"""Wspolne dla modeli: czysta scena, siatki z tablic, materialy, zapis GLB i liczenie trojkatow."""
import json
import os
import struct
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


def set_uv(o, values, per_corner=False, name='uv'):
    """values: uv na wierzcholek albo na rog sciany."""
    layer = o.data.uv_layers.new(name=name)
    if not per_corner:
        at = np.empty(len(o.data.loops), dtype=np.int64); o.data.loops.foreach_get('vertex_index', at)
        values = values[at]
    layer.uv.foreach_set('vector', np.asarray(values, dtype=np.float32).ravel())


def set_color(o, values, extra=None):
    """values: jasnosc 0..1 albo rgb na wierzcholek. Trafia do COLOR_0, gra mnozy przez nia kolor materialu. extra: czwarta liczba 0..1 dla shadera."""
    layer = o.data.color_attributes.new(name='shade', type='FLOAT_COLOR', domain='POINT')
    v = np.clip(np.asarray(values, dtype=np.float32), 0, 1)
    v = v if v.ndim == 2 else np.repeat(v[:, None], 3, 1)
    layer.data.foreach_set('color', np.concatenate([v, np.ones((len(v), 1), np.float32) if extra is None else np.clip(extra, 0, 1).astype(np.float32)[:, None]], 1).ravel())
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


KIND, WIDE = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}, {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read_glb(path):
    raw = open(path, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]
    return json.loads(raw[20:20 + n]), bytearray(raw[28 + n:])


def write_glb(path, j, data):
    j['buffers'] = [{'byteLength': len(data)}]
    text = json.dumps(j, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4); data = bytes(data) + b'\0' * (-len(data) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(data)) + struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(data), b'BIN\0') + data)


def slim(path):
    """Zmniejsza zapisany GLB bez dodatkowego dekodera: wagi i kolory w jednym bajcie, bez najmniejszych poprawek w faldach."""
    kind, wide = KIND, WIDE; j, data = read_glb(path)
    out, views = bytearray(), []

    def take(view, offset, dtype, count, width):
        v = j['bufferViews'][view]; assert 'byteStride' not in v or v['byteStride'] == width * dtype().nbytes
        return np.frombuffer(data, dtype, count * width, v.get('byteOffset', 0) + offset).reshape(count, width)

    def put(a, target=None):
        while len(out) % 4: out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': a.nbytes, **({'target': target} if target else {})}); out.extend(a.tobytes()); return len(views) - 1
    role = {}
    for m in j['meshes']:
        for p in m['primitives']:
            role[p['indices']] = 'index'
            for k, i in p['attributes'].items(): role[i] = k
            for t in p.get('targets', []):
                for k, i in t.items(): role[i] = 'fald_' + k
    for i, a in enumerate(j['accessors']):
        what, d, w = role.get(i, ''), kind[a['componentType']], wide[a['type']]
        if 'sparse' in a:
            s = a['sparse']; at = take(s['indices']['bufferView'], s['indices'].get('byteOffset', 0), kind[s['indices']['componentType']], s['count'], 1); x = take(s['values']['bufferView'], s['values'].get('byteOffset', 0), d, s['count'], w)
            if what.startswith('fald'):       # poprawek mniejszych niz 0,2 mm i 1,5 stopnia nie widac
                big = np.linalg.norm(x, axis=1) > (.025 if what == 'fald_NORMAL' else .0002); big[np.argmax(np.abs(x).sum(1))] = True
                at, x = at[big], x[big]; s['count'] = int(len(x))
            s['indices'] = {'bufferView': put(at), 'componentType': s['indices']['componentType']}; s['values'] = {'bufferView': put(x)}
        if 'bufferView' in a:
            x = take(a['bufferView'], a.pop('byteOffset', 0), d, a['count'], w)
            if what.startswith('WEIGHTS') and d is np.float32:
                q = np.floor(x * 255).astype(int); q[np.arange(len(q)), x.argmax(1)] += 255 - q.sum(1); x = q.astype(np.uint8); a.update(componentType=5121, normalized=True); a.pop('min', 0); a.pop('max', 0)
            if what.startswith('COLOR') and d is not np.uint8:
                full = 1 if d is np.float32 else 65535; x = np.round(x / full * 255).astype(np.uint8); x = x if w == 4 else np.concatenate([x, np.full((len(x), 1), 255, np.uint8)], 1)
                a.update(componentType=5121, normalized=True, type='VEC4'); a.pop('min', 0); a.pop('max', 0)
            a['bufferView'] = put(x, 34963 if what == 'index' else 34962 if what and not what.startswith('fald') else None)
    j['bufferViews'] = views; write_glb(path, j, out)
    print(f'po odchudzeniu: {os.path.getsize(path) / 1e6:.2f} MB', file=sys.stderr)


def export(path, objects=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for o in bpy.data.objects:
        o.select_set(objects is None or o in objects)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_skins=True,
                              export_morph=True, export_morph_normal=True, export_try_sparse_sk=True,
                              export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True)
    print(f'{os.path.basename(path)}: {os.path.getsize(path) / 1e6:.2f} MB, {triangles(objects)} trojkatow', file=sys.stderr)
