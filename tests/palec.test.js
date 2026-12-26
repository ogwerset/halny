// Palec na pasku pozycji: znacznik idzie za palcem, zostaje przy nim i nie daje przewagi nad klawiatura.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hillById } from '../src/core/hills.js';
import { follow, hold, spotRange } from '../src/core/hands.js';
import { chooseGate } from '../src/core/pilot.js';
import { createJump, load, push, release, step } from '../src/core/physics.js';
import { calm as still } from '../src/core/wind.js';
import { days, fingerJump, markAt, respond } from '../tools/palec.mjs';

test('znacznik idzie za palcem i tam zostaje', () => {
  for (const [from, to] of [[0, -0.09], [0, 0.12], [-0.09, 0]]) { const r = respond(from, to), tag = `${from} -> ${to}: ${JSON.stringify(r)}`; assert.ok(!r.fall && r.starts < 0.22 && r.there < 0.7 && r.miss < 8, tag); }
});
test('nieruchomy palec doprowadza skok do ladowania przy kazdym wietrze skoczni', () => {
  for (const id of ['mglawy-zleb', 'krucza-gran', 'wielki-orlik']) assert.equal(days(id, 10).finger({ to: 0 }).falls, 0, id);
});
test('palec podniesiony dziala jak puszczony klawisz: chwile trzyma, potem skoczek leci na glowe, a ponowne dotkniecie go ratuje', () => {
  const hill = hillById('krucza-gran'), gate = chooseGate(hill, 0), log = {}; const s = fingerJump(hill, still, { gate, lift: 2, each: (j) => { log[j.airTime.toFixed(2)] ??= markAt(j); } });
  assert.ok(Math.abs(log['2.60'] - log['2.00']) < 0.04 && s.fall === 'tumble', `${log['2.00']} ${log['2.60']} ${s.fall}`);
  const j = createJump(hill, still, { gate, assist: 0.12 }); release(j); load(j); while (j.phase === 'inrun') { if (j.pushT === null && j.u / Math.max(1, j.v) <= 0.26) push(j); step(j, 0); }
  while (!j.fall && j.phase === 'flight' && !(j.airTime > 2.4 && j.balance < -0.5)) step(j, follow(j, 0, j.airTime < 1.8)); assert.ok(!j.fall && j.balance < -0.4, `${j.fall} ${j.balance}`);
  for (let i = 0; i < 200; i++) step(j, follow(j, 0, true)); assert.ok(!j.fall && Math.abs(j.balance) < 0.3, `${j.fall} ${j.balance}`);
});
test('kto w locie nie dotknal ekranu, ten nie prowadzi: tak samo jak bez klawisza', () => {
  const hill = hillById('krucza-gran'), fly = (lean) => { const s = createJump(hill, still, { gate: 34, assist: 0.12 }); release(s); load(s); while (!s.fall && s.phase !== 'outrun') { if (s.phase === 'inrun' && s.pushT === null && s.u / Math.max(1, s.v) <= 0.26) push(s); step(s, s.phase === 'flight' ? lean(s) : 0); } return s; };
  const a = fly((s) => follow(s, 0.2, false)), b = fly((s) => hold(s, 0)); assert.equal(a.t, b.t); assert.equal(a.fall, b.fall); assert.ok(a.fall);
});
test('palec nie ma przewagi nad najlepsza klawiatura: na kazdej wielkosci skoczni najwyzej 2% dalej', () => {
  for (const [id, n] of [['mglawy-zleb', 10], ['krucza-gran', 10], ['velika-senca', 8], ['wielki-orlik', 8]]) { const d = days(id, n), keys = d.bestKeys(0.12).far; for (const fix of [0, 0.8]) { const f = d.bestFinger(fix).far; assert.ok(f < keys * 1.02 && f > keys * 0.93, `${id}, poprawia ${fix}: palec ${f.toFixed(1)}, klawiatura ${keys.toFixed(1)}`); } }
});
test('palec dociagniety za krawedz w arcade robi salto, w zwyklym skoku konczy sie upadkiem', () => {
  const hill = hillById('krucza-gran'); for (const arcade of [true, false]) { const s = createJump(hill, still, { gate: 34, assist: 0.12, arcade }); release(s); load(s); while (!s.fall && !s.trick && s.airTime < 3) { if (s.phase === 'inrun' && s.pushT === null && s.u / Math.max(1, s.v) <= 0.26) push(s); step(s, s.phase === 'flight' ? (s.airTime < 1 ? hold(s, 0) : follow(s, spotRange(s)[1], true)) : 0); } assert.ok(arcade ? s.trick?.kind === 'back' : s.fall === 'stall', `${arcade} ${s.trick?.kind} ${s.fall}`); }
});
