"""Dzwieki gry. Uzycie: python tools/dzwiek.py <katalog z Ohhh_ahhh.ogg i Slow_starting_applause.ogg> <public/assets/dzwiek> [nazwy...]
Tlum sklada sie z dwoch nagran w domenie publicznej (pdsounds.org, przez Wikimedia Commons) nalozonych setki razy, reszta jest policzona od zera:
gwar z tysiecy sylab, dzwonki z drgan wlasnych blachy, narty z tysiecy drobnych uderzen o lod, ktore pobudzaja narte, powietrze z zawirowan.
Petle maja po obu stronach zakladke PAD z tego samego materialu, wiec opoznienie kodera nie robi szwu: gra zapetla srodek (LOOPS w audio/index.js)."""
import subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from scipy.signal import butter, fftconvolve, resample, sosfilt, sosfiltfilt
from scipy.io import wavfile

SRC, OUT, ONLY = Path(sys.argv[1]), Path(sys.argv[2]), set(sys.argv[3:]); OUT.mkdir(parents=True, exist_ok=True)
R, PAD = 44100, 0.25
rng = np.random.default_rng(1911)
sec = lambda s: int(s * R)
band = lambda x, lo, hi, n=2: sosfilt(butter(n, [lo, hi], 'band', fs=R, output='sos'), x)
low = lambda x, f, n=2: sosfilt(butter(n, f, 'low', fs=R, output='sos'), x)
high = lambda x, f, n=2: sosfilt(butter(n, f, 'high', fs=R, output='sos'), x)

def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(SRC / name), '-f', 'f32le', '-ac', '1', '-ar', str(R), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)
def save(name, x, loud, loop=False, rate='96k'):
    """loud: dla petli srednia glosnosc, dla pojedynczych szczyt, oba w dBFS."""
    x = np.atleast_2d(x); x = x if x.shape[0] == 2 else np.repeat(x, 2, 0) if x.shape[0] == 1 and loop else x
    x = x / (np.sqrt((x ** 2).mean()) if loop else np.abs(x).max()) * 10 ** (loud / 20)
    top = np.abs(x).max(); x = np.tanh(x * 1.0) if top > 0.95 else x
    if loop: p = sec(PAD); x = np.concatenate([x[:, -p:], x, x[:, :p]], 1)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        wavfile.write(f.name, R, (x.T * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-map_metadata', '-1', '-fflags', '+bitexact', '-c:a', 'libmp3lame', '-b:a', rate, str(OUT / f'{name}.mp3')], check=True)
    print(f'{name:12} {x.shape[1] / R:5.1f} s  {x.shape[0]} kan.  {(OUT / f"{name}.mp3").stat().st_size // 1024:4} kB  szczyt {20 * np.log10(np.abs(x).max()):.1f} dBFS')
def put(mix, x, at, gain=1, pan=0.0, wrap=True):
    """Doklada dzwiek do stereo; w petli ogon zawija sie na poczatek."""
    n = mix.shape[1]; i = np.arange(len(x)) + int(at)
    if wrap: i %= n
    else: keep = i < n; i, x = i[keep], x[keep]
    a = (pan + 1) * np.pi / 4; np.add.at(mix[0], i, x * gain * np.cos(a)); np.add.at(mix[1], i, x * gain * np.sin(a))
def stretch(x, rate): return resample(x, max(8, int(len(x) / rate)))
def ends(x, a, b): x = x.copy(); n, m = sec(a), sec(b); x[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2; x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return x
def far(x, d): return low(x, 9000 / (1 + d * 2.2)) / (1 + d)  # im dalej, tym ciszej i glucho
def flow(n, f, loop=True):
    """Powolna fala losowa o najwyzszej czestotliwosci f, srednia 0, odchylenie 1; w petli bez szwu."""
    k = max(3, int(n / R * f * 2)); s = np.fft.rfft(rng.standard_normal(k)); out = np.fft.irfft(np.concatenate([s, np.zeros(n // 2 + 1 - len(s))]), n); return (out - out.mean()) / out.std()
def noise(n, slope, lo=20, hi=18000):
    """Szum w petli o widmie opadajacym slope dB na oktawe."""
    f = np.fft.rfftfreq(n, 1 / R); a = np.where((f > lo) & (f < hi), (np.maximum(f, lo) / 200) ** (slope / 6.02), 0); x = np.fft.irfft(a * np.exp(2j * np.pi * rng.random(len(f))), n); return x / x.std()

# --- ludzie ---
VOWELS = np.array([[730, 1090, 2440], [530, 1840, 2480], [570, 840, 2410], [300, 870, 2240], [390, 1990, 2550], [270, 2290, 3010], [440, 1020, 2240]])
def syllable(f0, long, tilt):
    n = sec(long); t = np.arange(n) / R; f = f0 * (1 + 0.06 * np.sin(2 * np.pi * rng.uniform(1, 3) * t + rng.uniform(0, 6)) - 0.12 * t / long); x = np.zeros(n); ph = 2 * np.pi * np.cumsum(f) / R
    v = VOWELS[rng.integers(len(VOWELS))] * rng.uniform(0.95, 1.2)
    for k in range(1, int(3600 / f0)):  # harmoniczne przez formanty
        h = k * f0; x += np.sin(k * ph + k) * sum(g / (1 + ((h - F) / w) ** 2) for F, w, g in zip(v, (70, 110, 160), (1, 0.6, 0.25))) / k ** tilt
    return ends(x, 0.03, min(0.09, long / 2)) + (ends(high(rng.standard_normal(n), 3000), 0.01, long * 0.7) * 0.05 if rng.random() < 0.4 else 0)
def babble(n, people, shout=0.0):
    mix = np.zeros((2, n))
    for p in range(people):
        f0 = rng.choice([rng.uniform(95, 140), rng.uniform(170, 240)]) * (1 + shout); d, pan = rng.uniform(0.2, 3) ** 1.3, rng.uniform(-1, 1); at = rng.uniform(0, n)
        while at < n * 1.0 + sec(1):
            for _ in range(rng.integers(3, 14)):
                long = rng.uniform(0.09, 0.26); s = syllable(f0 * rng.uniform(0.88, 1.16), long, 0.55 - 0.3 * shout); put(mix, far(s, d), at, rng.uniform(0.5, 1), pan); at += sec(long + rng.uniform(0, 0.05))
            at += sec(rng.exponential(1.1))
            if at > n * 2: break
    return mix
crowd_ = {}
def people():
    if not crowd_:
        x = high(load('Ohhh_ahhh.ogg'), 170); crowd_['o'], crowd_['a'] = ends(x[sec(0.1):sec(2.2)], 0.02, 0.2), ends(x[sec(2.82):sec(4.3)], 0.02, 0.2)
        crowd_['clap'] = high(load('Slow_starting_applause.ogg'), 260)
    return crowd_
def hold(x, long, frm, to, grain=0.17):
    """Przeciaga samogloske: ziarna brane losowo ze srodka nagrania."""
    n, g = sec(long), sec(grain); out = np.zeros(n + g); w = np.hanning(g)
    for at in range(0, n, g // 4): p = sec(rng.uniform(frm, to)); q = x[p:p + g]; out[at:at + len(q)] += q * w[:len(q)]
    return out[:n]
def choir(n, key, voices, spread, long, frm, to, rates=(0.72, 1.45), wrap=True, begin=0.0):
    mix = np.zeros((2, n)); x = people()[key]
    for _ in range(voices):
        r = np.exp(rng.uniform(np.log(rates[0]), np.log(rates[1]))); l = long * rng.uniform(0.6, 1.25); s = ends(hold(x, l * r, frm, to), 0.12 * r, 0.45 * l * r); d = rng.uniform(0.1, 3)
        put(mix, far(stretch(s, r), d), sec(max(0, begin + (rng.uniform(0, n / R) if wrap else abs(rng.normal()) * spread))), rng.uniform(0.4, 1), rng.uniform(-1, 1), wrap)
    return mix
def claps(n, layers, wrap=True, begin=0.0):
    mix = np.zeros((2, n)); x = people()['clap'][sec(11):sec(24)]
    for _ in range(layers):
        r = rng.uniform(0.86, 1.2); p = rng.integers(0, len(x) - sec(6)); put(mix, ends(high(stretch(x[p:p + sec(rng.uniform(3.5, 6))], r), 700), 0.7, 1.2), sec(begin + (rng.uniform(0, n / R) if wrap else rng.uniform(0, 1.2))), rng.uniform(0.5, 1), rng.uniform(-1, 1), wrap)
    return mix
def whistle():
    """Gwizd na palcach: krotki podjazd, dlugi zjazd."""
    long = rng.uniform(0.35, 0.9); n = sec(long); t = np.linspace(0, 1, n); f = rng.uniform(1900, 2700) * (1 + 0.35 * np.sin(np.pi * np.clip(t * rng.uniform(1, 1.8), 0, 1)) - 0.25 * t); ph = 2 * np.pi * np.cumsum(f + 25 * flow(n, 30)) / R
    return ends(np.sin(ph) + 0.12 * np.sin(2 * ph) + 0.05 * rng.standard_normal(n), 0.03, 0.12) * (1 + 0.2 * flow(n, 18))
def bell(size):
    """Dzwonek z blachy, size w cm: drgania wlasne nieharmoniczne, wysokie gasna pierwsze."""
    f = 5200 / size; n = sec(0.9); t = np.arange(n) / R; x = np.zeros(n)
    for k, g in ((1, 1), (1.48, 0.8), (2.13, 0.7), (2.71, 0.5), (3.42, 0.45), (4.3, 0.3), (5.6, 0.22), (7.1, 0.14)): x += g * np.sin(2 * np.pi * f * k * rng.uniform(0.985, 1.015) * t + rng.uniform(0, 6)) * np.exp(-t * (5 + 6.5 * k) * rng.uniform(0.8, 1.3))
    return x + 0.5 * np.exp(-t * 900) * rng.standard_normal(n)
def horn(long, f):
    """Trabka kibica: drgajace wargi, im glosniej, tym jasniej."""
    n = sec(long); t = np.arange(n) / R; e = ends(np.ones(n), 0.05, 0.09) * (1 + 0.06 * flow(n, 7)); ph = 2 * np.pi * np.cumsum(f * (1 + 0.004 * flow(n, 5) - 0.05 * np.exp(-t * 22))) / R
    return sum(np.sin(k * ph) * e ** (1 + 0.35 * k) * g for k, g in zip(range(1, 13), (0.5, 0.95, 1, 0.85, 0.7, 0.5, 0.42, 0.3, 0.2, 0.14, 0.1, 0.06)))
def bells(n, count, wrap=True, busy=1.0):
    mix = np.zeros((2, n))
    for _ in range(count):
        b = [bell(rng.uniform(5, 13))] * 1; b += [stretch(b[0], rng.uniform(0.997, 1.003)) for _ in range(2)]; pan, d, pace = rng.uniform(-1, 1), rng.uniform(0.2, 2.5), rng.uniform(4.2, 6.8); at = rng.uniform(0, n / R)
        for _ in range(int(3 * busy + 1)):
            for i in range(rng.integers(6, 18)): put(mix, far(b[i % 3], d), sec(at), rng.uniform(0.45, 1) * (1 if i % 2 else 0.7), pan, wrap); at += 1 / pace * rng.uniform(0.88, 1.12)
            at += rng.exponential(1.6 / busy)
    return mix
air = lambda mix, wet=0.35: mix + wet * np.stack([wrap_conv(c, echo()) for c in mix])  # odbicia od zeskoku i lasu
def echo():
    n = sec(1.3); t = np.arange(n) / R; x = low(rng.standard_normal(n), 2600) * np.exp(-t * 5.5) * 0.02
    for _ in range(9): x[sec(rng.uniform(0.07, 1.1))] += rng.uniform(0.1, 0.35) * rng.choice([-1, 1])
    return low(x, 3400)
def wrap_conv(x, h): n = len(x); return np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(h, n), n)

# --- narty, snieg, cialo ---
def modes(freqs, q, long=0.25, tilt=0.5):
    t = np.arange(sec(long)) / R; return sum(np.sin(2 * np.pi * f * t + i) * np.exp(-np.pi * f / q * t) / (1 + i) ** tilt for i, f in enumerate(freqs))
SKI = (92, 176, 318, 505, 790, 1180, 1760, 2550, 3700, 5200)
def grit(n, per_second, heavy, body, wrap=True):
    """Tysiace drobnych uderzen o roznej sile, kazde pobudza to samo cialo."""
    x = np.zeros(n); k = int(per_second * n / R); np.add.at(x, rng.integers(0, n, k), rng.choice([-1, 1], k) * rng.pareto(heavy, k).clip(0, 25)); return wrap_conv(x, np.pad(body, (0, max(0, n - len(body))))[:n]) if wrap else fftconvolve(x, body)[:n]
unit = lambda x: x / x.std()
def crunch(long, bright, per_second=2600):
    n = sec(long); t = np.arange(n) / R; g = grit(n, per_second, 1.6, modes((900, 1500, 2300, 3600, 5400, 7600), 3.2, 0.03, 0.1), False); return unit(low(g, bright)) * np.exp(-t / long * 4.5)
def slap(force, gap):
    """Ladowanie: tyly nart, po chwili cala dlugosc o ubity snieg, tapniecie ciala, rozprysk."""
    n = sec(1.1); x = np.zeros(n); t = np.arange(n) / R
    for at, g, f in ((0.004, 0.55, 1.25), (0.004 + gap, 1, 1), (0.004 + gap * rng.uniform(1.25, 1.7), 0.7, 0.93)):
        ring = modes([k * f * rng.uniform(0.97, 1.03) for k in SKI], 5.5, 0.4, 0.15); hit = np.convolve(rng.standard_normal(sec(0.006)) * np.hanning(sec(0.006)), ring); i = sec(at); m = min(len(hit), n - i); x[i:i + m] += g * hit[:m] / np.abs(hit).max()
    i = sec(gap); thump = np.sin(2 * np.pi * (72 * t + 4.5 * (1 - np.exp(-t * 22)))) * np.exp(-t * 17) * (1 - np.exp(-t * 300)); x[i:] += (0.28 + 0.34 * force) * thump[:n - i]
    wood = band(rng.standard_normal(n), 160, 900) * np.exp(-t * 42); x[i:] += 0.55 * (wood / np.abs(wood).max())[:n - i]
    dust = crunch(0.75, 8000); x[i:i + len(dust)] += 0.12 * dust[:n - i]; return ends(x, 0.001, 0.25)
def body(force):
    n = sec(0.8); t = np.arange(n) / R; x = 0.5 * np.sin(2 * np.pi * (78 * t + 4 * (1 - np.exp(-t * 26)))) * np.exp(-t * 18) * (1 - np.exp(-t * 200)); c = crunch(0.5, 5000, 3600); x[:len(c)] += 0.17 * c
    x += 0.30 * unit(band(rng.standard_normal(n), 110, 620)) * np.exp(-t * 24) * (0.5 + 0.5 * force)
    if rng.random() < 0.6: r = modes([k * 1.1 for k in SKI], 9, 0.4, 0.1); i = sec(rng.uniform(0.02, 0.08)); x[i:i + len(r)] += 0.35 * r[:n - i] / np.abs(r).max()  # narta stuka o but
    return ends(x, 0.001, 0.2)

def crack(freqs, q, long, bright=11000):
    """Jedno pekniecie: skok napiecia szeroki na cale pasmo, po nim krotko dzwoni to, co peklo."""
    n = sec(long); t = np.arange(n) / R; snap = high(rng.standard_normal(n), 700) * np.exp(-t * rng.uniform(260, 480)); ring = np.convolve(rng.standard_normal(sec(0.002)), modes([f * rng.uniform(0.94, 1.06) for f in freqs], q, long, 0.25))[:n]
    return low(snap / np.abs(snap).max() + 0.8 * ring / np.abs(ring).max(), bright)
def snap():
    """Narta: laminat trzeszczy, po chwili peka na wylot, a wlokna i rdzen jeszcze strzepia."""
    n = sec(0.9); x = np.zeros(n); t = np.arange(n) / R; main = 0.034
    def at_(when, g, c): i = sec(when); m = min(len(c), n - i); x[i:i + m] += g * c[:m]
    for when in np.sort(main * rng.random(7) ** 0.6): at_(when, rng.uniform(0.08, 0.3), crack((1700, 2900, 4600), 4, 0.05))
    at_(main, 1, crack((210, 420, 760, 1350, 2400, 3900, 6100), 7, 0.3)); at_(main + 0.006, 0.55, crack((640, 1500, 3100), 5, 0.12)); at_(main, 0.2, np.sin(2 * np.pi * 135 * t[:sec(0.2)]) * np.exp(-t[:sec(0.2)] * 32))
    for when in main + rng.exponential(0.07, 26).clip(0.008, 0.6): at_(when, 0.26 * rng.random() ** 2 * np.exp(-(when - main) * 5), crack((1900, 3300, 5200), 4, 0.04))
    return ends(x, 0.001, 0.2)
def planks():
    """Banda: cialo przebija deski jedna po drugiej, potem kawalki stukaja o snieg i o siebie."""
    n = sec(1.7); x = np.zeros(n); t = np.arange(n) / R
    def at_(when, g, c): i = sec(when); m = min(len(c), n - i); x[i:i + m] += g * c[:m]
    at_(0.004, 0.42, (np.sin(2 * np.pi * (66 * t + 4 * (1 - np.exp(-t * 24)))) * np.exp(-t * 15))[:sec(0.5)])
    for i, when in enumerate((0.004, 0.021, 0.047, 0.066, 0.104, 0.151)): f = rng.uniform(0.8, 1.35); at_(when, 0.95 * 0.86 ** i, crack([k * f for k in (150, 265, 430, 720, 1180, 1900)], 9, 0.3, 7500))
    for when in 0.03 + rng.exponential(0.12, 60).clip(0, 0.8): at_(when, 0.22 * rng.random() ** 2, crack((1300, 2500, 4300), 4, 0.04))
    for when in rng.uniform(0.3, 1.3, 13): f = rng.uniform(1, 2.2); at_(when, 0.2 * np.exp(-(when - 0.3) * 1.5) * rng.uniform(0.4, 1), low(modes([k * f for k in (190, 380, 640, 1050)], 10, 0.15, 0.3), 2600))
    dust = crunch(1.1, 5200, 3400); at_(0.05, 0.09, dust); return ends(x, 0.001, 0.4)

def make():
    n = sec(13); yield 'gwar', lambda: air(babble(n, 95) + 0.5 * babble(n, 14, 0.5)), -23, True
    yield 'ciag', lambda: air(choir(sec(8), 'o', 210, 0, 3.2, 0.5, 1.5)), -20, True  # przeciagle "ooo", gdy skoczek leci
    def cheer(long, a, w, h):
        n = sec(long); t = np.arange(n) / R; m = choir(n, 'a', a, 0.28, 3.4, 0.35, 1.05, (0.75, 1.6), False) * 1.0 + choir(n, 'o', a // 3, 0.4, 2.6, 0.5, 1.4, (0.8, 1.5), False) * 0.6 + 0.9 * unit(babble(n, 22, 0.75)) * 0.012 * a ** 0.5
        c = claps(n, 9, False, 0.5); m = m / m.std() + 0.55 * c / c.std()
        for _ in range(w): put(m, far(whistle(), rng.uniform(0.4, 2)), sec(rng.uniform(0.3, long * 0.6)), 1.5, rng.uniform(-1, 1), False)
        for _ in range(h): put(m, far(horn(rng.uniform(0.5, 1.4), rng.choice([233, 247, 311, 392])), rng.uniform(1, 2.5)), sec(rng.uniform(0.2, long * 0.5)), 1.1, rng.uniform(-1, 1), False)
        m += 0.35 * unit(bells(n, 9, False)); m = np.pad(m, ((0, 0), (0, 0))) * np.minimum(1, t / 0.12) * np.where(t < long * 0.45, 1, np.exp(-(t - long * 0.45) / (long * 0.17))); return ends_all(air_open(m))
    yield 'wiwat', lambda: cheer(8.5, 190, 11, 7), -1.5, False
    yield 'brawa', lambda: cheer(5.0, 60, 3, 1), -3, False
    def groan():
        n = sec(3.2); m = np.zeros((2, n)); x = people()['o']
        for _ in range(110):
            r = np.exp(rng.uniform(np.log(0.62), np.log(1.15))); s = x if rng.random() < 0.5 else hold(x, rng.uniform(1, 1.7) * r, 0.7, 1.5); k = np.cumsum(np.linspace(1.06, 0.8, len(s))); s = np.interp(np.arange(0, k[-1], 1), k, s)  # glos opada
            put(m, far(stretch(ends(s, 0.06, 0.5), r), rng.uniform(0.1, 3)), sec(abs(rng.normal()) * 0.16), rng.uniform(0.4, 1), rng.uniform(-1, 1), False)
        return ends_all(air_open(m))
    yield 'jek', groan, -3, False
    yield 'dzwonki', lambda: air(bells(sec(9), 22, True, 1.2), 0.25), -21, True
    def horns():
        n = sec(11); m = np.zeros((2, n))
        for _ in range(17):
            f, at, d, pan = rng.choice([220, 233, 233, 247, 311, 370]), rng.uniform(0, 11), rng.uniform(0.6, 2.6), rng.uniform(-1, 1)
            for _ in range(rng.choice([1, 1, 2, 3, 5])): l = rng.uniform(0.16, 1.3); put(m, far(horn(l, f), d), sec(at), rng.uniform(0.5, 1), pan); at += l + rng.uniform(0.05, 0.25)
        return air(m, 0.5)
    yield 'trabki', horns, -21, True
    def track():
        n = sec(6); one = lambda: unit(grit(n, 5200, 1.9, modes(SKI[1:], 3.0, 0.1, -0.5))) + 0.75 * unit(noise(n, -2, 700, 14000) * (1 + 0.4 * flow(n, 26)).clip(0.1)) + 0.4 * unit(grit(n, 26, 1.4, modes(SKI[:6], 6, 0.2, 0)))
        a, b, c = one(), one(), one(); g = (1 + 0.16 * flow(n, 9)).clip(0.4); return np.stack([a + 0.5 * c, b + 0.5 * c]) * g
    yield 'tor', track, -20, True
    def rush():
        n = sec(10); m = []
        for _ in range(2): m.append(noise(n, -4.2, 60, 15000) * (1 + 0.20 * flow(n, 1.3) + 0.17 * flow(n, 6) + 0.12 * flow(n, 22)).clip(0.15) + 0.55 * noise(n, -6, 24, 130) * (1 + 0.5 * flow(n, 5)).clip(0.05))
        return np.stack(m)
    yield 'powietrze', rush, -20, True
    def cloth():
        n = sec(5); m = np.zeros((2, n)); at = 0.0
        while at < 5:  # brzeg materialu trzepocze ok. 24 razy na sekunde, raz mocniej, raz slabiej
            l = rng.uniform(0.012, 0.03); s = band(rng.standard_normal(sec(l * 3)), 260, rng.uniform(1500, 4200)) * np.exp(-np.arange(sec(l * 3)) / R / l * 2.4); put(m, ends(s, 0.001, l), sec(at), rng.pareto(2.6) + 0.35, rng.uniform(-0.6, 0.6)); at += rng.normal(1 / 24, 0.007)
        return m
    yield 'kombinezon', cloth, -21, True
    yield 'szur', lambda: np.stack([unit(grit(sec(5), 9000, 1.5, modes((700, 1300, 2200, 3500, 5600, 8200), 2.4, 0.03, 0.0))) * (1 + 0.3 * flow(sec(5), 11)).clip(0.2) for _ in range(2)]), -20, True
    def off():
        n = sec(0.5); t = np.arange(n) / R; r = modes([k * 1.15 for k in SKI], 6, 0.3, 0.1); x = np.zeros(n)
        for at, g in ((0.002, 0.7), (0.019, 1), (0.034, 0.4)): i = sec(at); x[i:i + len(r)] += g * r / np.abs(r).max()
        x += 0.5 * np.sin(2 * np.pi * (62 * t + 3 * (1 - np.exp(-t * 30)))) * np.exp(-t * 20) + 0.10 * unit(band(rng.standard_normal(n), 300, 2400)) * np.sin(np.pi * np.minimum(1, t / 0.4)) ** 2; return ends(x, 0.001, 0.15)
    yield 'wybicie', off, -1.5, False
    for i, (force, gap) in enumerate(((0.3, 0.030), (0.6, 0.022), (1, 0.014))): yield f'ladowanie{i + 1}', (lambda force=force, gap=gap: slap(force, gap)), -1.5, False
    for i, force in enumerate((0.4, 0.7, 1)): yield f'cialo{i + 1}', (lambda force=force: body(force)), -1.5, False
    yield 'trzask', snap, -1.5, False
    yield 'deski', planks, -1.5, False
def ends_all(m): return np.stack([ends(c, 0.02, 0.8) for c in m])
def air_open(m, wet=0.45): h = echo(); return m + wet * np.stack([fftconvolve(c, h)[:m.shape[1]] for c in m])

for name, build, loud, loop in make():
    if not ONLY or name in ONLY: rng = np.random.default_rng(sum(map(ord, name)) * 7919); save(name, build(), loud, loop)
