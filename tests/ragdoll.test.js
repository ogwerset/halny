// Wywrotka: cialo jako stawy z masa. Pilnuje, zeby zderzenia nie dodawaly energii, kosci trzymaly dlugosc, a nic nie wchodzilo pod snieg.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hillById, HILLS } from '../src/core/hills.js';
import { chooseGate } from '../src/core/pilot.js';
import { DT, step } from '../src/core/physics.js';
import { INDEX, POINTS, RADIUS } from '../src/core/ragdoll.js';
import { createWind } from '../src/core/wind.js';
import { playJump } from '../tools/players.mjs';

const KINDS = { 'przez dzioby': { hold: -1 }, 'na plecy': { hold: 1 }, 'bez ladowania': { land: 0 }, 'za pozno': { land: 0.12 } };
const G = 9.81, dist = (p, a, b) => Math.hypot(...[0, 1, 2].map((k) => p[INDEX[a] * 3 + k] - p[INDEX[b] * 3 + k]));
/** Skok zakonczony upadkiem, dokrecony do bezruchu. each po kazdym kroku na sniegu. */
function crash(hill, player, seed, each = () => {}) {
  const s = playJump(hill, createWind(hill, seed), { gate: chooseGate(hill, 0), ...player });
  assert.ok(s.fall && s.doll, 'mial byc upadek');
  for (let i = 0; i < 9000 && !s.done; i++) { step(s, 0); each(s); }
  return s;
}
const K122 = hillById('krucza-gran');

for (const [name, player] of Object.entries(KINDS)) test(`${name}: kosci trzymaja dlugosc, cialo nie wchodzi pod snieg i nie dostaje energii znikad`, () => {
  for (const seed of [1, 2, 3, 4]) {
    let last = Infinity;
    const s = crash(K122, player, seed, ({ doll: d, hill, stopped }) => {
      if (stopped !== false) return;
      for (const [a, b, l] of [['hipL', 'kneeL', 0.42], ['kneeR', 'ankleR', 0.4], ['pelvis', 'neck', 0.497], ['shoulderL', 'elbowL', 0.288]]) assert.ok(Math.abs(dist(d.p, a, b) - l) < 0.05, `${a}-${b}: ${dist(d.p, a, b).toFixed(3)} m`);
      for (let i = 0; i < POINTS.length; i++) assert.ok(d.p[i * 3 + 1] - hill.floor(d.p[i * 3]) > -0.03 + RADIUS[i] * 0.5, `${POINTS[i][0]} pod sniegiem`);
      let energy = 0; for (let i = 0; i < POINTS.length; i++) energy += POINTS[i][4] * (0.5 * (d.v[i * 3] ** 2 + d.v[i * 3 + 1] ** 2 + d.v[i * 3 + 2] ** 2) + G * d.p[i * 3 + 1]);
      assert.ok(energy < last + 5, `energia wzrosla o ${(energy - last).toFixed(1)} J`); last = energy;
    });
    assert.ok(s.v === 0 && s.landedT < 16.1);
  }
});
test('szybszy upadek niesie dalej, a z plaskiego uderzenia cialo odbija sie najwyzej na metr z kawalkiem', () => {
  let high = 0;
  const slide = (hill, seed) => { const s = crash(hill, KINDS['bez ladowania'], seed, (j) => { if (j.landedT > 0.2) high = Math.max(high, j.doll.com[1] - hill.floor(j.doll.com[0])); }); return s.x - hill.xAt(s.distance); };
  const small = [1, 2, 3].map((i) => slide(HILLS[0], i)), big = [1, 2, 3].map((i) => slide(hillById('przepasc'), i)), sum = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  assert.ok(sum(big) > sum(small) + 20, `${sum(small)} ${sum(big)}`);
  assert.ok(high < 4, `${high} m`);
});
test('ten sam skok przewraca sie zawsze tak samo', () => {
  const [a, b] = [1, 2].map(() => crash(K122, KINDS['przez dzioby'], 5));
  assert.deepEqual([...a.doll.p], [...b.doll.p]);
  assert.equal(a.t, b.t);
});
test('przy mocnym upadku narty wypinaja sie z wiazan', () => {
  const free = [1, 2, 3, 4, 5, 6].map((i) => crash(K122, KINDS['przez dzioby'], i).doll.free.filter(Boolean).length);
  assert.ok(free.filter((n) => n > 0).length >= 4, free.join(' '));
});
test('upadek z nieba miesci sie w czasie jednej klatki obrazu', () => {
  const s = playJump(K122, createWind(K122, 1), { gate: chooseGate(K122, 0), hold: -1 }), from = performance.now(); let n = 0;
  while (!s.done && n < 2400) { step(s, 0); n++; }
  assert.ok(((performance.now() - from) / n) * (1 / 60 / DT) < 4, 'ponad 4 ms na klatke');
});
