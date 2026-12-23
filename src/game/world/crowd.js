// Publicznosc: jedna bryla w wielu kopiach, podskakuje z emocji.
import * as THREE from 'three';
import { disposeTree, scatter } from './kit.js';
import { STAND } from './stadium.js';

const COUNT = 1300;

export function createCrowd({ hill, theme: th, anchors, rng }) {
  const tint = [th.accent, 0xf4f1e8, 0x3b7dd8, 0xf2b134, 0xd8485f, 0x2c3e50].map((c) => new THREE.Color(c));
  const object = scatter(COUNT, new THREE.BoxGeometry(0.5, 1.1, 0.45).translate(0, 0.55, 0), new THREE.MeshStandardMaterial(), (i) => {
    const stand = anchors.stands[i % 2], side = Math.sign(stand.z), row = i % STAND.rows;
    const x = rng.range(stand.x - stand.length / 2, stand.x + stand.length / 2);
    return { x, y: hill.surface(x) + 0.9 + row * STAND.rise, z: stand.z + side * row * STAND.depth, s: 1, h: rng.range(0.85, 1.15), c: tint[rng.int(0, 5)] };
  });
  return {
    object,
    update(dt, { time, excitement }) { object.position.y = excitement > 0 ? Math.abs(Math.sin(time * 8)) * 0.3 * excitement : 0; },
    dispose() { disposeTree(object); },
  };
}
