// Snieg przy skoczku: po upadku leci pyl, zostaje bruzda, a zaden punkt nie ma zepsutego polozenia.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { frameOf } from '../src/core/frame.js';
import { hillById } from '../src/core/hills.js';
import { DT, prepareLanding, step, timeToGround } from '../src/core/physics.js';
import { createPilot } from '../src/core/pilot.js';
import { createRng } from '../src/core/rng.js';
import { createWind } from '../src/core/wind.js';
import { createFx } from '../src/game/fx/index.js';
import { lookOf } from '../src/game/looks.js';

const hill = hillById('krucza-gran');
/** Skok w 60 klatkach na sekunde; crash: bez przygotowania do ladowania, wiec konczy sie upadkiem. */
function play(crash) {
  const s = createPilot(hill, createWind(hill, 7), { gate: 10 }), j = s.jump, fx = createFx({ hill, look: lookOf(hill), rng: createRng(1), quality: 'high' }), sockets = {}, seen = { puffs: 0, tracks: 0 };
  for (const n of ['tailL', 'tailR', 'footL', 'footR', 'mouth']) sockets[n] = new THREE.Object3D();
  const parts = () => { const list = []; fx.object.traverse((o) => { if (o.geometry) list.push(o); }); return list; };
  for (let i = 1; !j.done && j.landedT < 1.5 && i < 240 * 40; i++) {
    if (!crash && j.phase === 'flight' && !j.landing && timeToGround(j) < 0.6) prepareLanding(j, 'telemark');
    step(j, crash && j.airTime > 1.5 ? 1 : s.lean());
    if (i % 4) continue;
    const f = frameOf(j); for (const o of Object.values(sockets)) { o.position.set(f.x, f.y, 0); o.updateMatrixWorld(); }
    fx.update(4 * DT, { frame: f, sockets, camera: new THREE.PerspectiveCamera(), time: f.t, rate: 1 });
    if (f.phase !== 'crash' && f.phase !== 'outrun') continue;
    for (const o of parts()) {
      const p = o.geometry.getAttribute('position'), n = Math.min(p.count, o.geometry.drawRange.count); if (!o.visible || !n || n === Infinity) continue;
      for (let k = 0; k < n * 3; k++) if (!Number.isFinite(p.array[k])) assert.fail(`zepsute polozenie w chwili ${f.landedT.toFixed(2)} s`);
      if (o.isPoints) seen.puffs = Math.max(seen.puffs, n); else seen.tracks = Math.max(seen.tracks, n);
    }
  }
  return { j, seen };
}
test('upadek: pyl i bruzda, wszystkie polozenia sa liczbami', () => { const { j, seen } = play(true); assert.ok(j.fall); assert.ok(seen.puffs > 200, `klebow ${seen.puffs}`); assert.ok(seen.tracks > 60, `sladu ${seen.tracks}`); });
test('udane ladowanie: pyl i slad nart', () => { const { j, seen } = play(false); assert.equal(j.fall, null); assert.ok(seen.puffs > 60, `klebow ${seen.puffs}`); assert.ok(seen.tracks > 30, `sladu ${seen.tracks}`); });
