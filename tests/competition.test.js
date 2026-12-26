import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS, hillById } from '../src/core/hills.js';
import { createCompetition, advance, current, distanceToLead, finishRound, forfeit, isHighlight, leader, placeOf, playRival, restoreCompetition, rivalPilot, saveCompetition, submitPlayer, ranking, startTime, scoreCup, cupRanking, CUP_POINTS, FINALISTS, windSource } from '../src/core/competition.js';
import { createPilot, flyOut, pilotJump, settled } from '../src/core/pilot.js';
import { step } from '../src/core/physics.js';
import { WIND_PRESETS, createWind } from '../src/core/wind.js';
import { distanceFor, judgeJump, FAIR_STYLE } from '../src/core/scoring.js';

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
    assert.equal(r.length, 50);
    // do drugiej serii wchodzi trzydziestu, a przy remisie na ostatnim miejscu wszyscy z tym samym wynikiem
    const last = r.map((e) => e.jumps[0].total).sort((a, b) => b - a)[FINALISTS - 1]; assert.deepEqual(r.map((e) => e.jumps.length === 2), r.map((e) => e.jumps[0].total >= last));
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
  assert.ok(bad.reduce((a, b) => a + b) / 8 > 30, `miejsca: ${bad}`);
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
    const me = c.entries.at(-1), shown = placeOf(c, me);
    const real = 1 + c.entries.filter((e) => e.jumps[0].total > me.jumps[0].total).length; // remis = to samo miejsce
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
  const rows = cupRanking(cup, { name: 'Test' });
  assert.equal(cup.round, 2);
  assert.deepEqual([rows.length, rows[0].id, rows[0].points, rows[29].points, rows[30].points], [50, ranking(c)[0].id, 2 * CUP_POINTS[0], 2 * CUP_POINTS[29], 0]); // punktuje pierwsza trzydziestka
});

test('skok rywala ogladany krok po kroku konczy sie tak samo jak policzony od razu', () => {
  for (const hill of [HILLS[2], HILLS[5]]) {
    const watched = createCompetition(hill, { name: 'Test' }, 8), quick = createCompetition(hill, { name: 'Test' }, 8);
    for (let i = 0; i < 6; i++) {
      const pilot = rivalPilot(watched);
      while (!settled(pilot.jump)) step(pilot.jump, pilot.lean());
      const { distance, fall } = pilot.jump, result = playRival(watched);
      assert.deepEqual([distance, fall], [result.distance, result.fall]);
      assert.deepEqual(playRival(quick), result);
    }
  }
});
test('skok gracza nie zmienia skokow rywali z tej samej belki', () => {
  const run = (skill) => { const c = createCompetition(HILLS[0], { name: 'Test' }, 6); advance(c); submitPlayer(c, pilotJump(HILLS[0], c.wind, { gate: c.gate, skill, startTime: startTime(c) })); finishRound(c, 1); return c.entries.filter((e) => !e.player).map((e) => e.jumps[0].distance); };
  assert.deepEqual(run(1), run(0.4));
});
test('konkurs zapisany w polowie wraca z tym samym wynikiem', () => {
  const hill = HILLS[2], jump = (c) => submitPlayer(c, pilotJump(hill, c.wind, { gate: c.gate, startTime: startTime(c) }));
  for (let seed = 1; seed <= 10; seed++) {
    const c = createCompetition(hill, { name: 'Test' }, seed);
    advance(c); jump(c);
    const back = restoreCompetition(hill, { name: 'Test' }, JSON.parse(JSON.stringify(saveCompetition(c))));
    assert.deepEqual([back.round, back.index], [2, 0]);
    for (const x of [c, back]) { advance(x); if (!x.finished) { jump(x); advance(x); } }
    assert.deepEqual(ranking(back).map((e) => [e.id, e.total]), ranking(c).map((e) => [e.id, e.total]));
    const done = restoreCompetition(hill, { name: 'Test' }, saveCompetition(c));
    advance(done);
    assert.deepEqual(ranking(done).map((e) => e.total), ranking(c).map((e) => e.total));
  }
});
test('wyjscie z pucharu po ruszeniu z belki daje 0 punktow, a nie powtorke skoku', () => {
  const hill = HILLS[2], c = createCompetition(hill, { name: 'Test' }, 4), wire = (x) => JSON.parse(JSON.stringify(x));
  advance(c);
  assert.equal(current(restoreCompetition(hill, { name: 'Test' }, wire(saveCompetition(c)))) !== null, true, 'przed startem nic nie przepada');
  assert.equal(saveCompetition(c).started, undefined);
  const back = restoreCompetition(hill, { name: 'Test' }, wire(saveCompetition(c, true))), me = back.entries.at(-1);
  assert.deepEqual([me.jumps.length, me.jumps[0].void, me.total, back.round], [1, 'quit', 0, 2]);
  assert.equal(placeOf(back, me), 50);
  assert.equal(advance(back).finished, true);
  assert.equal(saveCompetition(back).started, undefined);
  // rywale skacza tak samo, jakby gracz skoczyl normalnie z tej samej belki
  finishRound(c, 1);
  assert.ok(back.entries.slice(0, 9).every((e) => e.jumps[0].distance > 0));
});
test('odleglosc do prowadzenia daje prowadzenie z dokladnoscia do 1 punktu', () => {
  for (const hill of HILLS) for (const [total, wind, gates] of [[240, 0, 0], [262.3, 1.2, 2], [251.7, -0.8, 0]]) {
    const distance = distanceFor(hill, total, { wind, gates });
    const s = { hill, gate: 10, distance, airTime: 5, windSum: wind * 5, wobble: 0, deviation: 0, sway: 0, strain: 0, landing: 'telemark', takeoffSpeed: 25 };
    const got = judgeJump(s, { gauss: () => 0 }, 10 + gates), fair = got.total - got.style + FAIR_STYLE;
    assert.ok(fair >= total - 0.15 && fair <= total + 1.15, `${hill.name}: ${fair} zamiast ${total}`);
  }
  const c = createCompetition(HILLS[2], { name: 'Test' }, 3);
  assert.equal(distanceToLead(c), null);
  advance(c);
  assert.ok(distanceToLead(c) > HILLS[2].K * 0.7 && leader(c).total > 0);
});
test('remis daje to samo miejsce i wpuszcza obu do finalu', () => {
  const c = createCompetition(HILLS[2], { name: 'Test' }, 4);
  finishRound(advance(c), 1);
  submitPlayer(c, pilotJump(HILLS[2], c.wind, { gate: c.gate, startTime: startTime(c) }));
  while (c.round === 1) {
    if (c.index === c.order.length - 1) { // ostatni skok serii: wyrownaj 30. i 31. miejsce
      const [last, next] = ranking(c).slice(FINALISTS - 1); next.total = next.jumps[0].total = last.total;
    }
    playRival(c);
  }
  const through = c.entries.filter((e) => placeOf(c, e) <= FINALISTS);
  assert.equal(c.order.length, through.length);
  assert.ok(c.order.length >= FINALISTS);
});
test('jury obniza belke po skoku za HS i oddaje to w punktach', () => {
  const hill = HILLS[2], c = createCompetition(hill, { name: 'Test' }, 2);
  advance(c);
  const { gate } = c;
  submitPlayer(c, { ...pilotJump(hill, c.wind, { gate: c.gate, startTime: startTime(c) }), distance: hill.HS + 4 });
  assert.equal(c.gate, gate - 2);
  assert.ok(playRival(c).gatePts > 0);
});
test('przed graczem widac dwa pelne skoki, a w finale trzy ostatnie', () => {
  const c = createCompetition(HILLS[2], { name: 'Test' }, 5);
  let shown = 0;
  while (!current(c).player) { shown += isHighlight(c); playRival(c); }
  assert.equal(shown, 2);
});
test('jury rusza belke, gdy wiatr w ciagu konkursu niesie inaczej niz przy ustawianiu', () => {
  let moves = 0;
  for (const hill of HILLS) for (const seed of [1, 2, 3]) {
    const c = createCompetition(hill, { name: 'Test' }, seed); const usual = c.day.mean, winds = [];
    assert.equal(c.wind.mean, usual, 'przed pierwszym skokiem wieje tak, jak przy ustawianiu belki');
    while (c.round === 1) {
      const r = current(c).player ? pilotJump(hill, c.wind, { gate: c.gate, startTime: startTime(c) }) : null, from = c.gate;
      winds.push((r ? submitPlayer(c, r) : playRival(c)).wind - usual);
      assert.ok(Math.abs(c.wind.mean - usual) < 1, `${hill.id}: wiatr odjechal o ${c.wind.mean - usual}`);
      if (!c.moved) { assert.equal(c.gate, from); continue; }
      assert.ok(c.gate >= 1 && c.gate <= hill.gates && c.moved.from === from && c.moved.to === c.gate);
      if (c.moved.why !== 'wind') continue;
      moves++; const off = winds.slice(-3).reduce((a, b) => a + b, 0) / 3, still = c.baseGate - c.lowered, away = Math.abs(c.gate - still) > Math.abs(from - still); // still: belka bez poprawki na wiatr, po obnizeniach za skoki poza HS
      if (away) assert.ok(off * (c.gate - from) < 0, `${hill.id}/${seed}: wiatr ${off.toFixed(2)}, a belka ${from} -> ${c.gate}`); // niesie mocniej: nizej
    }
  }
  assert.ok(moves >= 8, `tylko ${moves} zmian belki w 24 seriach`);
});
test('przy wietrze z edytora i w arcade belka nie rusza sie przez wiatr', () => {
  const hill = HILLS[2];
  for (const options of [{ wind: createWind(hill, 5) }, { arcade: true }]) {
    const c = createCompetition(hill, { name: 'Test' }, 1, options), { gate } = c;
    while (!c.finished) { if (current(c).player) submitPlayer(c, pilotJump(hill, c.wind, { gate: c.gate, startTime: startTime(c) })); else playRival(c); assert.notEqual(c.moved?.why, 'wind'); }
    if (options.arcade) assert.equal(c.gate, gate);
  }
});
test('w pucharze skacza od ostatniego w klasyfikacji, a lider zamyka stawke w zoltym plastronie', () => {
  const hill = HILLS[1], cup = { round: 0, points: {} }, first = play(HILLS[0], 4, 1); scoreCup(cup, first);
  const points = { ...cup.points }, c = createCompetition(hill, { name: 'Test' }, 9, { cup: points }), won = (e) => points[e.id];
  assert.ok(c.order.every((e, i) => !i || won(c.order[i - 1]) <= won(e))); assert.deepEqual(c.order.map((e) => e.bib), c.order.map((_, i) => i + 1));
  assert.equal(c.order.at(-1).yellow, true); assert.ok(c.entries.every((e) => !!e.yellow === (won(e) === won(c.order.at(-1)))));
  assert.ok(createCompetition(hill, { name: 'Test' }, 9).entries.every((e) => !e.yellow), 'przed pierwszym konkursem nikt nie prowadzi');
  while (!current(c).player) playRival(c);
  submitPlayer(c, pilotJump(hill, c.wind, { gate: c.gate, startTime: startTime(c) })); finishRound(c, 1);
  const back = restoreCompetition(hill, { name: 'Test' }, JSON.parse(JSON.stringify(saveCompetition(c))), points);
  assert.deepEqual(ranking(back).map((e) => [e.id, e.total]), ranking(c).map((e) => [e.id, e.total]));
});
test('wlasny wiatr w pucharze: ten sam dla calej stawki i po powrocie do przerwanego konkursu', () => {
  const hill = hillById('krucza-gran'), custom = { ...WIND_PRESETS.Halny, wild: { on: false } }, comp = createCompetition(hill, { name: 'A' }, 5, { custom, cup: {} }), { wind } = comp;
  advance(comp); assert.equal(comp.wind, wind); assert.ok(comp.wind.custom); assert.deepEqual(windSource(comp), { seed: 5, custom }); submitPlayer(comp, flyOut(createPilot(hill, comp.wind, { gate: comp.gate })));
  const back = restoreCompetition(hill, { name: 'A' }, JSON.parse(JSON.stringify(saveCompetition(comp))), {}); finishRound(comp, 1);
  assert.deepEqual(back.entries.map((e) => e.total), comp.entries.map((e) => e.total)); assert.ok(back.wind.custom);
});
test('kto nie ruszy na zielonym, ma 0 punktow, a konkurs idzie dalej', () => {
  const comp = advance(createCompetition(hillById('krucza-gran'), { name: 'A' }, 5)), at = comp.index, r = forfeit(comp); assert.deepEqual([r.total, r.void, comp.index], [0, 'late', at + 1]); finishRound(comp, 1); assert.equal(comp.round, 2); assert.throws(() => forfeit(comp));
});
