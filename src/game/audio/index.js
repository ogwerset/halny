// Caly dzwiek jest syntezowany w WebAudio, bez plikow.
export function createAudio() {
  let ctx = null, master, wind, windF, glide, crowd, muted = false, fell = false;
  function loop(type, freq, q) {
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(master); src.start();
    return [g, f];
  }
  const tone = (freq, at, dur, vol, type = 'sine', to = freq) => {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur);
  };
  return {
    unlock() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ctx.destination);
      [wind, windF] = loop('bandpass', 400, 0.7); [glide] = loop('highpass', 2600, 0.4); [crowd] = loop('bandpass', 720, 0.9);
    },
    toggle() { muted = !muted; if (ctx) master.gain.value = muted ? 0 : 0.7; return muted; },
    /** rate: tempo gry (0 w pauzie, 0,3 w zwolnionej powtorce) */
    update(dt, f, { mode, excitement, rate }) {
      if (!ctx) return;
      const t = ctx.currentTime, playing = mode !== 'menu' && mode !== 'table', v = playing ? f.speed * rate : 0;
      const sliding = playing && (f.phase === 'inrun' || (f.phase === 'outrun' && v > 1));
      wind.gain.setTargetAtTime(Math.min(0.5, (v / 34) ** 2 * 0.55 + 0.02), t, 0.08);
      windF.frequency.setTargetAtTime(260 + v * 26, t, 0.1);
      glide.gain.setTargetAtTime(sliding ? Math.min(0.09, v * 0.004) : 0, t, 0.03);
      crowd.gain.setTargetAtTime(0.03 + excitement * 0.3, t, 0.35);
    },
    event(ev) {
      if (ev.type === 'release') { fell = false; if (!ev.quiet) { tone(660, 0, 0.12, 0.2); tone(990, 0.13, 0.25, 0.2); } }
      if (ev.type === 'takeoff') { tone(150, 0, 0.16, 0.5, 'triangle', 60); if (ev.quality > 0.85) tone(1320, 0.02, 0.3, 0.1); }
      if (ev.type === 'fall') fell = true;
      if (ev.type === 'touchdown') tone(fell ? 70 : 110, 0, 0.25, 0.8, 'triangle', 35);
    },
    play(name) {
      if (name === 'chime') [523, 659, 784].forEach((n, i) => tone(n, i * 0.1, 0.5, 0.12, 'triangle'));
    },
  };
}
