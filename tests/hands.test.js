// Skok czlowieka z klawiatura, bez bota: klawisz jest polozeniem ciala, a nie samym lotem.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS, hillById } from '../src/core/hills.js';
import { hold } from '../src/core/hands.js';
import { chooseGate } from '../src/core/pilot.js';
import { createJump, DT, idealAttack, load, push, release, step } from '../src/core/physics.js';
import { calm as still, createCustomWind, createWind, WIND_PRESETS } from '../src/core/wind.js';
import { keyLean } from '../src/core/keys.js';
import { PLAYERS, playJump } from '../tools/players.mjs';

const DEG = 180 / Math.PI;
function series(hill, player, n, more = {}) {
  let falls = 0, far = 0;
  for (let seed = 1; seed <= n; seed++) { const w = createWind(hill, seed), s = playJump(hill, w, { gate: chooseGate(hill, w.mean), type: 'auto', ...player, ...more }); falls += !!s.fall; far += s.distance / hill.K / n; }
  return { falls: falls / n, far };
}
for (const hill of HILLS) test(`${hill.name}: kto nie steruje, ten lezy, a kto prowadzi spokojnie, ten leci w okolice K`, () => {
  const none = series(hill, PLAYERS['klawiatura, nic nie wciska'], 10), calm = series(hill, PLAYERS['klawiatura, ostrozny'], hill.giant ? 10 : 30, { type: 'parallel' }); // 30 dni, bo jeden dzien potrafi zabrac 20 m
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
test('rownowaga psuje sie dopiero po chwili od puszczenia klawisza, potem coraz szybciej, a przeciwny klawisz ja ratuje', () => {
  const s = createJump(hillById('krucza-gran'), { mean: 0, at: () => 0 }, { gate: 34, assist: 0.12 }); release(s); load(s);
  while (s.phase === 'inrun') { if (s.pushT === null && s.u / Math.max(1, s.v) <= 0.26) push(s); step(s, 0); }
  const run = (t, key) => { for (let i = 0; i < t * 240 && !s.fall; i++) step(s, hold(s, key)); return s.balance; };
  while (s.airTime < 1.6) step(s, hold(s, -0.06));
  const start = s.balance, early = run(0.6, 0); assert.ok(Math.abs(early) <= Math.abs(start) + 0.05, `${start} ${early}`);
  const a = run(1.1, 0), b = run(0.3, 0); assert.ok(Math.abs(b) > Math.abs(a) + 0.15 && Math.abs(b) > 0.4 && !s.fall, `${a} ${b}`);
  const back = run(0.7, -Math.sign(b)); assert.ok(Math.abs(back) < Math.abs(b) * 0.6 && !s.fall, `${b} ${back}`);
});
test('puszczony klawisz oddaje pozycje w ulamku sekundy', () => {
  let l = 0; for (let i = 0; i < 180; i++) l = keyLean(l, -1, i / 120, 1 / 120);
  assert.equal(l, -1); for (let i = 0; i < 20; i++) l = keyLean(l, 0, 0, 1 / 120); assert.equal(l, 0);
});

/** Gracz z klawiatura, ktory prowadzi miedzy up a down: im nizej oba, tym blizej przedniej krawedzi. */
const rider = (up, down, delay) => ({ delay, keys: (s, v, dir) => { const mid = (up + down) / 2; return s.airTime < 0.5 ? -1 : v > up ? -1 : v < down ? 1 : (dir < 0 && v > mid) || (dir > 0 && v < mid) ? dir : 0; } });
const STEADY = rider(0.15, -0.4, 0.2), EDGE = rider(-0.35, -0.7, 0.17);
test('kazdy wiatr chce innego prowadzenia: w ciszy wygrywa jazda po krawedzi, a w halnym ta sama jazda konczy sie w sniegu', () => {
  const hill = hillById('krucza-gran'), fly = (player, set) => { let far = 0, falls = 0; for (let i = 1; i <= 10; i++) { const s = playJump(hill, createCustomWind(hill, WIND_PRESETS[set], 50 + i), { gate: chooseGate(hill, WIND_PRESETS[set].base), ...player }); far += s.distance / 10; falls += !!s.fall; } return { far, falls }; };
  const quiet = [fly(STEADY, 'Cisza'), fly(EDGE, 'Cisza')], rough = [fly(STEADY, 'Halny'), fly(EDGE, 'Halny')];
  assert.ok(quiet[1].falls === 0 && quiet[1].far > quiet[0].far + 2, `cisza ${quiet[0].far.toFixed(1)} ${quiet[1].far.toFixed(1)}`);
  assert.ok(rough[0].falls <= 1 && rough[1].falls >= 4, `halny: spokojnie ${rough[0].falls}, po krawedzi ${rough[1].falls} upadkow`);
});
test('piec skokow z tej samej belki nie wychodzi tak samo, a pol sekundy zlego klawisza widac w wyniku', () => {
  const hill = hillById('krucza-gran'), mean = createWind(hill, 1).mean, gate = chooseGate(hill, mean), far = [1, 2, 3, 4, 5].map((i) => playJump(hill, createWind(hill, 10 + i), { gate, ...STEADY }).distance);
  assert.ok(new Set(far).size >= 4, far.join(' ')); // pomiar co pol metra, wiec dwa moga wyjsc rowno assert.ok(Math.max(...far) - Math.min(...far) > 3 && Math.max(...far) - Math.min(...far) < 25, far.join(' '));
  const clean = playJump(hill, still, { gate, ...STEADY }), slip = playJump(hill, still, { gate, delay: 0.2, keys: (s, v, dir) => (s.airTime > 2.4 && s.airTime < 2.9 ? 1 : STEADY.keys(s, v, dir)) });
  assert.ok(!slip.fall && slip.distance < clean.distance - 3, `${slip.distance} ${clean.distance}`);
});
for (const [name, mode] of Object.entries({ symulacja: {}, trudne: { pro: true }, arcade: { arcade: true } })) test(`${name}: kto trzyma ↑, ten kladzie sie na narty takze po niedokladnym wybiciu`, () => {
  const hill = hillById('krucza-gran');
  for (const tau of [0.16, 0.26, 0.42]) for (const mean of [0, 2, -1.5]) for (const from of [0, 1]) {
    const s = createJump(hill, { mean, at: () => mean }, { gate: chooseGate(hill, mean), assist: 0.12, ...mode }); release(s); load(s); let key = 0, since = 0; const at = {}, tag = `${tau} s, wiatr ${mean}, ↑ od ${from} s`;
    while (s.airTime < 1.7 && !s.fall) {
      if (s.phase === 'inrun' && s.pushT === null && s.u / Math.max(1, s.v) <= tau) push(s);
      let lean = 0; if (s.phase === 'flight') { const dir = s.airTime >= from ? -1 : 0; since = dir ? since + DT : 0; key = keyLean(key, dir, since, DT); lean = hold(s, key); }
      step(s, lean); for (const t of [0.6, 1.65]) if (s.airTime >= t) at[t] ??= { body: s.lie * DEG, tips: (s.attack - s.flap - idealAttack(s)) * DEG };
    }
    assert.ok(at[1.65], `${tag}: ${s.fall}`); assert.ok(at[1.65].body < 16 && at[1.65].tips < 6, `${tag}: cialo do nart ${at[1.65].body.toFixed(0)}, dzioby o ${at[1.65].tips.toFixed(0)} za wysoko`);
    if (!from && tau >= 0.26) assert.ok(at[0.6].body < 42, `${tag}: po 0,6 s cialo do nart ${at[0.6].body.toFixed(0)}`); // PMC3588694: 38 +- 8 stopni 15 m za progiem
  }
});
