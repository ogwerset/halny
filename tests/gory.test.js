// Dal rysuje sie tylko przed kamera: wybrany luk wycinkow musi objac wszystko, co widac.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { seenSlices } from '../src/game/world/night/mountains.js';

const N = 28, slices = Array.from({ length: N }, (_, s) => { const out = [-200, 900]; for (const r of [120, 600, 1500, 3300]) for (const a of [s, s + 0.5, s + 1]) { const w = (a / N) * 2 * Math.PI; out.push(100 + Math.cos(w) * r, Math.sin(w) * r); } return out; });
test('kazdy punkt dali widoczny w kadrze lezy w rysowanym luku, a luk jest duzo krotszy od calego kola', () => {
  const m = new THREE.Matrix4(), p = new THREE.Vector4(); let drawn = 0, views = 0;
  for (const [fov, aspect] of [[26, 16 / 9], [44, 16 / 9], [60, 0.53], [75, 21 / 9]]) for (let turn = 0; turn < 360; turn += 17) for (const [x, y, z] of [[0, 60, 0], [140, 5, 25], [-90, 120, -40], [700, 200, 300]]) {
    const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 6000); camera.position.set(x, y, z); camera.lookAt(x + Math.cos(turn / 57.3), y - 0.25, z + Math.sin(turn / 57.3)); camera.updateMatrixWorld();
    const [from, many] = seenSlices(slices, m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements); drawn += many; views++;
    for (let s = 0; s < N; s++) for (let i = 2; i < slices[s].length; i += 2) for (const high of [-200, 100, 900]) {
      p.set(slices[s][i], high, slices[s][i + 1], 1).applyMatrix4(m); if (p.w <= 0 || Math.abs(p.x) > p.w || Math.abs(p.y) > p.w) continue;
      assert.ok((s - from + N) % N < many, `kat ${turn}, wycinek ${s} poza lukiem ${from}+${many}`);
    }
  }
  assert.ok(drawn / views < N * 0.6, `srednio ${(drawn / views).toFixed(1)} z ${N}`);
});
