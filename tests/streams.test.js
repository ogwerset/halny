import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';
import { STREAM, traceLine } from '../src/game/world/streams.js';
import { groundHeight } from '../src/game/world/ground.js';

const hill = HILLS.find((h) => h.id === 'krucza-gran'), steady = (...w) => () => w, row = (line, i) => [...line.at.slice(i * 3, i * 3 + 3)], last = STREAM.steps;

test('linia wiatru pod narty biegnie w gore zeskoku, a w plecy w dol', () => {
  const head = traceLine(hill, steady(2, 0, 0), 60, 5, 6), tail = traceLine(hill, steady(-2, 0, 0), 60, 5, 6);
  assert.ok(row(head, last)[0] < row(head, 0)[0] - 5 && row(head, last)[1] > row(head, 0)[1] + 2);
  assert.ok(row(tail, last)[0] > row(tail, 0)[0] + 5 && row(tail, last)[1] < row(tail, 0)[1] - 2);
  assert.ok(head.tint.every((v) => v === 1) && tail.tint.every((v) => v === -1));
});
test('linia przechodzi przez wylosowane miejsce, a im mocniej wieje, tym jest dluzsza', () => {
  const long = (l) => Math.hypot(...row(l, last).map((v, i) => v - row(l, 0)[i])), a = traceLine(hill, steady(0.6, 0, 0), 60, 5, 6), b = traceLine(hill, steady(2.5, 0, 0), 60, 5, 6);
  assert.ok(Math.abs(row(a, last / 2)[0] - 60) < 0.01 && Math.abs(row(a, last / 2)[2] - 6) < 0.01);
  assert.ok(long(b) > long(a) * 1.3);
});
test('komin podnosi linie, docisk ja kladzie, a pod snieg nie wchodzi nigdy', () => {
  const rise = (l) => row(l, last)[1] - groundHeight(hill, row(l, last)[0], row(l, last)[2]);
  assert.ok(rise(traceLine(hill, steady(1, 1.5, 0), 60, 5, 6)) > 7); assert.ok(rise(traceLine(hill, steady(1, -1.5, 0), 60, 5, 6)) < 3);
  const pressed = traceLine(hill, steady(0.2, -3, 0), 60, 1, 6); for (let i = 0; i <= last; i++) { const [x, y, z] = row(pressed, i); assert.ok(y > groundHeight(hill, x, z) + 0.3); }
});
test('gdy powietrze stoi, linii nie ma', () => assert.equal(traceLine(hill, steady(0.05, 0.02, 0), 60, 5, 6), null));
