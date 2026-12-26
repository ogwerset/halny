// Co robia ludzie. Czyste liczenie bez WebAudio: z migawki skoku i stawki robi nastroj (glosnosc petli tlumu) i pojedyncze glosy: okrzyki, trabki, bebny, gwizdy.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Rytm trabki: [kiedy, jak dlugo] w s. */
const TUNES = [[[0, 1.1]], [[0, 0.5], [0.62, 1]], [[0, 0.22], [0.3, 0.22], [0.6, 0.8]], [[0, 0.3], [0.42, 0.3], [0.84, 0.16], [1.05, 0.16], [1.26, 0.5]], [[0, 1.6]]];
const PITCH = [-3, -1, 0, 0, 2, 4, 7, 12]; // poltony: kazdy ma inna trabke
/** Doping, ktory zna kazdy stadion: raz, raz, raz-dwa-trzy, raz-dwa-trzy-cztery i okrzyk. W cwiercnutach. */
const BEAT = [0, 1, 2, 2.5, 3, 4, 4.5, 5, 5.5], SHOUT = 6.5, BAR = 8;
const HUSH = 3.4; // s ciszy po upadku

export function createStands(rng = Math.random) {
  const span = (a, b) => a + (b - a) * rng(), pick = (list) => list[Math.floor(rng() * list.length)];
  let queue = [], beat = 0, was = null, from = null, swell = 0, roar = 0, hum = 1, since = 0, joy = 0, gasp = 0, over = false, passed = false, out = [];
  const say = (name, vol, at = 0, more = {}) => queue.push({ name, vol, at, rate: span(0.96, 1.05), pan: 0, ...more });
  function horn(at, vol) { const rate = 2 ** (pick(PITCH) / 12) * span(0.98, 1.02), pan = span(-0.9, 0.9); for (const [t, long] of pick(TUNES)) say('trabka', vol * span(0.8, 1), at + t, { rate, pan, cut: long }); }
  /** Beben i klaskanie w rytmie, na koncu wspolny okrzyk. */
  function chant(at, vol, fans, bars = 1) {
    const q = span(0.36, 0.42), drum = fans.drum, claps = fans.claps;
    for (let b = 0; b < bars; b++) { for (const n of BEAT) { if (drum) say('beben', vol * drum, at + (b * BAR + n) * q, { rate: 0.78, pan: -0.35 }); if (claps) say('klask', vol * claps, at + (b * BAR + n) * q + 0.02); } say('hej', vol * 0.8, at + (b * BAR + SHOUT) * q, { rate: fans.pitch }); }
  }
  /** Trabki, dzwonki i gwizdy pojedynczych osob. heat: jak bardzo sie ciesza. */
  function party(heat, fans) {
    for (let i = Math.round(7 * heat * fans.horns * span(0.7, 1.2)); i > 0; i--) horn(span(0.25, 1 + 3.2 * heat), 0.42 + 0.3 * heat);
    for (let i = Math.round(6 * heat * fans.whistles); i > 0; i--) say('gwizd', span(0.06, 0.16), span(0.2, 4), { rate: span(0.8, 1.2), pan: span(-1, 1) });
    for (let i = Math.round(5 * heat * fans.bells); i > 0; i--) say('dzwonek', span(0.1, 0.2), span(0.1, 3.5), { rate: span(0.75, 1.5), pan: span(-1, 1) });
  }
  return {
    clear() { queue = []; was = null; swell = roar = joy = since = 0; hum = 1; },
    /** Ogloszenie wyniku. first: prowadzenie albo rekord, mine: skok gracza, final: w konkursie, a nie na treningu, at: za ile s widac to na tablicy. */
    verdict({ first, mine, final = true, at = 0 }, fans) {
      if (!first) return; const k = mine ? (final ? 1 : 0.6) : 0.55;
      say('wiwat', 0.85 * k, at, { rate: 1.03 }); joy = Math.max(joy, 0.7 * k); party(k, fans); chant(at + 2.4, 0.42 * k, fans, mine && final ? 2 : 1); if (mine && final && fans.fire) say('fajerwerk', 0.5, at + 0.6);
    },
    /** s: { on, rate, hill, cheer: jak dobry byl skok (0-1), goal: ile m daje prowadzenie albo rekord, stake: jak wazny jest skok (0-1), fans: opis z miejsca, light: swiatlo startowe } -> { mood, cues } */
    step(dt, f, { on, rate = 1, hill, cheer = 0, goal = null, stake = 0.4, fans, light = null }) {
      out = []; const live = on && rate > 0.8, air = f.phase === 'flight', down = f.phase === 'outrun' || f.phase === 'crash', t = dt * rate;
      if (!on) { swell = roar = 0; was = null; }
      else if (rate > 0) {
        if (f.phase !== was) {
          if (f.phase === 'gate' || (f.phase === 'inrun' && was !== 'gate') || (air && was !== 'inrun')) { queue = []; over = passed = false; joy = roar = gasp = 0; hum = 1; from = null; } // nowy skok, takze ten pokazany od polowy
          if (f.phase === 'inrun') from = Math.max(f.u, 1);
          // wszyscy naraz krzycza, gdy narty odrywaja sie od progu
          if (air && was === 'inrun' && live) say('hej', 0.34 + 0.3 * stake + 0.2 * clamp(f.takeoff ?? 0.5), 0.05, { rate: fans.pitch * span(0.97, 1.03) });
          if (down && was === 'flight') {
            since = 0; joy = f.fall ? 0 : clamp(cheer + (goal && f.distance >= goal ? 0.35 : 0)); over = !!f.fall;
            if (live) { const [name, vol] = reaction(joy, over); say(name, vol, 0.16, { rate: fans.pitch * span(0.97, 1.03) }); if (over) say('brawa', 0.4, HUSH + 0.8); else if (joy > 0.35) { party(joy, fans); if (joy > 0.6) chant(1.9, 0.36 * joy, fans); } }
          }
          was = f.phase;
        }
        if (down && f.fall && !over) { over = true; since = 0; joy = 0; queue = []; if (live) { say('uuu', 0.8, 0.05, { rate: 0.92 }); say('brawa', 0.4, HUSH + 0.8); } } // przewrocil sie dopiero na odjezdzie
        since += t; gasp -= t;
        const lead = goal ? hill.xAt?.(goal) ?? goal : null, far = air ? ease(0.2, 1.02, f.x / hill.K) : 0;
        // zielona linia minieta w powietrzu: trybuny wiedza to przed ladowaniem
        if (air && !f.fall && lead && f.x > lead && !passed) { passed = true; if (live) { say('hej', 0.75, 0, { rate: fans.pitch * 1.06 }); horn(0.1, 0.6 * fans.horns); horn(0.35, 0.5 * fans.horns); } }
        if (air && live && gasp <= 0 && !f.trick && (Math.abs(f.balance ?? 0) > 0.86 || f.fall)) { gasp = f.fall ? 100 : 2.5; say('uuu', f.fall ? 0.8 : 0.4 + 0.2 * stake, 0.12, { rate: fans.pitch * span(0.95, 1.06) }); }
        const run = f.phase === 'inrun' && from ? clamp(1 - f.u / from) : 0, green = f.phase === 'gate' && light === 'green';
        const wish = f.fall ? 0 : f.phase === 'inrun' ? 0.16 + (0.5 + 0.34 * stake) * run ** 2.2 : air ? 0.3 + 0.12 * stake + 0.58 * far ** 1.4 + (passed ? 0.15 : 0) : green ? 0.05 + 0.1 * stake : 0;
        swell += (wish - swell) * Math.min(1, t * (wish > swell ? 7 : air ? 4 : 9));
        const hold = 0.6 + 1.8 * joy, loud = down && !f.fall ? (joy > 0.24 ? joy ** 0.8 * (0.55 + 0.5 * stake) : 0) * (since < hold ? 1 : Math.exp(-(since - hold) / (0.9 + 2 * joy))) * (1 + 0.28 * Math.sin(since * 2.3) * Math.min(1, since / 2)) : air && passed ? 0.42 : 0;
        roar += (loud - roar) * Math.min(1, t * (loud > roar ? 6 : 2.5));
        const quiet = f.fall ? (since < HUSH ? 0.2 : 0.7) : 1; hum += (quiet - hum) * Math.min(1, t * (quiet < hum ? 9 : 0.8));
        // pojedyncze osoby odzywaja sie same z siebie, tym czesciej, im goretsza chwila
        const heat = f.fall ? 0 : f.phase === 'gate' ? 0.1 + 0.12 * stake + (green ? 0.1 : 0) : f.phase === 'inrun' ? 0.3 + 0.5 * run : air ? 0.45 + 0.4 * far : 0.12 + 0.8 * joy * Math.exp(-since / 4);
        // rytm na caly skok: na belce powoli, przy progu coraz szybciej, w locie gesto az do ladowania
        if (fans.pulse && !f.fall && (f.phase === 'gate' ? green : f.phase === 'inrun' || air) && (beat -= t) <= 0) { const [name, vol] = fans.pulse; beat = f.phase === 'gate' ? 0.72 : air ? 0.3 - 0.09 * far : 0.6 - 0.3 * run; if (live) say(name, vol * (0.35 + 0.65 * swell) * span(0.85, 1.05), 0, { rate: (name === 'beben' ? 0.8 : 1) * span(0.98, 1.03), pan: name === 'beben' ? -0.3 : span(-0.2, 0.2) }); }
        if (live) {
          if (rng() < 1.5 * heat * fans.horns * t) horn(0, 0.2 + 0.34 * heat);
          if (rng() < 1.1 * heat * fans.whistles * t) say('gwizd', span(0.04, 0.12), 0, { rate: span(0.8, 1.2), pan: span(-1, 1) });
          if (rng() < 1.3 * heat * fans.bells * t) say('dzwonek', span(0.06, 0.16), 0, { rate: span(0.75, 1.5), pan: span(-1, 1) });
          if (f.phase === 'gate' && queue.length === 0 && rng() < 0.1 * (0.5 + stake) * Math.max(fans.drum, fans.claps) * t) chant(0.1, 0.2, fans);
        }
      }
      if (!on || rate > 0) queue = queue.filter((c) => { if ((c.at -= on ? t : dt) > 0) return true; out.push(c); return false; });
      return { mood: { swell, roar, hum, joy: joy * (down ? Math.exp(-since / 6) : 0) }, cues: out };
    },
  };
}
/** Reakcja trybun na skok: nazwa dzwieku i glosnosc. */
export function reaction(cheer, fell) { return fell ? ['jek', 0.9] : cheer > 0.5 ? ['wiwat', 0.45 + 0.55 * cheer] : cheer > 0.24 ? ['brawa', 0.35 + 0.6 * cheer] : ['jek', 0.55]; }
