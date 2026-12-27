// Podpisy nad duchami: zaden nie zachodzi na inny, a napis nie skacze miedzy klatkami.
import test from 'node:test';
import assert from 'node:assert/strict';
import { layOut } from '../src/game/plakietki.js';
import { createRng } from '../src/core/rng.js';

const tag = (key, x, y, w = 0.3, near = Math.abs(x)) => ({ key, x, y, w, h: 0.05, near }), clash = (list, at) => { const on = list.filter((e) => at.has(e.key)); return on.some((a, i) => on.slice(i + 1).some((b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(at.get(a.key) - at.get(b.key)) < (a.h + b.h) / 2 - 1e-9)); };
test('siedem podpisow w jednym miejscu staje jeden nad drugim, a przypadkowe uklady tez na siebie nie zachodza', () => {
  const same = 'abcdefg'.split('').map((k) => tag(k, 0, 0)), at = layOut(same); assert.equal(at.size, 7); assert.equal(at.get('a'), 0); assert.ok(!clash(same, at)); const rng = createRng(4);
  for (let i = 0; i < 400; i++) { const list = 'abcdefg'.split('').map((k) => tag(k, rng.range(-0.9, 0.9), rng.range(-0.5, 0.5), rng.range(0.1, 0.7))), up = new Set(); assert.ok(!clash(list, layOut(list, { up }))); assert.ok(!clash(list, layOut(list, { up }))); }
});
test('kto jest poza obrazem, nie ma podpisu, a gdy miejsca jest malo, zostaja najblizsi', () => {
  const list = [tag('a', 0, 0, 0.2, 9), tag('b', 0.5, 0, 0.2, 1), tag('c', -0.5, 0, 0.2, 2), tag('d', 3, 0), tag('e', 0, 2)]; assert.deepEqual([...layOut(list, { most: 2 }).keys()].sort(), ['b', 'c']); assert.ok(!layOut(list).has('d') && !layOut(list).has('e'));
});
test('dwa podpisy na granicy stykania nie migocza', () => {
  const up = new Set(); let was = null, flips = 0; for (let i = 0; i < 60; i++) { const y = layOut([tag('a', 0, 0), tag('b', 0.318 + 0.006 * Math.sin(i), 0)], { up }).get('b') > 0; if (was !== null && was !== y) flips++; was = y; } assert.ok(flips <= 1, `${flips} zmian`);
});
