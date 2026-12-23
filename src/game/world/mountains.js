// Gory na horyzoncie, w pierscieniu wokol skoczni.
import * as THREE from 'three';
import { disposeTree, scatter } from './kit.js';

const COUNT = 46;

export function createMountains({ hill, theme: th, rng }) {
  const rock = new THREE.MeshStandardMaterial({ color: th.rock, flatShading: true });
  const object = scatter(COUNT, new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0), rock, (i) => {
    const a = (i / COUNT) * 6.283 + rng.range(-0.05, 0.05), d = rng.range(520, 780) + hill.n * 0.8;
    return { x: hill.n + Math.cos(a) * d, z: Math.sin(a) * d, y: hill.flatY * 0.7 - 60, s: rng.range(90, 170), h: rng.range(130, 330), r: a };
  });
  return { object, dispose() { disposeTree(object); } };
}
