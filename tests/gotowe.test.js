// „Gotowe”: gdy dadza znac wszyscy obecni, 2. seria albo nastepny konkurs rusza od razu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PHYSICS } from '../src/core/tuning.js';
import { TIMES, act, viewOf, voters } from '../src/core/room.js';
import { at, open, race } from '../tools/pokoj-proba.mjs';

const start = (n, set = {}) => { const g = open(n, { more: { led: true }, ...set }); g.say('p1', { t: 'start' }); return g; }, all = (g) => { for (const id of g.ids) g.say(id, { t: 'ok' }); };
test('gotowi wszyscy po 1. serii: druga rusza bez tabeli i bez czekania, a wyniki sa te same', () => {
  const g = start(3); race(g); g.until('notes'); const from = g.now; g.say('p1', { t: 'ok' }); g.say('p2', { t: 'ok' }); assert.equal(g.room.stage, 'notes'); assert.deepEqual(viewOf(g.room, g.now).people.map((p) => !!p.ok), [true, true, false]); g.say('p3', { t: 'ok' });
  assert.equal(g.room.stage, 'race'); assert.equal(g.room.round, 2); assert.equal(g.now, from); assert.ok(g.room.people.every((p) => !p.ok), 'na nastepna przerwe kazdy klika od nowa'); race(g); g.until('notes'); all(g); assert.equal(g.room.stage, 'done'); for (const id of g.ids) assert.ok(!at(g, id, 2).void);
  assert.ok(g.room.people.every((p) => !p.ok), 'podium ma swoje „Gotowe”'); all(g); assert.equal(g.room.stage, 'list'); assert.ok(g.room.entries.every((e) => !e.jumps.length));
});
test('gotowy przed koncem serii liczy sie, ale dopiero po wlasnym skoku; w przerwie wystarczy, ze doklika reszta', () => {
  const g = start(2, { seats: 2 }); g.until('race'); g.say('p1', { t: 'ok' }); assert.ok(!g.room.people[0].ok, 'przed skokiem nie ma na co byc gotowym'); race(g); g.until('notes'); g.say('p1', { t: 'ok' }); g.until('half'); assert.ok(g.room.people[0].ok, 'klikniecie zostaje na tabeli'); g.say('p2', { t: 'ok' }); assert.equal(g.room.stage, 'race');
});
test('kto zerwal albo wyszedl, nikogo nie zatrzymuje, a kto nie klika, czeka najwyzej swoj czas', () => {
  const g = start(3); race(g); g.until('half'); g.say('p1', { t: 'ok' }); g.say('p2', { t: 'ok' }); assert.equal(g.room.stage, 'half'); g.out('p3'); assert.equal(g.room.stage, 'race'); assert.equal(voters(g.room).length, 2);
  const h = start(2, { seats: 2 }); race(h); h.until('half'); const from = h.now; h.say('p1', { t: 'ok' }); h.until('race'); assert.ok(h.now - from <= TIMES.half + 300);
});
test('podium: zatrzymanie kasuje gotowosc, a widz tez jest pytany, bo zaraz skacze', () => {
  const g = start(2, { seats: 2 }); race(g); const guest = g.in({ key: 'klucz-przegladarki-77', physics: PHYSICS, all: true, led: true, name: 'Ola', country: 'POL', by: 'key' }).id; race(g); g.until('done'); g.say('p1', { t: 'ok' }); g.say('p1', { t: 'hold' }); assert.ok(!g.room.people[0].ok); all(g); assert.equal(g.room.stage, 'done', 'czekamy na widza'); g.say(guest, { t: 'ok' }); assert.equal(g.room.stage, 'list'); assert.equal(g.room.entries.length, 3);
});
test('po kolei tak samo: przerwa i podium', () => {
  const g = open(2, { seats: 2, mode: 'turns', more: { led: true } }); g.say('p1', { t: 'start' }); g.say('p1', { t: 'ok' }); assert.ok(!g.room.people[0].ok); g.until('half'); all(g); assert.equal(g.room.stage, 'gate'); assert.equal(g.room.round, 2); g.until('done'); all(g); assert.equal(g.room.stage, 'list'); assert.deepEqual(act(g.room, 'nikt', { t: 'ok' }, g.now), []);
});
