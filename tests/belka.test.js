import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';
import { createJump } from '../src/core/physics.js';
import { frameOf } from '../src/core/frame.js';
import { createGateRide } from '../src/game/zjazd.js';
import { createTurntable } from '../src/game/przymiarka.js';

const calm = { mean: 0, at: () => 0 }, H = HILLS[2], step = Math.abs(H.gateU(10) - H.gateU(9));

test('belka: jedzie plynnie, bez przebiegu, i staje dokladnie na nowym miejscu', () => {
  for (const by of [step, -step, 6 * step, -12 * step]) {
    const ride = createGateRide(); ride.push(by); let last = Math.abs(by), t = 0;
    while (ride.moving && t < 6) { ride.update(1 / 60, true); t += 1 / 60; const left = Math.abs(ride.bar); assert.ok(left <= last + 1e-9, 'nie cofa sie'); assert.ok(last - left < 3.5 / 60, 'nie przeskakuje'); last = left; }
    assert.ok(!ride.moving && t < 0.9 + Math.abs(by) / 3.4, `${by.toFixed(2)} m: ${t.toFixed(2)} s`); assert.ok(t > 0.3);
  }
});
test('belka: szybkie stukniecia nie czekaja na koniec ruchu, a jazda idzie dalej', () => {
  const ride = createGateRide(); ride.push(step); for (let i = 0; i < 8; i++) ride.update(1 / 60, true);
  const { now } = ride, was = createGateRide(); was.resume(now); was.push(step); assert.ok(Math.abs(was.bar - now.bar - step) < 1e-9); assert.equal(was.speed, now.v);
});
test('belka: skoczek siedzi na niej w kazdej chwili, a po ruszeniu szybko dogania prawdziwe miejsce', () => {
  const f = frameOf(createJump(H, calm, { gate: 9 })), ride = createGateRide(); ride.push(3 * step);
  const from = ride.seen(f, H), old = frameOf(createJump(H, calm, { gate: 12 })); for (const k of ['x', 'y', 'u', 'slope', 'pitch']) assert.ok(Math.abs(from[k] - old[k]) < 1e-6, k);
  let t = 0; while (ride.seen({ ...f, phase: 'inrun' }, H) !== undefined && Math.abs(ride.seen({ ...f, phase: 'inrun' }, H).u - f.u) > 0.01) { ride.update(1 / 60, false); t += 1 / 60; assert.ok(t < 1); }
  ride.stop(); assert.equal(ride.seen(f, H), f, 'stojaca belka niczego nie zmienia'); ride.push(1); assert.equal(ride.seen({ ...f, phase: 'flight' }, H).u, f.u);
});

test('przymiarka: kamera dojezdza do kasku i wraca bez skoku, a trzymana stoi', () => {
  const table = createTurntable(), dt = 1 / 60, turn = (a, b) => Math.abs(((a - b + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); let last = table.update(dt, true);
  const run = (what, n) => { for (let i = 0; i < n; i++) { const now = table.update(dt, what); assert.ok(turn(now.yaw, last.yaw) < 0.06 && Math.abs(now.near - last.near) < 0.05 && Math.abs(now.tilt - last.tilt) < 0.05, `${what} ${i}`); last = now; } return last; };
  assert.equal(last.near, 0); assert.ok(run('glowa', 150).near > 0.98); run('gogle', 60); assert.ok(run(true, 150).near < 0.02);
  run(true, 200); table.grab(true); const still = table.update(dt, true); for (let i = 0; i < 60; i++) assert.ok(turn(table.update(dt, true).yaw, still.yaw) < 1e-3, 'trzymany stoi');
  table.drag(0.4, 0); last = table.update(dt, true); assert.ok(turn(last.yaw, still.yaw) > 1.5, 'da sie obrocic'); table.grab(false); run(true, 30); run('glowa', 120); assert.ok(last.near > 0.95);
  for (let i = 0; i < 50; i++) table.drag(0, 1); assert.ok(table.update(dt, true).tilt < 0.8, 'nie wchodzi pod snieg ani nad glowe');
});
