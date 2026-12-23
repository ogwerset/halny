"""Lekkie swierki: skany Poly Haven (CC0, miliony wielokatow) zamienione w obrazy z osmiu stron.
Uzycie: python swierk.py <model.gltf> <katalog wyjsciowy> [wysokosc kafla w px]
Dla kazdego drzewa z pliku i kazdej strony powstaja dwa obrazy: kolor z okiscia (z przezroczystoscia) oraz normalna z zacienieniem.
Atlas sklada swierk_atlas.py."""
import json, math, sys
from pathlib import Path
import bpy

src, out = Path(sys.argv[1]), Path(sys.argv[2])
TALL = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
SIDES, SNOW = 8, 0.62
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(src))
scene = bpy.context.scene
trees = sorted((o for o in scene.objects if o.type == 'MESH'), key=lambda o: o.name)

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.max_bounces = 0
scene.cycles.use_denoising = False
scene.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Raw'
scene.render.use_persistent_data = True
scene.world = bpy.data.worlds.new('pusty')


def shader(mat):
    """Podmienia material na wyjscie bez swiatla; wezel 'tryb' wybiera kolor albo normalna."""
    mat.use_nodes = True
    t = mat.node_tree
    base = next((n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    link = base.inputs['Base Color'].links[0].from_socket if base and base.inputs['Base Color'].links else None
    new = lambda kind, **v: (n := t.nodes.new(kind), [setattr(n, k, x) for k, x in v.items()])[0]
    math_ = lambda op, a, b=None: (n := new('ShaderNodeMath', operation=op), t.links.new(a, n.inputs[0]) if hasattr(a, 'links') else setattr(n.inputs[0], 'default_value', a),
                                   None if b is None else t.links.new(b, n.inputs[1]) if hasattr(b, 'links') else setattr(n.inputs[1], 'default_value', b))[0].outputs[0]
    # okisc: to, co widzi niebo z gory, z nierownym brzegiem
    up = new('ShaderNodeCombineXYZ'); up.inputs[2].default_value = 1
    sky = new('ShaderNodeAmbientOcclusion', samples=6); sky.inputs['Distance'].default_value = 0.55; t.links.new(up.outputs[0], sky.inputs['Normal'])
    where = new('ShaderNodeNewGeometry')
    noise = new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 1.6; t.links.new(where.outputs['Position'], noise.inputs['Vector'])
    edge = math_('ADD', sky.outputs['AO'], math_('MULTIPLY', math_('SUBTRACT', noise.outputs[0], 0.5), 1.1))
    snow = new('ShaderNodeMapRange'); snow.interpolation_type = 'SMOOTHSTEP'
    snow.inputs['From Min'].default_value = 1.0 - SNOW - 0.12; snow.inputs['From Max'].default_value = 1.0 - SNOW + 0.3; t.links.new(edge, snow.inputs['Value'])
    mix = new('ShaderNodeMix', data_type='RGBA'); mix.inputs['B'].default_value = (0.86, 0.88, 0.9, 1); t.links.new(snow.outputs[0], mix.inputs[0])
    col_a, col_b, col_out = mix.inputs[6], mix.inputs[7], mix.outputs[2]
    col_b.default_value = (0.86, 0.88, 0.9, 1)
    if link: t.links.new(link, col_a)
    else: col_a.default_value = (0.05, 0.06, 0.03, 1)
    # normalna w ukladzie obrazka: x w prawo, y w gore; niebieski = zacienienie
    ao = new('ShaderNodeAmbientOcclusion', samples=6); ao.inputs['Distance'].default_value = 1.6
    cam = new('ShaderNodeVectorTransform', vector_type='NORMAL', convert_from='WORLD', convert_to='CAMERA'); t.links.new(where.outputs['Normal'], cam.inputs[0])
    sep = new('ShaderNodeSeparateXYZ'); t.links.new(cam.outputs[0], sep.inputs[0])
    pack = new('ShaderNodeCombineXYZ')
    for i in (0, 1): t.links.new(math_('ADD', math_('MULTIPLY', sep.outputs[i], 0.5), 0.5), pack.inputs[i])
    t.links.new(ao.outputs['AO'], pack.inputs[2])
    mode = new('ShaderNodeValue', name='tryb')
    pick = new('ShaderNodeMix', data_type='VECTOR'); t.links.new(mode.outputs[0], pick.inputs[0]); t.links.new(col_out, pick.inputs[4]); t.links.new(pack.outputs[0], pick.inputs[5])
    glow = new('ShaderNodeEmission'); t.links.new(pick.outputs[1], glow.inputs[0])
    end = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
    t.links.new(glow.outputs[0], end.inputs['Surface'])


for m in bpy.data.materials:
    if m.users: shader(m)

cam = bpy.data.objects.new('kamera', bpy.data.cameras.new('kamera')); scene.collection.objects.link(cam); scene.camera = cam
cam.data.type = 'ORTHO'; cam.data.clip_end = 200
info = []
for tree in trees:
    for o in trees: o.hide_render = o is not tree
    n = len(tree.data.vertices)
    box = [tree.matrix_world @ tree.data.vertices[i].co for i in range(0, n, max(1, n // 20000))]
    cx, cy = tree.matrix_world.translation.x, tree.matrix_world.translation.y
    top = max(p.z for p in box) + 0.15
    side = max(max(abs(p.x - cx), abs(p.y - cy)) for p in box) * 1.12
    wide = max(2 * side, top / 2)
    scene.render.resolution_y = TALL; scene.render.resolution_x = int(round(TALL * wide / top / 4) * 4)
    cam.data.ortho_scale = max(top, wide); cam.data.sensor_fit = 'AUTO'
    name = tree.name.replace('_LOD0', '')
    info.append({'name': name, 'height': top, 'width': top * scene.render.resolution_x / TALL})
    for i in range(SIDES):
        a = 2 * math.pi * i / SIDES
        cam.location = (cx + 60 * math.cos(a), cy + 60 * math.sin(a), top / 2)
        cam.rotation_euler = (math.pi / 2, 0, a + math.pi / 2)
        for mode, kind, spp in ((0, 'kolor', 24), (1, 'normal', 16)):
            for m in bpy.data.materials:
                if m.users and m.node_tree and 'tryb' in m.node_tree.nodes: m.node_tree.nodes['tryb'].outputs[0].default_value = mode
            scene.cycles.samples = spp
            scene.render.filepath = str(out / f'{name}-{i}-{kind}.png')
            bpy.ops.render.render(write_still=True)
        print('gotowe', name, i, flush=True)
(out / f'{src.stem}.json').write_text(json.dumps(info, indent=1))
