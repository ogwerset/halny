// Swiatlo, cien skoczka, mgla i maszty.
import * as THREE from 'three';
import { disposeTree, scatter, std } from './kit.js';

export function createLights({ hill, theme: th, anchors, scene }) {
  const object = new THREE.Group();
  scene.fog = new THREE.Fog(th.fog, 120, th.far + hill.n * 0.7);
  const sun = new THREE.DirectionalLight(th.sun, th.sunI), dir = new THREE.Vector3(...th.sunPos).normalize();
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 160 });
  sun.shadow.bias = -0.0006;
  object.add(new THREE.HemisphereLight(th.sky ?? th.horizon, th.shade, th.amb), sun, sun.target);

  const dark = std(0x27303a), lamp = new THREE.MeshBasicMaterial({ color: 0xfff6da });
  for (const [size, material, up] of [[[0.45, 17, 0.45], dark, 8.5], [[2.6, 1.4, 0.4], lamp, 17]]) {
    const many = scatter(anchors.masts.length, new THREE.BoxGeometry(...size), material, (i) => { const { x, y, z } = anchors.masts[i]; return { x, y: y + up, z, s: 1 }; });
    many.castShadow = true; object.add(many);
  }
  return {
    object,
    // ramka cienia jest mala, wiec jedzie razem ze skoczkiem
    update(dt, { frame }) {
      sun.target.position.set(frame.x, frame.y + 0.02, 0);
      sun.position.copy(sun.target.position).addScaledVector(dir, 70);
    },
    dispose() { scene.fog = null; disposeTree(object); },
  };
}
