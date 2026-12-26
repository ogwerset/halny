// Zapis ruchow skoku: odtworzony daje ten sam skok co do bitu, a zly zapis nie przechodzi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkTape, judgeTape, playTape } from '../src/core/tape.js';
import { PHYSICS } from '../src/core/tuning.js';
import { WIND_PRESETS } from '../src/core/wind.js';
import { compare } from '../src/game/proba/liczby.js';
import { human } from '../tools/tasmy.mjs';

/** Wszystkie liczby ze stanu skoku, takze polozenie ciala po upadku. */
const numbers = (s) => JSON.stringify(s, (k, v) => (['hill', 'wind', 'events'].includes(k) ? undefined : v));
const again = (tape) => playTape(JSON.parse(JSON.stringify(tape)));

test('kazdy skok odtworzony z zapisu jest co do bitu ten sam', () => {
  let n = 0, falls = 0;
  for (const id of ['zajecza-gorka', 'krucza-gran', 'wielki-orlik']) for (const by of ['key', 'mouse', 'touch']) for (const control of ['simple', 'hard']) for (const more of [{ clock: 7.3 }, { fair: true }, { arcade: true }, { custom: { ...WIND_PRESETS.Halny, wild: { on: false } }, clock: 2 }]) {
    const { s, tape } = human(id, 11 + n, { by, control, ...more }); assert.equal(numbers(again(tape)), numbers(s), `${id} ${by} ${control} ${JSON.stringify(more)}`); n++; falls += !!s.fall;
  }
  assert.ok(n === 72 && falls > 3 && falls < 60, `${n} skokow, ${falls} upadkow`);
});

test('noty z zapisu sa takie same przy kazdym liczeniu, a w uczciwych warunkach sedziowie nie zaleza od gracza', () => {
  const { tape } = human('krucza-gran', 5, { fair: true }), one = judgeTape(tape, again(tape)), two = judgeTape(tape, again(tape)); assert.deepEqual(one, two); assert.ok(one.total > 50);
});

test('zly zapis nie jest skokiem', () => {
  const { tape } = human('krucza-gran', 5, { fair: true }), bad = (change) => checkTape({ ...structuredClone(tape), ...change }); assert.equal(checkTape(tape), null);
  for (const change of [{ physics: PHYSICS + 1 }, { hill: 'nie-ma' }, { steps: 1e9 }, { steps: 0 }, { wind: {} }, { assist: 1 }, { clock: 3 }, { arcade: true }, { moves: [[5, 'push'], [4, 'push']] }, { moves: [[5, 'constructor']] }, { moves: [[5, 'to', { y: null }]] }, { moves: [[5, 'to', { gate: 9 }]] }, { moves: [[5, 'to', { y: 50 }]] }, { moves: [[5, 'to', { ky: 0.5 }]] }, { moves: [[5, 'to', { by: 'bot' }]] }]) assert.ok(bad(change), JSON.stringify(change));
  assert.throws(() => playTape({ ...tape, physics: 0 }));
});

test('numer fizyki: zestaw do porownania przegladarek daje te same liczby', () => {
  // Nie przeszlo po zmianie fizyki? Podnies PHYSICS w core/tuning.js i uruchom node tools/tasmy.mjs.
  const { tapes, answers } = JSON.parse(readFileSync(new URL('../src/game/proba/tasmy.json', import.meta.url))), r = compare(tapes, answers);
  assert.deepEqual(r.wrong, []); assert.equal(r.exact, r.all); assert.equal(tapes[0].physics, PHYSICS);
});
