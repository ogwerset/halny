// Rownowaga po ladowaniu: znacznik idzie za palcem, zostaje przy nim, a kto reaguje jak czlowiek, ten dojezdza do linii.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hillById } from '../src/core/hills.js';
import { createWind } from '../src/core/wind.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { groundIn, prepareLanding, step } from '../src/core/physics.js';
import { DT } from '../src/core/tuning.js';
import { createRide, IDLE } from '../src/core/ride.js';
import { createRunout, DRIFT } from '../src/game/odjazd.js';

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
function human(gain = 6) { const seen = []; let y = 0; return (s) => { seen.push(s.balance); if (seen.length > 60) seen.shift(); if (s.landedT < 0.3) return { y, held: true }; const off = seen[0]; if (Math.abs(off) > 0.08) y -= Math.sign(off) * Math.min(2.5 * DT, Math.abs(off) * gain * DT); return { y, held: true }; }; }
/** Palec, ktory od pol sekundy po ladowaniu jedzie do miejsca to, tempem reki. */
const slide = (to) => (s) => ({ held: true, y: Math.sign(to) * Math.min(Math.abs(to), Math.max(0, s.landedT - 0.5) * 2) });
const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1), falls = (list) => list.filter((r) => r.fell).length;

test('kto po twardym ladowaniu sciaga znacznik w zielone, dojezdza, a kto nic nie robi, czesto lezy', () => {
  const sway = (by, gain) => [SEEDS.map((n) => outrun(n, null, { by })), SEEDS.map((n) => outrun(n, human(gain), { by }))].map(falls);
  for (const [by, gain] of [['mouse', 6], ['touch', 4]]) { const [none, led] = sway(by, gain); assert.ok(none >= 6, `${by} ${none}`); assert.ok(led <= none / 2, `${by}: ${led} z ${none}`); } // na telefonie nic nie ciagnie do srodka, wiec bez przerwy goniacy palec (6) sam by go rozbujal
});
test('zlapany znacznik zostaje tam, gdzie byl, a potem idzie za palcem w te sama strone', () => {
  for (const by of ['mouse', 'touch']) {
    let early = null, still = null; const at = (y) => { let moved = null; outrun(1, (s) => ({ held: true, y: s.landedT < 1 ? 0 : y }), { by, late: 0.6, each: (s) => { if (Math.abs(s.landedT - 0.6) < DT) early = s.balance; if (Math.abs(s.landedT - 0.98) < DT) still = s.balance; if (Math.abs(s.landedT - 1.45) < DT) moved = s.balance; } }); return moved; };
    const moved = at(-0.3) - at(0); assert.ok(Math.abs(still - early) < (by === 'mouse' ? 0.06 : 0.15), `${by} ${early} ${still}`); assert.ok(moved < -0.2 && moved > -0.4, `${by} ${moved}`); // na telefonie nierownosci lekko chwieja, wiec liczy sie roznica
  }
});
test('podniesiony palec i mysz, ktora stoi, nie ruszaja skoczkiem, a klawiatura omija te droge', () => {
  outrun(2, () => ({ held: false, y: 0.8 }), { by: 'mouse', each: (s, now) => assert.equal(now.y, 0) }); const free = []; for (const y of [0.8, -0.8]) outrun(2, () => ({ held: false, y }), { each: (s, now) => free.push(now.y) }); assert.deepEqual(free.slice(0, free.length / 2), free.slice(free.length / 2)); // na telefonie bez palca chwieje nim zeskok, a nie miejsce, w ktorym palec lezal
  const r = createRunout(), now = { ...IDLE, ky: 1 }; assert.equal(r.read({ phase: 'outrun', landedT: 1, balance: 0.5, spin: 0 }, now, { y: 0, x: 0, held: true }), now);
  const air = { ...IDLE, by: 'touch', spot: 0.1 }; assert.equal(r.read({ phase: 'flight' }, air, { y: 0, x: 0, held: true }), air);
});
test('zapis nie puchnie: najwyzej 60 zmian drazka na sekunde, kazda w swoim zakresie', () => {
  let bad = 0; const r = outrun(3, human(), { each: (s, now) => { if (Math.abs(now.y) > 1 || Math.abs(now.y * 20 - Math.round(now.y * 20)) > 1e-6) bad++; } }); assert.equal(bad, 0); assert.ok(r.moves <= 61 * r.s.landedT, `${r.moves} przez ${r.s.landedT} s`);
});
test('telefon: skoczek nie ucieka spod palca, ale chwieje sie i nie wraca sam do srodka', () => {
  let far = 0, sway = 0; for (const seed of SEEDS) { const r = outrun(seed, (s) => ({ held: s.landedT > 0.3, y: 0 }), { late: 0.6, each: (s) => { far = Math.max(far, Math.abs(s.balance)); } }); assert.ok(!r.fell, `${seed}`); sway += r.sway > 0.12; }
  assert.ok(far < 0.8 && sway > SEEDS.length / 2, `${far} ${sway}`);
  let off = 0; const end = outrun(1, slide(0.15), { late: 0.6, each: (s) => { if (Math.abs(s.landedT - 1.4) < DT) off = s.balance; } }); assert.ok(!end.fell && off > 0.2 && off < 0.6, `${off} ${end.fell}`);
});
test('telefon: po dobrym ladowaniu lezy ten, kto pusci palec albo wyjedzie nim za daleko; komputer ma po staremu', () => {
  const good = (hand, by) => falls(SEEDS.map((n) => outrun(n, hand(), { late: 0.6, by }))); assert.equal(good(() => human(4)), 0);
  const none = good(() => null); assert.ok(none >= 3 && none <= 12, `${none}`); assert.equal(good(() => slide(1)), 30);
  assert.equal(good(() => slide(1), 'mouse'), 0); assert.equal(good(() => null, 'mouse'), 0);
});
test('lot palcem: powietrze lekko chwieje, tuz przed ziemia juz nie, a mysz i klawisze ida bez zmian', () => {
  const hill = hillById('krucza-gran'), p = createPilot(hill, createWind(hill, 1), { gate: chooseGate(hill, 0), assist: 0.12 }), s = p.jump, r = createRunout(), spots = [];
  while (s.phase !== 'outrun' && !s.fall) { if (s.phase === 'flight') { const now = { ...IDLE, by: 'touch', down: true, spot: 0 }, out = r.read(s, now, { y: 0, x: 0, held: false }); spots.push([groundIn(s), out.spot / s.back]); } step(s, p.lean()); }
  const most = Math.max(...spots.map((x) => Math.abs(x[1]))); assert.ok(most > 0.04 && most < 0.45, `${most}`);
  const end = spots.filter((x) => x[0] < DRIFT.calm[0]); assert.ok(end.length > 20 && end.slice(9).every((x) => x[1] === end.at(-1)[1])); for (const by of ['key', 'mouse']) { const now = { ...IDLE, by }; assert.equal(createRunout().read({ phase: 'flight', airTime: 2 }, now, { y: 0, x: 0, held: false }), now); }
});
