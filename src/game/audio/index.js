// Caly dzwiek jest syntezowany w WebAudio, bez plikow. Szumy ciagle ida z migawki skoku, uderzenia ze zdarzen.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createAudio() {
  let ctx = null, master, noise, wind, flutter, chatter, howl, glide, rumble, crowd, roar, muted = false, fell = false, quietFor = 0, felt = 0, beat = 0;
  /** Zapetlony szum przez filtr. -> [glosnosc, filtr] */
  function loop(type, freq, q) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise; src.loop = true; src.loopStart = Math.random(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    src.connect(f).connect(g).connect(master); src.start();
    return [g, f];
  }
  const fade = (g, t, vol, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.004, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
  function tone(freq, at, dur, vol, type = 'sine', to = freq) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); fade(g, t, vol, dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur);
  }
  /** Krotki szum: klasniecie nart, snieg pod cialem, swist. from, to: gdzie lezy pasmo na poczatku i na koncu (Hz). */
  function burst(at, dur, vol, from, to = from, q = 0.8, type = 'bandpass') {
    if (!ctx) return;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
    src.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); fade(g, t, vol * 3, dur); // filtr zabiera wiekszosc energii szumu
    src.connect(f).connect(g).connect(master); src.start(t, Math.random()); src.stop(t + dur);
  }
  const set = (param, v, t, speed) => param.setTargetAtTime(v, t, speed);
  return {
    unlock() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.7;
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 8; master.connect(limit).connect(ctx.destination);
      wind = loop('bandpass', 400, 0.7); flutter = loop('bandpass', 210, 1.1); chatter = loop('bandpass', 1500, 2.2); howl = loop('bandpass', 130, 1.6); glide = loop('highpass', 2600, 0.4); rumble = loop('lowpass', 150, 0.7);
      crowd = loop('bandpass', 620, 0.9); roar = loop('bandpass', 1250, 1.4);
    },
    toggle() { muted = !muted; if (ctx) master.gain.value = muted ? 0 : 0.7; return muted; },
    /** rate: tempo gry (0 w pauzie, 0,3 w zwolnionej powtorce) */
    update(dt, f, { mode, excitement, rate }) {
      if (!ctx) return;
      const t = ctx.currentTime, playing = mode !== 'menu' && mode !== 'table', v = playing ? f.speed * rate : 0, flying = f.phase === 'flight';
      const sliding = playing && !f.fall && (f.phase === 'inrun' || (f.phase === 'outrun' && v > 1));
      beat += dt * rate;
      set(wind[0].gain, Math.min(0.5, (v / 34) ** 2 * 0.55 + 0.02) * (flying ? 1.15 : 0.8), t, 0.08); set(wind[1].frequency, 260 + v * 26 + (flying ? Math.abs(f.windUp) * 20 - (f.fall ? 0 : f.balance * 170) : 0), t, 0.1); // im mocniej skoczek lezy na nartach, tym wyzej i cieniej swiszcze
      // granice slychac, zanim skoczek ja przekroczy: z przodu narty klekocza coraz szybciej, z tylu powietrze dudni o wyprostowane cialo
      const near = flying && playing && !f.fall && !f.trick ? clamp((Math.abs(f.balance) - 0.5) / 0.45, 0, 1) : 0, front = f.balance < 0 ? near : 0, back = f.balance > 0 ? near : 0, rattle = Math.max(0, Math.sin(beat * (70 + 45 * front))) ** 3;
      set(chatter[0].gain, rate > 0 ? front ** 1.5 * 1.2 * rattle : 0, t, 0.006); set(chatter[1].frequency, 1300 + 500 * front, t, 0.05);
      set(howl[0].gain, back ** 1.5 * 0.9 * (0.75 + 0.25 * Math.sin(beat * 17)), t, 0.05); set(howl[1].frequency, 105 + v * 2, t, 0.1);
      // kombinezon lopocze w locie, nierowno
      set(flutter[0].gain, flying && playing ? Math.min(0.22, (v / 30) ** 2 * 0.17) * (0.65 + 0.35 * Math.sin(beat * 23) * Math.sin(beat * 7.3)) : 0, t, 0.02);
      const skid = sliding && f.phase === 'outrun' ? Math.sin(f.swerve) * Math.min(1, v / 7) : 0; // krawedzie w poprzek szoruja snieg
      set(glide[0].gain, sliding ? Math.min(0.09, v * 0.004) + 0.3 * skid * (0.8 + 0.2 * Math.sin(beat * 47)) : 0, t, 0.03); set(glide[1].frequency, 2600 - 1500 * skid, t, 0.05);
      set(rumble[0].gain, sliding ? Math.min(0.4, v * 0.014) * (0.8 + 0.2 * Math.sin(beat * 31)) : 0, t, 0.03); set(rumble[1].frequency, 110 + v * 4, t, 0.1);
      set(crowd[0].gain, (playing || mode === 'table' ? 0.035 : 0.02) + excitement * 0.22, t, 0.35);
      set(roar[0].gain, Math.max(0, excitement - 0.25) * 0.26 * (0.85 + 0.15 * Math.sin(beat * 5.1)), t, 0.25);
      // kazde uderzenie ciala o snieg slychac osobno
      quietFor -= dt;
      const hit = playing && rate > 0 ? f.fall?.hit ?? 0 : 0;
      if (hit > 1.6 && hit > felt + 0.3 && quietFor <= 0) {
        const k = clamp(hit / 11, 0.12, 1); quietFor = 0.09;
        tone(95, 0, 0.16 + 0.1 * k, 1.5 * k, 'sine', 38); burst(0, 0.1 + 0.16 * k, 0.5 * k, 900, 260); burst(0.02, 0.3, 0.14 * k, 3200, 1500);
      }
      felt = hit;
    },
    event(ev) {
      if (ev.type === 'release') { fell = false; if (!ev.quiet) { tone(660, 0, 0.12, 0.2); tone(990, 0.13, 0.25, 0.2); burst(0.05, 0.35, 0.16, 500, 1400); } }
      if (ev.type === 'load') burst(0, 0.14, 0.07, 1500, 700);
      if (ev.type === 'takeoff') { tone(130, 0, 0.14, 0.7, 'triangle', 55); burst(0, 0.09, 0.32, 1700, 700); burst(0.03, 0.4, 0.2, 420, 1100); if (ev.quality > 0.85) tone(1320, 0.02, 0.3, 0.07); }
      if (ev.type === 'boost') { burst(0, 0.75, 0.5, 260, 1900, 1.2); tone(70, 0, 0.3, 0.6, 'sine', 120); }
      if (ev.type === 'trick') burst(0, 0.5, 0.26, 500, 1500, 1.6);
      if (ev.type === 'tricked') { [784, 1047].forEach((n, i) => tone(n, i * 0.07, 0.26, 0.1, 'triangle')); }
      if (ev.type === 'fall') fell = true;
      if (ev.type === 'touchdown' && !fell) {
        // najpierw tyly nart, zaraz potem cala dlugosc, na koncu ciezar ciala
        const k = clamp((ev.impact ?? 3) / 7, 0.35, 1);
        burst(0, 0.05, 0.4 * k, 2100, 1200); burst(0.035, 0.08, 0.6 * k, 1300, 500); tone(100, 0.03, 0.22, 1.5 * k, 'sine', 40); burst(0.05, 0.5, 0.2 * k, 3000, 1200);
      }
    },
    play(name) {
      if (name === 'chime') [523, 659, 784].forEach((n, i) => tone(n, i * 0.1, 0.5, 0.12, 'triangle'));
    },
  };
}
