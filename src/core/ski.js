// Ugiecie nart w metrach wzgledem buta, plus w gore. Czyta stan skoku i nigdy w nim nie pisze.
// Kazdy koniec to tlumiona sprezyna: sily podajemy od razu jako ugiecie, ktore by utrzymaly.
import { DT, RAD } from './tuning.js';
import { clamp } from './hill.js';

const TAU = Math.PI * 2, FLOW = 26, FULL = 34 * RAD; // m/s i kat natarcia ze zwyklego lotu na duzej skoczni

export const SKI = {
  tip: { hz: 6.2, damping: 0.13, limit: 0.15 },  // Hz, ulamek tlumienia krytycznego, m
  tail: { hz: 9.5, damping: 0.13, limit: 0.1 },  // tyl krotszy i sztywniejszy
  below: 0.05,     // m, najwiecej w dol w locie; na sniegu narta nie wejdzie pod podloze
  press: 0.007,    // m na kazde 1 g nacisku ponad ciezar
  ice: 0.0035,     // m, drzenie w torach przy predkosci FLOW
  air: { tip: 0.052, tail: 0.02 }, // m, napor powietrza przy dobrym kacie i predkosci FLOW
  airMax: 1.5,     // najwyzsza wielokrotnosc tego naporu, takze na gigantach
  calm: 0.0022,    // m, drzenie w spokojnym locie
  shake: 0.021,    // m, dochodzi przy utracie rownowagi
  gust: 0.0016,    // m na kazdy m/s podmuchu ponad srednia
  slap: { tip: 0.115, tail: 0.1, half: 1.1, late: 0.045, length: 0.05 }, // m, m rownowaznego upadku, s, s
};

const PARTS = ['tip', 'tail'], SIDES = ['l', 'r'];
const GAIN = { tip: 1.5, tail: 1.15 }; // krotkie uderzenie nie zdazy wygiac narty do konca, wiec je wzmacniamy
const PHASE = { l: 0.7, r: 3.9 }; // narty nie drza rowno

export const createSki = () => ({ l: { tip: 0, tail: 0 }, r: { tip: 0, tail: 0 }, speed: { l: { tip: 0, tail: 0 }, r: { tip: 0, tail: 0 } } });

/** Szum -1..1 z samego czasu, wiec powtorka i ogladanie rywala daja to samo. */
const noise = (t, hz, p) => (Math.sin(TAU * hz * t + p) + 0.7 * Math.sin(TAU * hz * 1.37 * t + p * 2.3) + 0.5 * Math.sin(TAU * hz * 0.61 * t + p * 4.1)) / 2.2;
const pulse = (t, from, length) => (t < from || t > from + length ? 0 : Math.sin((Math.PI * (t - from)) / length));

/** Ugiecie, do ktorego ciagnie dany koniec w tej chwili. */
function pull(s, side, part) {
  const tip = part === 'tip', p = PHASE[side] + (tip ? 0 : 1.9), hz = SKI[part].hz;
  if (s.phase === 'flight') {
    const speed = Math.hypot(s.vx, s.vy), flow = (speed / FLOW) ** 2;
    const angle = clamp(s.attack / FULL, -0.8, 1.6);
    const air = SKI.airMax * Math.tanh((flow * angle) / SKI.airMax) * (0.55 + 0.45 * s.open);
    const lost = Math.min(1, Math.abs(s.balance)), off = Math.min(12, Math.abs(s.windNow - s.wind.mean) + Math.abs(s.windUp) * 0.3);
    const rough = (SKI.calm + SKI.shake * lost ** 2 + SKI.gust * off) * Math.min(1.6, speed / FLOW) * (tip ? 1 : 0.4);
    return SKI.air[part] * air + rough * noise(s.t, hz * 0.94, p);
  }
  const v = s.phase === 'inrun' ? s.v : Math.min(s.v, 45), pressed = SKI.press * (tip ? 1 : 0.6) * (s.load - 1);
  const ice = SKI.ice * (s.phase === 'crash' ? 3 : s.phase === 'outrun' ? 1.8 : 1) * Math.min(1.6, v / FLOW) * noise(s.t, hz * 1.21, p);
  if (s.phase === 'inrun') return pressed + ice;
  // ladowanie: najpierw uderzaja tyly, po chwili dzioby
  const { half, late, length } = SKI.slap, hit = SKI.slap[part] * (1 - Math.exp(-s.impact / half));
  const share = s.landing === 'telemark' ? (side === 'r') === tip ? 0.8 : 1.15 : 1; // narta z przodu bierze tyl, tylna dziob
  return pressed + ice + hit * share * (GAIN[part] * pulse(s.landedT, tip ? late : 0, length));
}

/** Wolane w petli 240 Hz zaraz po step(). */
export function stepSki(ski, jump, dt = DT) {
  if (jump.phase === 'gate') return;
  const floor = jump.phase === 'flight' ? -SKI.below : -0.004;
  for (const side of SIDES) for (const part of PARTS) {
    const { hz, damping, limit } = SKI[part], w = TAU * hz, at = ski[side], v = ski.speed[side];
    v[part] += (w * w * (pull(jump, side, part) - at[part]) - 2 * damping * w * v[part]) * dt;
    at[part] += v[part] * dt;
    if (at[part] > limit) { at[part] = limit; v[part] = Math.min(0, v[part]); }
    if (at[part] < floor) { at[part] = floor; v[part] = Math.max(0, v[part]); }
  }
}
