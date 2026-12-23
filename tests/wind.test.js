import test from 'node:test';
import assert from 'node:assert/strict';
import { hillById } from '../src/core/hills.js';
import { createCustomWind, windProfile, WIND_PRESETS } from '../src/core/wind.js';
import { chooseGate, pilotJump } from '../src/core/pilot.js';

const hill = hillById('krucza-gran');
test('profil wiatru trafia dokladnie w punkty edytora', () => {
  const p = [-1, 0.5, 2, 0, -3];
  p.forEach((v, i) => assert.ok(Math.abs(windProfile(p, i / 4) - v) < 1e-9));
});
test('bez podmuchow wiatr jest staly w czasie', () => {
  const w = createCustomWind(hill, { base: 1, gust: 0, tempo: 2, profile: [0, 0, 0, 0, 0] }, 3);
  assert.equal(w.at(0, 10), 1); assert.equal(w.at(9, 90), 1);
});
test('kazdy zestaw wiatru daje grywalny konkursowy skok', () => {
  for (const [name, cfg] of Object.entries(WIND_PRESETS)) {
    const w = createCustomWind(hill, cfg, 5), s = pilotJump(hill, w, { gate: chooseGate(hill, w.mean) });
    assert.ok(s.distance > hill.K * 0.75, `${name}: ${s.distance}`);
  }
});
test('na gigantach lepszy pilot leci dalej', () => {
  for (const id of ['przepasc', 'lodospad', 'koniec-swiata']) {
    const h = hillById(id), gate = chooseGate(h, 0), d = (skill) => pilotJump(h, { mean: 0, at: () => 0 }, { gate, skill }).distance;
    assert.ok(d(1) > d(0.85) && d(0.85) > d(0.6), `${id}: ${d(1)} ${d(0.85)} ${d(0.6)}`);
  }
});
