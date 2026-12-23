// Trudne sterowanie: druga os rownowagi, balans na rozbiegu i wybicie na trzymanie. Prosty skok nigdy tu nie zaglada.
import { clamp } from './hill.js';
import { smooth } from './aero.js';
import { DT, PRO_TUNING as P } from './tuning.js';

/** Podmuch z boku w m/s: ten sam wiatr odczytany w innej chwili, wiec tez zalezy tylko od ziarna. */
const across = (s) => s.wind.at(s.clock + 61.7, s.x) - s.wind.mean;
const kick = (s) => P.sideMax * Math.tanh((across(s) * P.sideKick) / P.sideMax);
/** Nierownosci toru zaleza od miejsca, nie od czasu. */
const bumps = (u, p) => (Math.sin(u * 0.17 + p) + 0.7 * Math.sin(u * 0.41 + p * 2.3)) / 1.4;

/** Sila nog po `t` sekundach trzymania, 0..1. */
export function legPower(t) {
  if (t < P.loadFull) return P.weak + (1 - P.weak) * smooth(t / P.loadFull);
  return 1 - (1 - P.limp) * smooth((t - P.loadTired) / (P.loadLimp - P.loadTired));
}

/** Rozbieg: skoczek stoi na dwoch waskich torach. Zwraca mnoznik oporu powietrza. */
export function ride(s) {
  const pace = clamp(s.v / 24, 0, 1.2), gust = s.windNow - s.wind.mean, curve = Math.max(0, s.load - 1);
  s.spin += (pace * (P.ridePull * s.balance + P.rideBumps * bumps(s.u, 1.3) + P.rideWind * gust) + P.rideCurve * curve + P.rideControl * s.lean - P.rideDamping * s.spin) * DT;
  s.sideSpin += (pace * (P.ridePull * s.side + P.rideBumps * bumps(s.u, 4.4) + P.rideWind * across(s)) + P.rideControl * s.steer - P.rideDamping * s.sideSpin) * DT;
  s.balance += s.spin * DT; s.side += s.sideSpin * DT;
  // krawedz toru zatrzymuje narte, ale nie wywraca
  for (const [at, v] of [['balance', 'spin'], ['side', 'sideSpin']]) if (Math.abs(s[at]) > 1) { s[at] = Math.sign(s[at]); s[v] *= -0.25; }
  const off = Math.min(1, Math.hypot(s.balance, s.side));
  s.scrape += off * DT;
  return P.rideClean + P.rideScrape * off * off;
}

/** Bok w locie: podmuch przechyla, zawodnik kontruje. */
export function sideInAir(s, power, tuning, prep) {
  s.sideShift += ((s.steer - s.sideShift) * DT) / P.bodyLag;
  s.sideSpin += (power * (P.sidePull * s.side + P.sideControl * s.sideShift) + kick(s) * (tuning?.kick ?? 1) - P.sideDamping * s.sideSpin - s.assist * (9 * s.side + 3 * s.sideSpin)) * DT * (1 - 0.4 * prep);
  s.side += s.sideSpin * DT;
}

/** Bok na odjezdzie: te same nierownosci co w przod i w tyl, tylko w innym rytmie. */
export function sideOnSnow(s, pace, shake) {
  const b = s.side, pull = 6 * b * ((b / 0.34) ** 2 - 1), rough = P.sideShake * shake * (Math.sin(s.x * 0.37 + 2) + 0.6 * Math.sin(s.x * 0.93));
  s.sideSpin += (pace * (Math.min(9, Math.max(-9, pull)) + rough) + 7 * s.steer - 2.2 * s.sideSpin - s.assist * (16 * b + 4 * s.sideSpin)) * DT;
  s.side += s.sideSpin * DT;
  s.sway = Math.max(s.sway, Math.abs(s.side));
  return Math.abs(s.side) >= 1;
}
