import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { hillById } from '../src/core/hills.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { step } from '../src/core/physics.js';
import { WILD_PRESETS, createCustomWind, createWind } from '../src/core/wind.js';
import { CAMERAS, createCameraRig } from '../src/game/cameras.js';
import { createAnchors } from '../src/game/world/anchors.js';
import { createWindArrow, windArrow } from '../src/game/ui/wind-arrow.js';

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

const krucza = hillById('krucza-gran'), koniec = hillById('koniec-swiata'), blank = { base: 0, gust: 0.4, tempo: 1, profile: [0, 0, 0, 0, 0] };
const WINDS = [
  ['zwykly', krucza, createWind(krucza, 5)], ['gigant', koniec, createWind(koniec, 5)],
  ['zmienia znak co chwile', krucza, createCustomWind(krucza, { ...blank, gust: 3, tempo: 3 }, 3)],
  ['pralka', krucza, createCustomWind(krucza, { ...blank, wild: { ...WILD_PRESETS.Pralka, on: true } }, 3)],
];
for (const [name, hill, wind] of WINDS) test(`przez caly skok strzalka nie przeskakuje w zadnej kamerze: ${name}`, () => {
  const anchors = createAnchors(hill, hill === krucza ? 'night' : null), dir = new Vector3();
  CAMERAS.forEach((c, index) => {
    const pilot = createPilot(hill, wind, { gate: chooseGate(hill, wind.gateMean ?? wind.mean) }), j = pilot.jump, rig = createCameraRig(1.6), arrow = createWindArrow(); rig.select(index);
    let last = null;
    for (let i = 0; i < 4000 && !j.done && j.phase !== 'crash'; i++) {
      for (let n = 0; n < 4; n++) step(j, pilot.lean());
      if (j.phase === 'crash') break;
      rig.update(1 / 60, j, hill, anchors, { x: j.x, y: j.y + 1, z: 0 });
      const f = { wind: wind.at(j.t, j.x, j.height ?? 0), windUp: wind.up?.(j.t, j.x, j.height ?? 0) ?? 0, slope: hill.floorSlope(j.x) }, { matrix: [a, b], alpha, side } = arrow.update(f, rig.camera.getWorldDirection(dir), 1 / 60, rig.cut), angle = Math.atan2(b, a), size = Math.hypot(a, b), where = `${c.name}, x ${j.x.toFixed(0)}`;
      if (last && !rig.cut) {
        const turn = Math.abs(((angle - last.angle + 9.4248) % 6.2832) - 3.1416) * 57.3;
        assert.ok(turn <= 12, `${where}: obrot o ${turn.toFixed(0)} stopni w jednej klatce`); assert.ok(Math.abs(alpha - last.alpha) < 0.1 && Math.abs(size - last.size) < 0.1, `${where}: skok wielkosci albo widocznosci`);
        assert.equal(side, last.side, `${where}: skocznia odwrocila sie bez ciecia`);
      }
      assert.ok(alpha > 0.35 && size > 0.5, `${where}: strzalka zniknela`);
      last = { angle, alpha, size, side };
    }
  });
});

test('po zmianie kierunku strzalka w pol sekundy pokazuje to, co naprawde wieje', () => {
  for (const heading of [BEHIND, FRONT, RIGHT, LEFT]) {
    const arrow = createWindArrow(); arrow.update(f(1.5), heading, 1 / 60, true); let now;
    for (let i = 0; i < 40; i++) now = arrow.update(f(-0.4), heading, 1 / 60);
    const want = windArrow(f(-0.4), heading), [a, b] = now.matrix, len = Math.hypot(a, b) * Math.hypot(want.x, want.y);
    assert.ok((a * want.x - b * want.y) / len > 0.99, JSON.stringify(heading));
  }
});
