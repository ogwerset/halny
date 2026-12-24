"""Sklada obrazy z kibic.py w dwa atlasy 2048x2048. Numer kafla = osoba * 20 + poza * 5 + strona, na koncu szesc razy „za glowe”.
Kolor: rgb i ksztalt. Normalna: x, y, maska czapki, a w przezroczystosci maska kurtki.
Uzycie: python kibic_atlas.py <katalog z obrazami> <katalog wyjsciowy>   (potrzebne: numpy, pillow)"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

W, H, COLS, ROWS, PEOPLE = 128, 256, 16, 8, 6
POSES = ('stoi', 'klaszcze', 'rozklada', 'w_gore')
src, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
tiles = [(w * 20 + p * 5 + i, f'{w}-{name}-{i}') for w in range(PEOPLE) for p, name in enumerate(POSES) for i in range(5)] + [(PEOPLE * 20 + w, f'{w}-za_glowe-0') for w in range(PEOPLE)]
color, normal = np.zeros((H * ROWS, W * COLS, 4), np.float32), np.zeros((H * ROWS, W * COLS, 4), np.float32); normal[..., :2] = .5


def small(a, cover):
    """Zmniejsza z waga przezroczystosci i rozlewa kolor pod puste piksele, zeby brzegi nie mialy obwodki."""
    k = a.shape[0] // H; box = lambda x: x.reshape(H, k, W, k, -1).mean((1, 3))
    c = box(cover[..., None]); v = box(a * cover[..., None]); w = c.copy()
    for _ in range(24):
        near = sum(np.roll(v, s, x) for s in (1, -1) for x in (0, 1)) * .25; full = sum(np.roll(w, s, x) for s in (1, -1) for x in (0, 1)) * .25; empty = w < .02
        v, w = np.where(empty, near, v), np.where(empty, full, w)
    return v / np.maximum(w, 1e-4), c[..., 0]


for n, name in tiles:
    load = lambda kind: np.asarray(Image.open(src / f'{name}-{kind}.png').convert('RGBA'), np.float32) / 255
    c, m, k = load('kolor'), load('normal'), load('maska'); at = np.s_[n // COLS * H:(n // COLS + 1) * H, n % COLS * W:(n % COLS + 1) * W]
    rgb, a = small(c[..., :3], c[..., 3]); color[at] = np.dstack([np.clip(rgb, 0, 1) ** (1 / 2.2), a])
    normal[at] = np.dstack([small(m[..., :3], c[..., 3])[0], small(k[..., :1], c[..., 3])[0]])
save = lambda a, name, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(out / name, quality=q, alpha_quality=60, method=4, exact=True)
save(color, 'kibice.webp', 82); save(normal, 'kibice-normal.webp', 82)
