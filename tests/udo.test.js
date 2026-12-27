import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSkin } from './udo-kit.js';
import { frameOf } from '../src/core/frame.js';
import { hillById } from '../src/core/hills.js';
import { DT, prepareLanding, step, timeToGround } from '../src/core/physics.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { createSki, stepSki } from '../src/core/ski.js';
import { createWind } from '../src/core/wind.js';
import { createMotion } from '../src/game/jumper/motion.js';
import { POSES } from '../src/game/jumper/poses.js';
import { stykGlsl } from '../src/game/jumper/styk.js';

const MOST = 0.025, RAW = 0.135; // m: ile tulow moze siedziec w udzie po ustapieniu stroju i ile musialby ustapic (glebiej to juz zla poza)
const skin = await loadSkin(), { body } = skin, cm = (v) => `${(v * 100).toFixed(1)} cm`;

test('udo nie wchodzi w brzuch w zadnej pozie', () => {
  for (const name in POSES) { body.pose(POSES[name], 0); const raw = skin.measure(true), m = skin.measure(); assert.ok(m.deep < MOST, `${name}: ${cm(m.deep)}`); assert.ok(raw.deep < RAW, `${name} bez styku: ${cm(raw.deep)}`); }
  body.pose(POSES.dojazd, 0); assert.ok(skin.measure(true).deep > 0.05, 'miara widzi brzuch lezacy na udach');
});

/** Caly skok klatka po klatce. up: o ile belek za wysoko, wtedy ladowanie jest glebokie. */
function jump({ landing, up = 0, mood = null, until = 3 }) {
  const hill = hillById('krucza-gran'), wind = createWind(hill, 7), pilot = createPilot(hill, wind, { gate: chooseGate(hill, wind.mean) + up }), s = pilot.jump, ski = createSki(), motion = createMotion(), worst = { deep: -1, raw: -1 };
  motion.set({ hill, mood: mood && { name: mood } }); motion.snap(frameOf(s, ski));
  for (let i = 1; s.landedT < until && !s.done && i < 20000; i++) {
    if (s.phase === 'flight' && !s.landing && timeToGround(s) < 0.72) prepareLanding(s, landing); step(s, pilot.lean()); stepSki(ski, s);
    if (i % 8) continue; const f = frameOf(s, ski); motion.update(8 * DT, f); body.solve(motion.pose, f.ski);
    if ((i % 48 && !(f.landedT > 0 && f.landedT < 1)) || f.fall) continue; const m = skin.measure(), raw = skin.measure(true).deep;
    worst.raw = Math.max(worst.raw, raw); if (m.deep > worst.deep) Object.assign(worst, m, { t: f.t, landedT: f.landedT, phase: f.phase });
  }
  return worst;
}
for (const [name, o] of Object.entries({ 'najazd, wybicie i telemark': { landing: 'telemark' }, 'gleboki przysiad po za dlugim skoku': { landing: 'parallel', up: 9 }, 'telemark po za dlugim skoku': { landing: 'telemark', up: 6 }, 'cieszynka w kucki': { landing: 'parallel', mood: 'kuca', until: 8 } }))
  test(`udo nie wchodzi w brzuch: ${name}`, () => { const w = jump(o); assert.ok(w.deep < MOST, `${cm(w.deep)}, ${w.phase}, t ${w.t.toFixed(2)}, po ladowaniu ${w.landedT.toFixed(2)}`); assert.ok(w.raw < RAW, `bez styku ${cm(w.raw)}`); });

test('karta liczy styk tymi samymi liczbami co test', () => {
  const code = stykGlsl([0, 1, 2]); for (const v of ['0.1470', '0.0960', '0.1140', '0.0400', '0.0040']) assert.ok(code.includes(v), v);
});
