// Skok czlowieka z klawiatura, bez bota: kto trzyma ↑ albo nie dotyka niczego, ma leciec w pozycji, a nie koziolkowac.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS, hillById } from '../src/core/hills.js';
import { hold } from '../src/core/hands.js';
import { chooseGate } from '../src/core/pilot.js';
import { createJump, load, push, release, step } from '../src/core/physics.js';
import { createWind } from '../src/core/wind.js';
import { keyLean } from '../src/game/keys.js';
import { PLAYERS, playJump } from '../tools/players.mjs';

const DEG = 180 / Math.PI;
function series(hill, player, n, more = {}) {
  let falls = 0, far = 0;
  for (let seed = 1; seed <= n; seed++) { const w = createWind(hill, seed), s = playJump(hill, w, { gate: chooseGate(hill, w.mean), type: 'auto', ...player, ...more }); falls += !!s.fall; far += s.distance / hill.K / n; }
  return { falls: falls / n, far };
}
for (const hill of HILLS) test(`${hill.name}: kto nie steruje, ten lezy, a kto prowadzi spokojnie, ten leci w okolice K`, () => {
  const none = series(hill, PLAYERS['klawiatura, nic nie wciska'], 10), calm = series(hill, PLAYERS['klawiatura, ostrozny'], 10, { type: 'parallel' });
  assert.ok(none.falls >= (hill.K < 100 ? 0.5 : 0.95), `nic: ${none.falls}`);
  assert.ok(calm.falls <= 0.1 && calm.far > 0.95, `prowadzi: ${calm.falls} ${calm.far}`);
});
for (const id of ['mglawy-zleb', 'krucza-gran', 'wielki-orlik']) test(`${id}: jazda blisko krawedzi niesie dalej niz spokojna i da sie ja ustac`, () => {
  const hill = hillById(id), calm = series(hill, PLAYERS['klawiatura, ostrozny'], 30), bold = series(hill, PLAYERS['klawiatura, reakcja 0,2 s'], 30);
  assert.ok(bold.falls <= 0.1 && bold.far > calm.far + 0.005, `${bold.falls} ${bold.far} ${calm.far}`);
});
test('klawisz trzymany caly lot przewraca, a do uratowania sluzy ten drugi', () => {
  const hill = hillById('krucza-gran'), all = series(hill, PLAYERS['klawiatura, trzyma ↑'], 20), saved = series(hill, PLAYERS['klawiatura, reakcja 0,2 s'], 20);
  assert.ok(all.falls >= 0.8, `trzyma ${all.falls}`); assert.ok(saved.falls <= 0.1 && saved.far > 1, `ratuje ↓ ${saved.falls} ${saved.far}`);
});
test('hamowanie skraca skok, ale nie przewraca', () => {
  const hill = hillById('krucza-gran'), calm = series(hill, PLAYERS['klawiatura, ostrozny'], 20);
  for (const p of ['klawiatura, trzyma ↓', 'klawiatura, na zmiane']) { const r = series(hill, PLAYERS[p], 20); assert.ok(r.falls <= 0.05 && r.far < calm.far, `${p} ${r.falls} ${r.far}`); }
});
test('chwianie narasta dopiero po chwili od puszczenia steru, a ster zbija je do zera i nie przerzuca na druga strone', () => {
  const hill = hillById('krucza-gran'), s = createJump(hill, { mean: 0, at: () => 0 }, { gate: 12, assist: 0.12 });
  release(s); load(s);
  while (s.phase === 'inrun') { if (s.pushT === null && s.u / Math.max(1, s.v) <= 0.26) push(s); step(s, 0); }
  const run = (t, stick) => { for (let i = 0; i < t * 240 && !s.fall; i++) step(s, hold(s, stick)); return s.drift; };
  assert.ok(Math.abs(run(0.3, 0)) < 0.06, `${s.drift}`);
  const gone = run(1.1, 0); assert.ok(gone > 0.15 && !s.fall, `${gone}`);
  const back = run(0.4, 1); assert.ok(Math.abs(back) < 0.01, `${back}`);
});
test('puszczony klawisz oddaje pozycje w ulamku sekundy', () => {
  let l = 0; for (let i = 0; i < 180; i++) l = keyLean(l, -1, i / 120, 1 / 120);
  assert.equal(l, -1); for (let i = 0; i < 20; i++) l = keyLean(l, 0, 0, 1 / 120); assert.equal(l, 0);
});
