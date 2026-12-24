// Las wokol skoczni: prawdziwe swierki z okiscia zamienione w obrazy z osmiu stron. Te same drzewa, tylko malutkie, to galazki wbite w zeskok.
import { disposeTree } from '../kit.js';
import { later } from './build.js';
import { SHARE, plant } from './planting.js';
import { sprites } from './sprites.js';
import atlas from './swierki.json';

export function createNightForest({ hill, anchors, ground, rng, masts, assets, quality, look, shade }) {
  const jobs = [], { spots, kinds, twigs } = plant({ hill, anchors, ground, rng, masts, sizes: atlas.trees, look: look.forest }), total = spots.length / 4;
  const load = (name, srgb) => assets.loadTexture(`las/${name}.webp`, { srgb }).then((t) => { t.anisotropy = 4; return t; });
  const trees = sprites({ masts, spots, kinds, sizes: atlas.trees, cols: atlas.sides, ambient: look.ambient, color: later(load('swierki', true), [10, 14, 8, 0], jobs), normal: later(load('swierki-normal', false), [128, 128, 128], jobs) });
  shade.trees(spots, kinds, atlas.trees, twigs);
  let limit = total;
  const setQuality = (q) => { limit = twigs + Math.round((total - twigs) * SHARE[q]); trees.sort(null, limit); trees.setQuality(q); };
  setQuality(quality);
  return { object: trees.object, ready: Promise.all(jobs), setQuality, update(dt, { camera, frame, view }) { trees.sort(camera, limit); trees.clear(view ? frame : null, 2.6); }, dispose() { disposeTree(trees.object); } };
}
