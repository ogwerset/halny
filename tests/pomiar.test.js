// Pomiar plynnosci: zwalniajacy zegar telefonu nie moze udawac, ze kazda wylaczona rzecz cos oszczedza.
import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, pace, summary } from '../src/game/perf.js';

test('zegar karty, ktory zwalnia w trakcie pomiaru, nie zmienia wyniku porownania', () => {
  let t = 0; const cost = { false: 40, true: 30 }, turns = [false, true, true, false].map((off) => [off, Array.from({ length: 4 }, () => cost[off] + 0.8 * t++)]);
  const { all, saved } = compare(turns); assert.ok(Math.abs(saved - 10) < 2.5, `${saved}`); assert.ok(all > 40 && all < 56, `${all}`);
  t = 0; const same = compare([false, true, true, false].map((off) => [off, Array.from({ length: 4 }, () => 40 + 0.8 * t++)])); assert.ok(Math.abs(same.saved) < 2.5, `${same.saved}`);
});
test('przebieg skoku w kawalkach po 2 s', () => {
  assert.deepEqual(pace([...Array(34).fill(59), ...Array(120).fill(1000 / 60)]), [17, 60]); assert.deepEqual(pace([16]), []); assert.equal(summary([3, 1, 2]).median, 2);
});
