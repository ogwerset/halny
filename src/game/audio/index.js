// Gra to, co policza mix.js (petle z migawki skoku), trybuny.js (co robia ludzie) i miejsca.js (czym brzmi ta skocznia). Zanim pliki sie wczytaja (albo gdy ich nie ma), petle narciarza graja na zwyklym szumie.
import { loadSound } from '../assets.js';
import { bedsOf, createCalls, filesOf, placeOf } from './miejsca.js';
import { SPOTKANIE, czeka } from '../maskotka.js';
import { BEDS, FILE, LOOPS, SEROWE, SHOTS, breaksOf, cheeseOf, landingOf, mixOf } from './mix.js';
import { createStands } from './trybuny.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const LAP = 0.2, FANS = new Set(['gwar', 'ciag', 'ziii', 'ryk', 'dzwonki']), SHARP = new Set(['tor', 'szur']), LOUD = 0.8, QUICK = 0.006; // LAP: gdzie w pliku zaczyna sie petla (zakladka ma 0,25 s)
const OPEN = { near: undefined, pan: 0, doppler: 1, stands: 0.7, up: 0.3 }; // bez mikrofonu w kamerze: srodek stadionu
const ALONE = new Set(['trabka', 'dzwonek', 'gwizd']); // to robi jedna osoba, wiec nie cichnie tak jak wspolny okrzyk, gdy ludzi jest malo
const JOINTS = 11; // stukow na sekunde najwyzej, szybciej ucho slyszy juz tylko terkot
const SHOWN = 1.5; // s od wyniku do miejsca na zegarach, gdy wchodza po kolei (STEPS w ui/tv.js)

/** open: kto daje AudioContext (narzedzie do odsluchu podstawia tu nagrywanie do pliku). rng: losowanie glosow otoczenia i trybun. */
export function createAudio({ open = () => { const AC = window.AudioContext ?? window.webkitAudioContext; return AC ? new AC() : null; }, rng = Math.random } = {}) {
  let ctx = null, master, scene, me, side, fans, air, hillside, echo, wet = [], noise, chatter, howl, muted = false, fell = false, quietFor = 0, felt = 0, beat = 0, clock = 0, tempo = 1, how = null, broke = { skis: 0, board: 0, pit: 0 }, cheese = { what: null, t: 0, now: 0, fell: false }, ready = Promise.resolve();
  let hill = null, place = null, calls = null, joint = 0, rest = 0, breath = 0, pulse = 0, light = null, left = null, seen = 'menu', fresh = 0, wanted = null, chosen = 0;
  const loops = {}, shots = {}, stands = createStands(rng);
  let out = null, tapped = null; // out: koniec toru dzwieku, tapped: odnoga do nagrywania filmu
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const lowpass = (hz, to) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hz; f.Q.value = 0.3; f.connect(to); return f; };
  const panner = (to) => { if (!ctx.createStereoPanner) return gain(1, to); const p = ctx.createStereoPanner(); p.connect(to); return p; };
  /** Zmiana plynna w czasie speed; to, co i tak stoi w miejscu, nie zawraca glowy przegladarce. */
  const set = (param, v, speed) => { if (!param || (param.last !== undefined && Math.abs(param.last - v) <= 0.002 * Math.max(Math.abs(v), 0.02))) return; param.last = v; param.setTargetAtTime(v, ctx.currentTime, speed); };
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
  function burst(at, dur, vol, from, to = from, q = 0.8, bus = me) {
    if (!ctx) return;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
    src.buffer = noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); fade(g, t, vol * 3, dur); src.connect(f).connect(g).connect(bus); src.start(t, Math.random()); src.stop(t + dur);
  }
  /** Pojedynczy dzwiek z pliku. rate: tempo, zmieniane odrobine, zeby dwa takie same uderzenia nie brzmialy jednakowo; pan: strona, cut: po ilu s urwac. */
  function shot(name, vol, { rate = 1, at = 0, bus = me, pan = 0, cut = 0 } = {}) {
    if (!ctx || !shots[name] || vol < 0.004) return false;
    const src = ctx.createBufferSource(), t = ctx.currentTime + at, g = ctx.createGain(); src.buffer = shots[name]; src.playbackRate.value = bus === me ? rate * tempo : rate; g.gain.value = vol; src.connect(g);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(bus); } else g.connect(bus);
    src.start(t); if (cut) { g.gain.setValueAtTime(vol, t + cut); g.gain.linearRampToValueAtTime(0, t + cut + 0.07); src.stop(t + cut + 0.08); } return true;
  }
  /** Odbicie od scian doliny: powroty wedlug miejsca i ogon. */
  function valley({ tail, back, bright }) {
    const n = Math.round(ctx.sampleRate * Math.max(tail, (back.at(-1)?.[0] ?? 0) + 0.1)), b = ctx.createBuffer(2, n, ctx.sampleRate), mix = 0.06 + 0.7 * bright;
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c), hiss = noise.getChannelData(0), from = c * 40961, fall = Math.exp(-6 / (tail * ctx.sampleRate)); let soft = 0, vol = 0.143 / Math.sqrt(mix);
      for (let i = 0; i < n; i++, vol *= fall) { soft += (hiss[(i + from + (i >> 12) * 977) % hiss.length] - soft) * mix; d[i] = soft * vol; }
      for (const [at, g] of back) { const from = Math.round((at + c * 0.004) * ctx.sampleRate), wide = Math.round(60 - 34 * bright); for (let i = 0; i < wide && from + i < n; i++) d[from + i] += (g * Math.sin((Math.PI * i) / wide)) / (wide * 0.3); }
    }
    return b;
  }
  const decode = async (name) => ctx.decodeAudioData((await loadSound(`dzwiek/${name}.mp3`)).slice(0));
  function start(name, buffer, real, long = LOOPS[name], bus = FANS.has(name) ? fans : name === 'las' ? hillside : me) {
    const old = loops[name], src = ctx.createBufferSource(); let { f, g, p } = old ?? {};
    if (!old) { if (bus === hillside) p = panner(bus); g = gain(0, p ?? bus); f = lowpass(2000, g); } else old.src.stop();
    src.buffer = buffer; src.loop = true; if (real) { src.loopStart = LAP; src.loopEnd = LAP + long; } src.connect(f); src.start(ctx.currentTime, real ? LAP + Math.random() * long : 0); loops[name] = { src, f, g, p };
  }
  const stop = (name) => { const l = loops[name]; if (!l) return; l.src.stop(); l.src.disconnect(); l.g.disconnect(); delete loops[name]; };
  /** Skocznia, na ktorej gramy: echo od razu, a jej wlasne pliki w tle. Poprzednie schodza z pamieci. */
  function settle(next) {
    hill = next; place = placeOf(hill); calls = createCalls(place, rng); stands.clear(); echo.buffer = valley(place.echo); wet.forEach((g, i) => { g.gain.value = place.echo.wet * [1, 0.55, 0.8][i]; });
    const [beds, calls_] = filesOf(place), single = czeka(next) ? [...calls_, ...SEROWE] : calls_, own = new Set(SHOTS);
    for (const name of Object.keys(BEDS)) if (!beds.includes(name)) stop(name);
    for (const name of Object.keys(shots)) if (!own.has(name) && !single.includes(name)) delete shots[name];
    const here = (then) => (sound) => { if (hill === next) then(sound); };
    return Promise.allSettled([...beds.filter((n) => !loops[n]).map((n) => decode(n).then(here((b) => start(n, b, true, BEDS[n], hillside)))), ...single.filter((n) => !shots[n]).map((n) => decode(n).then(here((b) => { shots[n] = b; })))]);
  }
  return {
    get ready() { return ready; }, get context() { return ctx; },
    unlock() {
      if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
      ctx = open(); if (!ctx) return;
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.35;
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 6; limit.ratio.value = 14; limit.attack.value = 0.002; limit.release.value = 0.16; out = gain(0.82, ctx.destination); limit.connect(out);
      master = gain(muted ? 0 : LOUD, limit); scene = gain(0, master); // scene: wszystko, co slychac na skoczni; w menu cisza
      echo = ctx.createConvolver(); echo.normalize = false; echo.connect(scene); wet = [gain(0.3, echo), gain(0.2, echo), gain(0.2, echo)];
      side = panner(scene); me = gain(1, side); side.connect(wet[0]);
      air = lowpass(6000, scene); fans = gain(1, air); air.connect(wet[1]); hillside = gain(1, scene); hillside.connect(wet[2]);
      chatter = hum(1500, 2.2); howl = hum(130, 1.6);
      for (const name of ['tor', 'powietrze', 'szur']) start(name, noise, false);
      ready = Promise.allSettled([...Object.keys(LOOPS).map(async (n) => start(n, await decode(FILE[n] ?? n), true)), ...SHOTS.map(async (n) => { shots[n] = await decode(n); })]);
      document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend?.(); else ctx.resume?.(); });
    },
    /** Wszystko, co slychac, jako strumien do filmu z powtorki. */
    stream() { if (!ctx || !out) return null; tapped ??= ctx.createMediaStreamDestination?.(); if (!tapped) return null; out.connect(tapped); return tapped.stream; },
    toggle() { muted = !muted; if (ctx) master.gain.value = muted ? 0 : LOUD; return muted; },
    /** Wczytuje pliki tej skoczni zawczasu (narzedzie do odsluchu). */
    prepare: (next) => (ctx && next !== hill ? settle(next) : Promise.resolve()),
    /** rate: tempo gry (0 w pauzie, 0,3 w zwolnionej powtorce), view: kamera, ear: mikrofon w kamerze (ucho.js), crowd: ilu kibicow stoi przy skoczni (0-1), goal: ile m daje prowadzenie albo rekord, stake: jak wazny jest skok (0-1), light: { on, left } swiatlo startowe */
    update(dt, f, { mode, excitement, rate, view, hill: at, crowd: many = 1, ear = OPEN, goal = null, stake = 0.4, light: lamp = null }) {
      if (!ctx) return;
      const menu = mode === 'menu' || mode === 'still', playing = !menu && mode !== 'table', flying = f.phase === 'flight', v = playing ? f.speed : 0;
      set(scene.gain, menu ? 0 : 1, menu ? 0.22 : 0.35); if (menu) { seen = mode; stands.clear(); light = null; chosen = at === wanted ? chosen + dt : 0; wanted = at; if (chosen > 0.8 && at !== hill && mode === 'menu') settle(at); if ((fresh -= dt) < 0) return; } else fresh = 1.5; // w menu przez chwile wszystko wybrzmiewa, a potem szykuje sie tylko wybrana skocznia
      if (!menu && at !== hill) settle(at);
      if (mode === 'replay' && seen !== 'replay') { burst(0, 0.42, 0.16, 380, 3200, 0.9, master); tone(74, 0.05, 0.34, 0.3, 'sine', 44); } // przejscie transmisji do powtorki
      seen = mode; beat += dt * rate; clock += dt * rate; tempo = 0.35 + 0.65 * clamp(rate, 0, 1); // w zwolnionej powtorce uderzenia tez sa nizsze
      const { mood, cues } = stands.step(dt, f, { on: playing, rate, hill: at, cheer: excitement, goal, stake, fans: place?.fans ?? {}, light: lamp?.on });
      for (const c of cues) shot(c.name, c.vol * (ALONE.has(c.name) ? 0.55 + 0.45 * many : many ** 1.2) * (many > 0), { rate: c.rate, pan: c.pan, cut: c.cut, bus: fans });
      const mix = mixOf(f, { mode, view, rate, hill: at, fans: many, cheer: excitement, near: ear.near, mood, place, t: clock });
      // szum toru konczy sie na progu w jednej chwili, reszta plynnie
      for (const [name, [vol, pace, cut]] of Object.entries(mix)) { const l = loops[name]; if (!l) continue; set(l.g.gain, vol, SHARP.has(name) ? (flying ? QUICK : 0.03) : name === 'ryk' ? 0.05 : FANS.has(name) ? 0.12 : 0.07); set(l.src.playbackRate, pace * (FANS.has(name) || name === 'las' ? 1 : ear.doppler), 0.06); set(l.f.frequency, cut, 0.07); }
      // im dalej od trybun, tym ciszej i glucho: na belce slychac daleki stadion, na zeskoku stoi sie wsrod ludzi
      const by = ear.stands; set(fans.gain, 0.42 + 0.78 * by, 0.2); set(air.frequency, 1100 + 11000 * by ** 1.1, 0.2); set(side.pan, ear.pan, 0.05);
      if (place) {
        for (const [name, [vol, pace, cut, pan]] of Object.entries(bedsOf(place, f, { up: ear.up, t: clock }))) { const l = loops[name]; if (!l) continue; set(l.g.gain, vol, 0.3); set(l.src.playbackRate, pace, 0.3); set(l.f.frequency, cut, 0.3); set(l.p?.pan, pan, 0.3); }
        set(hillside.gain, rate > 0 ? (playing ? 1 : 0.6) * (flying || f.phase === 'inrun' ? 0.75 : 1) : 0.35, 0.3);
        if (rate > 0.8) for (const c of calls.step(dt)) shot(c.name, c.vol, { rate: c.rate, pan: c.pan, bus: hillside });
      }
      // na belce: oddech, a na gigantach takze serce i oddech w locie
      if (playing && rate > 0 && f.phase === 'gate') {
        const close = ear.near ?? 0.8; if ((breath -= dt) <= 0) { breath = 3.4 + rng(); shot('oddech', 0.16 * close * (place?.giant ? 1.5 : 1), { rate: 0.95 + 0.1 * rng() }); }
        if (place?.giant && (pulse -= dt) <= 0) { pulse = 0.86; shot('beben', 0.11, { rate: 0.5 }); shot('beben', 0.07, { rate: 0.46, at: 0.24 }); }
      } else if (playing && rate > 0 && place?.giant && flying && !f.fall) { if ((breath -= dt * rate) <= 0) { breath = 2.7 + 0.5 * rng(); shot('oddech', 0.13 * (ear.near ?? 0.8), { rate: 1.12 + 0.12 * rng() }); } } // dlugi lot: slychac wlasny oddech
      else breath = 0.6;
      // tor jest z kawalkow: narty stukaja o laczenia, coraz szybciej
      if (f.phase === 'inrun' && playing && rate > 0 && place) { const now = Math.floor(f.u / place.run.joint); rest -= dt * rate; if (now !== joint && rest <= 0) { rest = 1 / JOINTS; shot('stuk', place.run.knock * 0.34 * clamp(v / 22, 0.15, 1.1) * (ear.near ?? 0.8), { rate: (0.8 + 0.3 * clamp(v / 27, 0, 1.3)) * (0.94 + 0.12 * rng()) }); } joint = now; }
      // swiatlo startowe: krotki sygnal na zielone i odliczanie ostatnich sekund
      const on = playing && mode === 'play' && f.phase === 'gate' ? lamp?.on ?? null : null; if (on !== light) { if (light && on === 'green') { tone(880, 0, 0.1, 0.07); tone(1320, 0.11, 0.16, 0.07); } light = on; }
      if (on && lamp.left !== left) { left = lamp.left; if (left > 0 && left <= 5) tone(1040, 0, 0.05, 0.045); }
      // granice slychac, zanim skoczek ja przekroczy: z przodu narty klekocza coraz szybciej, z tylu powietrze dudni o wyprostowane cialo
      const near = flying && playing && !f.fall && !f.trick ? clamp((Math.abs(f.balance) - 0.5) / 0.45, 0, 1) : 0, front = f.balance < 0 ? near : 0, back = f.balance > 0 ? near : 0, rattle = Math.max(0, Math.sin(beat * (70 + 45 * front))) ** 3;
      set(chatter[0].gain, rate > 0 ? front ** 1.5 * 2.6 * rattle : 0, 0.006); set(chatter[1].frequency, 1300 + 500 * front, 0.05);
      set(howl[0].gain, rate > 0 ? back ** 1.5 * 2 * (0.75 + 0.25 * Math.sin(beat * 17)) : 0, 0.05); set(howl[1].frequency, 105 + v * 2, 0.1);
      // kazde uderzenie ciala o snieg slychac osobno
      quietFor -= dt; const hit = playing && rate > 0 ? f.fall?.hit ?? 0 : 0;
      if (hit > 1.6 && hit > felt + 0.3 && quietFor <= 0) { const k = clamp(hit / 11, 0.12, 1); quietFor = 0.09; shot(k > 0.6 ? 'cialo3' : k > 0.3 ? 'cialo2' : 'cialo1', 0.25 + 0.75 * k, { rate: (1.12 - 0.2 * k) * (0.95 + 0.1 * Math.random()) }); if (k > 0.45) shot('cialo3', 0.9 * k, { rate: 0.52 + 0.06 * Math.random(), at: 0.012 }); } // mocne uderzenie ma pod soba niski, gluchy lomot
      felt = hit;
      const [state, cracks] = breaksOf(broke, f); broke = state; if (playing && rate > 0) for (const [name, vol, pitch] of cracks) shot(name, vol, { rate: pitch * (0.97 + 0.06 * Math.random()) });
      const [served, wet_] = cheeseOf(cheese, SPOTKANIE, SPOTKANIE.wytryski, f.t); cheese = served; if (playing && rate > 0) for (const [name, vol, pitch] of wet_) shot(name, vol, { rate: pitch * (0.97 + 0.06 * Math.random()) });
    },
    event(ev) {
      if (ev.type === 'release') { fell = false; how = null; if (!ev.quiet) { shot('start', 0.6, { rate: 0.96 + 0.08 * Math.random() }); burst(0.04, 0.4, 0.05, 700, 1600); } }
      if (ev.type === 'load') burst(0, 0.14, 0.05, 1500, 700);
      if (ev.type === 'takeoff') { shot('wybicie', 0.75 + 0.35 * clamp(ev.quality ?? 0.5, 0, 1), { rate: 0.97 + 0.06 * Math.random() }); if (ev.quality > 0.85) tone(1320, 0.02, 0.3, 0.04); }
      if (ev.type === 'boost') { burst(0, 0.75, 0.5, 260, 1900, 1.2); tone(70, 0, 0.3, 0.6, 'sine', 120); }
      if (ev.type === 'trick') burst(0, 0.5, 0.26, 500, 1500, 1.6);
      if (ev.type === 'joined') burst(0, 0.4, 0.2, 700, 2100, 1.6);
      if (ev.type === 'tricked') { const up = 2 ** ((2 * Math.min(4, ev.combo - 1)) / 12); [784, 1047, ...(ev.combo > 1 ? [1319] : [])].forEach((n, i) => tone(n * up, i * 0.07, 0.26, 0.1, 'triangle')); } // kazda polaczona figura brzmi wyzej
      if (ev.type === 'fall') fell = true;
      if (ev.type === 'touchdown' && !fell) { const k = clamp((ev.impact ?? 3) / 7, 0.35, 1); how = ev.landing ?? how; shot(landingOf(ev.impact ?? 3, how), 0.85 + 0.55 * k, { rate: 1.06 - 0.12 * k + 0.04 * Math.random() }); }
      // wynik na tablicy: prowadzenie albo rekord podrywa trybuny drugi raz
      if (ev.type === 'verdict' && place) stands.verdict({ first: ev.first, mine: ev.mine, final: !ev.mine || !!ev.slow, at: ev.slow ? SHOWN : 0.5 }, place.fans);
    },
    /** Reakcja kogos z pokoju: slychac ja nad trybunami. */
    cheer(kind) { const pan = rng() * 1.2 - 0.6; if (kind === 'trabka') { const rate = 0.95 + rng() * 0.12; for (const [at, cut] of [[0, 0.22], [0.27, 0.22], [0.54, 0.5]]) shot('trabka', 0.5, { rate, pan, cut, at, bus: master }); } else shot(kind === 'brawa' ? 'brawa' : 'uuu', kind === 'brawa' ? 0.7 : 0.8, { rate: 0.97 + rng() * 0.08, pan, bus: master }); },
    play(name) { if (name === 'next') { [659, 988].forEach((n, i) => tone(n, i * 0.16, 0.55, 0.16, 'triangle')); return; } if (name === 'chime') { [523, 659, 784].forEach((n, i) => tone(n, i * 0.1, 0.5, 0.12, 'triangle')); if (place) stands.verdict({ first: true, mine: true, at: 0.3 }, place.fans); } },
  };
}
