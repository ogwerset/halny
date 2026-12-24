// Klawisz jest zero-jedynkowy, a ster ma byc plynny.
import { clamp } from '../core/hill.js';

export const KEYS = { up: 6, down: 8, tap: 0.7, fullAfter: 0.3, fullIn: 0.3 };

/** Puszczony klawisz wraca do zera. dir: -1, 0, 1 (wcisniety klawisz), held: ile s jest trzymany. */
export function keyLean(lean, dir, held, dt, k = KEYS) {
  const target = dir * (k.tap + (1 - k.tap) * clamp((held - k.fullAfter) / k.fullIn, 0, 1));
  const rate = dir === 0 || lean * dir < 0 ? k.down : k.up;
  return lean + clamp(target - lean, -rate * dt, rate * dt);
}
