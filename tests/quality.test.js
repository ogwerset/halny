import test from 'node:test';
import assert from 'node:assert/strict';
import { RANGE, START, STEPS, createGovernor, ratioFor } from '../src/game/quality.js';

/** Komputer, ktory na milion pikseli potrzebuje cost ms, a obraz oddaje w rytmie monitora. */
function computer(cost, { hz = 60, step = START, cap = 0, frames = 6000, calm = () => true, choice = 'auto' } = {}) {
  let changes = [], ms = 0; const g = createGovernor({ step, bottom: RANGE[choice][0], top: RANGE[choice][1], apply: (n) => changes.push(n) }), tick = 1000 / hz;
  for (let i = 0; i < frames; i++) { ms = Math.max(cap, Math.ceil((STEPS[g.step].mpx * cost + 1) / tick) * tick); g.frame(ms, calm(i)); }
  return { step: g.step, ms, changes };
}

test('mocny komputer dochodzi do najlepszego obrazu i tam zostaje', () => { const c = computer(2); assert.equal(c.step, STEPS.length - 1); assert.deepEqual(c.changes, [4, 5]); });
test('sredni komputer konczy na szczeblu, na ktorym trzyma 60 klatek, i nie skacze w kolko', () => {
  const c = computer(6, { frames: 20000 }); assert.ok(c.ms < 17); assert.equal(c.step, STEPS.findLastIndex((s) => s.mpx * 6 + 1 < 1000 / 60)); assert.ok(c.changes.length <= 8, `${c.changes}`);
});
test('slaby komputer schodzi, az zrobi sie plynnie', () => { const c = computer(12); assert.ok(c.ms < 17, `${c.ms}`); assert.equal(c.step, 1); });
test('w locie ostrosc nie skacze, chyba ze jest naprawde zle', () => {
  assert.deepEqual(computer(7.5, { hz: 120, calm: () => false, frames: 900 }).changes, [], '40 klatek na sekunde: czeka do belki');
  assert.ok(computer(20, { calm: () => false, frames: 900 }).changes.length > 0, 'ponizej 33 klatek obniza od razu');
});
test('przegladarka trzymajaca 30 klatek nie zabiera jakosci', () => { const c = computer(2, { cap: 1000 / 30 }); assert.ok(c.step >= START - 1, `${c.step}: ${c.changes}`); });
test('przerwa w grze to nie zaciecie', () => { const seen = [], g = createGovernor({ apply: (n) => seen.push(n) }); for (let i = 0; i < 400; i++) g.frame(i % 50 ? 16.7 : 900, true); assert.deepEqual(seen, []); });
test('rozdzielczosc nie przekracza ekranu ani limitu pikseli', () => {
  assert.equal(ratioFor(4, 1920, 1080, 1), 1); assert.ok(ratioFor(3, 1512, 982, 2) < 1.2); assert.ok(ratioFor(5, 1512, 982, 2) > 1.4);
});
test('wybrana Wysoka zostaje wysoka, a na slabszym komputerze maleje tylko liczba pikseli', () => {
  const c = computer(9, { step: 5, choice: 'high' }); assert.equal(c.step, 3); assert.equal(STEPS[c.step].look, 'high'); assert.ok(c.ms < 17, `${c.ms}`);
  assert.equal(computer(40, { step: 5, choice: 'high' }).step, 3, 'nizej nie schodzi, nawet gdy dalej jest wolno'); assert.equal(computer(2, { choice: 'low' }).step, 0);
});
