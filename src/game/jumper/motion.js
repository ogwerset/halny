// Ruch: z migawki skoku wybiera poze i plynnie do niej przechodzi.
import { POSES } from './poses.js';

const KEYS = Object.keys(POSES.sit);

/** -> [nazwa pozy, szybkosc przejscia] */
export function poseOf(f) {
  if (f.phase === 'gate') return ['sit', 10];
  if (f.phase === 'inrun') return f.pushed ? ['push', 11] : ['crouch', 6];
  if (f.phase === 'flight' && f.fall) return ['sprawl', 5];
  if (f.phase === 'flight') return f.landing ? ['reach', 7] : f.air < 0.12 ? ['push', 14] : ['flight', 6];
  if (f.phase === 'crash') return ['sprawl', 9];
  return f.landedT < 1.5 ? [f.landing, 13] : f.landedT < 2.6 ? ['stand', 5] : ['cheer', 5];
}

export function createMotion() {
  const pose = { ...POSES.sit };
  return {
    pose,
    /** Wychylenie rak, ktorym widac wejscie gracza. */
    sway: (f) => (f.phase === 'flight' || f.phase === 'outrun' ? f.lean : 0),
    update(dt, f) {
      const [name, rate] = poseOf(f), target = POSES[name], k = 1 - Math.exp(-rate * dt);
      for (const key of KEYS) pose[key] += (target[key] - pose[key]) * k;
    },
    snap(f) { Object.assign(pose, POSES[poseOf(f)[0]]); },
  };
}
