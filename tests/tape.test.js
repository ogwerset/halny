// Zapis ruchow skoku: odtworzony daje ten sam skok co do bitu, a zly zapis nie przechodzi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkTape, finishTape, judgeTape, playTape } from '../src/core/tape.js';
import { settled } from '../src/core/coast.js';
import { judgeJump } from '../src/core/scoring.js';
import { hillById } from '../src/core/hills.js';
import { chooseGate } from '../src/core/pilot.js';
import { createRng } from '../src/core/rng.js';
import { playJump } from '../tools/players.mjs';
import { PHYSICS } from '../src/core/tuning.js';
import { WIND_PRESETS, createWind } from '../src/core/wind.js';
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

test('oba przyciski myszy: drugi zaraz po pierwszym zmienia telemark na dwie nogi, spozniony juz nie', () => {
  const { tape } = human('krucza-gran', 5, { fair: true }), at = tape.moves.findIndex((m) => m[1] === 'land'), from = tape.moves[at][0]; assert.equal(tape.moves[at][2], 'telemark');
  const both = (after) => again({ ...tape, moves: [...tape.moves, [from + after, 'both']].sort((a, b) => a[0] - b[0]) }); // 240 krokow na sekunde
  assert.equal(checkTape({ ...tape, moves: [...tape.moves, [from + 24, 'both']].sort((a, b) => a[0] - b[0]) }), null); assert.equal(again(tape).landing, 'telemark');
  const early = both(24), late = both(90); assert.equal(early.landing, 'parallel'); assert.equal(late.landing, 'telemark'); assert.ok(Math.abs(early.distance - again(tape).distance) < 0.01);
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

test('klikniecie po ladowaniu: reszte skoku dojezdza gra, a caly zapis daje potem ten sam skok', () => {
  let shaky = 0;
  for (const id of ['zajecza-gorka', 'krucza-gran']) for (const control of ['simple', 'hard']) for (let seed = 1; seed <= 6; seed++) {
    const { tape } = human(id, seed, { by: 'key', control, fair: true }); let down = 0; playTape(tape, (s, n) => { if (!down && s.phase === 'outrun' && s.landedT > 0.4) down = n; }); if (!down) continue;
    const cut = { ...structuredClone(tape), steps: down, moves: tape.moves.filter(([n]) => n <= down) }, { tape: whole, jump } = finishTape(cut);
    assert.ok(settled(jump) && whole.steps > down); assert.equal(checkTape(whole), null); assert.equal(numbers(again(whole)), numbers(jump), `${id} ${control} ${seed}`); shaky += !!jump.fall;
  }
  assert.ok(shaky < 4, `${shaky} upadkow`);
});
test('wybicie na najezdzie to 0 punktow, a zwykle spoznienie albo pospiech tylko skraca skok', () => {
  for (const id of ['mglawy-zleb', 'krucza-gran', 'lodospad']) for (const [tau, zero] of [[0.7, true], [1.5, true], [0.4, false], [0.26, false], [0.1, false]]) {
    const hill = hillById(id), s = playJump(hill, createWind(hill, 3), { gate: chooseGate(hill, 0), tau, perfect: true }), r = judgeJump(s, createRng(1));
    assert.equal(r.void === 'early', zero, `${id} ${tau}`); if (zero) assert.equal(r.total, 0); else assert.ok(r.total > 0, `${id} ${tau}`); if (zero) assert.deepEqual([r.distance, r.style], [0, 0]);
  }
});
