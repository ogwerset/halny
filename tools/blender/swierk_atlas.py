"""Sklada obrazy z swierk.py w dwa atlasy: rzedy = drzewa, kolumny = osiem stron.
Uzycie: python swierk_atlas.py <katalog wyjsciowy> <katalog z obrazami> [...]   (potrzebne: numpy, pillow)
Kolejnosc drzew i ich wymiary trafiaja do src/game/world/night/swierki.json, ktory czyta forest.js."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

W, H, SIDES = 256, 512, 8
# nazwa -> (skala w grze, od jakiej wysokosci w dol sciemnic pien; 0 = wcale)
TREES = {'fir_tree_01_a': (1.0, 0.36), 'fir_tree_01_b': (1.15, 0.32), 'fir_sapling_medium_a': (1.35, 0.0), 'fir_sapling_medium_b': (1.35, 0.0), 'fir_sapling_medium_c': (1.7, 0.0)}


def shrink(rgb, a):
    """Zmniejsza razem z przezroczystoscia, a potem rozlewa kolor pod puste piksele, zeby brzegi nie mialy ciemnej obwodki."""
    big = np.dstack([rgb * a[..., None], a])
    fy, fx = big.shape[0] / H, big.shape[1] / W
    out = np.stack([np.asarray(Image.fromarray(big[..., i].astype(np.float32), 'F').resize((W, H), Image.LANCZOS if fy > 1.01 or fx > 1.01 else Image.BICUBIC)) for i in range(4)], -1).clip(0, 1)
    a, c = out[..., 3], out[..., :3]
    full, weight = c.copy(), a.copy()
    for _ in range(48):
        full += sum(np.roll(full, s, x) for s in (1, -1) for x in (0, 1)) * 0.25 * (weight < 0.02)[..., None]
        weight += sum(np.roll(weight, s, x) for s in (1, -1) for x in (0, 1)) * 0.25 * (weight < 0.02)
    return (full / np.maximum(weight, 1e-4)[..., None]).clip(0, 1), a


out, folders = Path(sys.argv[1]), [Path(p) for p in sys.argv[2:]]
out.mkdir(parents=True, exist_ok=True)
sizes = {t['name']: t for f in folders for p in f.glob('*.json') for t in json.loads(p.read_text())}
color, normal, info = np.zeros((H * len(TREES), W * SIDES, 4)), np.full((H * len(TREES), W * SIDES, 3), 0.5), []
for row, (name, (scale, trunk)) in enumerate(TREES.items()):
    folder = next(f for f in folders if (f / f'{name}-0-kolor.png').exists())
    for i in range(SIDES):
        load = lambda kind: np.asarray(Image.open(folder / f'{name}-{i}-{kind}.png').convert('RGBA'), dtype=np.float32) / 255
        c, n = load('kolor'), load('normal')
        rgb = c[..., :3]
        if trunk:
            y = 1 - np.arange(rgb.shape[0]) / rgb.shape[0]
            rgb = rgb * np.interp(y, [trunk - 0.06, trunk + 0.03], [0.34, 1])[:, None, None] * np.array([1, 0.95, 0.9])
        at = np.s_[row * H:(row + 1) * H, i * W:(i + 1) * W]
        rgb, a = shrink(rgb, c[..., 3]); color[at] = np.dstack([rgb, a])
        normal[at] = shrink(n[..., :3], c[..., 3])[0]
    info.append({'name': name, 'height': round(sizes[name]['height'] * scale, 2), 'width': round(sizes[name]['width'] * scale, 2)})
save = lambda a, name, q: Image.fromarray((a * 255 + 0.5).astype(np.uint8)).save(out / name, quality=q, method=6, exact=True)
save(color, 'swierki.webp', 80); save(normal, 'swierki-normal.webp', 82)
(Path(__file__).parents[2] / 'src/game/world/night/swierki.json').write_text(json.dumps({'sides': SIDES, 'trees': info}))
