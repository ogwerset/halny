import test from 'node:test';
import assert from 'node:assert/strict';
import { hillById } from '../src/core/hills.js';
import { DT, createJump, release, push, prepareLanding, step, timeToGround } from '../src/core/physics.js';
import { createSki, stepSki } from '../src/core/ski.js';
import { frameOf, mixFrames } from '../src/core/frame.js';
import { chooseGate } from '../src/core/pilot.js';
import { createWind } from '../src/core/wind.js';

const hill = hillById('krucza-gran'), wind = createWind(hill, 7), gate = chooseGate(hill, wind.mean);
const FIELDS = ['t', 'phase', 'x', 'y', 'vx', 'vy', 'speed', 'pitch', 'spin', 'slope', 'attack', 'gamma', 'lean', 'balance', 'body', 'vOpen', 'vL', 'vR', 'deep', 'safe', 'pushed', 'pushAge', 'takeoff', 'air', 'height', 'ttg', 'distance', 'landing', 'landAge', 'swerve', 'landedT', 'impact', 'load', 'wind', 'windUp', 'windSide', 'gust', 'rise', 'ski', 'fall', 'u',
  'pro', 'arcade', 'steer', 'side', 'held', 'dip', 'squat', 'front', 'back', 'trick', 'turn', 'barrel', 'yaw', 'grab', 'tricks', 'gusts', 'boost', 'hole', 'cracks', 'storm'];

/** Skok z asysta do zatrzymania. watch(jump, ski) wola sie po kazdym kroku. */
function jumpWith({ land = 0.5, watch = () => {} } = {}) {
  const s = createJump(hill, wind, { gate, assist: 1 }), ski = createSki();
  watch(s, ski);
  release(s);
  for (let i = 0; i < 12000 && !s.done; i++) {
    if (s.phase === 'inrun' && s.u / Math.max(s.v, 1) <= 0.16) push(s);
    if (s.phase === 'flight' && timeToGround(s) < land) prepareLanding(s, 'telemark');
    step(s, 0);
    watch(s, ski);
  }
  return s;
}

test('migawka ma komplet pol z umowy i same skonczone liczby w kazdej fazie', () => {
  const seen = new Set();
  for (const land of [0.5, 0]) jumpWith({ land, watch(s, ski) {
    const f = frameOf(s, ski);
    seen.add(f.phase);
    assert.deepEqual(Object.keys(f).sort(), [...FIELDS].sort());
    for (const [k, v] of Object.entries(f)) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${k} w fazie ${f.phase}: ${v}`);
    assert.ok(Math.abs(f.speed - Math.hypot(f.vx, f.vy)) < 1e-9);
    if (f.phase === 'gate') assert.equal(f.speed, 0);
    // po ladowaniu predkosc idzie wzdluz stoku, takze w pierwszym kroku po kontakcie
    if (f.landedT > 0 || f.phase === 'outrun' || f.phase === 'crash') assert.ok(f.vy <= 1e-9, `w gore po ladowaniu: ${f.vy}`);
  } });
  assert.deepEqual([...seen].sort(), ['crash', 'flight', 'gate', 'inrun', 'outrun']);
});
test('migawka i narty nie zmieniaja skoku', () => {
  const plain = jumpWith(), watched = jumpWith({ watch(s, ski) { stepSki(ski, s, DT); const { tip } = ski.l, f = frameOf(s, ski); f.ski.l.tip = 9; f.x = 9; assert.equal(ski.l.tip, tip); } });
  for (const key of ['distance', 'x', 'y', 'v', 't', 'impact', 'landing']) assert.equal(watched[key], plain[key], key);
});
test('mieszanie: liczby posrodku, a przy zmianie fazy pola skokowe z nowej', () => {
  const all = [];
  jumpWith({ watch: (s, ski) => all.push(frameOf(s, ski)) });
  const i = all.findIndex((f) => f.air > 2), a = all[i], b = all[i + 1], m = mixFrames(a, b, 0.25);
  for (const key of ['t', 'x', 'y', 'vx', 'pitch', 'height', 'wind']) assert.ok(Math.abs(m[key] - (a[key] * 0.75 + b[key] * 0.25)) < 1e-9, key);
  assert.deepEqual([mixFrames(a, b, 0).x, mixFrames(a, b, 1).x], [a.x, b.x]);
  const j = all.findIndex((f) => f.phase === 'outrun'), edge = mixFrames(all[j - 1], all[j], 0.1);
  assert.equal(edge.phase, 'outrun');
  for (const key of ['pitch', 'vy', 'distance', 'landing']) assert.equal(edge[key], all[j][key], key);
  assert.ok(edge.x < all[j].x && edge.x > all[j - 1].x);
});
test('zdarzenia przychodza po kolei i tylko raz', () => {
  const types = (s) => s.events.filter((e) => e.type !== 'gust').map((e) => e.type);
  const good = jumpWith(), bad = jumpWith({ land: 0 });
  assert.deepEqual(types(good), ['release', 'push', 'takeoff', 'prepare', 'touchdown', 'stop']);
  assert.deepEqual(types(bad), ['release', 'push', 'takeoff', 'fall', 'touchdown', 'stop']);
  assert.deepEqual([bad.events.find((e) => e.type === 'fall').cause, bad.fall], ['unprepared', 'unprepared']);
  assert.equal(good.events.find((e) => e.type === 'touchdown').distance, good.distance);
  for (const s of [good, bad]) for (const e of s.events) assert.ok([e.t, e.x, e.y].every(Number.isFinite));
});
