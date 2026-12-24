import test from 'node:test';
import assert from 'node:assert/strict';
import { hillById } from '../src/core/hills.js';
import { moodOf, onStairs, STAND, waveOf } from '../src/game/world/night/people.js';
import { boardText } from '../src/game/world/night/screen.js';

const hill = hillById('krucza-gran');
const landed = (distance, more = {}) => ({ phase: 'outrun', distance, x: hill.xAt(distance), landedT: 1, wind: 0, fall: null, ...more });
const sum = ([up, clap, grief]) => up + clap + grief;

test('rekordowy skok podnosi rece trybunom, krotki dostaje tylko brawa', () => {
  const far = moodOf(landed(hill.HS), hill, 1).after, short = moodOf(landed(hill.K * 0.75), hill, 1).after;
  assert.ok(far[0] > 0.6, `rece w gorze po rekordzie ${far[0]}`); assert.ok(short[0] < 0.1, `rece w gorze po krotkim ${short[0]}`); assert.ok(short[1] > 0.25, 'brawa po krotkim');
});
test('po upadku trybuny lapia sie za glowe, a potem bija brawo', () => {
  const fall = { cause: 'late' }, first = moodOf(landed(120, { fall, phase: 'crash' }), hill, 1).after, later = moodOf(landed(120, { fall, phase: 'crash' }), hill, 8).after;
  assert.ok(first[2] > 0.5 && first[0] === 0 && first[1] === 0); assert.ok(later[2] === 0 && later[1] > 0.4);
});
test('upadek widzi cala trybuna w niecale dwie sekundy, takze na najwiekszej skoczni', () => {
  for (const id of ['sorholm', 'krucza-gran', 'wielki-orlik']) {
    const h = hillById(id), x = h.xAt(h.K * 0.6), f = { phase: 'crash', fall: { cause: 'late' }, x, distance: h.K * 0.6 }, [from, far] = waveOf(f, h, 1.8);
    assert.ok(from + far > h.endX - 20 || far > 250, `${id}: fala doszla do ${Math.round(from + far)} m`);
  }
  assert.ok(waveOf({ phase: 'flight', x: 50 }, hill, 0)[1] < 0, 'w locie nikt jeszcze nie reaguje');
});
test('w locie napiecie rosnie z odlegloscia, a po skoku radosc opada', () => {
  const at = (k) => moodOf({ phase: 'flight', x: hill.n * k, fall: null }, hill, 0).before[0];
  assert.ok(at(0.2) < at(0.8) && at(0.8) < at(1)); assert.ok(moodOf(landed(130), hill, 20).after[0] < moodOf(landed(130), hill, 1).after[0] * 0.4);
});
test('nastroje nigdy nie obsadzaja wiecej ludzi, niz stoi na trybunach', () => {
  for (const phase of ['gate', 'inrun', 'flight', 'outrun', 'crash']) for (const d of [60, 122, 150]) for (const since of [0, 1, 5, 60]) for (const extra of [0, 1]) for (const fall of [null, { cause: 'late' }]) {
    const { before, after } = moodOf(landed(d, { phase, fall }), hill, since, extra); assert.ok(sum(before) <= 1 && sum(after) <= 1, `${phase} ${d} ${since} ${extra}`);
  }
});
test('na schodach nikt nie stoi, a schodow jest najwyzej jedna dziesiata trybuny', () => {
  let stairs = 0; for (let d = 0; d < 130; d += 0.1) stairs += onStairs(d) ? 0.1 : 0;
  assert.ok(onStairs(0) && onStairs(STAND.aisle) && !onStairs(STAND.aisle / 2)); assert.ok(stairs / 130 < 0.11);
});
test('telebim pokazuje wiatr przed skokiem i prawdziwa odleglosc po nim', () => {
  assert.deepEqual(boardText({ phase: 'gate', wind: 0.8 }, hill), ['WIATR POD NARTY', '0,8 m/s']); assert.deepEqual(boardText({ phase: 'gate', wind: -1.22 }, hill), ['WIATR W PLECY', '1,2 m/s']);
  assert.deepEqual(boardText(landed(131.5), hill), ['ODLEGŁOŚĆ', '131,5 m']);
});
