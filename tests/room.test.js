// Pokoj na zywo: sztuczni gracze rozgrywaja caly konkurs, a serwer liczy ich skoki z samych ruchow.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, PHYSICS } from '../src/core/tuning.js';
import { createLive } from '../src/online/podglad.js';
import { hillById } from '../src/core/hills.js';
import { ranking, placeOf } from '../src/core/competition.js';
import { WIND_PRESETS, DEFAULT_WILD, cleanWind } from '../src/core/wind.js';
import { followTape, judgeTape, playTape, ranked } from '../src/core/tape.js';
import { CODE, ROOM_HILLS, TIMES, act, cleanCode, createRoom, currentId, entryOf, headOf, join, leave, newCode, tick, viewOf, wakeAt, windOfRoom } from '../src/core/room.js';
import { roomJump } from '../tools/gracze.mjs';

const KEY = (n) => `klucz-przegladarki-${n}`, look = { suit: '#c9401b', suitArt: 'gladki', trim: '#15263d', helmet: '#c9401b', helmetArt: 'fala', goggles: 'zar', skis: 'r1' };
const who = (n, more) => ({ key: KEY(n), physics: PHYSICS, name: `Gracz ${n}`, country: 'POL', by: 'key', look, ...more });
/** Pokoj z n osobami, wszystko przechodzi przez JSON jak przez siec. */
function open(n, set = {}, seed = 5) {
  let room = createRoom('ABCDE', seed), now = 1000; const heard = Array.from({ length: n }, () => ({ room: null, jumps: [], got: [] })), ids = [];
  const hear = (out) => { room = JSON.parse(JSON.stringify(room)); for (const m of JSON.parse(JSON.stringify(out))) heard.forEach((h, i) => { if (m.to && m.to !== ids[i]) return; h.got.push(m.t); if (m.t === 'room') h.room = m.room; if (m.t === 'jump') h.jumps.push(m); }); };
  const api = { heard, ids, get room() { return room; }, get now() { return now; }, wait(ms) { now += ms; hear(tick(room, now)); }, say(id, m) { hear(act(room, id, JSON.parse(JSON.stringify(m)), now)); }, out(id, left) { hear(leave(room, id, now, left)); }, in(p) { const r = join(room, p, now); hear(r.out); return r; } };
  for (let i = 1; i <= n; i++) { const r = join(room, who(i), now); ids.push(r.id); hear(r.out); }
  if (Object.keys(set).length) api.say(ids[0], { t: 'set', ...set });
  return api;
}
/** Skok czlowieka wyslany tak, jak robi to gra: ruszenie, ruchy w kawalkach co 100 ms, na koncu caly zapis. */
function jump(g, id, { skill = 0.8, change = null, slow = 1, cut = null } = {}) {
  const tape = roomJump(viewOf(g.room, g.now), { skill, seed: g.room.round * 10 + id.charCodeAt(1) }), { moves, steps, hands, by } = tape; let at = 0;
  g.say(id, { t: 'go', hands, by });
  for (let n = 24; n < steps; n += 24) { g.wait(24 * DT * 1000 * slow); const m = moves.slice(at).filter(([k]) => k <= n); g.say(id, { t: 'mv', n, at, m }); at += m.length; if (cut && n > cut) return tape; }
  g.say(id, { t: 'end', tape: change ? change(structuredClone(tape)) : tape }); return tape;
}
/** Rozgrywa konkurs do konca. -> zapisy skokow */
function play(g, how = () => ({})) {
  const tapes = []; g.say(g.ids[0], { t: 'start' });
  for (let guard = 0; g.room.stage !== 'done' && guard < 200; guard++) { const id = currentId(g.room); if (g.room.stage === 'gate') tapes.push([id, jump(g, id, how(id, g.room))]); else g.wait(Math.max(1, g.room.due - g.now)); }
  return tapes;
}

test('czterech graczy i czworo z komputera rozgrywa caly konkurs, a tabela jest u kazdego ta sama', () => {
  const g = open(4, { seats: 8 }), tapes = play(g), { room } = g; assert.equal(room.stage, 'done'); assert.equal(room.entries.length, 8); assert.equal(room.entries.filter((e) => e.bot).length, 4);
  assert.ok(room.entries.every((e) => e.jumps.length === 2)); assert.equal(tapes.length, 8);
  for (const h of g.heard) { assert.deepEqual(h.room.entries, g.heard[0].room.entries); assert.equal(h.jumps.length, 8); }
  for (const e of room.entries) assert.equal(e.total, Math.round(e.jumps.reduce((s, r) => s + r.total, 0) * 10) / 10);
  const list = ranking(room); assert.deepEqual(list.map((e) => placeOf(room, e)), [...list.map((e) => placeOf(room, e))].sort((a, b) => a - b)); assert.ok(list[0].total > 150, `zwyciezca ${list[0].total}`);
  // wynik z serwera to dokladnie to, co gracz policzy u siebie z tego samego zapisu
  for (const [id, tape] of tapes) { const mine = judgeTape(tape, playTape(tape)); assert.ok(entryOf(room, id).jumps.some((r) => r.distance === mine.distance && r.total === mine.total)); assert.ok(ranked(tape)); }
  assert.ok(!JSON.stringify(g.heard[1].room).includes('klucz-przegladarki'), 'klucz gracza nie moze wyjsc do innych');
});
test('druga seria idzie od ostatniego do prowadzacego, wiatr i belka sa w serii jedne dla wszystkich', () => {
  const g = open(3, { seats: 6 }), seen = { 1: new Set(), 2: new Set() }; g.say('p1', { t: 'start' }); const first = [...g.room.order]; assert.equal(new Set(first).size, 6);
  let half = null; for (let k = 0; g.room.stage !== 'done' && k < 100; k++) {
    if (g.room.stage === 'gate') { seen[g.room.round].add(JSON.stringify([g.room.gate, viewOf(g.room, 0).source])); jump(g, currentId(g.room)); continue; }
    if (g.room.stage === 'half' && !half) half = { order: [...g.room.order], table: ranking({ entries: g.room.entries }).map((e) => e.id) }; g.wait(Math.max(1, g.room.due - g.now));
  }
  assert.deepEqual(half.order, [...half.table].reverse()); assert.equal(seen[1].size, 1); assert.equal(seen[2].size, 1); assert.notDeepEqual([...seen[1]], [...seen[2]]);
  const orders = new Set([1, 2, 3, 4, 5, 6].map((seed) => { const r = open(3, { seats: 6 }, seed); r.say('p1', { t: 'start' }); return r.room.order.findIndex((id) => id === 'p1'); })); assert.ok(orders.size > 1, 'pierwsza seria ma losowa kolejnosc');
});
test('autor pokoju wybiera wlasny wiatr: wieje u wszystkich, ale nie liczy sie do rekordow', () => {
  const wind = cleanWind({ ...WIND_PRESETS.Halny, wild: { ...DEFAULT_WILD } }), g = open(2, { wind, hill: 'zajecza-gorka', control: 'hard', seats: 2 }), tapes = play(g); assert.equal(g.room.stage, 'done');
  assert.ok(windOfRoom(g.room).custom); for (const [, t] of tapes) { assert.deepEqual(t.wind.custom, wind); assert.equal(t.control, 'hard'); assert.ok(!ranked(t)); } assert.ok(g.room.entries.every((e) => e.jumps.every((r) => !r.void)));
});
test('podrobiony skok nie przechodzi: zmienione warunki, dopisane ruchy i zwolniona gra', () => {
  const cases = [['bad', { change: (t) => ({ ...t, assist: 1 }) }], ['bad', { change: (t) => ({ ...t, gate: t.gate + 3 }) }], ['bad', { change: (t) => ({ ...t, wind: { seed: 1 } }) }], ['bad', { change: (t) => { t.moves.splice(3, 0, [t.moves[2][0], 'to', { ky: 1 }]); return t; } }], ['bad', { change: () => null }], ['bad', { change: (t) => ({ ...t, hands: [[1e9]] }) }], ['slow', { slow: 1.9 }]];
  for (const [why, how] of cases) { const g = open(2, { seats: 2 }); g.say('p1', { t: 'start' }); g.wait(TIMES.list); const id = currentId(g.room); jump(g, id, how); assert.equal(entryOf(g.room, id).jumps[0].void, why); assert.equal(entryOf(g.room, id).total, 0); }
  // kto nie skacze, nic nie moze zrobic
  const g = open(2, { seats: 2 }); g.say('p1', { t: 'start' }); g.wait(TIMES.list); const other = g.ids.find((id) => id !== currentId(g.room)); jump(g, other); assert.equal(g.room.stage, 'gate'); assert.equal(entryOf(g.room, other).jumps.length, 0);
});
test('ogladajacy widzi co do bitu ten sam skok, takze gdy wszedl w polowie', () => {
  const g = open(2, { seats: 2 }); g.say('p1', { t: 'start' }); g.wait(TIMES.list); const id = currentId(g.room), other = g.ids.find((x) => x !== id), view = viewOf(g.room, g.now), log = [];
  const tape = roomJump(view, { seed: 4 }), { moves, hands, steps } = tape; log.push(...act(g.room, id, { t: 'go', hands, by: 'key' }, g.now)); let at = 0, late = null, now = g.now;
  for (let n = 30; n < steps; n += 30) { now += 125; const m = moves.slice(at).filter(([k]) => k <= n); log.push(...act(g.room, id, { t: 'mv', n, at, m }, now)); at += m.length; if (n === 600) late = join(g.room, who(+other[1]), now).out; }
  log.push(...act(g.room, id, { t: 'end', tape }, now + 100)); const seen = (first) => { const f = followTape(headOf(view, null)); for (const m of first) { if (m.t === 'go') f.start(m.hands); if (m.t === 'mv') assert.ok(f.feed(m.n, m.at, m.m)); while (f.step()) f.jump.events.length = 0; } return f; };
  const whole = playTape(tape), a = seen(log), b = seen([...late, ...log.slice(log.findIndex((m) => m.t === 'mv' && m.n > 600))]); assert.equal(a.n, steps); assert.equal(b.n, steps);
  for (const f of [a, b]) { assert.equal(f.jump.distance, whole.distance); assert.equal(f.jump.x, whole.x); assert.equal(judgeTape(tape, f.jump).total, entryOf(g.room, id).total); }
});
test('na Hali Serowinie noty stoja dluzej, bo do skoczka podbiega maskotka, ale nie po skoku, ktorego nie bylo', () => {
  const g = open(2, { seats: 2, hill: 'hala-serowina' }); g.say('p1', { t: 'start' }); g.wait(TIMES.list); jump(g, currentId(g.room)); assert.equal(g.room.stage, 'verdict'); assert.equal(g.room.due - g.now, TIMES.verdict + 7000);
  g.wait(TIMES.verdict + 7000); g.wait(TIMES.gate); assert.equal(g.room.stage, 'gate', 'jedno przesiedziane zielone to jeszcze nie koniec'); g.wait(TIMES.gate); assert.equal(g.room.stage, 'verdict'); assert.equal(g.room.due - g.now, TIMES.verdict);
});
test('cudzy skok na zywo idzie najwyzej o sekunde z tylu, a po przestoju sieci szybko nadrabia', () => {
  const g = open(2, { seats: 2 }); g.say('p1', { t: 'start' }); g.wait(TIMES.list); const view = viewOf(g.room, g.now), { moves, hands, steps } = roomJump(view, { seed: 4 }), live = createLive(headOf(view, null)); live.start(hands);
  // kawalek co 0,1 s dochodzi po 0,05-0,2 s, a miedzy 4. i 5. sekunda siec stoi. Obraz ma 60 klatek na sekunde
  const post = []; let at = 0; for (let n = 24, i = 0; n <= steps; n += 24, i++) { const m = moves.slice(at).filter(([k]) => k <= n), t = n / 240 + 0.05 + 0.15 * ((i * 0.618) % 1); post.push([Math.max(t > 4 && t < 5 ? 5 : t, post.at(-1)?.[0] ?? 0), n, at, m]); at += m.length; }
  const late = []; for (let t = 0; t < steps / 240; t += 1 / 60) { while (post[0]?.[0] <= t) { const [, n, from, m] = post.shift(); assert.ok(live.feed(n, from, m)); } for (let k = live.due(1 / 60); k > 0; k--) assert.ok(live.step()); live.jump.events.length = 0; late.push([t, t - (live.lag >= 0 ? live.jump.t : 0)]); }
  const worst = (a, b) => Math.max(...late.filter(([t]) => t > a && t < b).map(([, l]) => l)); assert.ok(worst(0.7, 4) < 0.8, worst(0.7, 4)); assert.ok(worst(7, steps / 240) < 0.8, worst(7, steps / 240)); assert.ok(late.every(([, l]) => l >= 0));
});
test('zerwanie nie wywraca pokoju: na belce, w locie i w poczekalni', () => {
  const g = open(3, { seats: 3 }); g.say('p1', { t: 'start' }); g.wait(TIMES.list); const a = currentId(g.room); g.out(a); assert.equal(g.room.stage, 'gate'); g.wait(TIMES.wait); assert.equal(g.room.order.at(-1), a, 'raz na koniec kolejki'); assert.equal(entryOf(g.room, a).jumps.length, 0);
  const b = currentId(g.room); jump(g, b, { cut: 400 }); g.out(b); g.wait(TIMES.air); assert.equal(entryOf(g.room, b).jumps[0].void, 'quit');
  const back = g.in(who(+b[1])); assert.equal(back.id, b); assert.equal(entryOf(g.room, b).on, true); play(g); assert.equal(g.room.stage, 'done'); assert.ok(g.room.entries.every((e) => e.jumps.length === 2));
  // w poczekalni miejsce czeka 15 s, a role gospodarza przejmuje nastepna osoba
  const w = open(3); w.out('p1'); w.wait(5000); assert.equal(w.room.host, 'p1'); w.wait(TIMES.back); assert.equal(w.room.host, 'p2'); assert.deepEqual(w.room.people.map((p) => p.id), ['p2', 'p3']);
  w.out('p2', true); assert.equal(w.room.host, 'p3'); w.out('p3', true); w.wait(1); assert.ok(!w.room.over); assert.ok(wakeAt(w.room, w.now) > w.now); w.wait(TIMES.empty); assert.ok(w.room.over);
});
test('wejscie do pokoju: kod, komplet, trwajacy konkurs, inna wersja gry i dlugie imie', () => {
  let n = 0; const code = newCode(() => (n++ * 0.137) % 1); assert.equal(code.length, CODE); assert.equal(cleanCode(` ${code.toLowerCase().slice(0, 2)}-${code.slice(2)} `), code); assert.equal(cleanCode('KOD'), null); assert.equal(cleanCode('AAAA0'), null);
  const g = open(4), why = (p) => g.in(p).out[0].why; assert.equal(why(who(9)), 'pelny'); assert.equal(why(who(9, { physics: 1 })), 'wersja'); assert.equal(why(who(9, { key: 'x' })), 'klucz');
  g.say('p2', { t: 'set', seats: 8 }); assert.equal(g.room.seats, 4, 'ustawia tylko gospodarz'); g.say('p1', { t: 'set', seats: 99, hill: 'koniec-swiata', control: 'latwe' }); assert.equal(g.room.seats, 8); assert.equal(g.room.hill, 'krucza-gran'); assert.equal(g.room.control, 'simple');
  g.say('p1', { t: 'set', seats: 2 }); assert.equal(g.room.seats, 4, 'miejsc nie moze byc mniej niz ludzi');
  g.say('p2', { t: 'me', name: `  <b>${'Bardzo dlugie imie'.repeat(3)}`, country: 'zle', look: { suit: 'x'.repeat(500) } }); const p = g.room.people[1]; assert.ok(p.name.length <= 16 && !p.name.includes('<')); assert.equal(p.country, 'POL'); assert.ok(p.look.suit.length <= 12);
  for (const look of [undefined, null, 5, { suit: null, skis: {} }]) g.say('p2', { t: 'me', name: null, country: 3, look, by: 'x' }); assert.equal(g.room.people[1].look.skis, 'r1');
  assert.equal(ROOM_HILLS.length, 17); assert.ok(!ROOM_HILLS.includes(hillById('koniec-swiata')));
});
test('kto wchodzi po starcie, oglada: nie ma skoku ani punktow, nie psuje kolejki, a w nastepnym konkursie skacze', () => {
  const g = open(2, { seats: 2 }); g.say('p1', { t: 'start' }); while (g.room.stage !== 'gate') g.wait(1000);
  const first = currentId(g.room), late = g.in(who(7)); assert.equal(late.id, 'p3'); assert.equal(entryOf(g.room, 'p3'), undefined); assert.equal(g.room.order.length, 2);
  g.say('p3', { t: 'go', hands: null }); g.say('p3', { t: 'end', tape: {} }); g.say('p3', { t: 'late' }); assert.equal(currentId(g.room), first); assert.equal(g.room.stage, 'gate');
  g.say('p3', { t: 'cheer', kind: 'brawa' }); assert.equal(g.heard[0].got.at(-1), 'cheer', 'widz moze reagowac');
  for (let i = 0; i < 5; i++) assert.ok(g.in(who(20 + i)).id); assert.equal(g.in(who(30)).out[0].why, 'pelny', 'razem najwyzej osmioro'); g.out('p4', true); assert.ok(!g.room.people.some((p) => p.id === 'p4'), 'widz, ktory wyszedl, zwalnia miejsce od razu'); assert.ok(g.in(who(31)).id);
  play(g); assert.equal(g.room.stage, 'done'); assert.equal(g.room.entries.length, 2); g.say('p1', { t: 'again' }); assert.equal(g.room.seats, 8); g.say('p1', { t: 'start' }); assert.ok(entryOf(g.room, 'p3')); assert.equal(g.room.entries.length, 8);
});
test('po konkursie gospodarz zaczyna nastepny w tym samym pokoju', () => {
  const g = open(2, { seats: 2 }); play(g); const before = g.room.seed; g.say('p2', { t: 'again' }); assert.equal(g.room.stage, 'done'); g.say('p1', { t: 'again' }); assert.equal(g.room.stage, 'lobby'); assert.notEqual(g.room.seed, before); play(g); assert.equal(g.room.stage, 'done');
  assert.equal(headOf(viewOf(g.room, 0), null).wind.seed, viewOf(g.room, 0).source.seed);
});

test('pokoj zaczety przed wydaniem, bez licznikow zerwan: nieobecny nie zatrzymuje konkursu', () => {
  for (const gone of [false, true]) {
    const g = open(2); g.say(g.ids[0], { t: 'start' }); while (g.room.stage !== 'gate') g.wait(1000);
    const { room } = g; let { now } = g; for (const e of room.entries) for (const k of ['missed', 'drops', 'moved', 'left']) delete e[k]; delete room.call; // dalej bez JSON, jak na serwerze: JSON zamienilby NaN na null i ukryl blad
    const id = currentId(room), from = now; if (gone) leave(room, id, now); while (!entryOf(room, id).jumps.length && now - from < 120000) { now += 1000; tick(room, now); } assert.equal(entryOf(room, id).jumps[0]?.void, gone ? 'gone' : 'late');
  }
});
