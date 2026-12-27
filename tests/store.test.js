import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { barred } from '../src/online/rekordy.js';
import { load, read, recordKey, ruinOf, save } from '../src/game/store.js';
import { shellOf } from '../src/game/kolory.js';
import { BASE_ASSIST } from '../src/core/tuning.js';
import { CUP_CLASSIC, HILLS, cupHills, hillById } from '../src/core/hills.js';
import { DEFAULT_WIND, MAD_LIMITS, MAD_PRESETS, WILD_LIMITS, WILD_PRESETS, WIND_PRESETS, cleanWind, createCustomWind, joined, readyWinds, strengthOf, wildWind, windCode, windFromCode, windName } from '../src/core/wind.js';

test('stary zapis wczytuje sie bez strat i dostaje kominy i huragan wylaczone', () => {
  const old = { name: 'Adam', suit: '#112233', assist: 0.35, best: { 'krucza-gran': 131.5 }, cup: { round: 2, points: { player: 100 } }, wind: { on: true, base: 1.5, gust: 0.2, tempo: 0.6, profile: [0, 1, 0, 0, -1] } };
  const s = read(JSON.stringify(old));
  assert.deepEqual([s.name, s.suit, s.best, s.cup, s.assist], [old.name, old.suit, old.best, old.cup, BASE_ASSIST]);
  assert.deepEqual(s.wind, { ...old.wind, wild: { on: false, along: 0, up: 0, spots: [] } });
  assert.equal(read(JSON.stringify({ assist: 0.8 })).assist, 0.8);
  assert.deepEqual(read(JSON.stringify(s)), s);
});
test('pomoc w rownowadze: kazdy zapis sprzed poprawki suwaka wraca na zwykla, a pozniejszy wybor gracza zostaje', () => {
  for (const v of [3, 4]) { const s = read(JSON.stringify({ v, name: 'Adam', assist: 0.1, best: { 'krucza-gran': 131.5 } })); assert.equal(s.assist, BASE_ASSIST); assert.equal(s.name, 'Adam'); assert.equal(s.best['krucza-gran'], 131.5); assert.equal(barred({ ...s, wind: { on: false }, physics: 'normal' }), null); }
  const own = read(JSON.stringify({ ...read(null), assist: 0.4 })); assert.equal(own.assist, 0.4); assert.equal(barred(own), 'pomoc');
  const step = +/slider\('assist', \{[^}]*by: ([\d.]+)/.exec(readFileSync(new URL('../src/game/ui/settings.js', import.meta.url), 'utf8'))[1]; assert.equal(+(Math.round(BASE_ASSIST / step) * step).toFixed(2), BASE_ASSIST, 'suwak musi umiec wrocic na zwykla pomoc'); assert.ok(Math.abs(1 / step - Math.round(1 / step)) < 1e-9);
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
test('zniszczenia sa wlaczone od poczatku i nie maja nic wspolnego z wiatrem', () => {
  const s = read(JSON.stringify({ v: 3, wind: { on: true, ...WIND_PRESETS['W plecy'], wild: { on: false } } }));
  assert.deepEqual(ruinOf(s), { holes: true, breaks: true, damage: true }); assert.deepEqual(ruinOf(read(JSON.stringify({ ...s, breaks: false }))), { holes: true, breaks: false, damage: true });
  assert.ok(!('calm' in read(JSON.stringify({ ...s, calm: { on: true, base: 1 } }))), 'zapis z czasow, gdy ultra wlaczalo sie w zniszczeniach');
});
test('kazda sila wiatru ma swoje gotowe zestawy, a etykieta mowi zestaw albo sile', () => {
  for (const [strength, sets] of [['zwykly', WIND_PRESETS], ['mocny', WILD_PRESETS], ['ultra', MAD_PRESETS]]) {
    const ready = readyWinds(strength); assert.deepEqual(ready.map(([n]) => n), Object.keys(sets));
    for (const [name, wind] of ready) { assert.equal(strengthOf(wind), strength); assert.equal(windName(wind), name); }
  }
  assert.equal(windName({ ...DEFAULT_WIND, base: 2.3 }), 'Zwykły'); assert.equal(windName({ ...wildWind('Winda'), gust: 2 }), 'Mocny'); assert.equal(windName({ ...wildWind('Kafar'), gust: 2 }), 'Ultra');
});
test('wiatr wzdluz stoku to jedna liczba: dawna para sila i huragan sklada sie w jedna, a skok wieje tak samo', () => {
  const old = cleanWind({ base: 2, gust: 0, wild: { on: true, along: 12, up: 0, spots: [] } }), one = joined(old), hill = hillById('krucza-gran');
  assert.equal(one.base, 0); assert.equal(one.wild.along, 14); assert.equal(createCustomWind(hill, old, 3).at(1, 60, 3), createCustomWind(hill, one, 3).at(1, 60, 3));
  const plain = cleanWind({ base: 2 }); assert.deepEqual(joined(plain), plain, 'zwykly wiatr zostaje, jaki byl');
});
test('przy sile Mocny wiatr z boku tez wieje, przechyla i miesci sie w kodzie', () => {
  const wind = cleanWind({ gust: 0, wild: { on: true, along: 0, up: 0, side: 99, spots: [] } }), code = windCode(wind); assert.equal(wind.wild.side, WILD_LIMITS.side);
  assert.match(code, /^H3_/); assert.deepEqual(windFromCode(code), wind); const blows = createCustomWind(hillById('krucza-gran'), wind, 1); assert.ok(blows.side(0, 50, 3) > WILD_LIMITS.side * 0.5 && blows.tilt && !blows.mad);
  assert.ok(!createCustomWind(hillById('krucza-gran'), wildWind('Winda'), 1).tilt);
});
test('aplikacja na Maca podaje i odbiera zapis sama, bez pamieci przegladarki', () => {
  const sent = []; globalThis.window = { __APLIKACJA: { zapis: '{"v":3,"name":"Adam","quality":"ultra"}' }, webkit: { messageHandlers: { zapis: { postMessage: (t) => sent.push(t) } } } };
  try { const s = load(); assert.equal(s.name, 'Adam'); assert.equal(s.quality, 'ultra'); s.name = 'Ola'; save(s); assert.equal(read(sent[0]).name, 'Ola'); window.__APLIKACJA.zapis = null; assert.equal(load().name, 'Ty', 'pierwsze uruchomienie'); } finally { delete globalThis.window; }
});

test('puchar idzie na wybranych skoczniach w kolejnosci wyboru, a zapis bez listy albo z popsuta gra klasyczne piec', () => {
  const mine = ['przepasc', 'zajecza-gorka', 'yukimine'], hillsOf = (cup) => cupHills(cup).map((h) => h.id);
  assert.deepEqual(read(JSON.stringify({ cupHills: mine })).cupHills, mine); assert.deepEqual(hillsOf({ round: 1, points: {}, hills: mine }), mine);
  assert.deepEqual(hillsOf({ round: 2, points: {} }), CUP_CLASSIC); assert.deepEqual(read('{}').cupHills, CUP_CLASSIC);
  for (const bad of [[], ['sorholm'], ['sorholm', 'sorholm'], ['sorholm', 'nie-ma-takiej'], 'sorholm', null]) assert.deepEqual(read(JSON.stringify({ cupHills: bad })).cupHills, CUP_CLASSIC);
  assert.deepEqual(hillsOf({ hills: HILLS.map((h) => h.id) }), HILLS.map((h) => h.id));
});
test('opisy i paski to dwa osobne przelaczniki, a stary zapis z jednym zachowuje wybor gracza', () => {
  assert.deepEqual([read('{}').hints, read('{}').bars], [true, true]);
  assert.deepEqual([read('{"v":3,"hints":false}').hints, read('{"v":3,"hints":false}').bars], [false, false]);
  const own = read('{"hints":false,"bars":true}'); assert.deepEqual([own.hints, own.bars], [false, true]);
});
