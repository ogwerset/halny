// Kraje, flagi i sponsorzy: wszystko, czego uzywaja zawodnicy i bandy, musi istniec.
import assert from 'node:assert/strict';
import test from 'node:test';
import { RIVALS } from '../src/core/competition.js';
import { HILLS } from '../src/core/hills.js';
import { COUNTRIES } from '../src/game/countries.js';
import { FLAGI } from '../src/game/flagi.js';
import { sponsorsOf } from '../src/game/jumper/graphics.js';
import { HASLA } from '../src/game/hasla.js';
import { MARKI } from '../src/game/marki.js';
import { siteOf } from '../src/game/sites.js';
import { polaBandy } from '../src/game/world/night/arena.js';
import { judgesOf } from '../src/game/ui/znak.js';

test('kazdy zawodnik ma flage, barwy kraju i trzech roznych sponsorow', () => {
  assert.equal(new Set(RIVALS.map((r) => r.name)).size, 49); assert.deepEqual(RIVALS.map((r) => r.id), RIVALS.map((_, i) => `r${i}`)); // po id licza sie zapisane puchary
  for (const r of [...RIVALS, { id: 'player', country: 'POL' }]) { assert.ok(FLAGI[r.country] && COUNTRIES[r.country], r.name); const own = sponsorsOf(r.id); assert.equal(new Set(own).size, 3, r.id); for (const id of own) assert.ok(MARKI[id], id); }
});
test('kazda skocznia ma wlasny zestaw sponsorow, a sedziowie piec roznych flag', () => {
  assert.equal(new Set(HILLS.map((h) => siteOf(h).boards.brands.join())).size, HILLS.length);
  for (const h of HILLS) { for (const id of siteOf(h).boards.brands) assert.ok(MARKI[id], `${h.id}: ${id}`); const judges = judgesOf(h); assert.equal(new Set(judges).size, 5); for (const c of judges) assert.ok(FLAGI[c]); }
});
test('kazde haslo i kazdy znak na bandach odcina sie od swojego tla', () => {
  const jasnosc = (hex) => { const v = parseInt(hex.slice(1), 16); return ((v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255; };
  for (const h of HILLS) for (const { id, back, ink, words, accent } of polaBandy(siteOf(h).boards)) { assert.ok(!words || HASLA[words], words); for (const on of [ink ?? MARKI[id].ink, ...(accent ? [accent] : [])]) assert.ok(Math.abs(jasnosc(on) - jasnosc(back)) > 0.2, `${h.id}: ${words ?? id} ${on} na ${back}`); }
});
