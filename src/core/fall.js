// Przebieg upadku: przyczyna, kierunek, obrot, suniecie i hamowanie. Czysty stan, bez grafiki i bez losowania.
import { DT, G } from './tuning.js';

// dir: -1 przez dzioby (do przodu), 1 na plecy (do tylu); null = tam, gdzie skoczek juz lecial
const DIRECTION = { tumble: -1, stall: 1, unprepared: -1, impact: 1, balance: null, blown: 1, side: null, trick: null };

/** Zapisuje pierwsza przyczyne upadku. Zwraca true tylko wtedy, gdy upadek wlasnie sie zaczal. */
export function beginFall(s, cause) {
  if (s.fall) return false;
  s.fall = cause;
  s.fallDir = DIRECTION[cause] ?? (cause === 'trick' ? (s.trick.kind === 'back' ? 1 : -1) : s.balance < 0 ? -1 : 1);
  s.fallT = 0;
  s.fallSpin = s.spin;
  s.roll = 0;
  return true;
}

/** Koziolkowanie w powietrzu: obrot rozpedza sie w strone upadku. */
export function tumbleInAir(s) {
  s.fallT += DT;
  s.fallSpin += (s.fallDir * 4.2 - s.fallSpin) * 1.6 * DT;
  s.pitch += s.fallSpin * DT;
}

/** Cialo na sniegu: najpierw toczy sie i mocno hamuje, potem sunie. Zwraca wspolczynnik tarcia. */
export function tumbleOnSnow(s, flat) {
  s.fallT += DT;
  const rolling = Math.max(0, 1 - s.landedT / 1.6) * Math.min(1, s.v / 12);
  s.fallSpin += (s.fallDir * rolling * Math.min(7, s.v * 0.3) - s.fallSpin) * 5 * DT;
  s.roll += s.fallSpin * DT;
  if (rolling === 0) { const lying = Math.round(s.roll / (2 * Math.PI)) * 2 * Math.PI; s.roll += (lying - s.roll) * 4 * DT; }
  return 0.42 + 0.16 * rolling + (flat ? 0.2 : 0);
}

export const slideForce = (friction, angle) => friction * G * Math.cos(angle);
