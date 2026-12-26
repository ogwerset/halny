// Progi ryzyka: da sie wywalic, ale dobry skok jest bezpieczny. To decyzje projektowe do korekty po graniu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hillById } from '../src/core/hills.js';
import { chooseGate, pilotJump } from '../src/core/pilot.js';
import { createWind } from '../src/core/wind.js';
import { createRng } from '../src/core/rng.js';
import { judgeJump } from '../src/core/scoring.js';
import { upgrade } from '../src/game/store.js';
import { PLAYERS, playJump } from '../tools/players.mjs';

const N = 200, gates = new Map();
const gateFor = (h, w) => { const k = h.id + Math.round(w.mean * 4); if (!gates.has(k)) gates.set(k, chooseGate(h, w.mean)); return gates.get(k); };
function series(id, player, n = N) {
  const h = hillById(id), out = [];
  for (let seed = 1; seed <= n; seed++) {
    const w = createWind(h, seed), s = playJump(h, w, { gate: gateFor(h, w), ...player });
    if (!player.when || player.when(s)) out.push(s);
  }
  return { falls: out.filter((s) => s.fall).length / out.length, mean: out.reduce((a, s) => a + s.distance, 0) / out.length, causes: new Set(out.map((s) => s.fall)), n: out.length };
}
const K122 = 'krucza-gran';

test('bezbledny gracz upada najwyzej w 2% skokow', () => {
  for (const id of ['mglawy-zleb', K122, 'wielki-orlik']) assert.ok(series(id, PLAYERS['bezbledny']).falls <= 0.02, id);
});
test('dobry gracz z ludzka reakcja upada rzadko i leci daleko', () => {
  const r = series(K122, PLAYERS['dobry, reakcja 0,2 s']);
  assert.ok(r.falls <= 0.08 && r.mean > 115, `${r.falls} ${r.mean}`);
});
test('skoczek nie leci sam: kto po wybiciu nic nie robi, ten staje w powietrzu i spada blisko', () => {
  for (const id of [K122, 'mglawy-zleb', 'wielki-orlik']) { const r = series(id, PLAYERS['bierny w locie'], 60), best = series(id, PLAYERS['bezbledny'], 60); assert.ok(r.falls >= 0.95 && r.mean < best.mean * 0.82, `${id} ${r.falls} ${r.mean} ${best.mean}`); assert.ok(r.causes.has('stall')); }
});
test('zadne stale polozenie ciala nie zastapi prowadzenia', () => {
  const good = series(K122, PLAYERS['dobry, reakcja 0,2 s'], 60).mean;
  for (const hold of [-1, -0.8, -0.6, -0.45, -0.3, 0, 0.5]) { const r = series(K122, { hold }, 30); assert.ok(r.falls >= 0.25 || r.mean < good * 0.92, `${hold}: ${r.falls} ${r.mean}`); }
});
test('ster do oporu konczy sie upadkiem, w przod i w tyl', () => {
  for (const p of ['caly czas do przodu', 'caly czas do tylu']) assert.ok(series(K122, PLAYERS[p], 60).falls >= 0.95, p);
});
test('im blizej granicy, tym dalej, a na samej granicy leci sie na glowe', () => {
  const [safe, good, bold, mad] = [-0.2, 0.05, 0.3, 0.75].map((to) => series(K122, { to }, 80));
  assert.ok(safe.mean + 4 < good.mean && good.mean + 2 < bold.mean, `${safe.mean} ${good.mean} ${bold.mean}`);
  assert.ok(bold.falls <= 0.15 && mad.falls >= 0.7, `${bold.falls} ${mad.falls}`);
});
test('klawiatura z ludzkim refleksem pozwala skakac daleko i ustac', () => {
  const keys = PLAYERS['klawiatura, reakcja 0,2 s'], short = series('mglawy-zleb', keys), big = series(K122, keys);
  // na gigancie ten gracz leci pod sam HS, a tam telemark puszcza kazdemu, wiec laduje na dwie nogi; telemark sprawdza spokojniejszy skok
  const giant = series('koniec-swiata', { ...keys, type: 'parallel' }, 12), calm = series('koniec-swiata', PLAYERS['klawiatura, ostrozny'], 12);
  assert.ok(short.falls <= 0.05, `K65 ${short.falls}`);
  assert.ok(big.falls <= 0.12 && big.mean > 115, `K122 ${big.falls} ${big.mean}`);
  assert.ok(giant.falls <= 0.2 && giant.mean > 700, `K1000 ${giant.falls} ${giant.mean}`);
  assert.ok(calm.falls <= 0.1 && calm.mean > 700, `K1000 telemark ${calm.falls} ${calm.mean}`);
});
test('szarpanie sterem kosztuje metry, a ze spozniona reakcja nie da sie jechac po krawedzi', () => {
  assert.ok(series(K122, PLAYERS['szarpie sterem']).mean < series(K122, PLAYERS['bezbledny']).mean * 0.93);
  const quick = series(K122, { to: 0.45, delay: 0.1 }), late = series(K122, { to: 0.45, delay: 0.4 });
  assert.ok(late.falls > quick.falls + 0.1, `${late.falls} ${quick.falls}`);
});
test('ladowanie w ostatniej chwili konczy sie upadkiem co najmniej w 40%', () => {
  const late = series(K122, PLAYERS['ladowanie 0,16 s przed ziemia']).falls, ok = series(K122, PLAYERS['ladowanie 0,25 s przed ziemia']).falls;
  assert.ok(late >= 0.4 && ok < late / 2, `${late} ${ok}`);
});
test('po twardym ladowaniu trzeba balansowac', () => {
  const r = series(K122, PLAYERS['bierny na odjezdzie, twarde']);
  assert.ok(r.n >= 10 && r.falls >= 0.5, `${r.falls} z ${r.n}`);
  assert.ok(r.causes.has('balance'));
});
test('brak wybicia skraca skok co najmniej o 25%', () => {
  assert.ok(series(K122, PLAYERS['bez wybicia']).mean < series(K122, PLAYERS['bezbledny']).mean * 0.75);
});
test('pelna asysta pozwala poczatkujacemu doleciec i wyladowac', () => {
  const r = series(K122, { air: false, out: false, assist: 1 }, 60);
  assert.ok(r.falls <= 0.05 && r.mean > 110, `${r.falls} ${r.mean}`);
});
test('trzymanie klawisza rzuca przez dzioby albo na plecy', () => {
  const h = hillById(K122), gate = chooseGate(h, 0);
  assert.equal(playJump(h, createWind(h, 1), { gate, hold: -1 }).fall, 'tumble');
  assert.equal(playJump(h, createWind(h, 1), { gate, hold: 1 }).fall, 'stall');
});
test('wybic sie mozna o wiele za wczesnie i za pozno, a kazde trzy setne sekundy obok progu kosztuja metry', () => {
  const at = (tau) => series(K122, { tau, perfect: true }, 20).mean, best = at(0.25), row = [0.25, 0.31, 0.36, 0.42, 0.5].map(at), late = [0.25, 0.2, 0.15, 0.1, 0.03].map(at);
  for (const side of [row, late]) for (let i = 1; i < side.length; i++) assert.ok(side[i] < side[i - 1] - 2, `${row} / ${late}`);
  assert.ok(row[4] < best * 0.5 && late[4] < best * 0.5, `${row} / ${late}`);
  assert.ok(at(1.2) < best * 0.4, 'podskok na rozbiegu'); assert.ok(at(-0.15) < best * 0.4, 'za progiem');
});
test('rywale upadaja w 0,5-4% skokow', () => {
  const h = hillById(K122); let falls = 0; const n = 600;
  for (let seed = 1; seed <= n; seed++) {
    const w = createWind(h, seed), rng = createRng(seed * 77 + 5);
    falls += !!pilotJump(h, w, { gate: gateFor(h, w), skill: 0.62 + 0.35 * rng.next(), rng }).fall;
  }
  assert.ok(falls / n >= 0.005 && falls / n <= 0.04, `${falls} z ${n}`);
});
test('stary zapis: domyslna asysta przechodzi na nowa, wlasna zostaje', () => {
  assert.equal(upgrade({ assist: 0.35, name: 'A' }).assist, undefined);
  assert.equal(upgrade({ assist: 0.8 }).assist, 0.8);
  assert.equal(upgrade({ v: 2, assist: 0.35 }).assist, 0.35);
});
test('za daleko na dwie nogi da sie ustac w glebokim przysiadzie: do ok. 15 m za HS, z nizsza nota, a telemark, spoznienie i krzywy lot dalej konczy sie upadkiem', () => {
  const h = hillById(K122), over = (up, more = {}) => { const w = createWind(h, 1); return playJump(h, w, { gate: Math.min(h.gates, gateFor(h, w) + up), ...PLAYERS['bezbledny'], type: 'parallel', ...more }); };
  const usual = over(2), far = [10, 14, 18, 22].map((up) => over(up)).filter((s) => s.distance > h.HS + 8 && s.distance < h.HS + 18);
  assert.ok(far.length >= 2 && far.every((s) => !s.fall && s.squat > 0.25), far.map((s) => `${s.distance} ${s.fall} ${s.squat}`).join(', '));
  assert.equal(usual.squat, 0); const style = (s) => judgeJump(s, createRng(1)).style; assert.ok(style(far[0]) < style(usual) - 3, `${style(far[0])} ${style(usual)}`);
  for (const [name, more] of Object.entries({ telemark: { type: 'telemark' }, spoznione: { land: 0.2 }, krzywo: { to: 0.75 } })) assert.ok(over(14, more).fall, name);
});
