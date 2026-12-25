// Kraje, flagi i sponsorzy: wszystko, czego uzywaja zawodnicy i bandy, musi istniec.
import assert from 'node:assert/strict';
import test from 'node:test';
import { RIVALS } from '../src/core/competition.js';
import { HILLS } from '../src/core/hills.js';
import { COUNTRIES } from '../src/game/countries.js';
import { FLAGI } from '../src/game/flagi.js';
import { sponsorsOf } from '../src/game/jumper/graphics.js';
import { MARKI } from '../src/game/marki.js';
import { siteOf } from '../src/game/sites.js';
import { judgesOf } from '../src/game/ui/znak.js';

test('kazdy zawodnik ma flage, barwy kraju i trzech roznych sponsorow', () => {
  assert.equal(new Set(RIVALS.map((r) => r.name)).size, 23); assert.deepEqual(RIVALS.map((r) => r.id), RIVALS.map((_, i) => `r${i}`)); // po id licza sie zapisane puchary
  for (const r of [...RIVALS, { id: 'player', country: 'POL' }]) { assert.ok(FLAGI[r.country] && COUNTRIES[r.country], r.name); const own = sponsorsOf(r.id); assert.equal(new Set(own).size, 3, r.id); for (const id of own) assert.ok(MARKI[id], id); }
});
test('kazda skocznia ma wlasny zestaw sponsorow, a sedziowie piec roznych flag', () => {
  assert.equal(new Set(HILLS.map((h) => siteOf(h).boards.brands.join())).size, HILLS.length);
  for (const h of HILLS) { for (const id of siteOf(h).boards.brands) assert.ok(MARKI[id], `${h.id}: ${id}`); const judges = judgesOf(h); assert.equal(new Set(judges).size, 5); for (const c of judges) assert.ok(FLAGI[c]); }
});
