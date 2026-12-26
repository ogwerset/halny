import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStart, windSteady, LIGHT } from '../src/core/start.js';
import { HILLS } from '../src/core/hills.js';
import { createWind } from '../src/core/wind.js';

const run = (s, sec, steady = true) => { for (let t = 0; t < sec; t += 0.05) s.step(0.05, steady); };

test('swiatlo: zolte, zielone na 10 s i czerwone na dobre: kto nie ruszyl, nie dostaje drugiej szansy', () => {
  const s = createStart();
  assert.equal(s.light, 'yellow'); assert.equal(s.go(), false);
  run(s, LIGHT.yellow + 0.1); assert.equal(s.light, 'green'); assert.equal(s.go(), true); assert.equal(s.left, 10);
  run(s, 5); assert.ok(s.left === 5 || s.left === 4, `${s.left}`);
  run(s, 5.1); assert.equal(s.light, 'red'); assert.equal(s.go(), false); assert.equal(s.late, true); assert.equal(s.left, null);
  run(s, 30); assert.equal(s.light, 'red'); assert.equal(s.go(), false);
});
test('zolte czeka na spokojny wiatr, ale nie bez konca', () => {
  const s = createStart();
  run(s, LIGHT.yellow + 1, false); assert.equal(s.light, 'yellow'); assert.equal(s.windy, true);
  s.step(0.05, true); assert.equal(s.light, 'green');
  const long = createStart(); run(long, LIGHT.wait + 0.2, false); assert.equal(long.light, 'green');
});
test('w treningu zielone swieci od razu i nie odlicza', () => {
  const s = createStart({ free: true }); run(s, 60); assert.equal(s.light, 'green'); assert.equal(s.left, null); assert.equal(s.go(), true);
});
test('na kazdej skoczni wiatr miesci sie w korytarzu przez wieksza czesc czasu, ale nie zawsze', () => {
  for (const hill of HILLS) {
    let ok = 0, n = 0;
    for (let seed = 1; seed <= 12; seed++) { const wind = createWind(hill, seed); for (let t = 0; t < 120; t += 1.3) { n++; ok += windSteady(hill, wind, t); } }
    assert.ok(ok / n > 0.6 && ok / n < 0.99, `${hill.id}: ${(ok / n).toFixed(2)}`);
  }
});
