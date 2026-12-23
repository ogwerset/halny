import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hillById, HILLS } from '../src/core/hills.js';
import { createRng } from '../src/core/rng.js';
import { calm } from '../src/core/wind.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { step } from '../src/core/physics.js';
import * as ground from '../src/game/world/ground.js';
import { createAnchors } from '../src/game/world/anchors.js';
import { CAMERAS } from '../src/game/cameras.js';
import { plantForest } from '../src/game/world/forest.js';
import { COUNT, plant } from '../src/game/world/night/planting.js';

const sizes = JSON.parse(readFileSync(new URL('../src/game/world/night/swierki.json', import.meta.url))).trees;
const hill = hillById('krucza-gran'), anchors = createAnchors(hill, 'night');
const { spots, kinds, twigs } = plant({ hill, anchors, ground, rng: createRng(hill.K * 7919), masts: { list: [] }, sizes });

test('las jest gesty mimo przecinek dla kamer', () => assert.ok(spots.length / 4 > COUNT.high * 0.95, `${spots.length / 4} drzew`));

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

test('przez caly skok zadne drzewo nie stoi miedzy kamera a skoczkiem', () => {
  const trees = [];
  for (let k = twigs; k < spots.length / 4; k++) { const [x, y, z] = spots.slice(k * 4, k * 4 + 3), [t, scale] = kinds.slice(k * 4, k * 4 + 2); trees.push({ x, z, top: y + sizes[t].height * scale, near: sizes[t].width * scale * 0.25 }); }
  assert.deepEqual(seen(hill, anchors, trees), []);
});

for (const h of HILLS.filter((h) => h.id !== hill.id)) test(`${h.id}: drzewa i stok nie zaslaniaja skoczka z zadnej kamery`, () => {
  const a = createAnchors(h), trees = plantForest({ hill: h, anchors: a, ground, rng: createRng(h.K * 7919) });
  assert.deepEqual(seen(h, a, trees.map((t) => ({ x: t.x, z: t.z, top: t.y + t.h, near: t.s * 0.7 }))), []);
  for (let u = 0; u < h.maxU; u += 3) { // rozbieg z pierwszej wiezy
    const p = h.inrunAt(u), c = a.tv[0];
    for (let t = 0.05; t < 0.97; t += 0.01) assert.ok(ground.groundHeight(h, c.x + (p.x - c.x) * t, c.z * (1 - t)) < c.y + (p.y + 0.9 - c.y) * t, `stok zaslania rozbieg, u ${u}`);
  }
});
