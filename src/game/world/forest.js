// Las po obu stronach skoczni.
import * as THREE from 'three';
import { disposeTree, scatter } from './kit.js';
import { blocks, sightLines } from './night/planting.js';

/** Drzewa bez tych, ktore stanelyby miedzy kamera a skoczkiem. s: promien, h: wysokosc. */
export function plantForest({ hill, anchors, ground, rng }) {
  const left = hill.inrunAt(hill.maxU).x - 70, lines = sightLines(hill, anchors).filter((l) => Math.abs(l[2]) > 30);
  const count = Math.min(4200, Math.round(900 * Math.max(1, hill.endX / 330)));
  const grow = () => {
    const x = rng.range(left, hill.endX + 150), z = (rng.next() < 0.5 ? -1 : 1) * (36 + rng.next() ** 1.6 * 120);
    return { x, z, y: ground.groundHeight(hill, x, z), s: rng.range(1.5, 3), h: rng.range(5, 11), r: rng.range(0, 6) };
  };
  return Array.from({ length: count }, () => {
    let t = grow();
    for (let i = 0; i < 40 && blocks(lines, t.x, t.y, t.z, t.h * 1.15, t.s * 2); i++) t = grow();
    return t;
  });
}

export function createForest({ hill, theme: th, anchors, ground, rng }) {
  const object = new THREE.Group(), spots = plantForest({ hill, anchors, ground, rng }), count = spots.length;
  const flat = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true });
  object.add(
    scatter(count, new THREE.ConeGeometry(1, 1, 6).translate(0, 0.6, 0), flat(th.tree), (i) => spots[i]),
    scatter(count, new THREE.ConeGeometry(0.62, 0.45, 6).translate(0, 0.94, 0), flat(th.snow), (i) => spots[i]),
  );
  return { object, dispose() { disposeTree(object); } };
}
