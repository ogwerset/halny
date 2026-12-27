import * as THREE from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';
import { calm } from '../src/core/wind.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { step } from '../src/core/physics.js';
import * as ground from '../src/game/world/ground.js';
import { CAMERAS } from '../src/game/cameras.js';
import { COUNT } from '../src/game/world/night/planting.js';
import { sprites } from '../src/game/world/night/sprites.js';
import { forest } from './kamery-kit.js';

/** trees: [{ x, z, top, near }], near: ile m od pnia obraz jest juz zasloniety. */
function seen(hill, anchors, trees) {
  const pilot = createPilot(hill, calm, { gate: chooseGate(hill, 0) }), s = pilot.jump, bad = [];
  for (let i = 0; s.phase !== 'crash' && s.x < hill.endX - 15 && i < 9000; i++) {
    step(s, pilot.lean()); if (i % 40) continue;
    for (const c of CAMERAS) {
      const { pos } = c.view(s, hill, anchors, { x: s.x, y: s.y + 1, z: 0 }), dx = s.x - pos.x, dy = s.y + 0.8 - pos.y, dz = -pos.z;
      for (const { x, z, top, near } of trees) {
        const at = Math.min(1, Math.max(0, ((x - pos.x) * dx + (z - pos.z) * dz) / (dx * dx + dz * dz || 1)));
        // srodkowa polowa korony: konce galezi na brzegu kadru nie przeszkadzaja
        if (Math.hypot(pos.x + dx * at - x, pos.z + dz * at - z) < near && pos.y + dy * at < top) bad.push(`${c.name}, x ${s.x.toFixed(0)}`);
      }
    }
  }
  return [...new Set(bad)];
}

for (const h of HILLS) test(`${h.id}: las jest gesty, a przez caly skok nic nie stoi miedzy kamera a skoczkiem`, () => {
  const { look, anchors, trees } = forest(h);
  assert.ok(trees.length > COUNT * 0.75 * look.forest.dense, `${trees.length} drzew`);
  assert.deepEqual(seen(h, anchors, trees), []);
  for (let u = 0; u < h.maxU; u += 3) { // rozbieg z pierwszej wiezy
    const p = h.inrunAt(u), c = anchors.tv[0];
    for (let t = 0.05; t < 0.97; t += 0.01) assert.ok(ground.groundHeight(h, c.x + (p.x - c.x) * t, c.z * (1 - t)) < c.y + (p.y + 0.9 - c.y) * t, `stok zaslania rozbieg, u ${u}`);
  }
});

test('drzewo widoczne w kadrze jest zawsze rysowane, a to obok kadru w pionie juz nie', () => {
  const n = 4000, spots = [], kinds = [], sizes = [{ width: 5, height: 14 }], camera = new THREE.PerspectiveCamera(38, 390 / 844, 0.1, 900); let seed = 7; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { spots.push((dice() - 0.5) * 500, dice() * 30 - 15, (dice() - 0.5) * 500, 0); kinds.push(0, 0.7 + dice() * 0.6, 1, 1); }
  const trees = sprites({ masts: { glsl: '', uniforms: {} }, spots, kinds, sizes, cols: 8, color: { value: null }, normal: { value: null } }), p = new THREE.Vector3();
  for (const [turn, fov] of [[0, 38], [1.3, 24], [-2.2, 70]]) {
    camera.fov = fov; camera.position.set(0, 12, 0); camera.rotation.set(-0.3, turn, 0, 'YXZ'); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); trees.sort(null); trees.sort(camera);
    camera.rotation.y += 0.085; camera.position.x += 1.5; camera.updateMatrixWorld(); trees.sort(camera); // tyle kamera moze sie ruszyc, zanim drzewa uloza sie od nowa
    const kept = new Set(), at = trees.geometry.attributes.spot.array; for (let i = 0; i < trees.geometry.instanceCount; i++) kept.add(`${at[i * 4]},${at[i * 4 + 2]}`);
    let seen = 0; for (let i = 0; i < n; i++) { const [x, y, z] = spots.slice(i * 4), k = kinds[i * 4 + 1], side = [-(z - camera.position.z), x - camera.position.x], long = Math.hypot(...side); let inside = false;
      for (const h of [0, 0.5, 1]) for (const a of [-0.5, 0, 0.5]) { p.set(x + (side[0] / long) * a * 5 * k, y + h * 14 * k, z + (side[1] / long) * a * 5 * k).project(camera); if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1) inside = true; }
      if (inside) { seen++; assert.ok(kept.has(`${Math.fround(x)},${Math.fround(z)}`), `drzewo ${i} zniklo z kadru`); } }
    assert.ok(seen > 20 && kept.size < n * 0.5, `${seen} w kadrze, ${kept.size} rysowanych`);
  }
});
