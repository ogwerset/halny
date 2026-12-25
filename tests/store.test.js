import test from 'node:test';
import assert from 'node:assert/strict';
import { load, madName, read, recordKey, ruinOf, save, setMad } from '../src/game/store.js';
import { shellOf } from '../src/game/kolory.js';
import { BASE_ASSIST } from '../src/core/tuning.js';
import { DEFAULT_WIND, MAD_LIMITS, MAD_PRESETS, WILD_LIMITS, WILD_PRESETS, WIND_PRESETS, cleanWind, wildWind, windCode, windFromCode } from '../src/core/wind.js';

test('stary zapis wczytuje sie bez strat i dostaje kominy i huragan wylaczone', () => {
  const old = { name: 'Adam', suit: '#112233', assist: 0.35, best: { 'krucza-gran': 131.5 }, cup: { round: 2, points: { player: 100 } }, wind: { on: true, base: 1.5, gust: 0.2, tempo: 0.6, profile: [0, 1, 0, 0, -1] } };
  const s = read(JSON.stringify(old));
  assert.deepEqual([s.name, s.suit, s.best, s.cup, s.assist], [old.name, old.suit, old.best, old.cup, BASE_ASSIST]);
  assert.deepEqual(s.wind, { ...old.wind, wild: { on: false, along: 0, up: 0, spots: [] } });
  assert.equal(read(JSON.stringify({ assist: 0.8 })).assist, 0.8);
  assert.deepEqual(read(JSON.stringify(s)), s);
});
test('pusty albo zepsuty zapis daje ustawienia startowe', () => {
  for (const json of [null, '', '{', 'null', '{"wind":7,"windSets":[{"name":1}]}']) {
    const s = read(json);
    assert.equal(s.hill, 'krucza-gran');
    assert.ok(s.wind.profile.length === 5 && Number.isFinite(s.wind.base));
  }
});
test('rekordy z edytora przechodza na wlasny wiatr, a domyslna kamera na widok z boku', () => {
  const s = read(JSON.stringify({ v: 2, best: { 'krucza-gran': 131, 'krucza-gran:chory': 210, 'sorholm:chory:arcade:trudny': 160 }, camera: 0 }));
  assert.deepEqual(s.best, { 'krucza-gran': 131, 'krucza-gran:wlasny': 210, 'sorholm:wlasny:arcade:trudny': 160 }); assert.equal(s.camera, 'side');
  assert.equal(read(JSON.stringify({ v: 2, camera: 3 })).camera, 'runout'); assert.equal(read(JSON.stringify({ v: 3, camera: 'chase' })).camera, 'chase'); assert.deepEqual(read(JSON.stringify(s)), s);
});
test('kask ma wlasna barwe, a stary zapis dostaje taka, jaka mial na glowie', () => {
  const old = read(JSON.stringify({ v: 3, suit: '#112233', trim: '#eeeeee' })); assert.equal(old.helmet, shellOf('#112233', '#eeeeee'));
  assert.equal(read(JSON.stringify({ ...old, helmet: '#c8102e' })).helmet, '#c8102e');
});
test('rekord z wlasnym wiatrem ma osobne miejsce', () => {
  assert.equal(recordKey('krucza-gran', false), 'krucza-gran');
  assert.notEqual(recordKey('krucza-gran', true), 'krucza-gran');
});
test('kod wiatru wraca do tych samych ustawien, a smieci odrzuca', () => {
  for (const cfg of [DEFAULT_WIND, ...Object.values(WIND_PRESETS), ...Object.values(WILD_PRESETS).map((w) => ({ ...DEFAULT_WIND, wild: { ...w, on: true } }))]) {
    const wind = cleanWind(cfg);
    assert.deepEqual(windFromCode(windCode(wind)), wind);
  }
  for (const junk of ['', 'H1', 'H1_1_2', 'H1_a_b_c_0_0_0_0_0_0_0_0', 'cokolwiek', 'H1_1_2_3_0_0_0_0_0_0_0_0_9', 'H1___________']) assert.equal(windFromCode(junk), null, junk);
  assert.equal(windFromCode('H1_999_0_1_0_0_0_0_0_1_999_0').base, 4);
});
test('kod wiatru ponad limit niesie takze wiatr z boku, a zwykly kod dalej nie przepuszcza niczego ponad stary limit', () => {
  for (const n of Object.keys(MAD_PRESETS)) { const wind = cleanWind(wildWind(n)), code = windCode(wind); assert.match(code, /^H2_/); assert.deepEqual(windFromCode(code), wind); assert.equal(windFromCode(code).wild.side, MAD_PRESETS[n].side); }
  assert.equal(windFromCode('H1_0_0_1_0_0_0_0_0_1_80_0').wild.along, WILD_LIMITS.along); assert.equal(windFromCode('H2_0_0_1_0_0_0_0_0_1_999_0_0').wild.along, MAD_LIMITS.along); assert.equal(windFromCode('H2_0_0_1_0_0_0_0_0_1_1_0'), null);
});
test('zniszczenia sa wlaczone od poczatku, a wiatr ponad limit po wylaczeniu oddaje wiatr, ktory byl przedtem', () => {
  const s = read(JSON.stringify({ v: 3, wind: { on: true, ...WIND_PRESETS['W plecy'], wild: { on: false } } })), was = structuredClone(s.wind);
  assert.deepEqual(ruinOf(s), { holes: true, breaks: true, damage: true }); assert.deepEqual(ruinOf(read(JSON.stringify({ ...s, breaks: false }))), { holes: true, breaks: false, damage: true });
  assert.equal(madName(s), ''); setMad(s, 'Armagedon'); assert.equal(madName(s), 'Armagedon'); setMad(s, 'Kafar'); assert.equal(madName(s), 'Kafar');
  const back = read(JSON.stringify(s)); assert.equal(madName(back), 'Kafar'); back.wind.wild.along = 88; assert.equal(madName(back), 'reczny');
  setMad(back, ''); assert.equal(madName(back), ''); assert.deepEqual(back.wind, was); assert.equal(back.calm, null);
  const plain = read(null); setMad(plain, 'Taran z boku'); setMad(plain, ''); assert.equal(plain.wind.on, false); assert.deepEqual(read(JSON.stringify(plain)), plain);
});
test('aplikacja na Maca podaje i odbiera zapis sama, bez pamieci przegladarki', () => {
  const sent = []; globalThis.window = { __APLIKACJA: { zapis: '{"v":3,"name":"Adam","quality":"ultra"}' }, webkit: { messageHandlers: { zapis: { postMessage: (t) => sent.push(t) } } } };
  try { const s = load(); assert.equal(s.name, 'Adam'); assert.equal(s.quality, 'ultra'); s.name = 'Ola'; save(s); assert.equal(read(sent[0]).name, 'Ola'); window.__APLIKACJA.zapis = null; assert.equal(load().name, 'Ty', 'pierwsze uruchomienie'); } finally { delete globalThis.window; }
});
