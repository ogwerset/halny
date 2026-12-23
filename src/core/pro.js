// Trudne sterowanie: druga os, na boki. side: -1 lewo .. 1 prawo.
import { DT, PRO_TUNING as P, TUNING } from './tuning.js';
import { clamp } from './hill.js';

/** Boczny wiatr: wolna, nierowna fala, ta sama przy kazdym obejrzeniu skoku. Sila rosnie z wiatrem na skoczni. */
function crosswind(s) {
  const strong = 0.45 + Math.min(1, Math.abs(s.windNow - s.wind.mean) * 0.35 + Math.abs(s.wind.mean) * 0.15), t = s.clock, p = (s.wind.mean * 7.3) % 6;
  return strong * (Math.sin(t * 1.15 + p) + 0.7 * Math.sin(t * 2.03 + p * 2.1) + 0.35 * Math.sin(t * 3.7 + 1.3)) / 1.6;
}

/** W locie: skoczek kladzie sie na bok tam, gdzie znosi go wiatr, a ster go kontruje. */
export function sideInAir(s, power, soft, prep) {
  const want = s.steer * P.sideRange * (1 - 0.4 * s.assist), drift = crosswind(s) * P.sideDrift * (soft ? soft.kick : 1) * (1 - 0.6 * s.assist);
  s.sideSpin += (power * P.sidePull * (want - s.side) + drift - P.sideDamping * s.sideSpin) * DT * (1 - 0.3 * prep);
  s.side = clamp(s.side + s.sideSpin * DT, -1.2, 1.2);
}

/** Na sniegu: krzywo postawione narty uciekaja spod nog. Zwraca true, gdy skoczek lezy. */
export function sideOnSnow(s, pace, shake) {
  const b = s.side, pull = TUNING.outrunPull * b * ((b / TUNING.basin) ** 2 - 1), rough = shake * P.sideShake * Math.sin(s.x * 0.61 + 0.7);
  s.sideSpin += (pace * (Math.min(9, Math.max(-9, pull)) + rough) + 7 * s.steer - 2.2 * s.sideSpin - s.assist * (16 * b + 4 * s.sideSpin)) * DT;
  s.side += s.sideSpin * DT;
  s.sway = Math.max(s.sway, Math.abs(s.side));
  return Math.abs(s.side) >= 1;
}
