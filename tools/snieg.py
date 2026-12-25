"""Snieg po ratraku i slady nart jako mapy wysokosci (8 bitow, jasniej = wyzej). Uzycie: python tools/snieg.py <public/assets>
Wszystko policzone od zera, bez zdjec. Obrazy powtarzaja sie w obu osiach. Os pozioma obrazu = w dol stoku, pionowa = w poprzek.
ratrak: jeden przejazd maszyny, 8,6 m wzdluz i 4,3 m w poprzek. slady: 8 x 8 m."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

out = Path(sys.argv[1]) / 'snieg'
rng = np.random.default_rng(122)

def cloud(h, w, sx, sy):
    """Szum o plamach sx na sy pikseli, od okolo -1 do 1, bez szwu."""
    a = gaussian_filter(rng.standard_normal((h, w)), (sy, sx), mode='wrap'); return a / a.std() / 2
def lumps(h, w, size, rate, high):
    """Osobne grudki: rate = jaka czesc pola zajmuja."""
    a = gaussian_filter(rng.standard_normal((h, w)), size, mode='wrap'); a /= a.std(); t = np.quantile(a, 1 - rate)
    return np.clip(a - t, 0, None) ** 0.6 * high
def save(name, mm, low, high):
    print(name, 'mm od', mm.min().round(1), 'do', mm.max().round(1))
    Image.fromarray((np.clip((mm - low) / (high - low), 0, 1) * 255 + 0.5).astype(np.uint8), 'L').save(out / f'{name}.webp', quality=88, method=6)

# --- przejazd ratraka: 1024 x 512, piksel 8,4 mm ---
H, W = 512, 1024
y = np.arange(H)[:, None] / H
lane = y * 96 + 0.10 * cloud(H, W, 90, 40)                 # sztruks co 4,5 cm, lekko faluje
comb = np.abs(np.sin(np.pi * lane)) ** 0.8                  # waskie rowki, szerokie walki
worn = np.clip(0.62 + 0.55 * cloud(H, W, 60, 9) + 0.30 * cloud(H, W, 14, 5), 0.08, 1.15)   # miejscami zasypany
side = np.minimum(y, 1 - y) * 4300                          # mm od styku przejazdow
seam = np.exp(-(side / (55 + 22 * cloud(H, W, 40, 6))) ** 2)
mm = 5.2 * comb * worn * (1 - 0.8 * seam) + 17 * seam * (0.75 + 0.5 * cloud(H, W, 12, 3))
mm += 5 * cloud(H, W, 70, 45) + 2.2 * cloud(H, W, 16, 14)    # nierownosci pod walcem
mm += 1.1 * cloud(H, W, 1.1, 1.1)                           # ziarno
near = 0.25 + 1.6 * np.exp(-side / 260)                      # grudki spadaja z krawedzi lemiesza
mm += (lumps(H, W, 1.6, 0.030, 5.5) + lumps(H, W, 2.6, 0.012, 9)) * near
save('ratrak', mm, -12, 34)

# --- slady: 1024 x 1024, piksel 7,8 mm ---
N = 1024
x = np.arange(N) / N * 2 * np.pi
mm = 1.2 * cloud(N, N, 1.2, 1.2) + 3 * cloud(N, N, 40, 40)
yy = np.arange(N)[:, None]
for i in range(11):                                         # pary nart: bruzda 10,5 cm z walkiem po bokach
    mid = rng.uniform(0, N) + 26 * np.sin(x + rng.uniform(0, 6)) + 9 * np.sin(2 * x + rng.uniform(0, 6)); gap = rng.uniform(26, 62); deep = rng.uniform(2.5, 7)
    here = np.clip(0.5 + 1.1 * np.sin(x + rng.uniform(0, 6)) + 0.5 * np.sin(3 * x + rng.uniform(0, 6)), 0, 1)
    for s in (-1, 1):
        d = (yy - (mid + s * gap / 2) + N / 2) % N - N / 2; e = np.abs(d)
        mm += here * deep * (-1 / (1 + np.exp(np.minimum((e - 6.7) * 1.8, 60))) + 0.55 * np.exp(-((e - 9.5) / 2.2) ** 2))
mm += lumps(N, N, 1.7, 0.03, 5) + lumps(N, N, 3.2, 0.015, 11)
save('slady', mm, -14, 26)

# --- zeskok udeptany w poprzek stoku: 1024 x 512, 8,6 m w dol stoku i 3,8 m w poprzek (dwie osoby obok siebie) ---
# Przed zawodami ludzie schodza po zeskoku bokiem na nartach. Zostaja po nich schodki co kilkanascie centymetrow, z walkiem od strony doliny, przysypane i pokruszone.
def shift(a, field):
    """Przesuwa kolumny obrazu o field pikseli wzdluz stoku, z zawijaniem."""
    i = np.arange(W)[None, :] + field; f = np.floor(i).astype(int); t = i - f; r = np.arange(H)[:, None]
    return a[r, f % W] * (1 - t) + a[r, (f + 1) % W] * t
mm = np.zeros((H, W)); px, py = 8600 / W, 3800 / H
xx = np.arange(W)[None, :] * px; zz = np.arange(H)[:, None] * py
for col in range(2):
    mid = 950 + col * 1900; x = 0.0; steps = []
    while x < 8600 - 90: steps.append(x); x += rng.uniform(115, 215)
    for s in steps:
        c, half = mid + rng.normal(0, 70), rng.uniform(780, 930); tilt = rng.normal(0, 0.028); deep = rng.uniform(5, 17)
        d = (xx - s - tilt * (zz - c) + 4300) % 8600 - 4300                      # mm od srodka narty w dol stoku
        z = np.abs((zz - c + 1900) % 3800 - 1900); end = 1 / (1 + np.exp((z - half) / 24))
        tread = 1 / (1 + np.exp((np.abs(d) - 46) / 9)); lip = np.exp(-((d - 74) / 26) ** 2); edge = np.exp(-((d + 60) / 15) ** 2)
        mm += end * deep * (-tread + 1.25 * lip * (0.6 + 0.6 * cloud(H, W, 3, 9)) + 0.35 * edge)
mm = shift(mm, 2.6 * cloud(H, W, 70, 90) + 0.9 * cloud(H, W, 7, 4))              # narta jest sztywna, wiec stopien jest prosty; krzywe sa tylko pokruszone brzegi
mm *= np.clip(0.75 + 0.75 * cloud(H, W, 30, 26) + 0.35 * cloud(H, W, 8, 8), 0.12, 1.5)   # miejscami zatarte
mm += 9 * cloud(H, W, 60, 60) + 3.5 * cloud(H, W, 14, 14) + 1.2 * cloud(H, W, 1.2, 1.2)
mm += lumps(H, W, 1.8, 0.035, 8) + lumps(H, W, 3.4, 0.014, 15)
save('stopnie', mm, -34, 50)
