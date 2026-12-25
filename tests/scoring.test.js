import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS, hillById } from '../src/core/hills.js';
import { factors, judgeJump, meterValue, windPoints } from '../src/core/scoring.js';
import { createRng } from '../src/core/rng.js';
import { sheet } from './sheet.js';

const near = (got, want, by, what) => assert.ok(Math.abs(got - want) <= by, `${what}: ${got} zamiast ${want}`);

test('punkty za wiatr zgadzaja sie z prawdziwymi arkuszami', () => {
  for (const [head, wind, points] of [[8, -0.63, 7.6], [8, -0.28, 3.4], [8, 0.52, -4.2], [10.8, 1.03, -11.1], [10.8, 1.51, -16.3], [10.8, 0.41, -4.4]]) near(windPoints(head, wind), points, 0.05, `${head} przy ${wind} m/s`); // Zao HS102 i Klingenthal HS140, docs/ZRODLA.md
});
test('punkty za metr wedlug tabeli z regulaminu', () => {
  for (const [K, value] of [[65, 2.4], [75, 2.2], [92, 2], [122, 1.8], [140, 1.6], [200, 1.2]]) assert.equal(meterValue(K), value);
});
test('przeliczniki skoczni ida za fizyka lotu', () => {
  for (const hill of HILLS) {
    const real = sheet(hill), now = factors(hill);
    near(now.head, real.head, 0.4 + real.head * 0.06, `${hill.id}, 1 m/s pod narty`); near(now.gate / hill.gateStep, real.run, 0.4 + real.run * 0.06, `${hill.id}, metr rozbiegu`);
  }
});
test('wiatr ponad limit nie sypie punktami: przelicznik konczy sie na 5 m/s, a zwykly wlasny wiatr liczy sie po staremu', () => {
  const hill = hillById('krucza-gran'), jump = (mad, mean) => ({ hill, wind: { mad }, windSum: mean, airTime: 1, wobble: 0, deviation: 0, strain: 0, sway: 0, distance: hill.K, gate: 10, landing: 'telemark', fall: null, takeoffSpeed: 25 }), pts = (mad, mean) => judgeJump(jump(mad, mean), createRng(1)).windPts;
  assert.equal(pts(true, -60), pts(false, -5)); assert.equal(pts(true, 80), pts(false, 5)); assert.equal(pts(true, 3), pts(false, 3)); assert.ok(pts(false, -14) > pts(false, -5));
});
