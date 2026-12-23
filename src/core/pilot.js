// Komputerowy skoczek: steruje ta sama fizyka co gracz, bez zadnych ulatwien.
import { TUNING, createJump, release, push, prepareLanding, step, timeToGround } from './physics.js';
import { calm } from './wind.js';
import { clamp } from './hill.js';

export function pilotJump(hill, wind, { gate, skill = 1, rng = null, startTime = 0 }) {
  const s = createJump(hill, wind, { gate, startTime });
  const g = () => (rng ? rng.gauss() : 0);
  const slack = 1 - skill;
  const tau = TUNING.pushIdeal + g() * (0.02 + slack * 0.17);
  const aim = TUNING.bestAttack + g() * slack * 0.2 + slack * 0.09;
  const landAt = clamp(0.52 + g() * slack * 0.22, 0.2, 0.9);
  release(s);
  for (let i = 0; i < 24000 && !['outrun', 'crash'].includes(s.phase); i++) {
    if (s.phase === 'inrun' && s.u / Math.max(s.v, 1) <= tau) push(s);
    let lean = 0;
    if (s.phase === 'flight') {
      lean = clamp(-5 * (s.attack - aim) - 2 * s.spin, -1, 1);
      if (timeToGround(s) < landAt) prepareLanding(s, s.distance > hill.HS * 1.02 ? 'parallel' : 'telemark');
    }
    step(s, lean);
  }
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
