"""Kierunki powierzchni w faldach. Blender liczy je dla pozy z pliku, a tam faldy sa rozwiniete na opak, wiec swiatlo w zgieciach padalo zle.
Tu sa policzone w prawdziwej pozie i cofniete przez kosci, tak zeby gra po ugieciu dostala wlasnie je."""
import numpy as np

import common
import faldy
from krawiec import normals
from sprzet import LIFT

GROUPS = {'dojazd': ('kolano_L', 'kolano_R', 'biodro_L', 'biodro_R'), 'telemark': ('bark_L', 'bark_R'), 'gora': ('reka_L', 'reka_R'), 'stoi': ('kostka_L', 'kostka_R')}
to_blender = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
to_file = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)


def fix(path):
    j, data = common.read_glb(path); views = j['bufferViews']

    def read(i):
        a = j['accessors'][i]; d, w = common.KIND[a['componentType']], common.WIDE[a['type']]; out = np.zeros((a['count'], w), d)
        take = lambda x, view, dtype, n, w: np.frombuffer(data, dtype, n * w, views[view].get('byteOffset', 0) + x.get('byteOffset', 0)).reshape(n, w)
        if 'bufferView' in a: out[:] = take(a, a['bufferView'], d, a['count'], w)
        if 'sparse' in a:
            s = a['sparse']; at = take(s['indices'], s['indices']['bufferView'], common.KIND[s['indices']['componentType']], s['count'], 1)[:, 0]
            out[at] = take(s['values'], s['values']['bufferView'], d, s['count'], w)
        return out

    def put(a):
        while len(data) % 4: data.append(0)
        views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': a.nbytes}); data.extend(a.tobytes()); return len(views) - 1

    joints = [j['nodes'][n]['name'] for n in j['skins'][0]['joints']]
    for mesh in j['meshes']:
        parts = [p for p in mesh['primitives'] if p.get('targets')]
        if not parts: continue
        names, load = mesh['extras']['targetNames'], lambda key: np.concatenate([read(p['attributes'][key]) for p in parts])
        base, start = to_blender(load('POSITION').astype(float)) - [0, 0, LIFT], np.cumsum([0] + [j['accessors'][p['attributes']['POSITION']]['count'] for p in parts])
        if 'kolano_L' not in names: continue      # rekawice ida z jedna koscia, tu Blender liczy dobrze
        faces = np.concatenate([read(p['indices']).reshape(-1, 3).astype(int) + s for p, s in zip(parts, start)])
        moves = {n: to_blender(np.concatenate([read(p['targets'][k]['POSITION']) for p in parts]).astype(float)) for k, n in enumerate(names)}
        at, how = load('JOINTS_0'), load('WEIGHTS_0').astype(float); how /= how.sum(1, keepdims=True)
        weights = {n: (how * (at == k)).sum(1) for k, n in enumerate(joints)}; weights = {n: w for n, w in weights.items() if w.any()}
        # punkty rozciete na granicy koloru albo tekstury to dalej jedna powierzchnia
        whole = np.unique(np.round(np.concatenate([base] + list(moves.values()), 1), 6), axis=0, return_inverse=True)[1].ravel()

        def way(pose, use):
            """Kierunek w pozie z pliku, ktory po ugieciu koscmi staje sie prawdziwym kierunkiem powierzchni w tej pozie."""
            M, t = faldy.blend(weights, faldy.bones(pose), len(base)); x = np.einsum('nij,nj->ni', M, base + sum((moves[k] for k in use), 0)) + t
            one = np.zeros((whole.max() + 1, 3)); one[whole] = x
            n = np.linalg.solve(M, normals(one, whole[faces])[whole][..., None])[..., 0]
            return n / np.linalg.norm(n, axis=1, keepdims=True).clip(1e-9)
        straight = way('lot', ()); change = {}
        for pose, group in GROUPS.items():
            size = np.stack([np.linalg.norm(moves[k], axis=1) for k in group]); share = size / size.sum(0).clip(1e-4); bent = way(pose, group) - straight
            for k, s in zip(group, share): change[k] = bent * s[:, None]
        for p, a, b in zip(parts, start, start[1:]):
            acc = j['accessors'][p['attributes']['NORMAL']]; acc.pop('byteOffset', 0); acc['bufferView'] = put(to_file(straight[a:b]).astype(np.float32))
            for k, n in enumerate(names):
                d = to_file(change[n][a:b]).astype(np.float32); big = np.where(np.linalg.norm(d, axis=1) > .025)[0]; big = big if len(big) else np.array([0])
                acc = j['accessors'][p['targets'][k]['NORMAL']]; acc.pop('bufferView', 0); acc.pop('min', 0); acc.pop('max', 0)
                acc['sparse'] = {'count': len(big), 'indices': {'bufferView': put(big.astype(np.uint16 if b - a < 65536 else np.uint32)), 'componentType': 5123 if b - a < 65536 else 5125}, 'values': {'bufferView': put(d[big])}}
    common.write_glb(path, j, data)
