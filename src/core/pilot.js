// Komputerowy skoczek: steruje ta sama fizyka co gracz, bez zadnych ulatwien.
import { TUNING, createJump, release, push, prepareLanding, step, timeToGround } from './physics.js';
import { calm } from './wind.js';
import { clamp } from './hill.js';

const LIMIT = 48000; // krokow, czyli 200 s

export function pilotJump(hill, wind, { gate, skill = 1, rng = null, startTime = 0 }) {
  const s = createJump(hill, wind, { gate, startTime });
  const g = () => (rng ? rng.gauss() : 0);
  const slack = 1 - skill;
  const tau = TUNING.pushIdeal + g() * (0.012 + slack * 0.08);
  // stale odchylenie od najlepszej pozycji; na dlugich skoczniach ten sam blad kosztuje wiecej, wiec go skracamy
  const aim = (g() * slack * 0.25 + slack * 0.3) * Math.sqrt(Math.min(1, 125 / hill.K));
  const landAt = clamp(0.56 + g() * (0.05 + slack * 0.3), 0.15, 0.95);
  release(s);
  for (let i = 0; i < LIMIT && !s.safe && !s.fall && !s.done; i++) {
    if (s.phase === 'inrun' && s.u / Math.max(s.v, 1) <= tau) push(s);
    let lean = 0;
    if (s.phase === 'flight') {
      lean = clamp(-2.6 * (s.balance - aim) - 1.1 * s.spin, -1, 1);
      if (timeToGround(s) < landAt) prepareLanding(s, s.distance > hill.HS * 1.02 ? 'parallel' : 'telemark');
    } else if (s.phase === 'outrun') lean = clamp((-2.6 * s.balance - 1.1 * s.spin) * (1 - 0.8 * slack), -1, 1);
    step(s, lean);
  }
  // po upadku w powietrzu trzeba jeszcze spasc, zeby byla odleglosc
  for (let i = 0; i < LIMIT && s.phase === 'flight'; i++) step(s, 0);
  return s;
}

/** Jury: najwyzsza belka, z ktorej wzorcowy skok nie przekracza ok. 97% HS. */
export function chooseGate(hill, windMean) {
  const steady = windMean ? { mean: windMean, at: () => windMean } : calm;
  let lo = 1, hi = hill.gates;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (pilotJump(hill, steady, { gate: mid }).distance <= hill.HS * 0.97) lo = mid; else hi = mid - 1;
  }
  return lo;
}
