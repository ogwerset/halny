import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';
import { okolicaOf, SOLID, taken } from '../src/game/okolice.js';
import { lookOf } from '../src/game/looks.js';
import { createAnchors } from '../src/game/world/anchors.js';
import { groundHeight, slopeHalfWidth } from '../src/game/world/ground.js';
import { sightLines } from '../src/game/world/night/planting.js';

test('kazda skocznia ma wlasna okolice, z innym zestawem budynkow', () => {
  const seen = new Map();
  for (const h of HILLS) {
    const o = okolicaOf(h), kinds = [...new Set(o.items.map((i) => (i.style ? `${i.kind}:${i.style}` : i.kind)))].sort().join(' '); assert.ok(o.items.length >= 10, `${h.id}: ${o.items.length}`);
    assert.ok(!seen.has(kinds), `${h.id} jak ${seen.get(kinds)}`); seen.set(kinds, h.id);
  }
});

for (const h of HILLS) test(`${h.id}: budynki stoja poza zeskokiem i wybiegiem, na rownym, a kamery widza nad nimi skoczka`, () => {
  const o = okolicaOf(h), lines = sightLines(h, createAnchors(h, lookOf(h)));
  for (const i of o.items) {
    const size = SOLID[i.kind]; if (!size) continue; const l = i.l ?? size[0], w = i.w ?? size[1], high = i.floors ? i.floors * 3 : i.high ?? size[2], c = Math.abs(Math.cos(i.yaw)), s = Math.abs(Math.sin(i.yaw)), deep = (l * s + w * c) / 2, long = (l * c + w * s) / 2, name = `${i.kind} x ${i.x.toFixed(0)} z ${i.z.toFixed(0)}`;
    if (i.x < h.endX + 20) assert.ok(Math.abs(i.z) - deep > slopeHalfWidth(h, i.x) + 2, `${name} wchodzi na zeskok`); else assert.ok(Math.abs(i.z) - deep > 20, `${name} stoi na osi doliny, gdzie laduje sie z chorym wiatrem`);
    const y = groundHeight(h, i.x, i.z); for (const [dx, dz] of [[-long, -deep], [long, -deep], [-long, deep], [long, deep]]) assert.ok(y - groundHeight(h, i.x + dx, i.z + dz) < 3.2, `${name} wisi w powietrzu`);
    for (const [ax, ay, az, bx, by, bz] of lines) for (let t = 0; t < 1; t += 0.02) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (Math.abs(x - i.x) < long + 1 && Math.abs(z - i.z) < deep + 1 && ay + (by - ay) * t < y + high) assert.fail(`${name} zaslania skoczka przy x ${bx.toFixed(0)}`); }
    assert.ok(taken(h, i.x, i.z), `${name}: rosnie w nim las`);
  }
});
