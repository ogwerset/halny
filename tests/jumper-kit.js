// Szkielet skoczka z pliku GLB bez przegladarki: same kosci, bez siatki.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createBody } from '../src/game/jumper/body.js';
import { createRig } from '../src/game/jumper/rig.js';

export function loadBody() {
  const file = readFileSync(new URL('../public/assets/skoczek/skoczek.glb', import.meta.url)), json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)));
  const joints = new Set(json.skins.flatMap((s) => s.joints));
  const node = (i) => {
    const n = json.nodes[i], o = joints.has(i) ? new THREE.Bone() : new THREE.Object3D();
    o.name = n.name.replaceAll('.', '');
    if (n.translation) o.position.fromArray(n.translation);
    if (n.rotation) o.quaternion.fromArray(n.rotation);
    if (n.scale) o.scale.fromArray(n.scale);
    for (const c of n.children ?? []) o.add(node(c));
    return o;
  };
  const scene = new THREE.Group();
  for (const i of json.scenes[0].nodes) scene.add(node(i));
  const rig = createRig(scene);
  return { scene, rig, body: createBody(rig) };
}
