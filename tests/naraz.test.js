// Wszyscy skacza naraz: jedno wspolne zielone, wynik z zapisu, a jedna osoba nie zatrzymuje reszty.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, PHYSICS } from '../src/core/tuning.js';
import { judgeTape, playTape, ranked } from '../src/core/tape.js';
import { ranking } from '../src/core/competition.js';
import { MODES, TIMES, act, createRoom, entryOf, join, leave, tick, viewOf, wakeAt } from '../src/core/room.js';
import { roomJump } from '../tools/gracze.mjs';

const who = (n, more) => ({ key: `klucz-przegladarki-${n}`, physics: PHYSICS, all: true, name: `Gracz ${n}`, country: 'POL', by: 'key', ...more });
/** Pokoj z n osobami. Wszystko idzie przez JSON, a pokoj budzi sie sam, jak na serwerze. */
function open(n, set = {}, seed = 5) {
  let room = createRoom('ABCDE', seed), now = 1000; const heard = [], ids = [];
  const hear = (out) => { room = JSON.parse(JSON.stringify(room)); for (const m of JSON.parse(JSON.stringify(out))) heard.push(m); return out; };
  const g = { heard, ids, get room() { return room; }, get now() { return now; },
    say: (id, m) => hear(act(room, id, JSON.parse(JSON.stringify(m)), now)), out: (id, left) => hear(leave(room, id, now, left)), in(p) { const r = join(room, p, now); hear(r.out); return r; },
    to(when) { for (;;) { const at = wakeAt(room, now); if (at === null || at > when) break; now = at; hear(tick(room, now)); } now = Math.max(now, when); }, until(stage) { for (let i = 0; room.stage !== stage; i++) { assert.ok(i < 400, `nie doczekalem sie: ${stage}, jest ${room.stage}`); g.to(now + 250); } return g; } };
  for (let i = 1; i <= n; i++) { ids.push(g.in(who(i)).id); if (i === 1) g.say('p1', { t: 'set', hill: 'zajecza-gorka', seats: Math.max(2, n), ...set }); }
  return g;
}
/** Wspolna seria: kazdy z ids rusza po starcie z wlasnym opoznieniem i nadaje co 0,1 s. how(id) -> { late: ms, stop: krok, na ktorym milknie, change(zapis), skip } */
function race(g, ids = g.ids, how = () => ({})) {
  g.until('race'); const start = g.room.startAt, list = [], tapes = {};
  for (const [i, id] of ids.entries()) {
    const { late = 20 + i * 15, stop = Infinity, change = null, skip = false } = how(id); if (skip) continue;
    const tape = tapes[id] = roomJump(viewOf(g.room, g.now), { seed: g.room.round * 10 + i }), from = start + late; let at = 0; list.push([from, id, { t: 'go', hands: tape.hands, by: 'key' }]);
    for (let n = 24; n < Math.min(tape.steps, stop); n += 24) { const m = tape.moves.slice(at).filter(([k]) => k <= n); list.push([from + n * DT * 1000, id, { t: 'mv', n, at, m }]); at += m.length; }
    if (stop === Infinity) list.push([from + tape.steps * DT * 1000, id, { t: 'end', tape: change ? change(structuredClone(tape)) : tape }]);
  }
  for (const [when, id, m] of list.sort((a, b) => a[0] - b[0])) { g.to(when); g.say(id, m); } return tapes;
}
const at = (g, id, round = 1) => entryOf(g.room, id).jumps[round - 1];

test('naraz: osmioro ma jedno wspolne zielone, dwie serie i wyniki co do bitu z zapisow, w ponad minute zamiast siedmiu', () => {
  const g = open(5, { seats: 8 }); assert.equal(g.room.mode, 'all'); assert.deepEqual(MODES, ['all', 'turns']); const from = g.now; g.say('p1', { t: 'start' });
  const a = race(g); g.until('half'); assert.ok(g.room.entries.every((e) => e.jumps.length === 1)); assert.deepEqual(g.room.order, ranking(g.room).map((e) => e.id).reverse()); const b = race(g); g.until('done');
  for (const [round, tapes] of [[1, a], [2, b]]) for (const id of g.ids) { const mine = judgeTape(tapes[id], playTape(tapes[id])), r = at(g, id, round); assert.equal(r.distance, mine.distance); assert.equal(r.total, mine.total); assert.ok(ranked(tapes[id])); }
  assert.equal(g.room.entries.filter((e) => e.bot && e.jumps.length === 2 && e.jumps.every((r) => !r.void)).length, 3); assert.ok(g.now - from < 90000, `${(g.now - from) / 1000} s`);
  const says = JSON.stringify(g.heard); assert.ok(!says.includes('klucz-przegladarki') && !says.includes('"startAt"') && !says.includes('"lives"'), 'klucze i trwajace skoki nie wychodza do innych');
});
test('naraz: wiatr, belka i odliczanie sa jedne dla wszystkich, a przed zielonym nikt nie ruszy', () => {
  const g = open(3); g.say('p1', { t: 'start' }); g.until('race'); const view = viewOf(g.room, g.now); assert.equal(view.go, TIMES.count); assert.deepEqual(view.flying, []); g.say('p2', { t: 'go', hands: null, by: 'key' }); assert.deepEqual(viewOf(g.room, g.now).flying, []);
  const tapes = race(g); assert.equal(new Set(Object.values(tapes).map((t) => JSON.stringify([t.gate, t.wind]))).size, 1);
});
test('naraz: kto nie ruszyl, zerwal albo zamilkl, ma 0 punktow, a reszta czeka na niego najwyzej 8 s', () => {
  const g = open(5); g.say('p1', { t: 'start' }); g.until('race'); const start = g.room.startAt; g.out('p3');
  const tapes = race(g, ['p1', 'p2', 'p4', 'p5'], (id) => ({ p2: { skip: true }, p4: { stop: 1200 } }[id] ?? {})), last = Math.max(...['p1', 'p5'].map((id) => tapes[id].steps * DT * 1000)); g.until('notes');
  assert.equal(at(g, 'p2').void, 'late'); assert.equal(at(g, 'p3').void, 'gone'); assert.equal(at(g, 'p4').void, 'quit'); for (const id of ['p1', 'p5']) assert.ok(!at(g, id).void); assert.ok(g.now - start < last + TIMES.quiet + 500);
  g.in(who(3)); race(g); g.until('done'); for (const id of g.ids) assert.ok(!at(g, id, 2).void, `${id} w drugiej serii skacze normalnie`);
});
test('naraz: krotkie zerwanie w locie nic nie kosztuje, a kto wraca, dostaje wszystkie trwajace skoki', () => {
  const g = open(3); g.say('p1', { t: 'start' }); g.until('race'); const start = g.room.startAt, tapes = {}, list = [];
  for (const id of g.ids) { const tape = tapes[id] = roomJump(viewOf(g.room, g.now), { seed: +id[1] }); list.push([start + 10, id, { t: 'go', hands: tape.hands, by: 'key' }], [start + 10 + tape.steps * DT * 1000, id, { t: 'end', tape }]); if (id !== 'p2') for (let n = 24, k = 0; n < tape.steps; n += 24) { const m = tape.moves.slice(k).filter(([i]) => i <= n); list.push([start + 10 + n * DT * 1000, id, { t: 'mv', n, at: k, m }]); k += m.length; } }
  const end = start + 10 + tapes.p2.steps * DT * 1000; let back = false, gone = false; // p2 zrywa w locie, wraca i dosyla caly skok na raz
  for (const [when, id, m] of list.sort((a, b) => a[0] - b[0])) {
    if (!gone && when > start + 3000) { gone = true; g.out('p2'); } if (gone && !back && when > Math.min(end, start + 7000)) { back = true; g.heard.length = 0; g.in(who(2)); assert.deepEqual([...new Set(g.heard.filter((x) => x.t === 'go' && x.to === 'p2').map((x) => x.id))].sort(), ['p1', 'p2', 'p3']); g.say('p2', { t: 'mv', n: 1600, at: 0, m: tapes.p2.moves.filter(([i]) => i <= 1600) }); }
    g.to(when); g.say(id, m);
  }
  const r = at(g, 'p2'); assert.ok(!r.void, r.void); assert.equal(r.distance, playTape(tapes.p2).distance); assert.ok(r.gap, 'z przerwa nie idzie do rekordow');
});
test('naraz: podrobiony zapis i skok po terminie nie przechodza, a kto wyszedl, na tego nikt nie czeka', () => {
  const g = open(4); g.say('p1', { t: 'start' }); g.until('race'); g.out('p4', true); assert.equal(at(g, 'p4').void, 'quit');
  const tapes = race(g, ['p1', 'p2', 'p3'], (id) => ({ p2: { change: (t) => { t.gate = Math.min(t.gate + 3, 40); return t; } }, p3: { late: TIMES.grace + 2000 } }[id] ?? {})); assert.equal(at(g, 'p2').void, 'bad'); assert.equal(at(g, 'p3').void, 'late'); assert.ok(!at(g, 'p1').void);
  const n = g.heard.length; g.say('p3', { t: 'end', tape: tapes.p3 }); assert.equal(g.heard.length, n, 'spozniony zapis niczego nie zmienia');
});
test('naraz: karta otwarta przed wydaniem zaklada pokoj po kolei, a do wspolnego startu nie wchodzi', () => {
  const old = createRoom('ABCDE', 5); assert.ok(join(old, who(1, { all: undefined }), 0).id); assert.equal(old.mode, 'turns'); assert.ok(join(old, who(2), 0).id);
  const g = open(2, { seats: 4 }); assert.equal(g.in(who(9, { all: undefined })).out[0].why, 'wersja'); g.say('p1', { t: 'set', mode: 'turns' }); assert.ok(g.in(who(9, { all: undefined })).id); g.say('p1', { t: 'set', mode: 'all' }); assert.equal(g.room.mode, 'turns', 'stara karta nie umie skakac naraz'); g.out('p3', true); g.say('p1', { t: 'set', mode: 'all' }); assert.equal(g.room.mode, 'all');
});
test('naraz: pusty pokoj sam dojezdza do konca i znika', () => { const g = open(2); g.say('p1', { t: 'start' }); g.out('p1'); g.out('p2'); g.until('done'); assert.ok(g.room.entries.every((e) => e.jumps.length === 2)); g.to(g.now + TIMES.empty + 1000); assert.ok(g.room.over); });
