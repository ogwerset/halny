// Zegar ladowania dla gracza: ma mowic prawde na kazdej wielkosci skoczni, takze na malej, gdzie prosta po nachyleniu zawyzala dwa razy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, LAND, TUNING, groundIn } from '../src/core/physics.js';
import { human } from '../tools/tasmy.mjs';

for (const [id, most] of [['mossbury', 0.09], ['zajecza-gorka', 0.09], ['krucza-gran', 0.22], ['velika-senca', 0.2], ['przepasc', 0.12]]) test(`${id}: sekunde przed ziemia zegar mowi sekunde`, () => {
  for (let seed = 1; seed <= 6; seed++) {
    const log = []; let down = null; human(id, seed, { by: 'touch', each: (s) => { if (s.phase === 'flight') log.push([s.t, groundIn(s)]); else if (s.airTime && down === null) down = s.t; } });
    for (const left of [1, 0.75, 0.42]) { const [, said] = log.reduce((a, b) => (Math.abs(down - b[0] - left) < Math.abs(down - a[0] - left) ? b : a)); assert.ok(Math.abs(said - left) < most * Math.max(left, 0.5), `ziarno ${seed}, zostalo ${left}, zegar ${said.toFixed(2)}`); }
  }
});

test('kto kliknie w zielonym polu, zdazy z telemarkiem', () => assert.ok(LAND.last - TUNING.telemarkPrep > 10 * DT && LAND.best > LAND.last && LAND.from > LAND.best));
