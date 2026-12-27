import test from 'node:test';
import assert from 'node:assert/strict';
import { hillById } from '../src/core/hills.js';
import { cleanWild, cleanWind, createCustomWind, readyWinds, windList, createWind, windProfile, DEFAULT_WIND, WILD_LIMITS, WILD_PRESETS, WIND_PRESETS } from '../src/core/wind.js';
import { chooseGate, pilotJump, trainingGate } from '../src/core/pilot.js';
import { HILLS } from '../src/core/hills.js';
import { PLAYERS, playJump } from '../tools/players.mjs';
import { wildJump, wildSeries } from '../tools/wild.mjs';

const hill = hillById('krucza-gran');
test('profil wiatru trafia dokladnie w punkty edytora', () => {
  const p = [-1, 0.5, 2, 0, -3];
  p.forEach((v, i) => assert.ok(Math.abs(windProfile(p, i / 4) - v) < 1e-9));
});
test('bez podmuchow wiatr jest staly w czasie', () => {
  const w = createCustomWind(hill, { base: 1, gust: 0, tempo: 2, profile: [0, 0, 0, 0, 0] }, 3);
  assert.equal(w.at(0, 10), 1); assert.equal(w.at(9, 90), 1);
});
test('kazdy zestaw wiatru daje grywalny konkursowy skok', () => {
  for (const [name, cfg] of Object.entries(WIND_PRESETS)) {
    const w = createCustomWind(hill, cfg, 5), s = pilotJump(hill, w, { gate: chooseGate(hill, w.mean) });
    assert.ok(s.distance > hill.K * 0.75, `${name}: ${s.distance}`);
  }
});
test('na gigantach lepszy pilot leci dalej', () => {
  for (const id of ['przepasc', 'lodospad', 'koniec-swiata']) {
    const h = hillById(id), gate = chooseGate(h, 0), d = (skill) => pilotJump(h, { mean: 0, at: () => 0 }, { gate, skill }).distance;
    assert.ok(d(1) > d(0.85) && d(0.85) > d(0.6), `${id}: ${d(1)} ${d(0.85)} ${d(0.6)}`);
  }
});

const wild = (cfg, seed = 5) => createCustomWind(hill, { ...DEFAULT_WIND, base: 0, gust: 0.4, wild: { along: 0, up: 0, spots: [], ...cfg, on: true } }, seed);
const gate = chooseGate(hill, 0);
test('komin +25 na buli wystrzeliwuje skoczka co najmniej 40 m nad zeskok', () => {
  const s = playJump(hill, wild({ spots: [{ at: 0.2, width: 25, power: 25, reach: 200 }] }), { gate, ...PLAYERS['bezbledny'] });
  assert.ok(s.maxHeight >= 40 && s.distance > hill.HS + 30, `${s.maxHeight} m w gore, ${s.distance} m`);
});
test('docisk na buli wgniata w zeskok przed 60 m', () => {
  const s = playJump(hill, wild({ spots: [{ at: 0.2, width: 25, power: -25, reach: 150 }] }), { gate });
  assert.ok(s.distance < 60 && s.fall, `${s.distance} m, ${s.fall}`);
});
test('huragan pod narty cofa skoczka za prog', () => {
  assert.equal(playJump(hill, wild({ along: 40, up: 25 }), { gate }).distance, 0);
});
test('w chorym wietrze na stoku da sie ustac na dwie nogi, a na plaskim nie ustoi nikt', () => {
  const met = { stok: 0, plaskie: 0 };
  for (const id of ['krucza-gran', 'wielki-orlik']) for (const name of Object.keys(WILD_PRESETS)) {
    const h = hillById(id), out = wildSeries(h, name, { keys: true, type: 'parallel' }, 10), angle = h.floorSlope(h.xAt(out.distance)) * 180 / Math.PI;
    if (angle > 20) { met.stok++; assert.ok(out.stood >= 0.7, `${id}, ${name}: stok ${angle.toFixed(0)} stopni, ustane ${out.stood * 100}%`); }
    if (angle < 10) { met.plaskie++; assert.equal(out.stood, 0, `${id}, ${name}: plasko, a ustane ${out.stood * 100}%`); }
  }
  assert.ok(met.stok >= 4 && met.plaskie >= 6, JSON.stringify(met));
});
test('chory wiatr dalej rzuca, a kto spozni ladowanie, ten lezy', () => {
  const far = wildSeries(hill, 'Winda', {}, 6), high = wildSeries(hill, 'Wystrzał z progu', {}, 6);
  assert.ok(far.distance > hill.HS * 2 && far.height > 50 && high.height > 40, `${far.distance} m, ${far.height} m, ${high.height} m`);
  for (const name of ['Wystrzał z progu', 'Winda', 'Pralka', 'Walec na zeskoku']) assert.ok(wildSeries(hill, name, PLAYERS['ladowanie 0,16 s przed ziemia'], 6).stood <= 0.2, name);
});
test('w docisku telemark puszcza, dwie nogi trzymaja', () => {
  const down = (type) => playJump(hill, wild({ spots: [{ at: 0.45, width: 25, power: -28, reach: 120 }] }), { gate, type });
  assert.equal(down('telemark').fall, 'impact'); assert.equal(down('parallel').fall, null);
});
test('losowe chore ustawienia zawsze koncza skok bez zepsutych liczb', () => {
  for (const h of HILLS) for (let i = 0; i < 30; i++) assert.equal(wildJump(h, i).problem, null, `${h.name}, ustawienie ${i}`);
});
test('ustawienia ponad limit tez zawsze koncza skok', () => {
  for (const h of HILLS) for (let i = 0; i < 14; i++) assert.equal(wildJump(h, i, true).problem, null, `${h.name}, ustawienie ${i}`);
});
test('wylaczony chory wiatr nie zmienia zwyklego', () => {
  const plain = createCustomWind(hill, DEFAULT_WIND, 3), off = createCustomWind(hill, { ...DEFAULT_WIND, wild: { on: false, along: 40, up: 30, spots: [{}] } }, 3);
  for (let t = 0; t < 9; t++) { assert.equal(off.at(t, t * 9), plain.at(t, t * 9)); assert.equal(off.up(t, t * 9, 5), plain.up(t, t * 9, 5)); assert.ok(Math.abs(off.up(t, t * 9, 5)) < 1, 'zwykly podmuch unosi najwyzej o ulamek metra na sekunde'); }
});
test('zepsuty zapis chorego wiatru daje bezpieczne wartosci', () => {
  const w = cleanWild({ on: 1, along: 1e9, up: 'x', spots: [null, { at: NaN, power: -999, width: 0, reach: Infinity }, ...Array(9).fill({})] });
  assert.deepEqual([w.on, w.along, w.up, w.spots.length], [true, WILD_LIMITS.along, 0, WILD_LIMITS.spots]);
  for (const s of w.spots) for (const v of Object.values(s)) assert.ok(Number.isFinite(v));
  assert.equal(w.spots[1].power, -WILD_LIMITS.power);
  for (const [name, p] of Object.entries(WILD_PRESETS)) assert.deepEqual(cleanWild({ ...p, on: true }), { on: true, ...p }, name);
});
test('na treningu belka nie zjada wiatru: pod narty leci sie dalej, w plecy blizej, a mocny wiatr skoczni nie wynosi na plaskie', () => {
  for (const id of ['mglawy-zleb', 'krucza-gran', 'wielki-orlik']) {
    const h = hillById(id), jump = (base) => { const w = createCustomWind(h, { ...DEFAULT_WIND, base, gust: 0 }, 3), g = trainingGate(h, w); return [playJump(h, w, { gate: g, type: 'auto' }).distance / h.K, g]; };
    const [back, calm, up, storm] = [-3, 0, 1, 4].map(jump);
    assert.ok(back[0] < calm[0] - 0.12 && up[0] > calm[0] + 0.03, `${id}: ${back[0].toFixed(2)} ${calm[0].toFixed(2)} ${up[0].toFixed(2)}`);
    assert.equal(back[1], calm[1]); assert.ok(storm[1] < calm[1] && storm[0] < 1.06 * h.HS / h.K, `${id}: ${storm}`);
    assert.equal(trainingGate(h, createWind(h, 1)), trainingGate(h, createWind(h, 2)));
  }
});
test('lista wiatrow do pauzy: pogoda, moj wlasny, zapisane i gotowe, kazdy raz, a wybrany zaznaczony', () => {
  const own = cleanWind({ base: 1.3, gust: 0.4, tempo: 1 }), sets = [{ name: 'Pod narty', wind: cleanWind({ base: 2.7 }) }];
  const off = windList({ on: false, ...own }, sets); assert.equal(off[0].wind, null); assert.ok(off[0].now); assert.equal(off.filter((w) => w.now).length, 1); assert.equal(off[1].name, 'Twój wiatr'); assert.equal(off[2].name, 'Pod narty');
  const on = windList({ on: true, ...own }, sets); assert.equal(on.find((w) => w.now).name, 'Twój wiatr'); assert.equal(on.length, off.length);
  const [name, ready] = readyWinds('zwykly')[0], picked = windList({ on: true, ...cleanWind(ready) }, sets); assert.equal(picked.find((w) => w.now).name, name); assert.ok(!picked.some((w) => w.name === 'Twój wiatr'));
});
