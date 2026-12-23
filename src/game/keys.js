// Klawisz jest zero-jedynkowy, a ster ma byc plynny.
import { clamp } from '../core/hill.js';

export const KEYS = { up: 8, down: 14, tap: 0.45, fullAfter: 0.5, fullIn: 0.4 };
export const LEVER = { slow: 0.9, fast: 2, after: 0.15, over: 0.35, back: 3.2 }; // na sekunde: krotkie stukniecie, przytrzymanie; back: gdy gracz sie cofa

/** Przeciwwaga na sniegu i boki: puszczony klawisz wraca do zera. dir: -1, 0, 1 (wcisniety klawisz), held: ile s jest trzymany. */
export function keyLean(lean, dir, held, dt, k = KEYS) {
  const target = dir * (k.tap + (1 - k.tap) * clamp((held - k.fullAfter) / k.fullIn, 0, 1));
  const rate = dir === 0 || lean * dir < 0 ? k.down : k.up;
  return lean + clamp(target - lean, -rate * dt, rate * dt);
}

/** Pochylenie w locie: klawisz przesuwa je jak dzwignie, a puszczony zostawia tam, gdzie jest. */
export function keyLever(lever, dir, held, dt, k = LEVER) {
  if (!dir) return lever;
  const rate = lever * dir < 0 ? k.back : k.slow + (k.fast - k.slow) * clamp((held - k.after) / k.over, 0, 1);
  return clamp(lever + dir * rate * dt, -1, 1);
}
