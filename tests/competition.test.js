import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';
import { createCompetition, advance, submitPlayer, ranking, startTime, FINALISTS } from '../src/core/competition.js';
import { pilotJump } from '../src/core/pilot.js';

const play = (hill, seed, skill) => {
  const c = createCompetition(hill, { name: 'Test' }, seed);
  advance(c);
  while (!c.finished) {
    submitPlayer(c, pilotJump(hill, c.wind, { gate: c.gate, skill, startTime: startTime(c) }));
    advance(c);
  }
  return c;
};
for (const hill of HILLS) {
  test(`${hill.name}: pelny konkurs dobiega konca`, () => {
    const c = play(hill, 11, 1);
    const r = ranking(c);
    assert.equal(r.length, 24);
    assert.equal(r.filter((e) => e.jumps.length === 2).length, FINALISTS);
    for (let i = 1; i < FINALISTS; i++) assert.ok(r[i - 1].total >= r[i].total);
    for (const e of r) for (const j of e.jumps) {
      assert.ok(Number.isFinite(j.total) && j.notes.length === 5);
      assert.ok(j.notes.every((n) => n >= 0 && n <= 20 && n * 2 === Math.round(n * 2)));
    }
  });
}
test('dobry gracz moze wygrac, a slaby odpada', () => {
  const place = (skill) => [1, 2, 3, 4, 5, 6, 7, 8].map((s) => ranking(play(HILLS[2], s, skill)).findIndex((e) => e.player) + 1);
  const good = place(1), bad = place(0.3);
  assert.ok(Math.min(...good) <= 2, `miejsca: ${good}`);
  assert.ok(bad.reduce((a, b) => a + b) / 8 > 14, `miejsca: ${bad}`);
});
test('to samo ziarno daje te same wyniki', () => {
  assert.deepEqual(ranking(play(HILLS[0], 5, 0.9)).map((e) => e.total), ranking(play(HILLS[0], 5, 0.9)).map((e) => e.total));
});
