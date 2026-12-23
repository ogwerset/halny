"""Wyciaga realistyczne meskie cialo z paczki Human Base Meshes 1.4.1 (Blender Studio, CC0). Czyta same siatki, skrypty z pliku sa wylaczone.
python -I tools/blender/skoczek/czlowiek_wyjmij.py human_base_meshes_bundle.blend tools/blender/skoczek/czlowiek.npz"""
import sys

import bpy
import numpy as np

BODY, LEVEL = 'GEO-body_male_realistic', 1
src, out = sys.argv[1:3]
bpy.ops.wm.open_mainfile(filepath=src, load_ui=False, use_scripts=False)


def grab(o, level):
    """Wierzcholki i sciany po podziale. Uklad gry: x w przod, y w lewo, z w gore."""
    for m in o.modifiers:
        m.show_viewport = m.type == 'MULTIRES'
        if m.type == 'MULTIRES':
            m.levels = m.render_levels = level
    if o.name not in bpy.context.scene.collection.all_objects:
        bpy.context.scene.collection.objects.link(o)
    o.hide_viewport = False
    o.hide_set(False)
    graph = bpy.context.evaluated_depsgraph_get()
    graph.update()
    me = o.evaluated_get(graph).to_mesh()
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v)
    count = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_total', count)
    at = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', at)
    f = np.full((len(count), max(4, count.max())), -1)
    f[np.arange(f.shape[1])[None] < count[:, None]] = at        # trojkaty maja -1 na koncu
    return v.reshape(-1, 3) * np.array(o.scale), f


axes = lambda v: np.stack([-v[:, 1], v[:, 0], v[:, 2]], 1)
body = bpy.data.objects[BODY]
v, f = grab(body, LEVEL)
eyes = []
for o in sorted((o for o in bpy.data.objects if 'body_male_realistic' in o.name and 'eye' in o.name), key=lambda o: o.name):
    p, q = grab(o, 0)
    eyes.append((axes(p + np.array(o.matrix_world.translation) - np.array(body.matrix_world.translation)), q))
(a, fa), (b, fb) = eyes
np.savez_compressed(out, v=axes(v).astype(np.float32).round(5), f=f.astype(np.int32), oko=np.concatenate([a, b]).astype(np.float32).round(5),
                    oko_f=np.concatenate([fa, np.where(fb >= 0, fb + len(a), -1)]).astype(np.int32))
