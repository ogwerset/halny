// Maskotka sponsora: po dobrych skokach czesciej przytula, po slabszych czesciej oblewa, po upadku tryska gejzer, a powtorka i kazdy ekran w pokoju pokazuja to samo.
import assert from 'node:assert/strict';
import test from 'node:test';
import { HILLS, hillById } from '../src/core/hills.js';
import { SEROWE, cheeseOf } from '../src/game/audio/mix.js';
import { PO_UPADKU, REST, czeka, dogrywka, goscie, ileDogrywa, kolo, lezy, oblanie, postoj, slup, smaczek, stanie, tryska, uscisk, zamiar, zegar } from '../src/game/maskotka.js';
import { CHLUST, DOTYK, ILE, KANALY as K, NUMERY, STOI, TRAFIA, policz, pozaMaskotki, punkt } from '../src/game/ruch-maskotki.js';
import { createCiecz, createPowierzchnia, zWiadra } from '../src/game/world/night/ciecz.js';
import { wybuch, wybuchy, wysoko } from '../src/game/world/night/gejzer.js';
import { chooseGate } from '../src/core/pilot.js';
import { step } from '../src/core/physics.js';
import { createWind } from '../src/core/wind.js';
import { playJump } from '../tools/players.mjs';

const hill = hillById('hala-serowina'), jump = (o = {}) => ({ phase: 'outrun', distance: 140, landing: 'telemark', impact: 3.1, landedT: 8, speed: 0.1, x: 260, fall: null, t: 20, ...o });
const crash = (o = {}) => jump({ phase: 'crash', fall: { cause: 'twist', z: 0 }, ...o }), names = Object.keys(NUMERY);
const share = (distance, landing) => { let n = 0; for (let i = 0; i < 400; i++) n += zamiar(jump({ distance, landing, impact: 2 + i * 0.013 }), hill) !== 'oblewa'; return n / 400; };

test('czeka tylko na skoczni sponsora', () => assert.deepEqual(HILLS.filter(czeka).map((h) => h.id), ['hala-serowina']));
test('im lepszy skok, tym czesciej jest milo, ale oba finaly zdarzaja sie zawsze, a kazdy numer ma swoja kolej', () => {
  const [weak, middle, best] = [share(100, 'parallel'), share(140, 'telemark'), share(158, 'telemark')]; assert.ok(weak < middle && middle < best, `${weak} ${middle} ${best}`); assert.ok(weak > 0.04 && best < 0.96);
  const seen = {}; for (let i = 0; i < 600; i++) { const w = zamiar(jump({ impact: 2 + i * 0.011 }), hill); seen[w] = (seen[w] ?? 0) + 1; } assert.deepEqual(Object.keys(seen).sort(), names.toSorted()); for (const n of names) assert.ok(seen[n] > 40, `${n} ${seen[n]}`);
});
test('ten sam skok konczy sie zawsze tak samo, a po upadku maskotka nie podbiega', () => {
  const f = jump(); assert.equal(zamiar(f, hill), zamiar({ ...f, t: 99, speed: 5, x: 3 }, hill)); assert.equal(zamiar(crash(), hill), 'martwi'); assert.equal(zegar(crash()), 0); assert.equal(goscie(crash(), hill), 0); assert.equal(kolo(f, 'oblewa'), false);
});
test('przy jednym skoku jest najwyzej jeden smaczek, a czesto zaden, i zawsze ten sam', () => {
  const seen = { gomolka: 0, mysz: 0, null: 0 }; for (let i = 0; i < 600; i++) { const f = jump({ impact: 2 + i * 0.011 }), w = zamiar(f, hill), one = smaczek(f, w); seen[one]++; assert.equal(smaczek({ ...f, t: 70, speed: 3, landedT: 2, rest: 5 }, w), one); if (kolo(f, w)) assert.equal(one, 'gomolka'); if (w === 'oblewa') assert.notEqual(one, 'gomolka'); }
  for (const n in seen) assert.ok(seen[n] > 90, `${n} ${seen[n]}`); assert.equal(smaczek(crash(), 'martwi'), null);
});
test('zegar spotkania rusza przy hamowaniu, nie cofa sie i plynie dalej na postoju, a miejsce zatrzymania znane jest wczesniej', () => {
  let last = 0; for (let v = 25; v >= 0; v -= 0.5) { const t = zegar(jump({ speed: v })); assert.ok(t >= last); last = t; } assert.equal(zegar(jump({ speed: 20 })), 0); assert.ok(Math.abs(zegar(postoj(jump({ speed: 0 }), 3)) - STOI - 3) < 1e-9);
  assert.equal(stanie(jump({ speed: 0 })), 260); assert.ok(stanie(jump({ speed: 9.45 })) - 260 > 11 && stanie(jump({ speed: 9.45 })) - 260 < 12);
});
test('uscisk i ser zaczynaja sie dopiero, gdy skoczek stoi, a uscisk mija przed koncem nagrania', () => {
  assert.equal(uscisk(STOI), 0); assert.equal(oblanie(STOI), 0); assert.equal(uscisk(5), 1); assert.equal(oblanie(5), 1); assert.equal(uscisk(STOI + REST), 0); assert.equal(uscisk(5, 'oblewa'), 0); for (const n of names) assert.ok(DOTYK[n][0] > STOI);
});
test('powtorka dostaje caly postoj raz, a na innych skoczniach nic', () => {
  const frames = [jump({ t: 19, speed: 4 }), jump()]; dogrywka(frames, hill); const { length } = frames; assert.ok(Math.abs(frames.at(-1).rest - REST) < 0.05); for (let i = 1; i < length; i++) assert.ok(frames[i].t > frames[i - 1].t); dogrywka(frames, hill); assert.ok(frames.length - length <= 1);
  const other = [jump()]; dogrywka(other, hillById('krucza-gran')); assert.equal(other.length, 1); const fell = [crash({ speed: 0 })]; dogrywka(fell, hill); assert.ok(Math.abs(fell.at(-1).rest - PO_UPADKU) < 0.05);
});
test('ruch maskotki: stopy nie slizgaja sie, trzymaja sie ciala, a dlonie dosiegaja', () => {
  for (const n of names) {
    const a = policz(n), N = a.length / ILE, g = (i, c) => a[i * ILE + K[c]], down = {}; assert.ok(a.every(Number.isFinite), n);
    for (let i = 1; i < N; i++) {
      assert.ok(60 * Math.hypot(g(i, 'x') - g(i - 1, 'x'), g(i, 'z') - g(i - 1, 'z')) < 4.5, `${n}: za szybko w ${i / 60}`);
      if (n !== 'poslizg') for (const s of ['L', 'R']) { const at = [g(i, `foot${s}x`), g(i, `foot${s}z`)], far = Math.hypot(at[0] - g(i, 'x'), at[1] - g(i, 'z')); assert.ok(far < 0.62, `${n}: stopa ${far} m od ciala w ${i / 60}`); if (g(i, `foot${s}y`) > 0.005) down[s] = null; else { down[s] ??= at; const slid = Math.hypot(at[0] - down[s][0], at[1] - down[s][1]); assert.ok(slid < 0.03, `${n}: stopa zjechala ${slid} m w ${i / 60}`); } }
    }
  }
});
test('przy uscisku stoi tuz obok skoczka i patrzy na niego, a wiadro zamacha sie przed trafieniem', () => {
  const P = new Float32Array(ILE); pozaMaskotki('uscisk', 5, P); assert.ok(Math.hypot(P[K.x], P[K.z]) < 0.85 && Math.hypot(P[K.x], P[K.z]) > 0.35); const face = punkt(P, [0.3, 1, 0]), back = punkt(P, [-0.3, 1, 0]); assert.ok(Math.hypot(face[0], face[2]) < Math.hypot(back[0], back[2])); assert.ok(P[K.holdL] > 0.95 && P[K.holdR] > 0.95); assert.ok(CHLUST < TRAFIA);
});
test('gejzer tryska po kazdym upadku z lotu, a nie po za wczesnym wybiciu ani na innej skoczni', () => {
  assert.ok(tryska(crash(), hill)); assert.ok(!tryska(crash({ fall: { cause: 'early', z: 0 } }), hill)); assert.ok(!tryska(crash(), hillById('krucza-gran'))); assert.ok(!tryska(jump(), hill)); assert.equal(ileDogrywa(crash(), hillById('krucza-gran')), 0);
  assert.ok(!lezy(crash({ speed: 12 })) && lezy(crash({ speed: 1 }))); assert.equal(slup(crash({ speed: 12 }), hill), 0); assert.equal(slup(crash({ speed: 0 }), hill), 1);
});
test('ser z wiadra leci na skoczka, nie wpada w snieg ani w cialo, a czesc splywa po nim', () => {
  const body = [[0, 0.95, 0, 0, 1.42, 0, 0.155], [0, 0.9, 0.1, 0, 0.1, 0.1, 0.08]], sim = createCiecz({ ...zWiadra({ many: 260, mouth: [0, 1.3, -1.1], way: [0, 0.1, 0.995], fast: 5 }), body }); let most = 0;
  for (let i = 0; i < 150; i++) { sim.step(1 / 120); most = Math.max(most, sim.on.filter((c) => c >= 0).length); } assert.ok(most > 60, `${most}`); assert.ok(sim.x.every(Number.isFinite));
  for (let i = 0; i < sim.n; i++) { assert.ok(sim.x[i * 3 + 1] >= 0.0119); const y = sim.x[i * 3 + 1]; if (y > 0.95 && y < 1.42) assert.ok(Math.hypot(sim.x[i * 3], sim.x[i * 3 + 2]) > 0.15); }
});
test('powierzchnia cieczy jest zamknieta i obrocona na zewnatrz, a drugie ulozenie nie pamieta pierwszego', () => {
  const s = createPowierzchnia({ size: [2, 2, 2], cell: 0.06 }), balls = Float32Array.from([1, 1, 1, 0.3, 1.25, 1, 1, 0.2]), n = s.build(balls, 2, [0, 0, 0]), edges = new Map(); let volume = 0; assert.ok(n > 300);
  for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map((k) => s.index[i + k]), [a, b, c] = t.map((v) => s.position.slice(v * 3, v * 3 + 3)); volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; for (let k = 0; k < 3; k++) { const e = [t[k], t[(k + 1) % 3]].join(), back = [t[(k + 1) % 3], t[k]].join(); if (edges.has(back)) edges.delete(back); else edges.set(e, 1); } }
  assert.equal(edges.size, 0); assert.ok(volume > 0.05 && volume < 0.4, `${volume}`); for (let i = 0; i < s.vertices; i++) assert.ok(Math.abs(Math.hypot(...s.normal.slice(i * 3, i * 3 + 3)) - 1) < 1e-3);
  s.build(Float32Array.from([0.4, 0.4, 0.4, 0.1]), 1, [0, 0, 0]); for (let i = 0; i < s.vertices * 3; i++) assert.ok(s.position[i] < 0.7); assert.equal(s.build(balls, 0, [0, 0, 0]), 0);
});
test('kazdy numer brzmi raz, cofniecie powtorki milczy, a gejzer slychac od pierwszego uderzenia', () => {
  let was = { what: null, t: 0, now: 0, fell: false }, heard = []; const go = (from, to, what, bursts = null) => { for (let t = from; t <= to; t += 1 / 60) { const [next, out] = cheeseOf(was, { what, t: bursts ? 0 : t }, bursts, t); was = next; heard.push(...out.map(([n]) => n)); } };
  go(0, 9, 'oblewa'); assert.equal(heard.filter((n) => n === 'chlust').length, 1); heard = []; cheeseOf(was, { what: 'oblewa', t: 1 }, null, 1)[1].forEach(([n]) => heard.push(n)); assert.equal(heard.length, 0);
  was = { what: null, t: 0, now: 9.98, fell: false }; go(10, 16, 'martwi', { spurts: [10, 11.05, 12.1], main: 13.5 }); assert.equal(heard.filter((n) => n === 'chlust').length, 3); assert.equal(heard.filter((n) => n === 'gejzer').length, 1); assert.deepEqual(SEROWE, ['chlust', 'gejzer']);
});

test('gejzery wynikaja z upadku: kazde mocniejsze uderzenie ciala o zeskok daje bryzg w swoim miejscu, a mocniejsze siega wyzej', () => {
  const s = playJump(hill, createWind(hill, 5), { gate: chooseGate(hill, 0), land: 0 }); assert.ok(s.doll); while (!s.done) step(s, 0);
  const { hits } = s.doll; assert.ok(hits.length >= 2, `${hits.length} uderzen`); for (const [i, h] of hits.entries()) { assert.ok(h.v > 2.5 && h.x > 0 && h.t >= (hits[i - 1]?.t ?? 0)); }
  const f = { t: 30, fall: { t: hits[1].t, hits } }, seen = wybuchy(f); assert.ok(seen.length >= 1 && seen.every((h) => h.t <= f.fall.t + 1e-6), 'bryzg nie moze wyprzedzic uderzenia');
  assert.equal(wybuchy({ t: 1, fall: { t: 0, hits: [{ t: 0.4, v: 9, go: 20 }] } }).length, 0); assert.equal(wybuchy({ t: 1, fall: null }).length, 0);
  assert.ok(wysoko(3) < wysoko(6) && wysoko(6) < wysoko(9)); assert.ok(wybuch([{ v: 3 }]) < wybuch([{ v: 9 }, { v: 7 }]));
});
