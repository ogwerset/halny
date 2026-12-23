import test from 'node:test';
import assert from 'node:assert/strict';
import { toward } from '../src/game/ui/toward.js';

const box = (l, t, w = 100, h = 30) => ({ l, t, r: l + w, b: t + h });
// dwie kolumny i przycisk pod spodem
const all = [box(0, 0), box(0, 40), box(0, 80), box(200, 0), box(200, 40), box(150, 200)];
const go = (i, code) => toward(all[i], all, `Arrow${code}`);

test('strzalka idzie tam, gdzie pokazuje', () => {
  assert.equal(go(0, 'Down'), 1); assert.equal(go(1, 'Right'), 4); assert.equal(go(4, 'Left'), 1); assert.equal(go(4, 'Up'), 3); assert.equal(go(2, 'Right'), 4);
});
test('w pionie lista sie zapetla, w poziomie sie konczy', () => {
  assert.equal(go(4, 'Down'), 5); assert.equal(go(5, 'Down'), 3); assert.equal(go(0, 'Left'), -1);
  const list = [box(0, 0), box(0, 40), box(0, 80)]; assert.equal(toward(list[2], list, 'ArrowDown'), 0); assert.equal(toward(list[0], list, 'ArrowUp'), 2);
});
