// Odklejka: tylko w chorym wietrze, za kazdym razem taka sama i zakonczona na czas przed ladowaniem.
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
function play(wind, sick, each, motion = createMotion()) {
  const pilot = createPilot(hill, wind, { gate }), s = pilot.jump, ski = createSki();
  motion.set({ hill, sick }); motion.snap(frameOf(s, ski));
  for (let i = 1; !s.done && s.landedT < 1 && i < 240 * 90; i++) {
    if (s.phase === 'flight' && !s.landing && timeToGround(s) < 0.72) prepareLanding(s, 'parallel');
    step(s, pilot.lean()); stepSki(ski, s);
    if (i % 4) continue;
    const f = frameOf(s, ski); motion.update(4 * DT, f); each(f, motion);
    if (f.fall) break;
  }
}
const wild = (name, seed = 3) => createCustomWind(hill, { ...DEFAULT_WIND, base: 0, gust: 0.4, wild: { ...WILD_PRESETS[name], on: true } }, seed);
const trace = (wind, sick) => { const out = []; play(wind, sick, (f, m) => out.push([m.stunt, ...Object.values(m.pose)])); return out; };

test('w zwyklym wietrze nie ma ani jednej odklejki', () => play(createWind(hill, 7), false, (f, m) => assert.equal(m.stunt, null)));
test('w zwyklym wietrze poza jest co do cyfry taka sama, czy odklejki sa dozwolone, czy nie', () => {
  const bare = createMotion(); let first = true;
  bare.set({ hill });
  play(createWind(hill, 7), false, (f, m) => { if (first) { first = false; return bare.snap(f), m.snap(f); } bare.update(4 * DT, f); assert.deepEqual(m.pose, bare.pose); assert.equal(m.pose.kick, 0); });
});
test('powtorka chorego skoku, takze zwolniona, pokazuje te same odklejki w tej samej kolejnosci', () => {
  for (const name of Object.keys(WILD_PRESETS)) {
    const frames = [], live = []; let motion;
    const note = (list, m) => { if (m.stunt && m.stunt !== list.at(-1)) list.push(m.stunt); };
    play(wild(name), true, (f, m) => { motion = m; frames.push(f); note(live, m); });
    for (const slow of [1, 3]) {
      const again = []; motion.snap(frames[0]);
      for (let i = 1; i < frames.length; i++) for (let k = 1; k <= slow; k++) { motion.update((4 * DT) / slow, mixFrames(frames[i - 1], frames[i], k / slow)); note(again, motion); }
      assert.deepEqual(again, live, name);
    }
  }
});

for (const name of Object.keys(WILD_PRESETS)) test(`${name}: co najmniej trzy rozne odklejki, stawy w zakresie, do ladowania poza czysta`, () => {
  const seen = new Set(), motion = createMotion(); // jeden skoczek na kilka skokow, jak w grze
  for (const seed of [3, 4, 5, 6, 7, 8]) play(wild(name, seed), true, (f, m) => {
    if (m.stunt) seen.add(m.stunt);
    if (f.phase !== 'flight') return;
    body.solve(m.pose, f.ski);
    // cialo sie nie lamie: plecy niesie bark i biodro razem, a na boki przechyla sie caly skoczek z nartami
    assert.ok(Math.abs(m.pose.twist) < 14 && Math.abs(m.pose.tilt) < 14 && Math.abs(m.pose.skew) < 14 && Math.abs(m.pose.roll) < 14 && Math.abs(m.pose.bend) < 30, `${m.stunt}: skret ${m.pose.twist.toFixed(0)}, przechyl ${m.pose.tilt.toFixed(0)} ${m.pose.roll.toFixed(0)}, skos ${m.pose.skew.toFixed(0)}, zgiecie ${m.pose.bend.toFixed(0)}`);
    for (const l of body.legs) assert.ok(l.angles.knee > 45 && l.angles.knee < 179.5 && l.heel < LIMITS.heel + 1, `${m.stunt} ${f.air.toFixed(2)} s: kolano ${l.angles.knee.toFixed(0)}, pieta ${l.heel.toFixed(0)}`);
    if (f.landing && f.landAge > 0.45) assert.equal(m.stunt, null, `odklejka trwa ${f.landAge.toFixed(2)} s po decyzji o ladowaniu`);
  }, motion);
  assert.ok(seen.size >= 3, `tylko ${[...seen].join(', ')}`);
});
