// Efekty przy skoczku i w powietrzu: opad, pyl spod nart, kleby przy ladowaniu i upadku, slady na sniegu, oddech na belce.
// Wszystko wynika z migawki skoku, wiec powtorka wyglada tak samo.
import * as THREE from 'three';
import { INDEX, RADIUS } from '../../core/ragdoll.js';
import { disposeTree } from '../world/kit.js';
import { createFlakes } from './flakes.js';
import { createPowder } from './powder.js';
import { createTracks } from './tracks.js';

/** Migawka trzyma stawy jednym ciagiem: x, y, z, x, y, z... */
const joint = (fall, i) => fall.points.slice(i * 3, i * 3 + 3);
const TOUCH = 0.07; // m: tak blisko sniegu czesc ciala juz go orze
const PLOUGH = { pelvis: 0.2, neck: 0.17, head: 0.1, kneeL: 0.07, kneeR: 0.07, shoulderL: 0.09, shoulderR: 0.09, handL: 0.04, handR: 0.04, tailL: 0.05, tailR: 0.05, tipL: 0.05, tipR: 0.05 }; // polowa szerokosci bruzdy

/** Jak jasny jest snieg w pelnym swietle tej skoczni. */
const bright = ({ masts, sun, ambient }) => (masts ? [1, 1.02, 1.04] : sun.color.map((v, i) => 0.3 * (v * 0.62 + ambient[i])));

export function createFx({ hill, look, rng, quality }) {
  const object = new THREE.Group(), floor = (x) => (x < 0 ? -1e3 : hill.surface(x)), color = bright(look);
  const flakes = createFlakes({ count: look.flakes, color: color.map((v) => v * 0.8), rng }), powder = createPowder({ color, rng }), tracks = createTracks({ floor });
  object.add(tracks.object, ...powder.objects, flakes.object);
  let before = null, share = 1, breath = 0, owed = 0;
  const at = new THREE.Vector3(), was = { L: new THREE.Vector3(), R: new THREE.Vector3() };
  const setQuality = (q) => { share = q === 'low' ? 0.45 : q === 'medium' ? 0.75 : 1; };
  setQuality(quality);
  const many = (n) => { const v = n * share; return Math.floor(v) + (rng.next() < v % 1 ? 1 : 0); };

  /** Slizg: im szybciej, tym wiecej pylu, za to z hamowaniem w skos sypie najmocniej. */
  function gliding(f, dt, sockets) {
    const run = f.phase === 'inrun', down = Math.sin(f.slope), along = Math.cos(f.slope);
    for (const side of ['L', 'R']) {
      sockets[`tail${side}`].getWorldPosition(at); const p = was[side], jump = at.distanceTo(p) > 4;
      if (!jump && f.speed > 3) {
        const n = many((run ? 14 : 34) * (f.speed / 25) ** 2 * dt * 3);
        for (let i = 0; i < n; i++) { const k = rng.next(), spot = [p.x + (at.x - p.x) * k, p.y + (at.y - p.y) * k + 0.02, p.z + (at.z - p.z) * k]; powder.puff(1, spot, 0.04, [f.speed * along * 0.35, -f.speed * down * 0.35, 0], 0.6, run ? 0.6 : 1.5, { size: run ? 0.1 : 0.16, grow: run ? 0.45 : 1.15, life: run ? 0.5 : 1, alpha: run ? 0.2 : 0.4 }); if (!run) powder.chunk(many(0.9), spot, 0.05, [f.speed * along * 0.5, -f.speed * down * 0.5, 0], 0.9, 1.4); }
      }
      if (!run) { sockets[`foot${side}`].getWorldPosition(p); tracks.draw(side, true, p.x, p.z, 0.062, 0.2); }
      p.copy(at);
    }
  }
  function touchdown(f) {
    const hard = Math.min(1.6, 0.35 + f.impact / 4), v = [f.vx * 0.72, f.vy * 0.72, 0], x = f.x, y = floor(f.x);
    for (const z of [-0.2, 0.2]) { powder.puff(many(44 * hard), [x - 0.4, y + 0.05, z], 0.5, v, 2 * hard, 2.8 * hard, { size: 0.35, grow: 1.9, life: 1.5, alpha: 0.6 }); powder.chunk(many(80 * hard), [x - 0.3, y + 0.03, z], 0.4, v, 2.2 * hard, 3.1 * hard); }
  }
  /** Kazda czesc ciala, ktora sunie po sniegu, zostawia bruzde i wyrzuca snieg. */
  function falling(f, dt) {
    const { fall } = f, old = before?.fall;
    if (fall.hit > 1.2 && fall.hit > (old?.hit ?? 0) + 0.3) {
      const k = Math.min(2.4, fall.hit / 4), p = joint(fall, INDEX.pelvis), spot = [f.x + p[0], floor(f.x + p[0]) + 0.08, p[2]];
      powder.puff(many(22 * k), spot, 0.5, [f.vx * 0.35, f.vy * 0.35, 0], 2 * k, 2.4 * k, { size: 0.35, grow: 1.6, life: 1.1, alpha: 0.42 }); powder.chunk(many(44 * k), spot, 0.45, [f.vx * 0.5, f.vy * 0.5, 0], 2.4 * k, 3.4 * k);
    }
    for (const [name, half] of Object.entries(PLOUGH)) {
      const i = INDEX[name], p = joint(fall, i), x = f.x + p[0], y = f.y + p[1], z = p[2], on = x > 0 && y - floor(x) < RADIUS[i] + TOUCH;
      tracks.draw(name, on, x, z, half, 0.16);
      if (!on || !old) continue;
      const q = joint(old, i), vx = (x - before.x - q[0]) / dt, vy = (y - before.y - q[1]) / dt, vz = (z - q[2]) / dt, v = Math.hypot(vx, vy, vz); if (v < 1.5 || v > 60) continue;
      // pyl zostaje za skoczkiem i jest rzadki: widac, co robi cialo
      const n = many(half * v * dt * 60);
      powder.puff(many(half * v * dt * 24), [x, floor(x) + 0.05, z], half, [vx * 0.25, vy * 0.25, vz * 0.25], 0.8, 0.7 + v * 0.05, { size: 0.16, grow: 0.8, life: 0.8, alpha: 0.24 }); powder.chunk(n * 2, [x, floor(x) + 0.04, z], half, [vx * 0.6, vy * 0.6, vz * 0.6], 1.2, 1.5 + v * 0.08);
    }
  }
  return {
    object, setQuality,
    update(dt, state) {
      const { frame: f, sockets, rate = 1 } = state, step = dt * rate;
      flakes.update(dt, state);
      if (!before || f.t < before.t || f.phase === 'gate' && before.phase !== 'gate' || Math.abs(f.x - before.x) > 12) { powder.clear(); tracks.clear(); before = f; owed = 0; }
      owed += step; if (owed <= 0) return;
      const h = Math.max(1e-3, f.t - before.t); owed = 0;
      if (f.phase === 'gate') { breath += step; if (breath > 3.1) breath = 0; if (breath < 0.55 && step) { sockets.mouth.getWorldPosition(at); powder.puff(many(step * 26), [at.x + 0.06, at.y - 0.02, at.z], 0.012, [0.75, -0.1, 0], 0.1, 0.1, { size: 0.05, grow: 0.34, life: 0.95, alpha: 0.1 }); } }
      else if (f !== before && f.t > before.t) {
        if (before.phase === 'inrun' && f.phase === 'flight') powder.puff(many(12), [-0.2, 0.05, 0], 0.25, [f.vx * 0.4, 0, 0], 0.6, 0.7, { size: 0.16, grow: 0.7, life: 0.7, alpha: 0.2 });
        if (before.phase === 'flight' && (f.phase === 'outrun' || f.phase === 'crash') && f.x > 0) touchdown(f);
        if (f.fall) falling(f, h); else if (f.phase === 'inrun' || f.phase === 'outrun') gliding(f, h, sockets);
      }
      powder.update(step, f.wind, floor); before = f;
    },
    event() {},
    dispose() { disposeTree(object); },
  };
}
