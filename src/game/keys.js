// Klawisz jest zero-jedynkowy, a ster ma byc plynny: krotkie stukniecie to drobna korekta, przytrzymanie to pelne wychylenie.
import { clamp } from '../core/hill.js';

export const KEYS = { up: 8, down: 14, tap: 0.45, fullAfter: 0.5, fullIn: 0.4 };

/** Kolejne wychylenie steru. dir: -1, 0, 1 (wcisniety klawisz), held: ile s jest trzymany. */
export function keyLean(lean, dir, held, dt, k = KEYS) {
  const target = dir * (k.tap + (1 - k.tap) * clamp((held - k.fullAfter) / k.fullIn, 0, 1));
  const rate = dir === 0 || lean * dir < 0 ? k.down : k.up;
  return lean + clamp(target - lean, -rate * dt, rate * dt);
}
