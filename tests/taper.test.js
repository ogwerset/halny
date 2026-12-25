// Nogawka zwezona do buta: material nie moze wejsc w but, a powyzej kolana nic sie nie zmienia
import test from 'node:test';
import assert from 'node:assert/strict';
import { fitted } from '../src/game/jumper/taper.js';

test('nogawka zweza sie nad butem, ale zostaje poza jego obrysem', () => {
  const wide = (y) => fitted(0, y, 0.19)[1] - fitted(0, y, 0.05)[1];
  assert.ok(wide(0.1) < 0.12, `${wide(0.1)}`); assert.ok(wide(0.1) > 0.092); assert.ok(wide(0.1) < wide(0.3) && wide(0.3) < wide(0.45));
  for (let y = 0; y <= 0.52; y += 0.02) for (let z = 0.02; z < 0.2; z += 0.005) for (const s of [-1, 1]) {
    const [, Z] = fitted(0, y, s * z), inside = Math.abs(z - 0.12) <= 0.046; assert.equal(Math.sign(Z), s);
    if (inside) assert.ok(Math.abs(Z - s * z) < 1e-9); else assert.ok(Math.abs(Math.abs(Z) - 0.12) >= 0.046 - 1e-9 && Math.abs(Math.abs(Z) - 0.12) <= Math.abs(z - 0.12) + 1e-9);
  }
});
test('powyzej kolana kombinezon zostaje bez zmian', () => { for (const y of [0.53, 0.8, 1.4]) assert.deepEqual(fitted(0.11, y, -0.17), [0.11, -0.17]); });
