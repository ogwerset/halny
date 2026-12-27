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
