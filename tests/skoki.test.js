// Moje skoki i film z powtorki: co trafia na liste, czy da sie to odtworzyc i czy plik ma dobry rozmiar, nazwe i dlugosc.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompetition, playRival, startTime, windSource } from '../src/core/competition.js';
import { hillById } from '../src/core/hills.js';
import { createJump, load, release, step } from '../src/core/physics.js';
import { createTape, playTape } from '../src/core/tape.js';
import { IDLE, createRide } from '../src/core/ride.js';
import { DT } from '../src/core/tuning.js';
import { fileName, kindOf, sizeOf, withLength } from '../src/game/film.js';
import { readFileSync } from 'node:fs';
import { airSay, termsSay } from '../src/game/ui/dom.js';
import { MOST, airOf, createJumps, framesOf, jumpOf, read, stale, termsOf } from '../src/game/skoki.js';
import { MOODS, moodOf } from '../src/game/jumper/moods.js';
import { human } from '../tools/tasmy.mjs';
import { doTo } from '../src/core/tape.js';

const look = { suit: '#c9401b', trim: '#15263d', helmet: '#c9401b', helmetArt: 'fala', goggles: 'zar', skis: 'r1', country: 'POL' };
const kept = (tape, n = 0) => jumpOf(tape, { distance: 129.5, total: 124.1, fall: null }, { name: 'Łucja Żak', look, kind: 'Trening', at: 1700000000000 + n });

test('wiatr z konkursu odtwarza sie z zapisu, takze pozno w zawodach', () => {
  const hill = hillById('krucza-gran'), comp = createCompetition(hill, { name: 'Ty', country: 'POL' }, 77); for (let i = 0; i < 25; i++) playRival(comp);
  const s = createJump(hill, comp.wind, { gate: comp.gate, assist: 0.12, startTime: startTime(comp) }), ride = createRide(); release(s); load(s);
  const tape = createTape(s, { wind: windSource(comp), hands: ride.state }); assert.ok(startTime(comp) > 900 && comp.wind.mean !== comp.day.mean);
  for (let i = 0; i < 20000 && !s.done && !s.safe && s.fallT < 1; i++) { if (s.phase === 'inrun' && s.pushT === null && s.u / Math.max(1, s.v) < 0.26) { tape.act('push'); s.pushT === null && playPush(s); } tape.note(IDLE); step(s, ...ride.read(s, IDLE, DT)); s.events.length = 0; }
  const again = playTape(JSON.parse(JSON.stringify(tape.cut()))); assert.equal(again.distance, s.distance); assert.equal(again.windNow, s.windNow); assert.ok(s.distance > 40);
});
const playPush = (s) => doTo(s, 'push');

test('klatki z zapisu: caly skok, 60 na sekunde, od belki do konca', () => {
  const { s, tape } = human('krucza-gran', 5), { jump, frames } = framesOf(tape); assert.equal(jump.distance, s.distance);
  assert.ok(Math.abs(frames.length - tape.steps / 4) <= 1); assert.ok(frames[0].phase === 'inrun' && frames.some((f) => f.phase === 'flight') && frames.at(-1).phase !== 'flight'); assert.ok(frames.every((f, i) => !i || f.t > frames[i - 1].t));
});
test('lista: zapisuje, usuwa, konczy sie na limicie, a zepsuty zapis jej nie psuje', () => {
  const box = {}; globalThis.localStorage = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { if (v.length > 5e6) throw new Error('pelno'); box[k] = v; } };
  const { tape } = human('krucza-gran', 5), jumps = createJumps(); assert.deepEqual(jumps.list, []);
  for (let i = 0; i < MOST; i++) assert.ok(jumps.add(kept(tape, i))); assert.ok(jumps.full && !jumps.add(kept(tape, 99))); assert.equal(createJumps().list.length, MOST); assert.equal(createJumps().list[0].id, kept(tape, MOST - 1).id);
  jumps.remove(kept(tape, 3).id); assert.ok(!createJumps().has(kept(tape, 3).id)); for (const bad of ['', '{', '{}', 'null', '[1,null,{"id":"x"}]']) assert.deepEqual(read(bad), []);
  assert.equal(stale(kept(tape)), null); assert.ok(stale(kept({ ...tape, physics: 0 })));
  globalThis.localStorage.setItem = () => { throw new Error('pelno'); }; assert.ok(!jumps.add(kept(tape, 200)) && jumps.list.length === MOST - 1); delete globalThis.localStorage;
});
test('najdluzsze zapisy mieszcza sie w pamieci przegladarki', () => {
  const big = Math.max(...['mouse', 'touch'].map((by) => JSON.stringify(kept(human('velika-senca', 3, { by }).tape)).length)); assert.ok(big * MOST < 4.5e6, `${big} B`);
});
test('film: mp4 przed webm, parzyste boki, najwyzej tyle pikseli, ile bierze kodek', () => {
  assert.equal(kindOf((t) => t.startsWith('video/'))[1], 'mp4'); assert.equal(kindOf((t) => t.includes('webm'))[1], 'webm'); assert.equal(kindOf(() => false), null);
  for (const [w, h] of [[1440, 810], [2880, 1800], [960, 540], [780, 1688], [1179, 2556], [3440, 1440]]) { const [a, b] = sizeOf(w, h); assert.ok(a % 2 === 0 && b % 2 === 0 && a * b <= 1920 * 1080 && Math.max(a, b) >= 1278, `${a}x${b}`); assert.ok(Math.abs(a / b / (w / h) - 1) < 0.01); }
  assert.equal(fileName(kept({}), { name: 'Krucza Grań' }, 'mp4'), 'halny-krucza-gran-129-5m-lucja-zak.mp4');
});
test('webm dostaje dlugosc, a reszta pliku zostaje bez zmian', () => {
  const info = [0x2a, 0xd7, 0xb1, 0x83, 0x0f, 0x42, 0x40, 0x4d, 0x80, 0x81, 65], file = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x80, 0x18, 0x53, 0x80, 0x67, 0x01, 255, 255, 255, 255, 255, 255, 255, 0x15, 0x49, 0xa9, 0x66, 0x80 + info.length, ...info, 0x16, 0x54, 0xae, 0x6b, 0x80, ...new Array(20).fill(7)]);
  const out = withLength(file, 12345), view = new DataView(out.buffer), at = 21 + 8 + info.length; assert.equal(view.getUint16(at), 0x4489); assert.equal(view.getFloat64(at + 3), 12345); assert.deepEqual([...out.slice(at + 11)], [...file.slice(21 + 1 + info.length)]); assert.equal(view.getUint32(25), info.length + 11);
  assert.deepEqual(withLength(out, 5), out); const other = new Uint8Array(50); assert.deepEqual(withLength(other, 5), other);
});
test('przy skoku zostaje, jaki byl wiatr i czy byly zniszczenia', () => {
  const [tape] = JSON.parse(readFileSync(new URL('../src/game/proba/tasmy.json', import.meta.url))).tapes, fly = (wind, windUp, windSide) => ({ phase: 'flight', wind, windUp, windSide }), it = { ...kept(tape), air: airOf([{ phase: 'inrun', wind: 9 }, fly(1, 0, 0), fly(2, 0, 1)]) };
  assert.deepEqual(it.air, [1.5, 0, 0.5]); assert.equal(airOf([{ phase: 'inrun' }]), null); assert.deepEqual(termsOf(it), { air: it.air, force: null, ruin: true });
  assert.equal(airSay(it.air), '1,6 m/s pod narty'); assert.equal(airSay([-2, 0, 0]), '2,0 m/s w plecy'); assert.equal(airSay([1, 0, -8]), '8,1 m/s z boku'); assert.equal(airSay([0, -20, 0]), '20,0 m/s w dół'); assert.equal(airSay([0, 0, 0.05]), 'cisza');
  const own = { ...tape, ruin: { holes: false, breaks: false, damage: false }, wind: { seed: 1, custom: { wild: { on: true, mad: true } } } }; assert.deepEqual(termsOf(kept(own)), { air: null, force: 'ultra', ruin: false }); assert.match(termsSay(termsOf(kept(own))), /ultra.*zniszczenia: nie/);
});
test('cieszynki: dalszy skok to wieksza radosc, a dwa razy z rzedu nikt nie cieszy sie tak samo', () => {
  const hill = hillById('krucza-gran'), at = (distance, more) => moodOf({ distance }, hill, more), of = (m) => MOODS.findIndex((list) => list.includes(m));
  const row = [80, 105, 122, 131, 142].map((d) => of(at(d))); assert.deepEqual(row, [...row].sort((a, b) => a - b)); assert.equal(row[0], 0); assert.equal(row.at(-1), 4);
  for (const d of [80, 105, 122, 131, 142]) for (let turn = 0; turn < 6; turn++) assert.notEqual(at(d, { turn }), at(d, { turn: turn + 1 }), `${d} m`);
  assert.equal(at(142, { turn: 3 }), at(142, { turn: 3 })); assert.equal(of(at(128, { goal: 126 })), 4); assert.equal(at(80, { name: 'okrzyk' }), 'okrzyk');
});
