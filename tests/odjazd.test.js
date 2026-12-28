// Rownowaga po ladowaniu: znacznik idzie za palcem, zostaje przy nim, a kto reaguje jak czlowiek, ten dojezdza do linii.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hillById } from '../src/core/hills.js';
import { createWind } from '../src/core/wind.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { groundIn, prepareLanding, step } from '../src/core/physics.js';
import { DT } from '../src/core/tuning.js';
import { createRide, IDLE } from '../src/core/ride.js';
import { createRunout } from '../src/game/odjazd.js';

/** Skok z ladowaniem w ostatniej chwili (late: s do ziemi). hand(s): { y, held } palca na sniegu albo null: nikt nie prowadzi. */
function outrun(seed, hand, { late = 0.36, by = 'touch', each = null, id = 'krucza-gran' } = {}) {
  const hill = hillById(id), p = createPilot(hill, createWind(hill, seed), { gate: chooseGate(hill, 0), assist: 0.12, hands: { land: true } }), s = p.jump, r = createRunout(), ride = createRide(); let moves = 0, last = 0;
  for (let i = 0; i < 240 * 40 && !s.safe && !s.fall && !s.done; i++) {
    if (s.phase !== 'outrun') { if (s.phase === 'flight' && !s.landing && s.airTime > 1 && groundIn(s) < late) prepareLanding(s, 'telemark'); step(s, p.lean()); continue; }
    const at = hand?.(s) ?? { y: 0, held: false }, now = r.read(s, { ...IDLE, by }, { x: 0, direct: false, ...at }); if (now.y !== last) { moves++; last = now.y; } step(s, ...ride.read(s, now, DT)); each?.(s, now);
  }
  return { fell: s.fall === 'balance', landed: s.landedT > 0, sway: s.sway, moves, s };
}
/** Czlowiek: widzi znacznik z opoznieniem 0,25 s i sciaga go do srodka palcem, ktory rusza sie najwyzej 2,5 wychylenia na sekunde. */
function human() { const seen = []; let y = 0; return (s) => { seen.push(s.balance); if (seen.length > 60) seen.shift(); if (s.landedT < 0.3) return { y, held: true }; const off = seen[0]; if (Math.abs(off) > 0.08) y -= Math.sign(off) * Math.min(2.5 * DT, Math.abs(off) * 6 * DT); return { y, held: true }; }; }
const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1), falls = (list) => list.filter((r) => r.fell).length;

test('kto po twardym ladowaniu sciaga znacznik w zielone, dojezdza, a kto nic nie robi, czesto lezy', () => {
  const none = SEEDS.map((n) => outrun(n, null)), led = SEEDS.map((n) => outrun(n, human())); assert.ok(falls(none) >= 6, `${falls(none)}`); assert.ok(falls(led) <= falls(none) / 2, `${falls(led)} z ${falls(none)}`);
});
test('zlapany znacznik zostaje tam, gdzie byl, a potem idzie za palcem w te sama strone', () => {
  let early = null, still = null, moved = null; outrun(1, (s) => ({ held: true, y: s.landedT < 1 ? 0 : -0.3 }), { late: 0.6, each: (s) => { if (Math.abs(s.landedT - 0.6) < DT) early = s.balance; if (Math.abs(s.landedT - 0.98) < DT) still = s.balance; if (Math.abs(s.landedT - 1.45) < DT) moved = s.balance; } });
  assert.ok(Math.abs(still - early) < 0.06, `${early} ${still}`); assert.ok(moved - still < -0.2 && moved - still > -0.4, `${still} ${moved}`);
});
test('podniesiony palec i mysz, ktora stoi, nie ruszaja skoczkiem, a klawiatura omija te droge', () => {
  outrun(2, () => ({ held: false, y: 0.8 }), { each: (s, now) => assert.equal(now.y, 0) });
  const r = createRunout(), now = { ...IDLE, ky: 1 }; assert.equal(r.read({ phase: 'outrun', landedT: 1, balance: 0.5, spin: 0 }, now, { y: 0, x: 0, held: true }), now);
  const air = { ...IDLE, by: 'touch', spot: 0.1 }; assert.equal(r.read({ phase: 'flight' }, air, { y: 0, x: 0, held: true }), air);
});
test('zapis nie puchnie: najwyzej 60 zmian drazka na sekunde, kazda w swoim zakresie', () => {
  let bad = 0; const r = outrun(3, human(), { each: (s, now) => { if (Math.abs(now.y) > 1 || Math.abs(now.y * 20 - Math.round(now.y * 20)) > 1e-6) bad++; } }); assert.equal(bad, 0); assert.ok(r.moves <= 61 * r.s.landedT, `${r.moves} przez ${r.s.landedT} s`);
});
