// Za wczesne wybicie: skoczek nie wraca w tory, tylko przewraca sie na stole i spada z progu.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { frameOf } from '../src/core/frame.js';
import { hillById } from '../src/core/hills.js';
import { DT, step } from '../src/core/physics.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { createSki, stepSki } from '../src/core/ski.js';
import { calm, createWind } from '../src/core/wind.js';
import { createMotion } from '../src/game/jumper/motion.js';
import { playJump } from '../tools/players.mjs';
import { loadBody } from './jumper-kit.js';

/** Skok z wybiciem tau sekund przed progiem, dograny do konca upadku. */
function early(id, tau, seed = 3) {
  const hill = hillById(id), s = playJump(hill, createWind(hill, seed), { gate: chooseGate(hill, 0), tau, perfect: true }), seen = [s.phase];
  let back = 0;
  for (let i = 0; !s.done && i < 240 * 25; i++) { const x = s.x; step(s, 0); if (s.phase !== seen.at(-1)) seen.push(s.phase); back = Math.min(back, s.x - x); if (s.phase === 'inrun') assert.ok(s.y > hill.floor(s.x) - 1, 'nie zapada sie w stol'); }
  return { s, hill, seen, back };
}
test('kto wybije sie duzo za wczesnie, przewraca sie na stole i spada z progu na zeskok', () => {
  for (const id of ['mglawy-zleb', 'krucza-gran', 'lodospad']) for (const tau of [0.85, 1.2, 2.5]) {
    const { s, hill, seen } = early(id, tau);
    assert.equal(s.fall, 'early', `${id} ${tau}`);
    assert.deepEqual(seen, ['inrun', 'flight', 'crash'], `${id} ${tau}`);
    assert.ok(s.x > 20 && s.distance < hill.K * 0.35 && s.done, `${id} ${tau}: x ${s.x.toFixed(0)}, ${s.distance} m`);
  }
});
test('troche za wczesne wybicie dalej tylko skraca skok', () => {
  for (const tau of [0.35, 0.45]) { const { s } = early('krucza-gran', tau); assert.equal(s.fall, null, `${tau}`); }
});
test('upadek z progu jest powtarzalny co do cyfry', () => {
  const a = early('krucza-gran', 1.1).s, b = early('krucza-gran', 1.1).s;
  assert.deepEqual([a.x, a.y, a.distance, ...a.doll.com], [b.x, b.y, b.distance, ...b.doll.com]);
});
test('za progiem narysowane cialo zgadza sie z pomiarem: tulow nie podnosi sie, V gotowe po pol sekundy, 15 m dalej katy jak u zawodnikow', () => {
  const { body, scene } = loadBody(), hill = hillById('krucza-gran'), pilot = createPilot(hill, calm, { gate: chooseGate(hill, 0) }), s = pilot.jump, ski = createSki(), motion = createMotion(), DEG = 180 / Math.PI;
  const bone = (name) => { let found; scene.traverse((o) => { if (o.name === name) found = o; }); return found; }, arm = bone('upperarmL') ?? bone('upperarm_L'), leg = bone('thighL') ?? bone('thigh_L');
  motion.set({ hill }); motion.snap(frameOf(s, ski)); let edge = null, highest = -99, wide = null, far = null;
  for (let i = 1; s.x < 40; i++) {
    step(s, pilot.lean()); stepSki(ski, s); if (i % 4) continue;
    const f = frameOf(s, ski); motion.update(4 * DT, f); if (f.phase !== 'flight') continue;
    body.solve(motion.pose, f.ski); scene.updateMatrixWorld(true);
    const [ax, ay] = arm.matrixWorld.elements.slice(12), [hx, hy] = leg.matrixWorld.elements.slice(12), foot = body.legs[0].at.ankle, torso = Math.atan2(ay - hy, ax - hx) * DEG, legs = Math.atan2(hy - foot.y, hx - foot.x) * DEG;
    edge ??= torso; highest = Math.max(highest, torso); if (f.air >= 0.5) wide ??= motion.pose.v; if (f.x >= 15) far ??= { torso, legs, hip: 180 - legs + torso };
  }
  assert.ok(highest < edge + 3, `tulow na progu ${edge.toFixed(0)}, najwyzej ${highest.toFixed(0)}`); // PMC9983218: 53, 30 i 20 stopni w kolejnych chwilach
  assert.ok(wide > 9, `V po pol sekundy ${wide.toFixed(1)}`); // tam: 13 stopni na narte
  for (const [key, mean, off] of [['torso', 21, 5], ['legs', 51, 6], ['hip', 152, 7]]) assert.ok(Math.abs(far[key] - mean) <= off, `${key} ${far[key].toFixed(1)}, pomiar ${mean} +- ${off}`); // PMC3588694
});
