import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';
import { createCompetition, advance, finishRound, submitPlayer, ranking, startTime, scoreCup, cupRanking, CUP_POINTS, FINALISTS } from '../src/core/competition.js';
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
test('po 1. serii tabela zna tylko pierwsze skoki', () => {
  const hill = HILLS[2], places = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const c = createCompetition(hill, { name: 'Test' }, seed);
    advance(c);
    const { round } = c;
    submitPlayer(c, pilotJump(hill, c.wind, { gate: c.gate, skill: 1 - (seed % 5) * 0.1, startTime: startTime(c) }));
    finishRound(c, round);
    assert.ok(c.entries.every((e) => e.jumps.length === 1), `ziarno ${seed}: ktos skoczyl juz w 2. serii`);
    const shown = ranking(c).findIndex((e) => e.player) + 1;
    const real = [...c.entries].sort((a, b) => b.jumps[0].total - a.jumps[0].total).findIndex((e) => e.player) + 1;
    assert.equal(shown, real, `ziarno ${seed}`);
    places.add(shown);
    advance(c);
    assert.ok(c.finished ? shown > FINALISTS : c.order[c.index].player);
  }
  assert.ok(places.size > 5, `podejrzanie malo roznych miejsc: ${[...places]}`);
});
test('dokonczenie serii nie zmienia wyniku zawodow', () => {
  const run = (stop) => {
    const hill = HILLS[1], c = createCompetition(hill, { name: 'Test' }, 21);
    advance(c);
    while (!c.finished) { const { round } = c; submitPlayer(c, pilotJump(hill, c.wind, { gate: c.gate, startTime: startTime(c) })); if (stop) finishRound(c, round); advance(c); }
    return ranking(c).map((e) => [e.id, e.total]);
  };
  assert.deepEqual(run(true), run(false));
});
test('klasyfikacja pucharu sumuje punkty z konkursow', () => {
  const cup = { round: 0, points: {} }, c = play(HILLS[0], 3, 1);
  scoreCup(cup, c); scoreCup(cup, c);
  const rows = cupRanking(cup, 'Test');
  assert.equal(cup.round, 2);
  assert.deepEqual([rows.length, rows[0].id, rows[0].points, rows[23].points], [24, ranking(c)[0].id, 2 * CUP_POINTS[0], 2 * CUP_POINTS[23]]);
});
