// Przebieg upadku: przyczyna, kierunek i hamowanie. Czysty stan, bez grafiki.
// dir: -1 przez dzioby (do przodu), 1 na plecy (do tylu)
const DIRECTION = { tumble: -1, stall: 1, unprepared: -1, impact: -1, balance: -1 };
const SLIDE_FRICTION = 0.42;

/** Zapisuje pierwsza przyczyne upadku. Zwraca true tylko wtedy, gdy upadek wlasnie sie zaczal. */
export function beginFall(s, cause) {
  if (s.fall) return false;
  s.fall = cause;
  s.fallDir = DIRECTION[cause];
  return true;
}

/** Wspolczynnik hamowania ciala sunacego po sniegu. */
export const slideFriction = () => SLIDE_FRICTION;
