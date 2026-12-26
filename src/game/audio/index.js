// Gra to, co policzy mix.js: petle z public/assets/dzwiek ida z migawki skoku, uderzenia ze zdarzen. Zanim pliki sie wczytaja (albo gdy ich nie ma), petle narciarza graja na zwyklym szumie.
import { loadSound } from '../assets.js';
import { FILE, LOOPS, SHOTS, breaksOf, landingOf, mixOf, reaction } from './mix.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const LAP = 0.2, FANS = new Set(['gwar', 'ciag', 'dzwonki', 'trabki']), LOUD = 0.8, QUICK = 0.006; // LAP: gdzie w pliku zaczyna sie petla (zakladka ma 0,25 s)

/** open: kto daje AudioContext (narzedzie do odsluchu podstawia tu nagrywanie do pliku). */
export function createAudio({ open = () => { const AC = window.AudioContext ?? window.webkitAudioContext; return AC ? new AC() : null; } } = {}) {
  let ctx = null, master, me, fans, noise, chatter, howl, muted = false, fell = false, quietFor = 0, felt = 0, beat = 0, was = 'gate', landed = null, tempo = 1, how = null, broke = { skis: 0, board: 0, pit: 0 }, ready = Promise.resolve();
  const loops = {}, shots = {};
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const set = (param, v, speed, t = ctx.currentTime) => param.setTargetAtTime(v, t, speed);
  /** Zapetlony szum przez waskie pasmo: tylko ostrzezenia o utracie rownowagi. */
  function hum(freq, q) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = gain(0, me); src.buffer = noise; src.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; src.connect(f).connect(g); src.start(); return [g, f];
  }
  const fade = (g, t, vol, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.004, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
  function tone(freq, at, dur, vol, type = 'sine', to = freq) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); fade(g, t, vol, dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur);
  }
  /** Krotki szum: swist, podmuch. from, to: gdzie lezy pasmo na poczatku i na koncu (Hz). */
  function burst(at, dur, vol, from, to = from, q = 0.8) {
    if (!ctx) return;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
    src.buffer = noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); fade(g, t, vol * 3, dur); src.connect(f).connect(g).connect(me); src.start(t, Math.random()); src.stop(t + dur);
  }
  /** Pojedynczy dzwiek z pliku. rate: tempo, zmieniane odrobine, zeby dwa takie same uderzenia nie brzmialy jednakowo. */
  function shot(name, vol, { rate = 1, at = 0, bus = me } = {}) {
    if (!ctx || !shots[name]) return false;
    const src = ctx.createBufferSource(); src.buffer = shots[name]; src.playbackRate.value = bus === me ? rate * tempo : rate; src.connect(gain(vol, bus)); src.start(ctx.currentTime + at); return true;
  }
  /** Odbicie od zeskoku i lasu: kilka glosniejszych powrotow i cichy ogon. */
  function valley() {
    const n = Math.round(ctx.sampleRate * 1.1), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let soft = 0;
    for (let i = 0; i < n; i++) { soft += (Math.random() * 2 - 1 - soft) * 0.25; d[i] = soft * Math.exp(-i / n * 6) * 0.10; }
    for (const [at, g] of [[0.11, 0.5], [0.19, 0.35], [0.34, 0.4], [0.52, 0.22], [0.83, 0.13]]) for (let i = 0; i < 40; i++) d[Math.round(at * ctx.sampleRate) + i] += (g * Math.sin((Math.PI * i) / 40)) / 12;
    return b;
  }
  const decode = async (name) => ctx.decodeAudioData((await loadSound(`dzwiek/${name}.mp3`)).slice(0));
  function start(name, buffer, real) {
    const old = loops[name], src = ctx.createBufferSource(), f = old?.f ?? ctx.createBiquadFilter(), g = old?.g ?? gain(0, FANS.has(name) ? fans : me);
    if (!old) { f.type = 'lowpass'; f.frequency.value = 2000; f.Q.value = 0.3; f.connect(g); } else old.src.stop();
    src.buffer = buffer; src.loop = true; if (real) { src.loopStart = LAP; src.loopEnd = LAP + LOOPS[name]; } src.connect(f); src.start(ctx.currentTime, real ? LAP + Math.random() * LOOPS[name] : 0); loops[name] = { src, f, g };
  }
  return {
    get ready() { return ready; }, get context() { return ctx; },
    unlock() {
      if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
      ctx = open(); if (!ctx) return;
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.35;
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 6; limit.ratio.value = 14; limit.attack.value = 0.002; limit.release.value = 0.16; limit.connect(gain(0.82, ctx.destination));
      master = gain(muted ? 0 : LOUD, limit); me = gain(1, master); fans = gain(1, master);
      const far = ctx.createConvolver(); far.normalize = false; far.buffer = valley(); me.connect(far); far.connect(gain(0.3, master));
      chatter = hum(1500, 2.2); howl = hum(130, 1.6);
      for (const name of ['tor', 'powietrze', 'szur']) start(name, noise, false);
      ready = Promise.allSettled([...Object.keys(LOOPS).map(async (n) => start(n, await decode(FILE[n] ?? n), true)), ...SHOTS.map(async (n) => { shots[n] = await decode(n); })]);
      document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend?.(); else ctx.resume?.(); });
    },
    toggle() { muted = !muted; if (ctx) master.gain.value = muted ? 0 : LOUD; return muted; },
    /** rate: tempo gry (0 w pauzie, 0,3 w zwolnionej powtorce), view: kamera, crowd: ilu kibicow stoi przy skoczni (0-1) */
    update(dt, f, { mode, excitement, rate, view, hill, crowd = 1 }) {
      if (!ctx) return;
      const playing = mode !== 'menu' && mode !== 'table', flying = f.phase === 'flight', down = f.phase === 'outrun' || f.phase === 'crash', v = playing ? f.speed : 0;
      beat += dt * rate; tempo = 0.35 + 0.65 * clamp(rate, 0, 1); // w zwolnionej powtorce uderzenia tez sa nizsze
      const mix = mixOf(f, { mode, view, rate, hill, fans: crowd, cheer: excitement });
      // szum toru konczy sie na progu w jednej chwili, reszta plynnie
      for (const [name, [vol, pace, cut]] of Object.entries(mix)) { const l = loops[name]; if (!l) continue; set(l.g.gain, vol, name === 'tor' || name === 'szur' ? (flying ? QUICK : 0.03) : FANS.has(name) ? (down ? 0.12 : 0.3) : 0.07); set(l.src.playbackRate, pace, 0.06); set(l.f.frequency, cut, 0.07); }
      // granice slychac, zanim skoczek ja przekroczy: z przodu narty klekocza coraz szybciej, z tylu powietrze dudni o wyprostowane cialo
      const near = flying && playing && !f.fall && !f.trick ? clamp((Math.abs(f.balance) - 0.5) / 0.45, 0, 1) : 0, front = f.balance < 0 ? near : 0, back = f.balance > 0 ? near : 0, rattle = Math.max(0, Math.sin(beat * (70 + 45 * front))) ** 3;
      set(chatter[0].gain, rate > 0 ? front ** 1.5 * 2.6 * rattle : 0, 0.006); set(chatter[1].frequency, 1300 + 500 * front, 0.05);
      set(howl[0].gain, rate > 0 ? back ** 1.5 * 2 * (0.75 + 0.25 * Math.sin(beat * 17)) : 0, 0.05); set(howl[1].frequency, 105 + v * 2, 0.1);
      // trybuny odpowiadaja chwile po ladowaniu, raz na skok, tylko gdy czas plynie normalnie
      if (down && was === 'flight' && playing && rate > 0.8) landed = 0.16; was = f.phase; if (!playing || !down) landed = null;
      if (landed !== null && (landed -= dt) <= 0) { const [name, vol] = reaction(excitement, !!f.fall); if (crowd > 0) shot(name, vol * crowd, { bus: fans }); landed = null; }
      // kazde uderzenie ciala o snieg slychac osobno
      quietFor -= dt; const hit = playing && rate > 0 ? f.fall?.hit ?? 0 : 0;
      if (hit > 1.6 && hit > felt + 0.3 && quietFor <= 0) { const k = clamp(hit / 11, 0.12, 1); quietFor = 0.09; shot(k > 0.6 ? 'cialo3' : k > 0.3 ? 'cialo2' : 'cialo1', 0.25 + 0.75 * k, { rate: (1.12 - 0.2 * k) * (0.95 + 0.1 * Math.random()) }); }
      felt = hit;
      const [state, cracks] = breaksOf(broke, f); broke = state; if (playing && rate > 0) for (const [name, vol, pitch] of cracks) shot(name, vol, { rate: pitch * (0.97 + 0.06 * Math.random()) });
    },
    event(ev) {
      if (ev.type === 'release') { fell = false; how = null; if (!ev.quiet) { shot('cialo1', 0.16, { rate: 1.5 }); burst(0.04, 0.4, 0.05, 700, 1600); } }
      if (ev.type === 'load') burst(0, 0.14, 0.05, 1500, 700);
      if (ev.type === 'takeoff') { shot('wybicie', 0.75 + 0.35 * clamp(ev.quality ?? 0.5, 0, 1), { rate: 0.97 + 0.06 * Math.random() }); if (ev.quality > 0.85) tone(1320, 0.02, 0.3, 0.04); }
      if (ev.type === 'boost') { burst(0, 0.75, 0.5, 260, 1900, 1.2); tone(70, 0, 0.3, 0.6, 'sine', 120); }
      if (ev.type === 'trick') burst(0, 0.5, 0.26, 500, 1500, 1.6);
      if (ev.type === 'joined') burst(0, 0.4, 0.2, 700, 2100, 1.6);
      if (ev.type === 'tricked') { const up = 2 ** ((2 * Math.min(4, ev.combo - 1)) / 12); [784, 1047, ...(ev.combo > 1 ? [1319] : [])].forEach((n, i) => tone(n * up, i * 0.07, 0.26, 0.1, 'triangle')); } // kazda polaczona figura brzmi wyzej
      if (ev.type === 'fall') fell = true;
      if (ev.type === 'touchdown' && !fell) { const k = clamp((ev.impact ?? 3) / 7, 0.35, 1); how = ev.landing ?? how; shot(landingOf(ev.impact ?? 3, how), 0.85 + 0.55 * k, { rate: 1.06 - 0.12 * k + 0.04 * Math.random() }); }
    },
    play(name) { if (name === 'chime') [523, 659, 784].forEach((n, i) => tone(n, i * 0.1, 0.5, 0.12, 'triangle')); },
  };
}
