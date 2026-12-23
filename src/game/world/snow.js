// Powierzchnia sniegu: zeskok, zbocza i dolina w jednej siatce.
import * as THREE from 'three';
import { clamp } from '../../core/hill.js';
import { disposeTree } from './kit.js';

export function createSnow({ hill, theme: th, ground }) {
  const x0 = hill.inrunAt(hill.maxU).x - 90, x1 = hill.endX + 170, xs = [], zs = [];
  for (let x = x0; x < x1; x += 3) xs.push(x);
  // dolina za skocznia: coraz rzadsze rzedy az tam, gdzie doniesie chory wiatr
  for (let x = x1, gap = 3; x < hill.xAt(hill.HS * 2.2 + 250); x += gap = Math.min(40, gap * 1.25)) xs.push(x);
  for (let i = -34; i <= 34; i++) zs.push(Math.sign(i) * (Math.abs(i) * 1.6 + (Math.abs(i) / 34) ** 3 * 130));
  const pos = [], col = [], idx = [], snow = new THREE.Color(th.snow), shade = new THREE.Color(th.shade), c = new THREE.Color();
  for (const x of xs) for (const z of zs) {
    pos.push(x, ground.groundHeight(hill, x, z), z);
    const track = x > 0 && Math.abs(z) < 9 ? 0 : 0.35 + 0.3 * Math.sin(x * 0.11 + z * 0.19) * Math.sin(z * 0.07);
    c.copy(snow).lerp(shade, clamp(track, 0, 0.8));
    col.push(c.r, c.g, c.b);
  }
  const w = zs.length;
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < w - 1; j++) {
    const a = i * w + j;
    idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const object = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  object.receiveShadow = true;
  return { object, dispose() { disposeTree(object); } };
}
