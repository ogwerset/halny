// Jodelki na zeskoku: rzad przy kazdej tablicy z odlegloscia, poza malowanymi K i HS, na kazdej skoczni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';
import { createRng } from '../src/core/rng.js';
import * as ground from '../src/game/world/ground.js';
import { rowStep, rows } from '../src/game/world/night/jodelki.js';
import { metreSpan, metreStep } from '../src/game/world/night/snow.js';

test('kazda skocznia ma rowne rzedy jodelek od bandy do bandy, takze przy kazdej tablicy z liczba, a na K i HS ich nie ma', () => {
  for (const hill of HILLS) {
    const spots = rows(hill, ground, createRng(1)), by = rowStep(hill), [from, to] = metreSpan(hill); let lines = 0;
    assert.equal(metreStep(hill) % by, 0, `${hill.id}: tablica bez rzedu`);
    for (let d = from; d <= to; d += by) {
      const x = hill.xAt(d), half = ground.slopeHalfWidth(hill, x), here = spots.filter(([a]) => Math.abs(a - x) < 0.3), painted = Math.min(Math.abs(d - hill.K), Math.abs(d - hill.HS)) < 1.6;
      if (painted) { assert.equal(here.length, 0, `${hill.id} ${d} m`); continue; }
      if (!here.length) { assert.ok(Math.min(Math.abs(d - hill.K), Math.abs(d - hill.HS)) < 6, `${hill.id} ${d} m: brak rzedu`); continue; }
      lines++; const z = here.map(([, side]) => side).sort((a, b) => a - b);
      assert.ok(z[0] > -half && z.at(-1) < half && z.at(-1) - z[0] > 2 * half - 3, `${hill.id} ${d} m: od bandy do bandy`);
      assert.ok(Math.max(...z.slice(1).map((v, i) => v - z[i])) < 3, `${hill.id} ${d} m: dziura w rzedzie`);
    }
    assert.ok(lines >= 4 && spots.length < 9000, `${hill.id}: ${lines} rzedow, ${spots.length} galazek`);
  }
});
