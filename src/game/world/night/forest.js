// Las wokol skoczni: prawdziwe swierki z okiscia zamienione w obrazy z osmiu stron.
import { disposeTree } from '../kit.js';
import { later } from './build.js';
import { SEEN, SHARE, plant } from './planting.js';
import { sprites } from './sprites.js';
import atlas from './swierki.json';

export function* createNightForest({ hill, anchors, ground, rng, masts, assets, quality, look, shade }) {
  const jobs = [], { spots, kinds } = plant({ hill, anchors, ground, rng, masts, sizes: atlas.trees, look: look.forest }), total = spots.length / 4;
  yield;
  const load = (name, srgb) => assets.loadTexture(`las/${name}.webp`, { srgb }).then((t) => { t.anisotropy = 4; return t; });
  const trees = sprites({ masts, spots, kinds, sizes: atlas.trees, cols: atlas.sides, ambient: look.ambient, color: later(load('swierki', true), [10, 14, 8, 0], jobs), normal: later(load('swierki-normal', false), [128, 128, 128], jobs) });
  yield; shade.trees(spots, kinds, atlas.trees); yield;
  let limit = total;
  const setQuality = (q) => { limit = Math.round(total * SHARE[q]); trees.sort(null, limit); trees.setQuality(q); };
  setQuality(quality);
  const { uGale, uFell, uClock } = trees.uniforms, breeze = [0, 0];
  /** Od silnego wiatru drzewa sie gna, a ponad skala kolejne leza. Czas bierze sie ze skoku, wiec powtorka pokazuje to samo. */
  function storm(dt, frame, windAt, time) {
    const [along, , aside] = windAt?.(Math.max(20, frame.x), 6) ?? [0, 0, 0], k = 1 - Math.exp(-1.6 * dt); breeze[0] += (-along - breeze[0]) * k; breeze[1] += (aside - breeze[1]) * k;
    const speed = Math.hypot(...breeze), bend = Math.min(0.5, Math.max(0, speed - 9) / 85); uClock.value = time % 1000;
    uGale.value.set(breeze[0] / (speed || 1), breeze[1] / (speed || 1), bend, frame.storm ? Math.min(0.5, Math.max(0, speed - 20) / 75) * Math.min(1, frame.t / 11) : 0);
    const hit = frame.fall?.tree; if (hit?.v > 5) uFell.value.set(hit.x + 0.8, hit.z + hit.side * 1.2, 2.6, Math.max(0.001, hit.age)); else uFell.value.w = 0;
  }
  return { object: trees.object, ready: Promise.all(jobs), setQuality, update(dt, { camera, frame, view, windAt, time }) { trees.sort(camera, limit); trees.clear(view ? frame : null, SEEN); storm(dt, frame, windAt, time); }, dispose() { disposeTree(trees.object); } };
}
