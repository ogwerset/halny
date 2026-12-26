// Rekordy: ziarno od serwera, jeden wiatr na jeden skok i wynik tylko z zapisu ruchow.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT } from '../src/core/tuning.js';
import { arrive, counts, createSheet, depart, ticket } from '../src/core/ranked.js';
import { roomJump } from '../tools/gracze.mjs';

let n = 0; const random = () => (n = (n * 0.61 + 0.317) % 1), ask = { hill: 'zajecza-gorka', control: 'simple' };
const fly = (seed, more = {}) => roomJump({ hill: ask.hill, control: ask.control, gate: 8, source: { seed }, ...more }, { seed: 3 }), took = (tape) => tape.steps * DT * 1000;

test('ziarno stoi, dopoki gracz z niego nie ruszy, a po skoku jest nowe', () => {
  const s = createSheet(), { seed } = ticket(s, ask, random); assert.equal(ticket(s, ask, random).seed, seed); assert.notEqual(ticket(s, { ...ask, control: 'hard' }, random).seed, seed);
  assert.equal(depart(s, { ...ask, seed: 5 }, 0, random).why, 'ziarno'); const next = depart(s, { ...ask, seed }, 10000, random); assert.ok(next.seed && next.seed !== seed); assert.equal(depart(s, { ...ask, seed: next.seed }, 11000, random).why, 'tempo');
  assert.equal(ticket(s, { hill: 'nie-ma', control: 'simple' }, random), null); assert.equal(depart(s, { hill: ask.hill, control: 'x' }, 0, random).why, 'zle');
});
test('uczciwy skok dostaje wynik raz, a zmienione warunki, cudze ziarno i zly czas nie', () => {
  const go = () => { const s = createSheet(), { seed } = ticket(s, ask, random); depart(s, { ...ask, seed }, 0, random); return { s, seed }; };
  let { s, seed } = go(), tape = fly(seed); const { r } = arrive(s, structuredClone(tape), took(tape) + 200); assert.ok(counts(r) && r.distance > 40, `${r?.distance}`); assert.equal(arrive(s, { ...tape, clock: tape.clock + 1 }, took(tape) + 300).why, 'ziarno', 'drugi, inny skok na tym samym wietrze');
  const cases = [['warunki', (t) => ({ ...t, fair: false })], ['warunki', (t) => ({ ...t, wind: { ...t.wind, custom: { base: 3 } } })], ['warunki', (t) => ({ ...t, assist: 1 })], ['warunki', (t) => ({ ...t, hands: null })], ['wersja', (t) => ({ ...t, physics: 1 })], ['ziarno', (t) => ({ ...t, wind: { seed: 1 } })], ['ziarno', (t) => ({ ...t, control: 'hard' })], ['zle', (t) => ({ ...t, clock: 5 })], ['zle', (t) => ({ ...t, moves: 'x' })], ['zle', (t) => ({ ...t, gate: 'duzo' })]];
  for (const [why, change] of cases) { ({ s, seed } = go()); tape = fly(seed); assert.equal(arrive(s, change(tape), took(tape)).why, why, change.toString()); }
  ({ s, seed } = go()); tape = fly(seed); assert.equal(arrive(s, tape, took(tape) + 9000).why, 'wolno'); ({ s, seed } = go()); assert.equal(arrive(s, tape = fly(seed), 0).why, tape.steps * DT > 12 ? 'szybko' : undefined); for (const t of [null, undefined, 5, {}]) assert.equal(arrive(go().s, t, 0).why, 'ziarno');
});
test('zgubiona odpowiedz nie kasuje rekordu: powtorka dostaje to samo i nic nie zmienia', () => {
  const s = createSheet(), { seed } = ticket(s, ask, random), start = { ...ask, seed }, next = depart(s, start, 0, random); assert.deepEqual(depart(s, start, 1500, random), next); assert.equal(s.going.length, 1); assert.equal(s.going[0].at, 0, 'czas biegnie od pierwszego zgloszenia');
  const tape = fly(seed), first = arrive(s, structuredClone(tape), took(tape) + 200), again = arrive(structuredClone(s), structuredClone(tape), took(tape) + 60000); assert.ok(counts(first.r)); assert.deepEqual(again, first);
  assert.equal(depart(s, start, 60000, random).why, 'ziarno', 'po czasie stare ziarno juz nie rusza'); const t = createSheet(), other = ticket(t, ask, random).seed, late = fly(other); depart(t, { ...ask, seed: other }, 0, random); assert.equal(arrive(t, late, took(late) + 9000).why, 'wolno'); assert.equal(arrive(t, late, took(late)).why, 'wolno', 'odmowa tez zostaje odmowa');
});
