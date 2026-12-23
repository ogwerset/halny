// Narty z butami i punkty zaczepienia dla sniegu spod dziobow, tylow i stop.
import * as THREE from 'three';

const RAD = Math.PI / 180;

export function createSkis(root, { ski, boots }) {
  const part = (parent, [sx, sy, sz], material, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
    m.position.set(x, y, 0);
    parent.add(m);
    return m;
  };
  const socket = (parent, x, y) => { const o = new THREE.Object3D(); o.position.set(x, y, 0); parent.add(o); return o; };
  const skis = {}, sockets = {};
  for (const [name, side] of [['L', -1], ['R', 1]]) {
    const group = new THREE.Group();
    part(group, [2.45, 0.025, 0.115], ski, 0, 0).castShadow = true;
    part(group, [0.3, 0.025, 0.105], ski, 1.35, 0.045).rotation.z = 0.32;
    part(group, [0.3, 0.13, 0.11], boots, 0.05, 0.08);
    sockets[`tip${name}`] = socket(group, 1.49, 0.09);
    sockets[`tail${name}`] = socket(group, -1.225, 0);
    sockets[`foot${name}`] = socket(group, 0.05, 0);
    root.add(group);
    skis[name] = { group, side };
  }
  return {
    sockets,
    /** v: rozwarcie w stopniach; frame.ski (ugiecie) czeka na zadanie 13 */
    place(name, x, y, z, v) {
      const { group, side } = skis[name];
      group.position.set(x, y, z);
      group.rotation.set(side * v * 0.018, -side * v * RAD, 0, 'YXZ');
    },
  };
}
