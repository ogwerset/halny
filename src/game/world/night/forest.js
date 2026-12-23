// Las wokol skoczni: prawdziwe swierki z okiscia zamienione w obrazy z osmiu stron. Te same drzewa, tylko malutkie, to galazki wbite w zeskok.
import { disposeTree } from '../kit.js';
import { later } from './build.js';
import { sprites } from './sprites.js';
import atlas from './swierki.json';

const COUNT = { low: 2600, medium: 5200, high: 8000 };
const EDGE = 5; // m od bandy do pierwszych drzew
const TALL = [0, 1], YOUNG = [2, 3, 4];

export function createNightForest({ hill, ground, rng, masts, assets, quality }) {
  const jobs = [], left = hill.inrunAt(hill.maxU).x - 75, right = hill.endX + 420, spots = [], kinds = [];
  const add = (x, z, t, scale, tone, sink = 0) => { spots.push(x, ground.groundHeight(hill, x, z) - sink, z, rng.range(0, 6.283)); kinds.push(t, scale, rng.next() < 0.5 ? -1 : 1, tone); };

  // galazki: rzadki rzad w poprzek co 10 m, gesty na K i HS, do tego brzegi zeskoku
  const twig = (x, z) => add(x, z, YOUNG[rng.int(0, 2)], rng.range(0.018, 0.028), 0.55, 0.02);
  for (let d = Math.ceil((hill.K * 0.5) / 10) * 10; d <= hill.HS + 10; d += 10) { const x = hill.xAt(d), half = ground.slopeHalfWidth(hill, x) - 1; for (let z = -half; z <= half; z += 1.5) if (Math.abs(z) > 3.4) twig(x + rng.range(-0.05, 0.05), z + rng.range(-0.1, 0.1)); }
  for (const d of [hill.K, hill.HS]) { const x = hill.xAt(d), half = ground.slopeHalfWidth(hill, x) - 1; for (let z = -half; z <= half; z += 0.5) twig(x + 0.32 + rng.range(-0.04, 0.04), z + rng.range(-0.08, 0.08)); }
  for (let x = 6; x < hill.flatX; x += 2.5) for (const s of [-1, 1]) twig(x, s * (ground.slopeHalfWidth(hill, x) - 1.1));
  const twigs = spots.length / 4;

  const clear = (x, z) => {
    const side = Math.abs(z), half = ground.slopeHalfWidth(hill, x);
    if (x < 2) return side > 13 || x < left + 25; // rozbieg stoi na przecince
    if (x > hill.flatX - 40 && x < hill.endX + 26) return side > half + 34; // trybuny i plac za bandami
    if (x > hill.endX + 170) return true; // doline za wybiegiem zamyka las, blizej laduje sie z chorym wiatrem
    if (x > hill.endX + 26) return side > 30 + (x - hill.endX) * 0.12;
    return side > half + EDGE;
  };
  // najpierw obwodka lasu, najblizej swiatla, potem reszta coraz rzadziej w glab
  for (let i = 0; spots.length / 4 < COUNT.high && i < COUNT.high * 6; i++) {
    const near = i < 1500, x = rng.range(left, near ? hill.endX + 60 : right), s = rng.next() < 0.5 ? -1 : 1;
    const half = ground.slopeHalfWidth(hill, x), z = s * (x > hill.endX + 170 ? rng.next() * 150 : near ? half + EDGE + rng.next() ** 1.4 * 16 : half + 14 + rng.next() ** 1.35 * 190);
    if (!clear(x, z)) continue;
    // wieza TV i wieza sedziowska potrzebuja wolnego widoku
    if (z > 0 && Math.abs(x - hill.n * 0.55) < 14 && z < 54) continue;
    if (z < 0 && Math.abs(x - hill.xAt(hill.K * 0.86)) < 9 && z > -36) continue;
    if (masts.list.some((m) => Math.hypot(m.at.x - x, m.at.z - z) < 2.5)) continue;
    const young = rng.next() < (near ? 0.62 : 0.4);
    add(x, z, young ? YOUNG[rng.int(0, 2)] : TALL[rng.int(0, 1)], rng.range(0.75, 1.2) * (young ? rng.range(0.7, 1.25) : 1), rng.range(0.28, 0.48));
  }
  const load = (name, srgb) => assets.loadTexture(`las/${name}.webp`, { srgb }).then((t) => { t.anisotropy = 4; return t; });
  const trees = sprites({ masts, spots, kinds, sizes: atlas.trees, cols: atlas.sides, color: later(load('swierki', true), [10, 14, 8, 0], jobs), normal: later(load('swierki-normal', false), [128, 128, 128], jobs) });
  const total = spots.length / 4;
  const setQuality = (q) => { trees.geometry.instanceCount = Math.min(total, twigs + COUNT[q]); trees.setQuality(q); };
  setQuality(quality);
  return { object: trees.object, ready: Promise.all(jobs), setQuality, dispose() { disposeTree(trees.object); } };
}
