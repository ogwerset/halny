"""Lod i skala na zbocza oraz scianki rozbiegu. Uzycie: python tools/lod.py <katalog ze skanem marble_cliff_04> <public/assets>
naciek: zamarzniety wodospad, 12 x 12 m, policzony od zera: tysiace sopli i kolumn zlozonych jak w buforze glebi. R, G = pochylenie wzdluz i w dol (0,5 = plasko), B = wypuklosc.
tafla: wycieta bryla lodu, 4 x 2 m, policzona od zera: R = pekniecia, G = zamglenie, B = pecherzyki powietrza.
skala: skan Poly Haven (CC0): R, G = pochylenie z mapy normalnych, B = jasnosc bez duzych plam."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

src, out = Path(sys.argv[1]), Path(sys.argv[2]) / 'skocznia'
rng = np.random.default_rng(640)
def cloud(h, w, sx, sy):
    a = gaussian_filter(rng.standard_normal((h, w)), (sy, sx), mode='wrap'); return a / a.std() / 2
def save(name, *layers, q=86):
    a = np.stack(layers, -1); Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(out / f'{name}.webp', quality=q, method=6)
    print(name, a.shape, (out / f'{name}.webp').stat().st_size // 1024, 'kB')

# --- naciek: 1024 x 1024, piksel 11,7 mm ---
N, PX = 1024, 12 / 1024
def fall(N):
    z = np.full((N, N), -0.35) + 0.12 * cloud(N, N, 40, 90)
    def column(x0, y0, length, r0, deep, lean, tip):
        """Jedna kolumna: od y0 w dol, przekroj okragly, koniec ostry jak sopel albo wtopiony w nizszy prog."""
        h = int(length / PX); w = int(r0 * 1.5 / PX) + 3; t = np.arange(h) / h
        r = r0 * (0.55 + 0.45 * np.minimum(1, t * 7)) * ((1 - t) ** 0.55 if tip else 1 - 0.25 * t)
        wave = np.cumsum(rng.standard_normal(h)); wave = gaussian_filter(wave, 24); wave = (wave - np.linspace(wave[0], wave[-1], h)) / 60
        r = r * (1 + 0.10 * np.sin(np.arange(h) * PX * rng.uniform(8, 15) + rng.uniform(0, 6)) + 0.10 * gaussian_filter(rng.standard_normal(h), 6) * 4)
        r = r * np.sqrt(np.clip(np.arange(h) * PX / (r0 * 1.4), 0.02, 1))  # wierzch zaokraglony, nie sciety
        dx = (np.arange(-w, w + 1)[None] * PX - (lean * t * length + wave * r0)[:, None])
        body = deep + 0.55 * np.sqrt(np.clip(r[:, None] ** 2 - dx ** 2, 0, None)) - 0.05 * t[:, None] * length; body[np.abs(dx) >= r[:, None]] = -9
        ys, xs = (np.arange(h) + int(y0 / PX)) % N, (np.arange(-w, w + 1) + int(x0 / PX)) % N
        part = z[np.ix_(ys, xs)]; z[np.ix_(ys, xs)] = np.maximum(part, body)
    # progi skalne: na nich woda zamarza grubiej i z nich zwisaja nowe sople
    ledges = [(rng.uniform(0, 12), rng.uniform(0, 12), rng.uniform(1.5, 5)) for _ in range(26)]
    for layer, (count, size, long) in enumerate([(150, (0.16, 0.5), (3, 9)), (420, (0.07, 0.24), (1.5, 6)), (1500, (0.025, 0.09), (0.5, 2.6))]):
        for _ in range(count):
            lx, ly, wide = ledges[rng.integers(len(ledges))]; near = rng.random() < 0.75
            x, y = (lx + rng.normal() * wide * 0.5, ly + rng.normal() * 0.12) if near else (rng.uniform(0, 12), rng.uniform(0, 12))
            r = np.exp(rng.uniform(np.log(size[0]), np.log(size[1]))); column(x, y, rng.uniform(*long) * (0.6 + r / size[1]), r, -0.16 + 0.07 * layer + rng.uniform(-0.1, 0.12), rng.normal() * 0.015, layer > 0 or rng.random() < 0.4)
    # narosle na progach: kalafiory z zamarznietej mgly
    for lx, ly, wide in ledges:
        for _ in range(int(wide * 26)):
            x, y, r = lx + rng.normal() * wide * 0.42, ly + rng.normal() * 0.16, rng.uniform(0.05, 0.24); w = int(r / PX) + 2; g = np.arange(-w, w + 1) * PX
            dome = np.sqrt(np.clip(r * r - g[None] ** 2 - (g[:, None] * 1.3) ** 2, 0, None)) * 0.8; dome[dome <= 0] = -9; ys, xs = (np.arange(-w, w + 1) + int(y / PX)) % N, (np.arange(-w, w + 1) + int(x / PX)) % N
            part = z[np.ix_(ys, xs)]; z[np.ix_(ys, xs)] = np.maximum(part, np.maximum(part, -0.2) + dome * 0.42)
    return z
z = fall(N); z = 0.75 * gaussian_filter(z, 1.1, mode='wrap') + 0.25 * z + 0.004 * cloud(N, N, 1.6, 3)
gx, gy = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / (2 * PX), (np.roll(z, -1, 0) - np.roll(z, 1, 0)) / (2 * PX)
squash = lambda g, m: 0.5 + 0.5 * np.tanh(g / m)
bulge = z - gaussian_filter(z, 26, mode='wrap'); bulge = 0.5 + 0.42 * np.tanh(bulge / 0.11) + 0.06 * cloud(N, N, 5, 9)
save('naciek', squash(gx, 1.6), squash(gy, 1.6), bulge, q=84)

# --- tafla: 1024 x 512, piksel 3,9 mm ---
W, H = 1024, 512
def cracks(count, long, thick, branch):
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
    def walk(x, y, a, n, w, deep):
        for _ in range(n):
            a += rng.normal() * 0.16; X, Y = x + np.cos(a) * 9, y + np.sin(a) * 9
            for ox in (-W, 0, W):
                for oy in (-H, 0, H): d.line([x + ox, y + oy, X + ox, Y + oy], fill=int(rng.uniform(120, 255)), width=max(1, round(w)))
            x, y, w = X % W, Y % H, max(0.6, w * 0.985)
            if deep and rng.random() < branch: walk(x, y, a + rng.choice([-1, 1]) * rng.uniform(0.4, 1.2), int(n * 0.4), w * 0.7, deep - 1)
    for _ in range(count): walk(rng.uniform(0, W), rng.uniform(0, H), rng.uniform(0, 6.28), int(rng.uniform(*long)), thick, 2)
    return np.asarray(im, np.float32) / 255
sharp = gaussian_filter(cracks(15, (18, 60), 2.2, 0.05), 0.7, mode='wrap'); soft = gaussian_filter(cracks(12, (10, 40), 7, 0.03), 5, mode='wrap'); veins = gaussian_filter(cracks(46, (5, 18), 1, 0.08), 0.6, mode='wrap')
fog = 0.42 + 0.30 * cloud(H, W, 80, 34) + 0.18 * cloud(H, W, 22, 12) + 0.08 * cloud(H, W, 5, 4)
air = np.zeros((H, W), np.float32)
for _ in range(2600):  # pecherzyki rosna w sznurkach, tak jak marznie woda
    x, y = rng.integers(W), rng.integers(H); n = rng.integers(1, 9)
    for k in range(n): air[(y - k * rng.integers(3, 7)) % H, (x + rng.integers(-1, 2)) % W] = rng.uniform(0.5, 1)
air = gaussian_filter(air, 0.8, mode='wrap') * 5 * np.clip(0.6 + cloud(H, W, 60, 50), 0.05, 1.4)
save('tafla', sharp * 0.95 + soft * 0.75 + veins * 0.4, fog, air, q=82)

# --- skala: 1024 x 1024, 12,7 m ---
load = lambda name: np.asarray(Image.open(src / f'{name}.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS), np.float32) / 255
n, g = load('nor_gl'), load('Diffuse').mean(-1); n[..., :2] += 0.5 - n[..., :2].mean((0, 1))
g = g - gaussian_filter(g, 130, mode='wrap'); save('skala', n[..., 0], n[..., 1], 0.5 + 1.15 * g, q=82)
