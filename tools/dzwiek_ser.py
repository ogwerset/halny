"""Dzwieki plynnego sera, policzone od zera: chlust z wiadra i gejzer. Uzycie: python tools/dzwiek_ser.py [public/assets/dzwiek]
Gesty plyn brzmi babelkami: kazdy to krotki, gasnacy ton, ktory idzie w gore, bo babel zbliza sie do powierzchni (Minnaert). Do tego klasniecie masy i szum strumienia."""
import subprocess, sys
from pathlib import Path
import numpy as np

R, OUT = 44100, Path(sys.argv[1] if len(sys.argv) > 1 else 'public/assets/dzwiek'); rng = np.random.default_rng(26)
def band(x, lo, hi):
    """Miekkie pasmo w dziedzinie czestotliwosci."""
    f = np.fft.rfftfreq(len(x), 1 / R); return np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4) / np.sqrt(1 + (f / hi) ** 4), len(x))
def bubble(x, at, hz, vol, pan):
    n = int(R * min(0.16, 34 / hz)); t = np.arange(n) / R; s = np.sin(2 * np.pi * hz * (t + rng.uniform(1.5, 5) * t * t)) * np.exp(-t * hz / rng.uniform(4, 8)) * np.minimum(1, t / 0.0015); i = int(at * R)
    if i + n < x.shape[1]: x[0, i:i + n] += s * vol * (1 - pan); x[1, i:i + n] += s * vol * pan
def slap(x, at, vol, low=95):
    n = int(R * 0.3); t = np.arange(n) / R; i = int(at * R); hit = band(rng.standard_normal(n), 160, 2100) * np.exp(-t * 30) + 0.45 * band(rng.standard_normal(n), 700, 5200) * np.exp(-t * 55); s = 1.4 * hit * np.minimum(1, t / 0.002) + 1.1 * np.sin(2 * np.pi * (low * t + 9 * (1 - np.exp(-t * 26)) / 3)) * np.exp(-t * 19); m = min(n, x.shape[1] - i); x[:, i:i + m] += vol * s[:m]
def save(name, x):
    n = int(0.25 * R); x[:, -n:] *= np.linspace(1, 0, n) ** 2; x = np.tanh(1.5 * x / np.abs(x).max()) / np.tanh(1.5) * 0.89
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-c:a', 'libmp3lame', '-b:a', '96k', str(OUT / f'{name}.mp3')], input=x.T.astype(np.float32).tobytes(), check=True)
    print(name, f'{x.shape[1] / R:.1f} s', (OUT / f'{name}.mp3').stat().st_size // 1024, 'kB')

x = np.zeros((2, int(R * 1.5))); slap(x, 0.004, 1); slap(x, 0.05, 0.45, 120)
for _ in range(70): a = rng.exponential(0.16); bubble(x, 0.02 + a, rng.uniform(260, 1500) * (1 - 0.3 * min(1, a)), rng.uniform(0.08, 0.3) * np.exp(-a * 1.6), rng.uniform(0.2, 0.8))
for at in (0.55, 0.74, 0.98): slap(x, at, 0.09, 190); bubble(x, at + 0.03, rng.uniform(420, 800), 0.13, rng.uniform(0.3, 0.7))
save('chlust', x)

long = 5.6; n = int(R * long); t = np.arange(n) / R; x = np.zeros((2, n)); push = np.minimum(1, t / 0.14) * np.clip((4.1 - t) / 1.1, 0, 1) * (0.75 + 0.25 * np.cos(t * 7.4)) # t: s od wybuchu; tetni tak samo jak slup w gejzer.js
for c in (0, 1): x[c] += push * (0.55 * band(rng.standard_normal(n), 120, 900) * (1 + 0.5 * band(rng.standard_normal(n), 2, 9) * 40) + 0.22 * band(rng.standard_normal(n), 900, 4200)); x[c] += 0.9 * np.exp(-t * 3.4) * band(rng.standard_normal(n), 28, 95) * 9 * np.minimum(1, t / 0.02)
for _ in range(620): a = rng.uniform(0, 4.9); bubble(x, a, rng.uniform(140, 1100), rng.uniform(0.05, 0.26) * (0.35 + 0.65 * push[int(a * R)]), rng.uniform(0.1, 0.9))
for _ in range(34): a = rng.uniform(1.1, 5.1); slap(x, a, rng.uniform(0.05, 0.2), rng.uniform(90, 210))
save('gejzer', x)
