// Gory w nocy: ledwo jasniejsze od nieba grzbiety ze sniegiem, a na dole pojedyncze cieple swiatla domow.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';

export function createNightMountains({ hill, rng }) {
  const object = new THREE.Group(), STEPS = 260, y0 = hill.flatY - 40;
  const wave = Array.from({ length: 9 }, (_, i) => [2 + i * 3 + rng.int(0, 2), rng.range(0, 6.28), 1 / (1 + i * 0.75)]);
  for (const [r, high, tone] of [[900, 230, 0.0042], [1500, 470, 0.0075]]) {
    const pos = [], col = [], idx = [];
    for (let i = 0; i <= STEPS; i++) {
      const a = (i / STEPS) * Math.PI * 2; let h = 0;
      for (const [f, p, k] of wave) h += Math.abs(Math.sin(a * f * 0.5 + p + r)) * k;
      const y = high * (0.18 + h * 0.24), x = hill.n + Math.cos(a) * r, z = Math.sin(a) * r;
      for (const [t, c] of [[0, 0.25], [0.45, 0.55], [1, 1.35]]) { pos.push(x, y0 + y * t, z); const g = tone * c * rng.range(0.75, 1.2); col.push(g * 0.95, g, g * 1.12); }
      if (i) for (let k = 0; k < 2; k++) { const b = i * 3 + k; idx.push(b - 3, b - 2, b, b - 2, b + 1, b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    object.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })));
  }
  // miasteczko w dolinie, w kierunku skoku
  const at = [], tint = [];
  for (let i = 0; i < 170; i++) {
    const a = 0.29 + (rng.next() + rng.next() - 1) * 0.55, d = rng.range(560, 860), warm = rng.next() < 0.8;
    at.push(hill.n + Math.cos(a) * d, y0 + 14 + rng.next() ** 2.5 * 42, Math.sin(a) * d);
    const k = rng.range(0.5, 2.4); tint.push(k, k * (warm ? 0.72 : 0.95), k * (warm ? 0.4 : 0.9));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  object.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, toneMapped: false })));
  return { object, dispose() { disposeTree(object); } };
}
