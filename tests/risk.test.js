// Progi ryzyka: da sie wywalic, ale dobry skok jest bezpieczny. To decyzje projektowe do korekty po graniu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hillById } from '../src/core/hills.js';
import { chooseGate, pilotJump } from '../src/core/pilot.js';
import { createWind } from '../src/core/wind.js';
import { createRng } from '../src/core/rng.js';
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
test('kto nic nie robi w locie, ten upada', () => {
  assert.ok(series(K122, PLAYERS['bierny w locie']).falls >= 0.9);
  assert.ok(series('mglawy-zleb', PLAYERS['bierny w locie']).falls >= 0.5);
});
test('klawiatura z ludzkim refleksem pozwala skakac daleko i ustac', () => {
  const keys = PLAYERS['klawiatura, reakcja 0,2 s'], short = series('mglawy-zleb', keys), big = series(K122, keys), giant = series('koniec-swiata', keys, 12);
  assert.ok(short.falls <= 0.05, `K65 ${short.falls}`);
  assert.ok(big.falls <= 0.12 && big.mean > 115, `K122 ${big.falls} ${big.mean}`);
  assert.ok(giant.falls <= 0.2 && giant.mean > 700, `K1000 ${giant.falls} ${giant.mean}`);
});
test('szarpanie sterem i spozniona reakcja kosztuja metry', () => {
  const best = series(K122, PLAYERS['bezbledny']).mean;
  assert.ok(series(K122, PLAYERS['szarpie sterem']).mean < best * 0.93);
  assert.ok(series(K122, PLAYERS['spozniony, reakcja 0,35 s']).mean < best * 0.95);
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
