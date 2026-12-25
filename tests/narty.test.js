// Modele nart: kazdy da sie wybrac i narysowac, a rywale nie jada wszyscy na tym samym.
import assert from 'node:assert/strict';
import test from 'node:test';
import { RIVALS } from '../src/core/competition.js';
import { MARKI } from '../src/game/marki.js';
import { NARTY, nartyOf, nartyRywala } from '../src/game/narty.js';
import { read } from '../src/game/store.js';

test('co najmniej dziesiec modeli od co najmniej pieciu producentow, z istniejacymi znakami', () => {
  assert.ok(NARTY.length >= 10); assert.equal(new Set(NARTY.map((m) => m.id)).size, NARTY.length); assert.ok(new Set(NARTY.map((m) => m.brand)).size >= 5);
  for (const m of NARTY) for (const id of [m.brand, ...m.tags]) assert.ok(MARKI[id], `${m.id}: ${id}`);
});
test('stary zapis bez nart i nieznany model daja pierwszy, a wybrany zostaje', () => {
  assert.equal(read(JSON.stringify({ v: 3, name: 'x' })).skis, NARTY[0].id); assert.equal(nartyOf('czego nie ma'), NARTY[0]); assert.equal(read(JSON.stringify({ v: 3, skis: 'volt' })).skis, 'volt');
});
test('rywale maja rozne narty, sasiedzi na liscie zawsze inne', () => {
  const on = RIVALS.map((r) => nartyRywala(Number(r.id.slice(1))).id); assert.ok(new Set(on).size >= 10); for (let i = 1; i < on.length; i++) assert.notEqual(on[i], on[i - 1]);
});
