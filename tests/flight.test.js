// Lot w zwyklym powietrzu obok pomiarow prawdziwych skoczkow: docs/ZRODLA.md, PMC3588694 (15 m za progiem, HS95, prawie bez wiatru).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hillById, HILLS } from '../src/core/hills.js';
import { step } from '../src/core/physics.js';
import { chooseGate, createPilot, settled } from '../src/core/pilot.js';
import { calm } from '../src/core/wind.js';
import { flightPose } from '../src/game/jumper/poses.js';

const DEG = 180 / Math.PI;
/** Wzorcowy skok; each(skok, katy) w kazdym kroku lotu przed ladowaniem. Katy w stopniach. */
function fly(hill, each) {
  const p = createPilot(hill, calm, { gate: chooseGate(hill, 0) }), s = p.jump;
  while (!settled(s)) {
    step(s, p.lean());
    if (s.phase !== 'flight' || s.landing) continue;
    const ski = (s.pitch + s.flap) * DEG, pose = flightPose(s.body * DEG, s.open, {});
    each(s, { narty: ski, 'nogi do nart': pose.legA, nogi: pose.legA + ski, tulow: pose.torso + ski, biodro: 180 - pose.legA + pose.torso, natarcie: s.attack * DEG });
  }
  return s;
}
test('15 m za progiem na K92 wszystkie piec katow miesci sie w jednym odchyleniu od pomiaru', () => {
  const measured = { tulow: [21, 5], nogi: [51, 6], 'nogi do nart': [38, 8], biodro: [152, 7], narty: [15, 6] }; let seen = null;
  fly(HILLS.find((h) => h.K === 92), (s, a) => { if (!seen && s.x >= 15) seen = a; });
  for (const [name, [mean, off]] of Object.entries(measured)) assert.ok(Math.abs(seen[name] - mean) <= off, `${name}: ${seen[name].toFixed(1)}, pomiar ${mean} +- ${off}`);
});
test('kat natarcia rosnie przez caly lot, a cialo coraz mocniej kladzie sie na nartach', () => {
  for (const id of ['sorholm', 'krucza-gran', 'wielki-orlik']) {
    let first = null, last = null; fly(hillById(id), (s, a) => { if (s.airTime >= 1) { first ??= a; last = a; } });
    assert.ok(last.natarcie - first.natarcie >= 5, `${id}: natarcie ${first.natarcie.toFixed(1)} do ${last.natarcie.toFixed(1)}`);
    assert.ok(first['nogi do nart'] - last['nogi do nart'] >= 8, `${id}: nogi do nart ${first['nogi do nart'].toFixed(1)} do ${last['nogi do nart'].toFixed(1)}`);
  }
});
