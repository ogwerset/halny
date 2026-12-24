// Silny wiatr: ruch ciala wynika tylko z tego, co wiatr robi z cialem i nartami. Zadnych wygrywanych figur.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { frameOf, mixFrames } from '../src/core/frame.js';
import { hillById } from '../src/core/hills.js';
import { DT, prepareLanding, step, timeToGround } from '../src/core/physics.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { createSki, stepSki } from '../src/core/ski.js';
import { createCustomWind, createWind, DEFAULT_WIND, WILD_PRESETS } from '../src/core/wind.js';
import { LIMITS } from '../src/game/jumper/body.js';
import { createMotion } from '../src/game/jumper/motion.js';
import { loadBody } from './jumper-kit.js';

const { body } = loadBody(), hill = hillById('krucza-gran'), gate = chooseGate(hill, 0);
/** Caly skok w 60 klatkach na sekunde. each(migawka, ruch) po kazdej klatce. */
function play(wind, each, motion = createMotion()) {
  const pilot = createPilot(hill, wind, { gate }), s = pilot.jump, ski = createSki();
  motion.set({ hill }); motion.snap(frameOf(s, ski));
  for (let i = 1; !s.done && s.landedT < 1 && i < 240 * 90; i++) {
    if (s.phase === 'flight' && !s.landing && timeToGround(s) < 0.72) prepareLanding(s, 'parallel');
    step(s, pilot.lean()); stepSki(ski, s);
    if (i % 4) continue;
    const f = frameOf(s, ski); motion.update(4 * DT, f); each(f, motion);
    if (f.fall) break;
  }
}
const wild = (name, seed = 3) => createCustomWind(hill, { ...DEFAULT_WIND, base: 0, gust: 0.4, wild: { ...WILD_PRESETS[name], on: true } }, seed);

test('poza zalezy tylko od migawek: powtorka tego samego skoku daje ja co do cyfry', () => {
  for (const name of Object.keys(WILD_PRESETS)) {
    const frames = [], live = [], again = []; let motion;
    play(wild(name), (f, m) => { motion = m; frames.push(f); live.push({ ...m.pose }); });
    motion.snap(frames[0]); const other = createMotion(); other.set({ hill }); other.snap(frames[0]);
    for (const f of frames.slice(1)) { motion.update(4 * DT, f); other.update(4 * DT, f); assert.deepEqual(motion.pose, other.pose, name); again.push(motion.pose.torso); }
    assert.ok(again.length > 30 && live.length === again.length + 1);
  }
});
test('zwolniona powtorka idzie tym samym ruchem', () => {
  const frames = [], live = []; play(wild('Pralka'), (f, m) => { frames.push(f); live.push(m.pose.outL); });
  const m = createMotion(); m.set({ hill }); m.snap(frames[0]); let worst = 0;
  for (let i = 1; i < frames.length; i++) { for (let k = 1; k <= 3; k++) m.update((4 * DT) / 3, mixFrames(frames[i - 1], frames[i], k / 3)); if (frames[i].air > 0.6 && frames[i].phase === 'flight') worst = Math.max(worst, Math.abs(m.pose.outL - live[i])); }
  assert.ok(worst < 4, `${worst}`);
});
for (const name of Object.keys(WILD_PRESETS)) test(`${name}: stawy w zakresie, a cialo zostaje w pozycji lotu`, () => {
  for (const seed of [3, 4, 5, 6, 7, 8]) play(wild(name, seed), (f, m) => {
    if (f.phase !== 'flight') return;
    body.solve(m.pose, f.ski); const p = m.pose;
    assert.ok(Math.abs(p.twist) < 8 && Math.abs(p.tilt) < 8 && Math.abs(p.skew) < 8 && Math.abs(p.roll) < 10 && Math.abs(p.bend) < 24, `skret ${p.twist.toFixed(0)}, przechyl ${p.tilt.toFixed(0)} ${p.roll.toFixed(0)}, skos ${p.skew.toFixed(0)}, zgiecie ${p.bend.toFixed(0)}`);
    for (const l of body.legs) assert.ok(l.angles.knee > 45 && l.angles.knee < 179.5 && l.heel < LIMITS.heel + 1, `${f.air.toFixed(2)} s: kolano ${l.angles.knee.toFixed(0)}, pieta ${l.heel.toFixed(0)}`);
    if (f.air > 0.8 && !f.landing) assert.ok(p.legR > 0.74 && p.v > 10 && Math.max(p.armL, p.armR) < 25, `nogi ${p.legR.toFixed(2)}, V ${p.v.toFixed(0)}, rece ${p.armL.toFixed(0)}`);
  });
});
test('prad z dolu odrywa rece od bokow, w spokojnym wietrze leza przy ciele', () => {
  const widest = (wind) => { let most = 0; play(wind, (f, m) => { if (f.phase === 'flight' && f.air > 1.2 && !f.landing) most = Math.max(most, m.pose.outL); }); return most; };
  const calm = widest(createWind(hill, 7)), up = widest(wild('Winda')); assert.ok(calm < 26 && up > calm + 8, `${calm} ${up}`);
});
