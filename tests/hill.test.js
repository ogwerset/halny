import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';

for (const h of HILLS) {
  test(`${h.name}: profil jest ciagly i zgodny z K`, () => {
    assert.ok(Math.abs(h.distanceAt(h.n) - h.K) < 0.05);
    assert.ok(Math.abs(h.distanceAt(h.xAt(h.HS)) - h.HS) < 0.05);
    for (let x = 1; x < h.endX; x += 0.5) {
      const drop = h.surface(x - 0.5) - h.surface(x);
      assert.ok(drop > -1e-6 && drop < 0.5, `skok profilu przy x=${x}: ${drop}`);
    }
    for (let u = 0.25; u < h.maxU; u += 0.25) {
      const a = h.inrunAt(u - 0.25), b = h.inrunAt(u);
      assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 0.25) < 0.002, `rozbieg przerwany przy u=${u}`);
    }
  });
}
