// Wspolny start puszcza gospodarz: 3 s odliczania u wszystkich, a gdy spi, belka rusza sama.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIMES, viewOf } from '../src/core/room.js';
import { at, open, race, who } from '../tools/pokoj-proba.mjs';

const go = (g) => viewOf(g.room, g.now).go, led = { led: true };
test('gospodarz puszcza belke: wszyscy maja 3 s odliczania i jeden start, a serie licza sie jak dotad', () => {
  const g = open(3, { more: led }); g.say('p1', { t: 'start' }); g.until('race'); assert.equal(viewOf(g.room, g.now).led, true); assert.equal(go(g), TIMES.arm + TIMES.three);
  g.to(g.now + 2000); g.say('p2', { t: 'launch' }); assert.ok(go(g) > TIMES.three, 'nikt inny nie puszcza'); g.say('p1', { t: 'launch' }); assert.equal(go(g), TIMES.three); const { startAt } = g.room;
  g.to(g.now + 1000); g.say('p1', { t: 'launch' }); assert.equal(g.room.startAt, startAt, 'drugie klikniecie nie wydluza odliczania'); race(g); g.until('half'); for (const id of g.ids) assert.ok(!at(g, id).void);
  g.until('race'); assert.equal(go(g), TIMES.arm + TIMES.three, 'w 2. serii tak samo'); race(g); g.until('done'); for (const id of g.ids) assert.ok(!at(g, id, 2).void);
});
test('gospodarz spi: po 15 s rusza samo, a gdy wyjdzie, belke puszcza nastepny', () => {
  const g = open(3, { more: led }); g.say('p1', { t: 'start' }); g.until('race'); const from = g.now; race(g); assert.ok(g.room.startAt - from === TIMES.arm + TIMES.three); for (const id of g.ids) assert.ok(!at(g, id).void);
  g.until('race'); g.out('p1', true); assert.equal(g.room.host, 'p2'); g.say('p2', { t: 'launch' }); assert.equal(go(g), TIMES.three);
});
test('gospodarz, ktory tylko oglada albo zerwal, nikogo nie trzyma na belce', () => {
  const g = open(2, { more: led }); g.say('p1', { t: 'start' }); g.out('p1'); g.until('race'); assert.equal(go(g), TIMES.count);
});
test('karta sprzed wydania w skladzie: belka rusza sama po dawnym odliczaniu, a po jej wyjsciu wraca gospodarz', () => {
  const g = open(2, { seats: 3, more: led }); g.ids.push(g.in(who(3)).id); g.say('p1', { t: 'start' }); assert.equal(viewOf(g.room, g.now).led, false); g.until('race'); assert.equal(go(g), TIMES.count); g.say('p1', { t: 'launch' }); assert.equal(go(g), TIMES.count);
  race(g); g.out('p3', true); g.until('race'); assert.equal(viewOf(g.room, g.now).led, true); assert.ok(!JSON.stringify(viewOf(g.room, g.now).people).includes('led'));
});
test('kto przegapil start, skacze sam przez 15 s w tych samych warunkach, a reszta czeka najwyzej tyle', () => {
  const g = open(3, { more: led }); g.say('p1', { t: 'start' }); g.until('race'); const start = g.room.startAt; // p2 rusza po 13 s, p3 wcale
  const tapes = race(g, g.ids, (id) => ({ p2: { late: 13000 }, p3: { skip: true } }[id] ?? {})); assert.equal(g.heard.find((m) => m.t === 'go' && m.id === 'p2').at > 12900, true); assert.ok(!at(g, 'p2').void); assert.deepEqual([tapes.p2.gate, tapes.p2.wind], [tapes.p1.gate, tapes.p1.wind]);
  assert.equal(at(g, 'p3').void, 'late'); const missed = g.heard.find((m) => m.t === 'jump' && m.id === 'p3'); assert.ok(missed); g.until('race'); const from = g.room.startAt; race(g, ['p1', 'p2'], () => ({ late: 20 })); g.until('notes'); assert.ok(g.now - from <= TIMES.miss + 500, `${g.now - from} ms`); assert.ok(start < from);
  const h = open(2, { more: led }); h.say('p1', { t: 'start' }); race(h, h.ids, (id) => (id === 'p2' ? { late: TIMES.miss + 1000 } : {})); assert.equal(at(h, 'p2').void, 'late');
});
