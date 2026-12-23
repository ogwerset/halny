// Efekty przy skoczku i w powietrzu. Na razie sam opad, reszta dochodzi w zadaniu 19.
import * as THREE from 'three';
import { disposeTree } from '../world/kit.js';

const REACH = 30; // platki kraza w szescianie wokol kamery

export function createFx({ theme, rng }) {
  const object = new THREE.Group();
  const flakes = new Float32Array(theme.flakes * 3).map(() => rng.range(-REACH, REACH));
  const geometry = new THREE.BufferGeometry(), position = new THREE.BufferAttribute(flakes, 3);
  geometry.setAttribute('position', position);
  const snow = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xffffff, size: 0.14, transparent: true, opacity: 0.8 }));
  snow.frustumCulled = false;
  object.add(snow);
  return {
    object,
    update(dt, { frame, camera, time }) {
      for (let i = 0; i < flakes.length; i += 3) {
        flakes[i] -= (frame.wind * 1.2 + 0.4) * dt; flakes[i + 1] -= 1.7 * dt; flakes[i + 2] += Math.sin(time + i) * 0.4 * dt;
        for (let k = 0; k < 3; k++) {
          const r = flakes[i + k] - camera.position.getComponent(k);
          if (r > REACH) flakes[i + k] -= 2 * REACH * Math.ceil((r - REACH) / (2 * REACH));
          else if (r < -REACH) flakes[i + k] += 2 * REACH * Math.ceil((-REACH - r) / (2 * REACH));
        }
      }
      position.needsUpdate = true;
    },
    event() {},
    setQuality() {},
    dispose() { disposeTree(object); },
  };
}
