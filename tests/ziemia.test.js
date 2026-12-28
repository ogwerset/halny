// Kiedy na telefonie wchodzi menu ladowania: na kazdej skoczni tyle samo przed ziemia.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BY_SIZE } from '../src/core/hills.js';
import { LAND, timeToGround } from '../src/core/physics.js';
import { chooseGate } from '../src/core/pilot.js';
import { createWind } from '../src/core/wind.js';
import { createGround } from '../src/game/ui/ziemia.js';
import { playJump } from '../tools/players.mjs';

const every = 8; // 240 Hz fizyki, obraz 30 klatek jak telefon na oszczedzaniu baterii
test('menu ladowania wchodzi 0,75-1,35 s przed ziemia, zostawia czas na dotkniecie i nie mruga', () => {
  for (const hill of BY_SIZE) for (const more of [{}, { delay: 0.3, to: -0.05 }, { delay: 0.3, to: -0.4 }]) for (const seed of [1, 4]) {
    const wind = () => createWind(hill, seed), ground = createGround(), log = []; let n = 0;
    const s = playJump(hill, wind(), { gate: chooseGate(hill, wind()), ...more, each: (s) => { if (s.phase !== 'flight' || n++ % every) return; const f = { phase: 'flight', air: s.airTime, height: s.height, ttg: timeToGround(s) }; log.push([f.air, ground.update(f, LAND.air).near, f.ttg]); } });
    const i = log.findIndex((x) => x[1]), end = log.at(-1)[0]; assert.ok(i > 0, `${hill.id}: nie weszlo`);
    if (s.fall !== 'stall') assert.ok(end - log[i][0] > 0.75 && end - log[i][0] < 1.35, `${hill.id}: ${(end - log[i][0]).toFixed(2)} s`); // upadek na plecy w powietrzu konczy lot wczesniej
    const late = log.findIndex((x, k) => k > i && x[2] < LAND.last); assert.ok(log[late][0] - log[i][0] > 0.45, `${hill.id}: na dotkniecie ${(log[late][0] - log[i][0]).toFixed(2)} s`);
    assert.ok(log.slice(i).every((x) => x[1]), `${hill.id}: mrugnelo`);
  }
});

test('gdy podmuch uniesie skoczka znad zeskoku, menu sie chowa, a nowy skok zaczyna bez niego', () => {
  const g = createGround(), at = (air, height, ttg, phase = 'flight') => g.update({ phase, air, height, ttg }, LAND.air).near;
  assert.equal(at(0.5, 2, 0.4), false); assert.equal(at(1, 2, 0.4), true); assert.equal(at(1.2, 9, 3), false); assert.equal(at(1.3, 9, 99), false); assert.equal(at(3, 2, 0.4), true); assert.equal(at(0, 0, 9, 'gate'), false); assert.equal(at(0.3, 2, 0.4), false);
});
