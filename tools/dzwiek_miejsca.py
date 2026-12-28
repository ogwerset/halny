"""Dzwieki trybun i miejsc. Uzycie: python tools/dzwiek_miejsca.py <katalog z nagraniami> <public/assets/dzwiek> [nazwy...]
Katalog z nagraniami robi: python tools/dzwiek_miejsca.py pobierz <katalog>. Kazde nagranie jest na CC0; spis z autorami to SOURCES i public/assets/dzwiek/ZRODLA.json.
Tlum to prawdziwe nagrania pociete na ziarna i nalozone po kilkadziesiat razy, wspolne okrzyki (hej, ziii, uuu) to setki glosow policzonych z formantow."""
import base64, io, re, subprocess, sys, tarfile, urllib.request
from pathlib import Path

ESC, GSE = 'https://raw.githubusercontent.com/karolpiczak/ESC-50/master/audio/%s.wav', 'https://registry.npmjs.org/game-sound-effects/-/game-sound-effects-0.2.6.tgz'
SOURCES = {  # nazwa u nas: plik w zrodle. ESC-50 podaje licencje osobno dla kazdego klipu, z paczki game-sound-effects bierzemy nagrania opisane w jej more-sounds.json
    'ryk1': '5-221567-A-22', 'ryk2': '5-221568-A-22', 'kruk': '1-56233-A-9', 'morze1': '2-125966-A-11', 'morze2': '5-208810-A-11', 'pies': '2-122104-A-0', 'dzwon': '2-56926-A-46',
    'smiglowiec': '4-193480-A-40', 'grzmot': '4-161519-A-19', 'wicher1': '3-117504-A-16', 'wicher2': '3-117504-B-16', 'oddech': '1-30709-A-23', 'pociag': '3-136451-A-45',
    'tlum': 'opengameart/crowd-1', 'oklaski': 'opengameart/applause-1', 'mewa1': 'opengameart/seagull-1', 'mewa2': 'opengameart/seagull-3', 'mewa3': 'opengameart/seagull-5', 'gwizdek': 'opengameart/steam_whistle-1',
    'blacha1': 'opengameart/clang-1', 'blacha2': 'opengameart/clang-2', 'blacha3': 'opengameart/clang-3', 'dlonie1': 'opengameart/clap-1', 'dlonie2': 'opengameart/clap-2', 'dlonie3': 'opengameart/clap-3',
    'beben1': 'opengameart/drum-3', 'beben2': 'opengameart/drum-4', 'miasto': 'freesound/traffic-4', 'fajerwerk1': 'freesound/firework-1', 'fajerwerk2': 'freesound/firework-3', 'sowa': 'freesound/owl-3',
    'swinie1': '1-208757-A-2', 'swinie2': '2-166644-A-2', 'chrum': '2-158746-B-2', 'kwik': '1-260640-A-2', 'silnik1': '3-128160-A-44', 'silnik2': '5-243783-A-44',
}
def fetch(out):
    out.mkdir(parents=True, exist_ok=True); get = lambda u: urllib.request.urlopen(u, timeout=60).read(); pack = tarfile.open(fileobj=io.BytesIO(get(GSE)))
    for name, src in SOURCES.items():
        if '/' in src: text = pack.extractfile(f'package/js/{src}.js').read().decode(); raw = base64.b64decode(re.search(r'= "([A-Za-z0-9+/=]+)"', text).group(1))
        else: raw = get(ESC % src)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '-', '-ac', '1', '-ar', '44100', str(out / f'{name}.wav')], input=raw, check=True)
if __name__ == '__main__' and sys.argv[1] == 'pobierz': fetch(Path(sys.argv[2])); sys.exit()

import numpy as np
import dzwiek as d
from dzwiek import R, air_open, band, crack, crunch, ends, ends_all, far, fftconvolve, flow, high, load, low, modes, noise, put, sec, stretch, unit, whistle, SKI, bell

rnd = lambda a, b: d.rng.uniform(a, b)
def grains(n, clips, layers, long, pitch, wrap=True, begin=0.0, spread=0.0, deep=2.5):
    """Naklada ziarna z prawdziwych nagran: kazde z innego miejsca, w innym tempie, z innej strony i odleglosci."""
    mix = np.zeros((2, n)); clips = [c / c.std() for c in clips]
    for _ in range(layers):
        x = clips[d.rng.integers(len(clips))]; r = np.exp(rnd(*np.log(pitch))); l = min(rnd(*long) * r, len(x) / R - 0.02); p = d.rng.integers(0, len(x) - sec(l)); s = ends(stretch(x[p:p + sec(l)], r), 0.3 * l / r, 0.45 * l / r)
        put(mix, far(s, rnd(0.1, deep)), rnd(0, n) if wrap else sec(begin + abs(d.rng.normal()) * spread), rnd(0.5, 1), rnd(-1, 1), wrap)
    return mix
roar = lambda: [high(load('ryk1.wav')[:sec(3.3)], 140), high(load('ryk2.wav')[:sec(2.5)], 140)]
def voice(f0, path, long, tilt=0.35, breath=0.05):
    """Jeden krzyczacy glos. path: [(czas 0-1, (F1, F2, F3), wysokosc wzgledem f0)], miedzy punktami plynnie."""
    n = sec(long); t = np.arange(n) / R; k = np.linspace(0, 1, n); at = [p[0] for p in path]
    f = f0 * np.interp(k, at, [p[2] for p in path]) * (1 + 0.012 * np.sin(2 * np.pi * rnd(4.5, 6.5) * t + rnd(0, 6)) + 0.010 * flow(n, 14)); ph = 2 * np.pi * np.cumsum(f) / R; size = rnd(0.95, 1.18) * (1.1 if f0 > 300 else 1)
    F = [np.interp(k, at, [p[1][i] for p in path]) * size for i in range(3)]; x = np.zeros(n)
    for h in range(1, int(5200 / f0)):
        hz = h * f; x += np.sin(h * ph + h * h) * sum(g / (1 + ((hz - c) / w) ** 2) for c, w, g in zip(F, (95, 140, 210), (1, 0.75, 0.42))) / h ** tilt * (hz < 7000)
    x = x / (x.std() + 1e-9); return ends(x * (1 + 0.12 * flow(n, 40)) + breath * high(d.rng.standard_normal(n), 2500), min(0.03, long / 5), min(0.18, long / 2.5))
def chorus(n, people, make, late, wrap=False, begin=0.0, deep=2.6):
    mix = np.zeros((2, n))
    for _ in range(people):
        who = d.rng.random(); f0 = rnd(175, 290) if who < 0.62 else rnd(300, 430) if who < 0.9 else rnd(430, 560)
        put(mix, far(make(f0), rnd(0.1, deep)), rnd(0, n) if wrap else sec(max(0, begin + d.rng.normal() * late)), rnd(0.35, 1), rnd(-1, 1), wrap)
    return mix
E_, I_, O_, U_, A_ = (560, 1800, 2520), (300, 2280, 3050), (520, 900, 2500), (340, 780, 2300), (820, 1250, 2600)
def track_joint():
    """Laczenie toru: krotki, suchy stuk nart."""
    n = sec(0.13); x = np.zeros(n)
    for at, g in ((0.001, 1), (0.012, 0.6)): r = modes([k * rnd(0.98, 1.02) * 1.5 for k in SKI[:8]], 3.6, 0.1, 0.25); h = np.convolve(d.rng.standard_normal(sec(0.0025)), r)[:n - sec(at)]; x[sec(at):sec(at) + len(h)] += g * h / np.abs(h).max()
    return ends(x, 0.0006, 0.04)
def ice():
    """Pekniecie duzej tafli: wysokie tony biegna w lodzie szybciej niz niskie, wiec slychac zjazd od gwizdu do pomruku."""
    n = sec(2.0); x = np.zeros(n); t = np.arange(n) / R
    for at, g, far_ in ((0.0, 1, 0.16), (0.10, 0.5, 0.24), (0.31, 0.3, 0.33)):
        m = sec(1.3); u = np.arange(m) / R + 0.0015; f = np.clip((far_ / u) ** 2 * 60 + 85, 85, 9000); s = np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-u * 5.5) * np.minimum(1, u / 0.003); i = sec(at); x[i:i + m] += g * s[:n - i]
    x[:sec(0.4)] += 0.35 * crack((260, 700, 1500, 3100), 8, 0.4); return ends(x + 0.4 * fftconvolve(x, d.echo())[:n], 0.001, 0.6)
def horn(long):
    """Dluga plastikowa trabka: ton okolo 233 Hz i kilkanascie mocnych harmonicznych, wargi nigdy nie drgaja rowno."""
    n = sec(long); t = np.arange(n) / R; e = ends(np.ones(n), 0.06, 0.12) * (1 + 0.05 * flow(n, 9)); f = 233 * (1 + 0.006 * flow(n, 6) - 0.07 * np.exp(-t * 26)); ph = 2 * np.pi * np.cumsum(f) / R; x = np.zeros(n)
    for k, g in zip(range(1, 19), (0.55, 1, 0.98, 0.95, 0.82, 0.7, 0.5, 0.42, 0.36, 0.27, 0.2, 0.17, 0.12, 0.09, 0.07, 0.05, 0.04, 0.03)): x += g * np.sin(k * ph + 0.7 * k) * e ** (1 + 0.3 * k)
    return x + 0.10 * band(d.rng.standard_normal(n), 900, 4200) * e
def steel():
    """Hala huty: buczenie transformatorow, walcownia w oddali i ciezkie uderzenia, kazde inne."""
    n = sec(9); t = np.arange(n) / R; x = sum(g * np.sin(2 * np.pi * round(f * 9) / 9 * t + f) for f, g in ((50, 0.5), (100, 1), (150, 0.35), (200, 0.4), (300, 0.22), (400, 0.12))) * (1 + 0.1 * flow(n, 0.7)); x = 0.5 * unit(x) + 0.8 * noise(n, -5, 40, 2500) * (1 + 0.25 * flow(n, 1)); m = np.stack([x, x])
    for at, k in ((0.8, 1), (3.1, 2), (3.55, 3), (6.2, 1), (7.9, 2)): put(m, low(stretch(load(f'blacha{k}.wav'), rnd(0.55, 0.8)), rnd(500, 1100)), sec(at), rnd(5, 11), 0)
    return m[:1]
def site():
    """Plac budowy z daleka: ciezarowka na jalowym biegu, koparka, ktora co jakis czas dostaje gazu, i stal odkladana na stos."""
    n = sec(5); a = grains(n, [high(load('silnik1.wav'), 40)], 7, (3, 4.4), (0.78, 0.96), deep=0.5); b = grains(n, [high(load('silnik2.wav'), 45)], 5, (1.8, 3), (0.62, 0.84), deep=1.4); m = a / a.std() + 0.7 * b / b.std() * (1 + 0.5 * flow(n, 0.5))
    for at, k in ((1.3, 3), (3.4, 1), (3.75, 2)): put(m, 0.22 * unit(low(stretch(load(f'blacha{k}.wav'), rnd(0.75, 1.05)), rnd(900, 1900))), sec(at), rnd(2.2, 3.6), 0)
    return m[:1]
def reverse():
    """Sygnal cofania: trzy takich samych pisniec z malego glosnika, odbitych od golych scian."""
    n = sec(3.1); t = np.arange(n) / R; f = 1180; x = (np.sin(2 * np.pi * f * t) + 0.32 * np.sin(2 * np.pi * 3 * f * t) + 0.1 * np.sin(2 * np.pi * 5 * f * t)) * np.clip(np.minimum((t % 0.92) / 0.012, (0.46 - t % 0.92) / 0.012), 0, 1) * (t < 2.7)
    x = low(band(x, 700, 4200), 3000); return ends(x + 0.35 * fftconvolve(x, d.echo())[:n], 0.004, 0.5)
def hammer():
    """Mlotek o rure rusztowania: kilka uderzen nierowno w czasie, kazde innej sily."""
    n = sec(1.9); x = np.zeros(n); at = 0.02
    for g in (0.7, 1, 0.9, 0.55): r = modes([k * rnd(0.985, 1.015) for k in (610, 1540, 2870, 4480, 6200)], 11, 0.2, 0.32); h = np.convolve(d.rng.standard_normal(sec(0.0018)), r)[:n - sec(at)]; i = sec(at); x[i:i + len(h)] += g * h / np.abs(h).max(); at += rnd(0.3, 0.42)
    x = low(x, 6000); return ends(x + 0.3 * fftconvolve(x, d.echo())[:n], 0.0008, 0.6)
def pair(names, n, long, gain=1.0, cut=60):
    """Tlo z dwoch nagran tego samego miejsca, bez slyszalnego szwu. Jeden kanal: szerokosc robi poglos w grze."""
    m = grains(n, [high(load(f'{k}.wav'), cut) for k in names], int(n / R / long * 5), (long, long * 1.3), (0.94, 1.06), deep=0.3); return m[:1] * gain
def call(name, a, b, cut=150, top=9000, echo=0.25, tail=0.5):
    """Pojedynczy glos z nagrania: wyciety, bez dudnienia, z lekkim echem."""
    x = low(high(load(f'{name}.wav')[sec(a):sec(b)], cut, 4), top); x = np.concatenate([ends(x, 0.01, min(0.25, (b - a) / 3)), np.zeros(sec(tail))]); return ends(x + echo * fftconvolve(x, d.echo())[:len(x)], 0.004, 0.3)

def make():
    yield 'gwar', lambda: grains(sec(13), [high(load('tlum.wav'), 130)], 42, (4, 8), (0.86, 1.2)), -23, True, '80k'
    yield 'ryk', lambda: grains(sec(9), roar(), 75, (1, 2.2), (0.82, 1.16)) + 0.35 * grains(sec(9), [high(load('oklaski.wav'), 300)], 14, (3, 6), (0.95, 1.2)), -20, True, '80k'
    def wiwat():
        n = sec(8.5); t = np.arange(n) / R; m = grains(n, roar(), 46, (2.2, 3.2), (0.8, 1.2), False, 0, 0.09) + 1.0 * grains(n, roar(), 60, (1.4, 2.6), (0.84, 1.14), False, 0.7, 1.5); m /= m.std()
        shout = chorus(n, 120, lambda f: voice(f, [(0, A_, 0.9), (0.25, A_, 1.12), (1, O_, 0.86)], rnd(0.7, 2.0)), 0.16, begin=0.12); m += 0.42 * shout / shout.std()
        c = grains(n, [high(load('oklaski.wav'), 500)], 26, (4, 6.5), (0.92, 1.25), False, 0.9, 1.3); m += 0.6 * c / c.std()
        for _ in range(9): put(m, far(whistle(), rnd(0.3, 1.8)), sec(rnd(0.35, 5)), rnd(0.7, 1.7), rnd(-1, 1), False)
        return ends_all(air_open(m * np.minimum(1, 0.25 + t / 0.22) * np.where(t < 3.2, 1, np.exp(-(t - 3.2) / 1.7)), 0.25))
    yield 'wiwat', wiwat, -1.5, False, '96k'
    def brawa():
        n = sec(6); t = np.arange(n) / R; m = grains(n, [high(load('oklaski.wav'), 260)], 34, (3.2, 5.5), (0.92, 1.22), False, 0, 0.8, 2); m = m / m.std() + 0.35 * unit(grains(n, [high(load('tlum.wav'), 250)], 12, (2, 4), (0.95, 1.2), False, 0, 0.8))
        return ends_all(m * np.minimum(1, t / 0.35) * np.where(t < 2.6, 1, np.exp(-(t - 2.6) / 1.1)))
    yield 'brawa', brawa, -3, False, '80k'
    # okrzyki: wszyscy naraz, ale kazdy o ulamek sekundy inaczej
    def hej():
        n = sec(1.5); m = chorus(n, 190, lambda f: voice(f, [(0, E_, 0.92), (0.2, E_, 1.1), (0.65, (430, 2050, 2700), 1.04), (1, I_, 0.8)], rnd(0.4, 0.7), 0.25), 0.038, begin=0.09); g = grains(n, roar(), 20, (0.6, 0.9), (0.9, 1.2), False, 0.05, 0.05); return ends_all(air_open(m / m.std() + 0.5 * g / g.std(), 0.3))
    yield 'hej', hej, -2, False, '80k'
    yield 'ziii', lambda: d.air(chorus(sec(7), 230, lambda f: voice(f, [(0, (290, 1900, 2700), 0.88), (0.12, I_, 1), (0.75, I_, 1.09), (1, E_, 0.95)], rnd(1.6, 3.2), 0.3, 0.09), 0, True), 0.25), -20, True, '80k'
    def uuu():
        n = sec(1.9); m = chorus(n, 150, lambda f: voice(f, [(0, U_, 0.88), (0.3, O_, 1.22), (0.6, O_, 1.08), (1, U_, 0.72)], rnd(0.7, 1.25), 0.45), 0.10, begin=0.16); return ends_all(air_open(m, 0.4))
    yield 'uuu', uuu, -3, False, '80k'
    def klask():
        n = sec(0.6); m = np.zeros((2, n))
        for _ in range(170): x = load(f'dlonie{d.rng.integers(1, 4)}.wav'); put(m, far(stretch(high(x / np.abs(x).max(), 350), rnd(0.75, 1.3)), rnd(0.1, 2.4)), sec(max(0, 0.05 + d.rng.normal() * 0.017)), rnd(0.3, 1), rnd(-1, 1), False)
        return np.stack([ends(c, 0.01, 0.25) for c in air_open(m, 0.5)])
    yield 'klask', klask, -3, False, '80k'
    yield 'trabka', lambda: horn(1.7), -3, False, '64k'
    yield 'gwizd', lambda: np.concatenate([whistle(), np.zeros(sec(0.2))]), -3, False, '64k'
    def shake():
        n = sec(1.8); x = np.zeros(n); b = [bell(9.5), stretch(bell(9.5), 1.002)]; at = 0.01
        for i in range(9): i0 = sec(at); s = b[i % 2] * rnd(0.6, 1) * (1 if i % 2 else 0.72); m = min(len(s), n - i0); x[i0:i0 + m] += s[:m]; at += rnd(0.15, 0.19)
        return ends(x, 0.001, 0.5)
    yield 'dzwonek', shake, -3, False, '64k'
    def drum():
        n = sec(0.85); x = np.zeros(n)
        for k, g in ((1, 1), (2, 0.6)): s = unit(load(f'beben{k}.wav'))[:n]; x[:len(s)] += g * ends(s, 0.0005, 0.25)
        return low(x, 2600)
    yield 'beben', drum, -1.5, False, '64k'
    # skoczek
    yield 'stuk', track_joint, -3, False, '64k'
    def start():
        n = sec(0.9); x = np.zeros(n); s = crunch(0.6, 6500, 4200); x[sec(0.05):sec(0.05) + len(s)] += 0.22 * s
        for at, g, f in ((0.0, 0.5, 1.7), (0.055, 1, 1.1), (0.105, 0.6, 1.25)): r = modes([k * f for k in SKI], 6, 0.25, 0.2); h = np.convolve(d.rng.standard_normal(sec(0.004)), r); i = sec(at); m = min(len(h), n - i); x[i:i + m] += g * h[:m] / np.abs(h).max()
        return ends(x, 0.001, 0.3)
    yield 'start', start, -3, False, '64k'
    yield 'oddech', lambda: ends(low(high(load('oddech.wav')[sec(0):sec(3.1)], 220), 6500), 0.05, 0.4), -6, False, '64k'
    # miejsca: tla w petli
    yield 'wicher', lambda: pair(('wicher1', 'wicher2'), sec(10), 2.2), -21, True, '56k'
    yield 'morze', lambda: pair(('morze1', 'morze2'), sec(9), 2.6), -21, True, '56k'
    yield 'miasto', lambda: pair(('miasto',), sec(9), 4.5, cut=45), -22, True, '48k'
    yield 'smiglowiec', lambda: pair(('smiglowiec',), sec(5), 2.4, cut=40), -20, True, '56k'
    yield 'huta', steel, -22, True, '48k'
    yield 'chlewnia', lambda: pair(('swinie1', 'swinie2'), sec(9), 2.4, cut=110), -22, True, '56k'
    # miejsca: pojedyncze glosy
    yield 'kruk', lambda: call('kruk', 0, 2.5, 350), -3, False, '64k'
    yield 'mewa', lambda: np.concatenate([call('mewa1', 0.2, 1.7, 700, tail=0.2), call('mewa3', 0, 0.9, 900, tail=0.4)]), -3, False, '64k'
    yield 'pies', lambda: call('pies', 0.1, 2.9, 220), -3, False, '64k'
    yield 'dzwon', lambda: call('dzwon', 1.05, 3.2, 120, tail=0.6), -3, False, '64k'
    yield 'syrena', lambda: call('gwizdek', 0, 2.05, 200, 5000, 0.4, 0.9), -3, False, '64k'
    yield 'pociag', lambda: ends(low(high(load('pociag.wav'), 60), 4000), 1.4, 1.6), -3, False, '56k'
    yield 'grzmot', lambda: ends(low(high(load('grzmot.wav'), 28), 420), 0.8, 1.6), -2, False, '48k'
    yield 'sowa', lambda: call('sowa', 0.3, 2.4, 200, 4000, 0.4), -3, False, '56k'
    yield 'chrum', lambda: call('chrum', 1.95, 3.3, 130, 6500, 0.3), -3, False, '64k'
    yield 'kwik', lambda: call('kwik', 0.2, 2.02, 300, 8000, 0.35, 0.7), -3, False, '64k'
    yield 'budowa', site, -22, True, '32k'
    yield 'cofanie', reverse, -5, False, '32k'
    yield 'mlotek', hammer, -3, False, '32k'
    yield 'lod', ice, -2, False, '64k'
    def fireworks():
        n = sec(4.2); m = np.zeros((2, n)); a, b = load('fajerwerk1.wav'), load('fajerwerk2.wav')
        for at, x, r, pan in ((0, b[:sec(2.5)], 0.85, 0.5), (0.7, a, 0.8, -0.5), (1.5, a, 0.68, 0.1), (2.1, a, 0.95, 0.7)): s = stretch(high(x / np.abs(x).max(), 45), r); put(m, low(s, 5000), sec(at), 1, pan, False)
        return ends_all(air_open(m, 0.5))
    yield 'fajerwerk', fireworks, -2, False, '64k'

if __name__ == '__main__': d.run(make())
