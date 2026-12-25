// Lej i polamane narty: pojawiaja sie tylko po uderzeniu, jakiego zwykly upadek nie daje, i zawsze tak samo.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hillById, HILLS } from '../src/core/hills.js';
import { chooseGate } from '../src/core/pilot.js';
import { step } from '../src/core/physics.js';
import { createCustomWind, createWind, WILD_PRESETS } from '../src/core/wind.js';
import { BITS, bowl, grown, makeHole, shapeOf, WRECK } from '../src/core/wreck.js';
import { playJump } from '../tools/players.mjs';

const wild = (hill, name) => createCustomWind(hill, { base: 0, gust: 0.4, tempo: 1, profile: [0, 0, 0, 0, 0], wild: { ...WILD_PRESETS[name], on: true } }, 3);
function fall(hill, wind, player) { const s = playJump(hill, wind, { gate: chooseGate(hill, wind.gateMean ?? wind.mean), ...player }); for (let i = 0; i < 9000 && !s.done; i++) step(s, 0); return s; }

test('zwykly upadek na prawdziwej skoczni nie robi leja i nie lamie nart', () => {
  for (const hill of HILLS.filter((h) => !h.giant)) for (const player of [{ hold: -1 }, { hold: 1 }, { land: 0 }]) {
    const s = fall(hill, createWind(hill, 3), player); assert.ok(s.fall, hill.id); assert.equal(s.hole, null, `${hill.id}: lej przy ${s.slam.toFixed(1)} m/s`); assert.ok(!s.doll.bits, `${hill.id}: narta pekla przy ${s.slam.toFixed(1)} m/s`);
  }
});
test('spadek z kominem zostawia lej, w ktorym lezy zlamana narta, a powtorka daje to samo', () => {
  const hill = hillById('krucza-gran'), a = fall(hill, wild(hill, 'Pralka'), {}), b = fall(hill, wild(hill, 'Pralka'), {});
  assert.ok(a.slam > WRECK.both, `uderzenie ${a.slam.toFixed(1)} m/s`); assert.ok(a.hole.deep > 0.8 && a.hole.deep <= WRECK.most); assert.equal(a.doll.bits.filter(Boolean).length, BITS.length);
  for (const o of a.doll.bits) for (const { p, v } of [o.a, o.b]) { assert.ok([...p, ...v].every(Number.isFinite)); assert.ok(p[1] > hill.floor(p[0]) - bowl(a.hole, p[0], p[2]) - 0.1, 'kawalek pod sniegiem'); }
  assert.deepEqual(a.hole, b.hole); assert.deepEqual(a.doll.bits, b.doll.bits);
});
test('lej rosnie z predkoscia, konczy sie na brzegu i powstaje tak szybko, jak wbija sie cialo', () => {
  assert.equal(makeHole({ vn: WRECK.from, vt: 20, x: 0 }), null); let last = 0;
  for (const vn of [9, 12, 16, 20, 60]) { const h = makeHole({ vn, vt: 20, x: 50 }); assert.ok(h.deep >= last && h.deep <= WRECK.most); last = h.deep; assert.equal(shapeOf(h, 50, 0), 1); assert.ok(shapeOf(h, 50 + h.ahead, 0) < 1e-9); assert.equal(shapeOf(h, 50, h.across * 1.01), 0); assert.equal(grown(h), 0); assert.equal(grown({ ...h, age: h.time }), 1); }
  assert.ok(makeHole({ vn: 14, vt: 20, x: 0, stands: true }).deep < makeHole({ vn: 14, vt: 20, x: 0 }).deep, 'ustane ladowanie zostawia plytszy slad');
});
