// Renderer i poziomy jakosci. Postprocess dochodzi w zadaniu 17.
import * as THREE from 'three';

const SCALE = { low: 0.75, medium: 1, high: Math.min(devicePixelRatio, 1.75) };

export function createRender(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(SCALE.high);
  return {
    renderer,
    setQuality(q) { renderer.setPixelRatio(SCALE[q]); },
    resize(w, h) { renderer.setSize(w, h, false); },
    render(scene, camera, dt) { renderer.render(scene, camera); },
    info() {
      const { render, memory } = renderer.info;
      return { calls: render.calls, triangles: render.triangles, textures: memory.textures, geometries: memory.geometries };
    },
  };
}
