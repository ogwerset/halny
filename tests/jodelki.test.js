// Jodelki na zeskoku: rzad przy kazdej tablicy z odlegloscia, poza malowanymi K i HS, na kazdej skoczni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';
import { createRng } from '../src/core/rng.js';
import * as ground from '../src/game/world/ground.js';
import { rows } from '../src/game/world/night/jodelki.js';
import { metreSpan, metreStep, signScale } from '../src/game/world/night/snow.js';

test('kazda skocznia ma rzedy jodelek co 10 m (mala co 5, gigant co 50), a na K i HS ich nie ma', () => {
  for (const hill of HILLS) {
    const spots = rows(hill, ground, createRng(1)), big = signScale(hill), by = metreStep(hill), [from, to] = metreSpan(hill); let lines = 0;
    for (let d = from; d <= to; d += by) {
      const x = hill.xAt(d), half = ground.slopeHalfWidth(hill, x), here = spots.filter(([a]) => Math.abs(a - x) < 0.5 * big), painted = Math.min(Math.abs(d - hill.K), Math.abs(d - hill.HS)) < 2 * big;
      if (painted) { assert.equal(here.length, 0, `${hill.id} ${d} m`); continue; }
      lines++; assert.ok(here.length >= 12, `${hill.id} ${d} m: ${here.length} galazek`);
      const z = here.map(([, side]) => side).sort((a, b) => a - b); assert.ok(z[0] > -half && z.at(-1) < half && z.at(-1) - z[0] > 2 * half - 5 * big, `${hill.id} ${d} m: od bandy do bandy`);
      assert.ok(Math.max(...z.slice(1).map((v, i) => v - z[i])) < 3 * big, `${hill.id} ${d} m: dziura w rzedzie`);
    }
    assert.ok(lines >= 4 && spots.length < 900, `${hill.id}: ${lines} rzedow, ${spots.length} galazek`);
  }
});
