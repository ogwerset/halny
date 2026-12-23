// Drobne klocki wspolne dla czesci swiata: material, skrzynka, pas, instancje, sprzatanie.
import * as THREE from 'three';

export const std = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide, ...extra });

export function box(parent, [sx, sy, sz], material, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  m.position.set(x, y, z); m.castShadow = true;
  parent.add(m);
  return m;
}

/** Wstega miedzy dwiema krawedziami: pairs = [[x, y, z, x, y, z], ...] */
export function ribbon(pairs, material) {
  const idx = [];
  for (let a = 0; a < pairs.length * 2 - 2; a += 2) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pairs.flat(), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}

/** Pas lezacy na profilu [[x, y], ...] miedzy z0 a z1. */
export function strip(points, z0, z1, lift, material) {
  const m = ribbon(points.map(([x, y]) => [x, y + lift, z0, x, y + lift, z1]), material);
  m.receiveShadow = true;
  return m;
}

/** Wiele kopii jednej bryly; at(i) -> { x, y, z, s, h?, r?, c? } */
export function scatter(count, geometry, material, at) {
  const inst = new THREE.InstancedMesh(geometry, material, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < count; i++) {
    const o = at(i);
    m.compose(new THREE.Vector3(o.x, o.y, o.z), q.setFromAxisAngle(up, o.r ?? 0), new THREE.Vector3(o.s, o.h ?? o.s, o.s));
    inst.setMatrixAt(i, m);
    if (o.c) inst.setColorAt(i, o.c);
  }
  return inst;
}

/** Zwalnia pamiec karty: geometrie, materialy z teksturami, bufory instancji i mapy cieni swiatel. */
export function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) {
      if (!m) continue;
      for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
      m.dispose();
    }
    if (o.isLight || o.isInstancedMesh) o.dispose();
  });
}
