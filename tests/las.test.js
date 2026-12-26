import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';
import { calm } from '../src/core/wind.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { step } from '../src/core/physics.js';
import * as ground from '../src/game/world/ground.js';
import { CAMERAS } from '../src/game/cameras.js';
import { COUNT } from '../src/game/world/night/planting.js';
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
