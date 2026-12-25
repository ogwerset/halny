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
  for (const n of ['tailL', 'tailR', 'footL', 'footR', 'tipL', 'tipR', 'mouth']) sockets[n] = new THREE.Object3D();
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

test('snieg i slad sa dokladnie tam, gdzie dotyka narta: najpierw przy tyle, a w powietrzu wcale', () => {
  const sockets = {}, fx = createFx({ hill, look: { ...lookOf(hill), snow: 0 }, rng: createRng(1), quality: 'low' }), floor = (x) => hill.floor(x), slope = hill.floorSlope(100);
  for (const n of ['tailL', 'tailR', 'footL', 'footR', 'tipL', 'tipR', 'mouth']) sockets[n] = new THREE.Object3D();
  const drawn = () => { const at = []; fx.object.traverse((o) => { if (o.geometry && o.visible && !o.isPoints) { const p = o.geometry.getAttribute('position'), n = o.geometry.drawRange.count / 6 * 4; for (let k = 0; k < n; k++) at.push([p.getX(k), p.getZ(k)]); } }); return at; };
  // narta opada na snieg tylem w dol: przez pierwsze 0,2 s leci, potem jedzie na samym tyle
  const v = 25, down = (t) => Math.max(0, 0.5 - 2.5 * t);
  for (let i = 0; i < 30; i++) {
    const t = i / 60, x = 100 + v * Math.cos(slope) * t, gap = down(t);
    for (const [s, z] of [['L', 0.12], ['R', -0.12]]) for (const [n, dx, up] of [['tail', -0.8, 0], ['foot', 0, 0.12], ['tip', 1.5, 0.35]]) { sockets[n + s].position.set(x + dx, floor(x + dx) + (gap + up) / Math.cos(slope), z); sockets[n + s].updateMatrixWorld(); }
    fx.update(1 / 60, { frame: { phase: 'flight', x, y: floor(x) + gap, height: gap, slope, speed: v, vx: v * Math.cos(slope), vy: -v * Math.sin(slope) - 2.5, wind: 0, windUp: 0, t, fall: null, landedT: 0, load: 1 }, sockets, camera: new THREE.PerspectiveCamera(), time: t, rate: 1 });
    if (gap > 0.05) assert.equal(drawn().length, 0, `slad ${gap.toFixed(2)} m nad sniegiem`);
  }
  const track = drawn(); assert.ok(track.length >= 16, `sladu ${track.length}`);
  for (const [x, z] of track) { assert.ok(Math.abs(Math.abs(z) - 0.12) < 0.12, `slad obok narty: z ${z}`); assert.ok(x < 100 + v * 0.5 - 0.7, `slad przed tylem narty: x ${x}`); }
});
