// Trybuny przy wybiegu.
import * as THREE from 'three';
import { box, disposeTree, std } from './kit.js';

export const STAND = { rows: 12, rise: 0.62, depth: 1.05 };

export function createStadium({ anchors }) {
  const object = new THREE.Group(), pale = std(0xdfe6ea), { rows, rise, depth } = STAND;
  for (const { x, y, z, length } of anchors.stands) for (let r = 0; r < rows; r++) box(object, [length + 1, rise, depth], pale, x, y + 0.6 + r * rise, z + Math.sign(z) * r * depth);
  return { object, dispose() { disposeTree(object); } };
}
