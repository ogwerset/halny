"""Mniejsze wersje najciezszych atlasow: z nich startuje gra, a pelne dochodza w tle (loadTexture w src/game/assets.js).
Uzycie: python tools/male.py   (potrzebne: numpy, pillow). Po kazdej zmianie swierki*.webp albo kibice*.webp."""
from pathlib import Path
import numpy as np
from PIL import Image

HOME = Path(__file__).parents[1] / 'public/assets'
# plik -> czy czwarty kanal to przezroczystosc (kolor miesza sie wtedy razem z nia, inaczej brzegi dostaja ciemna obwodke)
FILES = {'las/swierki': True, 'las/swierki-normal': False, 'kibice/kibice': True, 'kibice/kibice-normal': False}


def half(a):
    return (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4


for name, clear in FILES.items():
    a = np.asarray(Image.open(HOME / f'{name}.webp'), dtype=np.float32) / 255
    if clear:
        alpha = half(a[..., 3:]); solid, plain = half(a[..., :3] * a[..., 3:]), half(a[..., :3])
        out = np.concatenate([np.where(alpha > 0.004, solid / np.maximum(alpha, 1e-4), plain), alpha], -1)
    else:
        out = half(a)
    to = HOME / f'{name}-maly.webp'
    Image.fromarray((out.clip(0, 1) * 255 + 0.5).astype(np.uint8)).save(to, quality=84, method=6, exact=True)
    print(to.name, to.stat().st_size)
