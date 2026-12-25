// Pyl sniezny: obloczki, ktore rosna i rzedna, grudki lecace po luku i drobne krysztaly, z ktorych sklada sie chmura po upadku. Zrodla sa w index.js.
import { createPoints } from './points.js';

const MOST = { puffs: 900, chunks: 1400, grains: 14000 }, G = 9.81;

/** Stala pula: nowy punkt zajmuje miejsce najstarszego. drag: opor powietrza 1/s, fall: jaka czesc grawitacji czuje. */
function pool(cloud, count, { drag, fall, wind: drift, fade = 1.6 }) {
  const speed = new Float32Array(count * 3), born = new Float32Array(count * 4), { at, kind } = cloud; // born = wiek, zycie, srednica na starcie, przyrost
  const strong = new Float32Array(count); let next = 0, alive = 0;
  return {
    add(x, y, z, vx, vy, vz, size, grow, life, alpha, seed) {
      const i = next, a = i * 3, b = i * 4; next = (next + 1) % count; alive = Math.max(alive, i + 1);
      at[a] = x; at[a + 1] = y; at[a + 2] = z; speed[a] = vx; speed[a + 1] = vy; speed[a + 2] = vz;
      born[b] = 0; born[b + 1] = life; born[b + 2] = size; born[b + 3] = grow; strong[i] = alpha; kind[a + 2] = seed;
    },
    update(dt, wind, floor) {
      let last = 0; const slow = Math.exp(-drag * dt);
      for (let i = 0, a = 0, b = 0; i < alive; i++, a += 3, b += 4) {
        const age = born[b] += dt, k = age / born[b + 1];
        if (k >= 1) { kind[a + 1] = 0; kind[a] = 0; continue; }
        last = i + 1;
        speed[a] = (speed[a] + wind * drift) * slow - wind * drift; speed[a + 1] = speed[a + 1] * slow - G * fall * dt; speed[a + 2] *= slow;
        at[a] += speed[a] * dt; at[a + 1] += speed[a + 1] * dt; at[a + 2] += speed[a + 2] * dt;
        const ground = floor(at[a]) + 0.02; if (at[a + 1] < ground) { at[a + 1] = ground; speed[a] *= 0.6; speed[a + 1] = 0; speed[a + 2] *= 0.6; }
        kind[a] = born[b + 2] + born[b + 3] * (1 - (1 - k) ** 2); kind[a + 1] = strong[i] * Math.min(1, age * 34) * (1 - k) ** fade;
      }
      alive = last; cloud.flush(alive);
    },
    clear() { alive = 0; next = 0; kind.fill(0); cloud.flush(0); },
  };
}

export function createPowder({ color, rng }) {
  const soft = createPoints({ count: MOST.puffs, color: color.map((v) => v * 1.7), puff: true, most: 300 }), hard = createPoints({ count: MOST.chunks, color: color.map((v) => v * 1.35), most: 30 });
  const puffs = pool(soft, MOST.puffs, { drag: 3.2, fall: 0.1, wind: 0.8 }), chunks = pool(hard, MOST.chunks, { drag: 0.7, fall: 1, wind: 0.05 });
  // krysztaly: ostre punkty po 1-2 cm, powietrze szybko je hamuje, wiec wisza za skoczkiem i opadaja
  const fine = createPoints({ count: MOST.grains, color: color.map((v) => v * 1.75), most: 12, sharp: true }), grains = pool(fine, MOST.grains, { drag: 0.85, fall: 0.8, wind: 0.35, fade: 0.8 });
  const r = (a, b) => rng.range(a, b);
  return {
    objects: [soft.object, fine.object, hard.object],
    /** Kleby w kuli o promieniu `wide`: v = wspolna predkosc, throwing = rozrzut m/s, up = dodatkowo w gore. */
    puff(n, [x, y, z], wide, [vx, vy, vz], throwing, up, { size = 0.22, grow = 0.9, life = 1, alpha = 0.3 } = {}) {
      for (let i = 0; i < n; i++) puffs.add(x + r(-wide, wide), y + r(0, wide * 0.6), z + r(-wide, wide), vx + r(-throwing, throwing), vy + r(0, up), vz + r(-throwing, throwing), size * r(0.7, 1.3), grow * r(0.6, 1.4), life * r(0.6, 1.3), alpha * r(0.6, 1.2), rng.next());
    },
    /** Grudki sniegu. */
    chunk(n, [x, y, z], wide, [vx, vy, vz], throwing, up) {
      for (let i = 0; i < n; i++) chunks.add(x + r(-wide, wide), y + r(0, wide * 0.4), z + r(-wide, wide), vx + r(-throwing, throwing), vy + r(up * 0.2, up), vz + r(-throwing, throwing), r(0.012, 0.05), 0, r(0.35, 1), r(0.6, 1), rng.next());
    },
    /** Chmura krysztalow. Wiekszosc leci nisko, a pojedyncze wysoko, wiec chmura nie ma gornej krawedzi. */
    grain(n, [x, y, z], wide, [vx, vy, vz], throwing, up, big = 1) {
      for (let i = 0; i < n; i++) { const a = r(0, 6.283), out = throwing * Math.sqrt(rng.next()), high = rng.next(), k = r(0.5, 1.25); grains.add(x + r(-wide, wide), y + r(0, wide * 0.5), z + r(-wide, wide), vx * k + Math.cos(a) * out, vy * k + up * (0.12 + 0.88 * high * high), vz * k + Math.sin(a) * out, (0.007 + 0.019 * rng.next() ** 3) * big, 0, r(0.6, 1.9), r(0.5, 1), rng.next()); } // prawie sam pyl, wieksza grudka trafia sie rzadko
    },
    update(dt, wind, floor) { puffs.update(dt, wind, floor); chunks.update(dt, wind, floor); grains.update(dt, wind, floor); },
    clear() { puffs.clear(); chunks.clear(); grains.clear(); },
  };
}
