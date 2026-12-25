import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS, hillById } from '../src/core/hills.js';
import { DT, createJump, release, push, prepareLanding, step, takeoffQuality, timeToGround, TUNING } from '../src/core/physics.js';
import { createPilot, pilotJump, chooseGate } from '../src/core/pilot.js';
import { calm, createWind } from '../src/core/wind.js';

const hill = hillById('krucza-gran');
const gate = chooseGate(hill, 0);
const steady = (v) => ({ mean: v, at: () => v });

for (const h of HILLS) {
  test(`${h.name}: wzorcowy skok laduje miedzy K a HS`, () => {
    const g = chooseGate(h, 0);
    const s = pilotJump(h, calm, { gate: g });
    assert.equal(s.fall, null);
    assert.ok(s.distance >= h.K * 0.97 && s.distance <= h.HS, `${s.distance} m z belki ${g}`);
    assert.ok(g > 3 && g < h.gates - 3, `belka ${g} za blisko skraju`);
  });
}
test('wiatr pod narty niesie, wiatr w plecy skraca', () => {
  const d = (v) => pilotJump(hill, steady(v), { gate: gate - 4 }).distance;
  assert.ok(d(1.5) > d(0) + 3);
  assert.ok(d(-1.5) < d(0) - 3);
});
test('wyzsza belka daje dluzszy skok', () => {
  assert.ok(pilotJump(hill, calm, { gate }).distance > pilotJump(hill, calm, { gate: gate - 8 }).distance);
});
test('timing wybicia ma jedno optimum', () => {
  assert.equal(takeoffQuality(TUNING.pushIdeal), 1);
  assert.ok(takeoffQuality(0.02) < 0.4 && takeoffQuality(0.5) < 0.1 && takeoffQuality(null) === 0);
});
test('ladowanie bez przygotowania konczy sie upadkiem', () => {
  const s = createJump(hill, calm, { gate, assist: 1 });
  release(s);
  for (let i = 0; i < 9000 && s.phase !== 'crash' && s.phase !== 'outrun'; i++) {
    if (s.phase === 'inrun' && s.u / s.v < TUNING.pushIdeal) push(s);
    step(s, 0);
  }
  assert.equal(s.phase, 'crash');
});
test('zbyt pozny telemark zamienia sie w ladowanie na dwie nogi', () => {
  const s = createJump(hill, calm, { gate, assist: 1 });
  release(s);
  for (let i = 0; i < 9000 && s.phase !== 'crash' && s.phase !== 'outrun'; i++) {
    if (s.phase === 'inrun' && s.u / s.v < TUNING.pushIdeal) push(s);
    if (s.phase === 'flight' && timeToGround(s) < 0.22) prepareLanding(s, 'telemark');
    step(s, 0);
  }
  assert.equal(s.landing, 'parallel');
});
test('brak reakcji konczy lot utrata rownowagi', () => {
  const s = createJump(hill, calm, { gate });
  release(s);
  for (let i = 0; i < 9000 && s.phase !== 'crash' && s.phase !== 'outrun'; i++) { if (s.phase === 'inrun' && s.u / Math.max(s.v, 1) <= 0.26) push(s); step(s, s.phase === 'flight' ? -1 : 0); }
  assert.equal(s.fall, 'tumble');
});
test('symulacja jest deterministyczna', () => {
  const run = () => pilotJump(hill, createWind(hill, 7), { gate });
  assert.deepEqual([run().x, run().v], [run().x, run().v]);
});

test('na wybiegu skoczek obraca narty w poprzek i dopiero wtedy hamuje mocno', () => {
  for (const { id } of HILLS) {
    const hill = hillById(id), wind = createWind(hill, 7), s = createPilot(hill, wind, { gate: chooseGate(hill, wind.mean) }); let before = null, soft = 0, hard = 0;
    for (let i = 0; i < 20000 && !s.jump.done; i++) {
      const j = s.jump; step(j, s.lean()); if (j.phase !== 'outrun') continue;
      if (j.x < hill.flatX - 6) assert.equal(j.swerve, 0, `${id}: na zeskoku narty jada na wprost`);
      if (before && j.v > 1 && Math.abs(hill.floorSlope(j.x)) < 0.02) { const rate = (before.v - j.v) / DT; if (j.swerve < 0.02 && j.v < 12) soft = Math.max(soft, rate); if (j.swerve > 0.9) hard = Math.max(hard, rate); }
      before = { v: j.v };
    }
    assert.ok(s.jump.v === 0 && s.jump.swerve > 1 && s.jump.swerve < 1.4, `${id}: staje bokiem, skret ${s.jump.swerve}`);
    assert.ok(hard > soft * 1.2, `${id}: hamowanie na wprost ${soft}, bokiem ${hard}`);
    assert.ok(s.jump.x < hill.endX - 2, `${id}: staje przed koncem wybiegu`);
  }
});
