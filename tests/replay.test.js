// Powtorka: tempa, pauza, przewijanie w obie strony i skok w dowolne miejsce, bez wychodzenia poza nagranie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hillById } from '../src/core/hills.js';
import { DT, step } from '../src/core/physics.js';
import { createWind } from '../src/core/wind.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { createSki, stepSki } from '../src/core/ski.js';
import { frameOf } from '../src/core/frame.js';
import { createReplay, RATES } from '../src/game/replay.js';

const hill = hillById('krucza-gran'), wind = createWind(hill, 7), pilot = createPilot(hill, wind, { gate: chooseGate(hill, wind.mean) }), frames = [];
{ const s = pilot.jump, ski = createSki(); for (let n = 0; !s.safe && n < 9000; n++) { step(s, pilot.lean()); stepSki(ski, s, DT); if (s.phase !== 'gate' && n % 4 === 0) frames.push(frameOf(s, ski)); } }
const run = (r, seconds, way = 0) => { let f; for (let i = 0; i < Math.round(seconds * 60); i++) f = r.next(1 / 60, way).frame; return f; };

test('zaczyna sie na koncu rozbiegu, a os pokazuje prog i ladowanie', () => {
  const r = createReplay(frames); assert.ok(r.first.x > -40 && r.first.x < 0, `${r.first.x}`);
  assert.ok(r.marks.takeoff > 0 && r.marks.takeoff < r.marks.touchdown && r.marks.touchdown < 1);
  r.seek(r.marks.takeoff + 0.002); assert.equal(r.next(0).frame.phase, 'flight'); r.seek(r.marks.touchdown + 0.002); assert.equal(r.next(0).frame.phase, 'outrun');
});
test('kazde tempo to naprawde tyle razy szybciej albo wolniej', () => {
  RATES.forEach((v, n) => { const r = createReplay(frames), from = r.time; r.pick(n); run(r, 0.5); assert.ok(Math.abs(r.time - from - 0.5 * v) < 1e-6, `${v}`); assert.equal(r.rate, v); });
  const r = createReplay(frames); for (let i = 0; i < 9; i++) r.faster(1); assert.equal(r.step, RATES.length - 1); for (let i = 0; i < 9; i++) r.faster(-1); assert.equal(r.step, 0);
});
test('pauza zatrzymuje, a stukniecie w pauzie przesuwa o jedna klatke w obie strony', () => {
  const r = createReplay(frames); run(r, 1); r.toggle(); const at = r.time; run(r, 1); assert.equal(r.time, at); assert.equal(r.rate, 0);
  assert.equal(r.next(1 / 60, 1).cut, true); r.next(1 / 60, 0); assert.ok(Math.abs(r.time - at - 1 / 60) < 1e-6); r.next(1 / 60, -1); r.next(1 / 60, 0); r.next(1 / 60, -1); assert.ok(Math.abs(r.time - at + 1 / 60) < 1e-6);
});
test('trzymana strzalka przewija wstecz i w przod, a puszczona wraca do grania', () => {
  const r = createReplay(frames); run(r, 2); const at = r.time, x = r.next(0).frame.x; const back = run(r, 0.5, -1); assert.ok(r.time < at - 1.2 && back.x < x && r.rate < -2.5); assert.equal(r.paused, false);
  run(r, 20, -1); assert.equal(r.time, 0); assert.equal(r.rate, 0); assert.ok(r.next(0).frame.x < -60, 'da sie cofnac az do belki');
  run(r, 0.2); assert.equal(r.rate, 1); run(r, 20, 1); assert.equal(r.place, 1);
});
test('na koncu zostaje ostatni kadr, a Spacja gra od nowa', () => {
  const r = createReplay(frames); r.pick(4); run(r, 30); assert.ok(r.paused && r.place === 1); r.toggle(); assert.ok(!r.paused && r.place < 0.6); run(r, 0.1); assert.equal(r.rate, 2);
});
test('tempo z transmisji zwalnia na progu i przy ladowaniu, a wybor zwyklego tempa je wylacza', () => {
  const r = createReplay(frames, { tv: true }), land = r.land; assert.ok(r.tv && land.x > 80); let edge = 9, flight = 0, down = 9, f;
  for (let i = 0; i < 3000 && !r.paused; i++) { f = r.next(1 / 60).frame; if (r.paused) break; if (Math.abs(f.x) < 2) edge = Math.min(edge, r.rate); if (f.phase === 'flight' && f.air > 1 && f.ttg > 1) flight = Math.max(flight, r.rate); if (Math.abs(f.x - land.x) < 2) down = Math.min(down, r.rate); }
  assert.ok(edge < 0.3 && down < 0.3 && flight === 1, `prog ${edge}, lot ${flight}, ladowanie ${down}`); assert.equal(r.place, 1);
  r.rewind(); r.faster(-1); assert.equal(r.tv, false); r.toggle(); run(r, 0.1); assert.equal(r.rate, 0.5); r.broadcast(); assert.equal(r.tv, true);
});
