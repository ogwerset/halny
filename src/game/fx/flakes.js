// Opad: platki kraza w szescianie wokol kamery i niesie je wiatr ze skoczni.
import { createPoints } from './points.js';

const REACH = 26;

export function createFlakes({ count, color, rng }) {
  const cloud = createPoints({ count: Math.max(1, count), color, most: 26 }), { at, kind } = cloud;
  for (let i = 0; i < count * 3; i += 3) { for (let k = 0; k < 3; k++) at[i + k] = rng.range(-REACH, REACH); kind[i] = rng.range(0.012, 0.034); kind[i + 1] = rng.range(0.45, 0.95); kind[i + 2] = rng.next(); }
  let first = true;
  return {
    object: cloud.object,
    update(dt, { frame, camera, time }) {
      if (!count) return;
      for (let i = 0; i < count * 3; i += 3) {
        at[i] -= (frame.wind * 1.2 + 0.4) * dt; at[i + 1] -= (1.1 + kind[i] * 26) * dt; at[i + 2] += Math.sin(time * 0.9 + i) * 0.4 * dt;
        for (let k = 0; k < 3; k++) {
          const r = at[i + k] - camera.position.getComponent(k);
          if (r > REACH) at[i + k] -= 2 * REACH * Math.ceil((r - REACH) / (2 * REACH));
          else if (r < -REACH) at[i + k] += 2 * REACH * Math.ceil((-REACH - r) / (2 * REACH));
        }
      }
      cloud.flush(count, !first); first = false;
    },
  };
}
