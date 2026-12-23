import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hillById } from '../src/core/hills.js';
import { createRng } from '../src/core/rng.js';
import { calm } from '../src/core/wind.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { step } from '../src/core/physics.js';
import * as ground from '../src/game/world/ground.js';
import { createAnchors } from '../src/game/world/anchors.js';
import { CAMERAS } from '../src/game/cameras.js';
import { COUNT, plant } from '../src/game/world/night/planting.js';

const sizes = JSON.parse(readFileSync(new URL('../src/game/world/night/swierki.json', import.meta.url))).trees;
const hill = hillById('krucza-gran'), anchors = createAnchors(hill, 'night');
const { spots, kinds, twigs } = plant({ hill, anchors, ground, rng: createRng(hill.K * 7919), masts: { list: [] }, sizes });

test('las jest gesty mimo przecinek dla kamer', () => assert.ok(spots.length / 4 > COUNT.high * 0.95, `${spots.length / 4} drzew`));

test('przez caly skok zadne drzewo nie stoi miedzy kamera a skoczkiem', () => {
  const pilot = createPilot(hill, calm, { gate: chooseGate(hill, 0) }), s = pilot.jump, bad = [];
  for (let i = 0; s.phase !== 'crash' && s.x < hill.endX - 15 && i < 9000; i++) {
    step(s, pilot.lean()); if (i % 40) continue;
    for (const c of CAMERAS) {
      const { pos } = c.view(s, hill, anchors, { x: s.x, y: s.y + 1, z: 0 }), dx = s.x - pos.x, dy = s.y + 0.8 - pos.y, dz = -pos.z;
      for (let k = twigs; k < spots.length / 4; k++) {
        const [x, y, z] = spots.slice(k * 4, k * 4 + 3), [t, scale] = kinds.slice(k * 4, k * 4 + 2), at = Math.min(1, Math.max(0, ((x - pos.x) * dx + (z - pos.z) * dz) / (dx * dx + dz * dz || 1)));
        // srodkowa polowa korony: konce galezi na brzegu kadru nie przeszkadzaja
        if (Math.hypot(pos.x + dx * at - x, pos.z + dz * at - z) < sizes[t].width * scale * 0.25 && pos.y + dy * at < y + sizes[t].height * scale) bad.push(`${c.name}, x ${s.x.toFixed(0)}`);
      }
    }
  }
  assert.deepEqual([...new Set(bad)], []);
});
