import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { HILLS, hillById } from '../src/core/hills.js';
import { createRng } from '../src/core/rng.js';
import { bedsOf, createCalls, filesOf, placeOf } from '../src/game/audio/miejsca.js';
import { BEDS, FILE, LOOPS, SHOTS, breaksOf, landingOf, mixOf, reaction } from '../src/game/audio/mix.js';
import { createStands } from '../src/game/audio/trybuny.js';
import { createEar } from '../src/game/audio/ucho.js';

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
  const calm = { skis: 0, board: 0, pit: 0, cap: 0 }, hit = { fall: { broken: [0.4, 0, 0, 0], breach: { v: 20 } }, hole: { deep: 1 } }, names = (r) => r[1].map(([n]) => n).join();
  const first = breaksOf(calm, hit); assert.equal(names(first), 'trzask,deski,cialo3'); assert.equal(names(breaksOf(first[0], hit)), '');
  assert.equal(names(breaksOf(first[0], { ...hit, fall: { ...hit.fall, broken: [0.4, 0, 0.4, 0] } })), 'trzask'); assert.deepEqual(breaksOf(first[0], { fall: null }), [calm, []]);
});

// --- skocznie, trybuny i mikrofon ---
const allHills = Object.values(HILLS), dice = (n = 7) => { const r = createRng(n); return () => r.next(); };
/** Caly skok widziany przez trybuny: belka, rozbieg, lot do far metrow i wybieg. -> { cues, moods } */
function jumpSeen({ far = 118, goal = null, fall = null, stake = 0.6, hill: h = hillById('krucza-gran'), rate = 1, seed = 7 } = {}) {
  const stands = createStands(dice(seed)), { fans } = placeOf(h), dt = 1 / 60, cues = [], moods = [], run = (n, frame) => { for (let i = 0; i < n; i++) { const f = { balance: 0, fall: null, takeoff: 0.8, distance: 0, ...frame(i / n) }, r = stands.step(dt, f, { on: true, rate, hill: h, cheer: Math.max(0.15, Math.min(1, (far / h.K - 0.8) * 3.2)), goal, stake, fans, light: 'green' }); cues.push(...r.cues.map((c) => ({ ...c, phase: f.phase, x: f.x }))); moods.push({ ...r.mood, phase: f.phase, x: f.x }); } };
  run(120, () => ({ phase: 'gate', x: -80, u: 90 })); run(330, (k) => ({ phase: 'inrun', x: -80 * (1 - k * k), u: 90 * (1 - k * k) })); run(300, (k) => ({ phase: 'flight', x: k * h.xAt(far), u: 0 })); run(480, () => ({ phase: fall ? 'crash' : 'outrun', x: far, distance: far, fall, u: 0 }));
  return { cues, moods, stands, fans };
}
const heard = (r, name, phase) => r.cues.filter((c) => c.name === name && (!phase || c.phase === phase)).length;

test('w menu skocznia milczy: zadnych ludzi, wiatru ani toru', () => {
  const m = mix({ phase: 'gate', speed: 0, wind: 3 }, { mode: 'menu', mood: { swell: 1, roar: 1, hum: 1, joy: 1 } });
  for (const k of Object.keys(m)) assert.equal(vol(m, k), 0, k);
});
test('kazda skocznia brzmi inaczej: inne echo, tory i otoczenie, a kazdy jej dzwiek ma plik', () => {
  const at = (n) => new URL(`../public/assets/dzwiek/${n}.mp3`, import.meta.url), seen = new Map(); let bytes = 0; const files = new Set([...Object.keys(LOOPS).map((n) => FILE[n] ?? n), ...SHOTS]);
  for (const h of allHills) {
    const p = placeOf(h), [beds, single] = filesOf(p), key = JSON.stringify([p.echo, p.run, p.beds, p.calls, p.fans]); assert.ok(!seen.has(key), `${h.id} brzmi jak ${seen.get(key)}`); seen.set(key, h.id);
    assert.ok(beds.length + single.length > 0, h.id); for (const n of [...beds, ...single]) { assert.ok(existsSync(at(n)), n); files.add(n); } for (const n of beds) assert.ok(BEDS[n], n);
    for (const [name, [v, rate, cut]] of Object.entries(bedsOf(p, base, { up: 1, t: 12 }))) assert.ok(v > 0 && v < 1 && rate > 0.3 && cut > 200, `${h.id} ${name}`);
  }
  for (const n of files) bytes += statSync(at(n)).size; assert.ok(bytes < 2e6, `${bytes} B`);
});
test('otoczenie odzywa sie co jakis czas, za kazdym razem z innej strony', () => {
  const calls = createCalls(placeOf(hillById('sorholm')), dice()), got = []; for (let t = 0; t < 120; t += 0.1) got.push(...calls.step(0.1).map((c) => ({ ...c, t })));
  const gulls = got.filter((c) => c.name === 'mewa'); assert.ok(gulls.length >= 6 && gulls.length <= 26, `${gulls.length}`); assert.ok(new Set(gulls.map((c) => c.pan.toFixed(1))).size > 4);
});
test('trybuny: napiecie rosnie do progu, okrzyk na wybicie, a po ladowaniu radosc opada', () => {
  const r = jumpSeen(), swell = (phase, k) => { const m = r.moods.filter((s) => s.phase === phase); return m[Math.floor(k * (m.length - 1))]; };
  assert.ok(swell('inrun', 0.95).swell > 2 * swell('inrun', 0.3).swell && swell('flight', 0.98).swell > swell('flight', 0.25).swell);
  assert.equal(heard(r, 'hej', 'flight'), 1); assert.ok(heard(r, 'wiwat', 'outrun') + heard(r, 'brawa', 'outrun') === 1 && heard(r, 'trabka', 'outrun') > 0);
  assert.ok(swell('outrun', 0.15).roar > 3 * swell('outrun', 1).roar);
});
test('trybuny: zielona linia minieta w locie to drugi okrzyk, krotki skok to zawod, wazny skok jest glosniejszy', () => {
  assert.equal(heard(jumpSeen({ goal: 110 }), 'hej', 'flight'), 2); assert.equal(heard(jumpSeen({ goal: 130 }), 'hej', 'flight'), 1);
  const poor = jumpSeen({ far: 92 }); assert.equal(heard(poor, 'jek'), 1); assert.equal(heard(poor, 'wiwat'), 0);
  const peak = (stake) => Math.max(...jumpSeen({ stake }).moods.map((m) => m.roar)); assert.ok(peak(1) > 1.3 * peak(0.3));
});
test('trybuny: po upadku cisza, dopiero potem brawa na pocieszenie', () => {
  const r = jumpSeen({ fall: { cause: 'late' } }), down = r.moods.filter((m) => m.phase === 'crash');
  assert.equal(heard(r, 'jek'), 1); assert.equal(heard(r, 'brawa'), 1); assert.equal(heard(r, 'wiwat'), 0); assert.ok(down[90].hum < 0.4 && down[90].roar < 0.05 && down.at(-1).hum > down[90].hum);
  assert.ok(r.cues.findIndex((c) => c.name === 'jek') < r.cues.findIndex((c) => c.name === 'brawa'));
});
test('trybuny: prowadzenie podrywa ludzi drugi raz, w pauzie nic sie nie dzieje, a ziarno daje to samo', () => {
  const names = (n) => jumpSeen({ seed: n }).cues.map((c) => c.name + c.x.toFixed(1)).join(); assert.equal(names(3), names(3)); assert.notEqual(names(3), names(4));
  const r = jumpSeen(), f = { phase: 'outrun', x: 118, distance: 118, fall: null, balance: 0 }, s = { on: true, rate: 1, hill: hillById('krucza-gran'), fans: r.fans }; r.stands.verdict({ first: true, mine: true }, r.fans);
  for (let i = 0; i < 60; i++) assert.equal(r.stands.step(1 / 60, f, { ...s, rate: 0 }).cues.length, 0); const cues = []; for (let i = 0; i < 300; i++) cues.push(...r.stands.step(1 / 60, f, s).cues.map((c) => c.name)); assert.ok(cues.includes('wiwat') && cues.includes('beben') && cues.includes('fajerwerk'));
});
test('mikrofon jest w kamerze: przelot slychac z lewej na prawa, zblizanie podnosi ton, a na zeskoku stoi sie wsrod ludzi', () => {
  const h = hillById('krucza-gran'), stands = [{ x: 203, y: h.flatY, z: 20, length: 112, rows: 14 }], eyes = (x, y, z) => ({ position: { x, y, z }, fov: 30, matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1] } }), cam = eyes(20, h.flatY + 60, 12), ear = createEar();
  const go = (x) => ear.listen(1 / 60, cam, { x, y: h.flatY + 59, fall: null }, stands, h), pass = []; for (let x = 0; x < 40; x += 25 / 60) pass.push(go(x));
  assert.ok(pass[1].pan < -0.4 && pass.at(-1).pan > 0.4); assert.ok(pass[12].doppler > 1.04 && pass.at(-3).doppler < 0.96);
  const far = createEar().listen(1 / 60, eyes(-80, h.flatY + 130, 5), { x: -80, y: h.flatY + 129 }, stands, h), close = createEar().listen(1 / 60, eyes(200, h.flatY + 2, 9), { x: 200, y: h.flatY }, stands, h); assert.ok(close.stands > 0.85 && far.stands < 0.25);
});
test('kazdy plik dzwieku ma wpis w spisie zrodel, dokladnie jeden', () => {
  const dir = new URL('../public/assets/dzwiek/', import.meta.url), listed = JSON.parse(readFileSync(new URL('ZRODLA.json', dir))).flatMap((e) => { assert.ok(e.licencja && e.pochodzenie.length, e.pliki.join()); return e.pliki; });
  assert.deepEqual([...listed].sort(), readdirSync(dir).filter((n) => n.endsWith('.mp3')).sort());
});
