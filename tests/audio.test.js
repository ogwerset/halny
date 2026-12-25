import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { FILE, LOOPS, SHOTS, breaksOf, landingOf, mixOf, reaction } from '../src/game/audio/mix.js';

const hill = { K: 120 }, base = { phase: 'inrun', speed: 25, x: -20, load: 1, wind: 0.5, gust: 0, rise: 0, swerve: 0, air: 0, fall: null }, look = { mode: 'play', view: 'side', rate: 1, hill, fans: 1, cheer: 0 };
const mix = (f, s) => mixOf({ ...base, ...f }, { ...look, ...s }), vol = (m, k) => m[k][0];

test('szum toru rosnie z predkoscia i znika w chwili opuszczenia progu', () => {
  assert.ok(vol(mix({ speed: 25 }), 'tor') > 3 * vol(mix({ speed: 10 }), 'tor'));
  assert.equal(vol(mix({ phase: 'flight', x: 1, air: 0.02 }), 'tor'), 0);
});
test('tuz za progiem jest ciszej niz na progu, a dalej powietrze wraca', () => {
  const lip = mix({ phase: 'flight', x: 3, air: 0.1 }), later = mix({ phase: 'flight', x: 40, air: 1.6 });
  assert.ok(vol(lip, 'powietrze') < vol(later, 'powietrze') && vol(later, 'powietrze') < vol(mix({}), 'tor'));
});
test('podmuch slychac w powietrzu i w kombinezonie', () => {
  const still = mix({ phase: 'flight', x: 60, air: 2 }), blow = mix({ phase: 'flight', x: 60, air: 2, gust: 3, rise: 1 });
  assert.ok(vol(blow, 'powietrze') > vol(still, 'powietrze') * 1.2 && vol(blow, 'kombinezon') > vol(still, 'kombinezon') * 1.5);
});
test('trybuny ciagna glosniej, im dalej leci skoczek, a przy upadku milkna', () => {
  const at = (x, fall = null) => vol(mix({ phase: 'flight', x, air: 2, fall }), 'ciag');
  assert.ok(at(110) > at(70) && at(70) > at(30)); assert.equal(at(110, { speed: 20, up: 2 }), 0);
});
test('pauza ucisza skoczka, a zwolniona powtorka obniza ton', () => {
  const stop = mix({ phase: 'flight', x: 60, air: 2 }, { rate: 0 }), slow = mix({}, { rate: 0.3 });
  for (const k of ['tor', 'szur', 'powietrze', 'kombinezon', 'ciag']) assert.equal(vol(stop, k), 0, k);
  assert.ok(slow.tor[1] < 0.7 * mix({}).tor[1]);
});
test('dobry skok konczy sie rykiem, krotki i upadek jekiem', () => {
  assert.equal(reaction(0.9, false)[0], 'wiwat'); assert.equal(reaction(0.3, false)[0], 'brawa'); assert.equal(reaction(0.15, false)[0], 'jek'); assert.equal(reaction(0.9, true)[0], 'jek');
  assert.equal(landingOf(3, 'telemark'), 'ladowanie1'); assert.equal(landingOf(3, 'parallel'), 'ladowanie2'); assert.equal(landingOf(7, 'telemark'), 'ladowanie3');
});
test('kazdy dzwiek ma plik, a calosc jest lekka', () => {
  const files = new Set([...Object.keys(LOOPS).map((n) => FILE[n] ?? n), ...SHOTS]), at = (n) => new URL(`../public/assets/dzwiek/${n}.mp3`, import.meta.url);
  for (const n of files) assert.ok(existsSync(at(n)), n); assert.ok([...files].reduce((s, n) => s + statSync(at(n)).size, 0) < 2e6);
  for (const k of Object.keys(mix({}))) assert.ok(LOOPS[k], k);
});
test('pekniecie narty, bandy i lej slychac raz, a cofnieta powtorka zeruje licznik', () => {
  const calm = { skis: 0, board: 0, pit: 0 }, hit = { fall: { broken: [0.4, 0, 0, 0], breach: { v: 20 } }, hole: { deep: 1 } }, names = (r) => r[1].map(([n]) => n).join();
  const first = breaksOf(calm, hit); assert.equal(names(first), 'trzask,deski,cialo3'); assert.equal(names(breaksOf(first[0], hit)), '');
  assert.equal(names(breaksOf(first[0], { ...hit, fall: { ...hit.fall, broken: [0.4, 0, 0.4, 0] } })), 'trzask'); assert.deepEqual(breaksOf(first[0], { fall: null }), [calm, []]);
});
