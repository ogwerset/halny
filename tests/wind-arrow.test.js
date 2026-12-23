import test from 'node:test';
import assert from 'node:assert/strict';
import { windArrow } from '../src/game/ui/wind-arrow.js';

const f = (wind, more = {}) => ({ wind, windUp: 0, slope: 0.5, ...more });
const BEHIND = { x: 1, z: 0 }, FRONT = { x: -1, z: 0 }, RIGHT = { x: 0, z: -1 }, LEFT = { x: 0, z: 1 }; // skad patrzy kamera, a wektor mowi dokad

test('strzalka wiatru zgadza sie z obrazem z kazdej strony', () => {
  assert.ok(windArrow(f(2), BEHIND).y < -0.3, 'pod narty zza skoczka: w strone widza, w dol ekranu');
  assert.ok(windArrow(f(-2), BEHIND).y > 0.3, 'w plecy zza skoczka: od widza, w gore ekranu');
  assert.ok(windArrow(f(2), FRONT).y > 0.3, 'pod narty z dolu zeskoku: od widza');
  assert.ok(windArrow(f(2), RIGHT).x < -0.8, 'z prawej strony skoczek leci w prawo, wiatr pod narty wieje w lewo');
  assert.ok(windArrow(f(2), LEFT).x > 0.8, 'z lewej strony odwrotnie');
});
test('strzalka nigdy nie zwija sie do kropki, a opis nie zalezy od kamery', () => {
  for (let a = 0; a < 6.3; a += 0.1) for (const w of [-4, -1, 0.5, 3]) {
    const { matrix: [a1, b1, c1, d1], label } = windArrow(f(w), { x: Math.cos(a), z: Math.sin(a) });
    assert.ok(Math.abs(a1 * d1 - b1 * c1) > 0.05, `kat ${a}, wiatr ${w}`);
    assert.equal(label, w > 0 ? 'pod narty' : 'w plecy');
  }
  assert.equal(windArrow(f(0), BEHIND).label, 'cisza');
});
test('chory wiatr z dolu podnosi strzalke', () => assert.ok(windArrow(f(0.5, { windUp: 20 }), RIGHT).y > 0.6));
