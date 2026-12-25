import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';
import { factors, meterValue, windPoints } from '../src/core/scoring.js';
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
