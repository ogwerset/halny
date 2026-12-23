"""Skany Poly Haven (CC0) -> tekstury gry: 1024 px, WebP, wyrownana jasnosc. Uzycie: python tekstury.py <katalog ze skanami> <public/assets>
Pliki wejsciowe: snow_02 i snow_01 (normal), snow_field_aerial (kolor), concrete_wall_006 i corrugated_iron_02 (kolor i normal), wood_planks_grey (kolor)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
find = lambda name: next(p for p in sorted(src.rglob('*.jpg')) if p.name.startswith(name))
def load(name): return np.asarray(Image.open(find(name)).convert('RGB').resize((1024, 1024), Image.LANCZOS), dtype=np.float32) / 255
def save(a, name, q):
    p = out / f'{name}.webp'; p.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray((a.clip(0, 1) * 255 + 0.5).astype(np.uint8)).save(p, quality=q, method=6)
def flat(name):  # normalna bez stalego pochylenia skanu
    a = load(name); a[..., :2] += 0.5 - a[..., :2].mean((0, 1)); return a
def even(name, mean, contrast=1.0, color=0.3):
    """Jasnosc bez plam wiekszych niz cwierc kafla, zeby nie bylo widac powtorzen."""
    a = load(name); g = a.mean(-1)
    f = np.fft.rfft2(g); fy, fx = np.fft.fftfreq(1024)[:, None] * 1024, np.fft.rfftfreq(1024)[None] * 1024
    f *= 1 - np.exp(-(fx ** 2 + fy ** 2) / 8); f[0, 0] = 0
    g2 = np.fft.irfft2(f, g.shape) * contrast + mean
    tint = (a / np.maximum(g, 0.02)[..., None]).mean((0, 1)); tint = 1 + (tint / tint.mean() - 1) * color
    return g2[..., None] * tint
save(flat('snow_02_nor_gl'), 'snieg/gladki-normal', 86)
save(flat('snow_01_nor_gl'), 'snieg/udeptany-normal', 86)
save(even('snow_field_aerial', 0.62, 0.8, 0), 'snieg/pole', 72)
save(even('concrete_wall_006_Diffuse', 0.52, 1.3, 0.25), 'skocznia/beton', 78)
save(flat('concrete_wall_006_nor_gl'), 'skocznia/beton-normal', 84)
save(even('corrugated_iron_02_Diffuse', 0.5, 1.2, 0.2), 'skocznia/blacha', 74)
save(flat('corrugated_iron_02_nor_gl'), 'skocznia/blacha-normal', 84)
save(even('wood_planks_grey_Diffuse', 0.4, 1.2, 0.5), 'skocznia/deski', 76)
