// Renderer i poziomy jakosci. Sceny z userData.post ida przez post.js, reszta prosto na ekran.
import * as THREE from 'three';
import { createPost } from './post.js';

const SCALE = { low: 0.75, medium: 1, high: Math.min(devicePixelRatio, 1.75) };

export function createRender(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(SCALE.high);
  renderer.info.autoReset = false; // jedna klatka to kilka przejsc, licznik ma objac wszystkie
  const post = createPost(renderer);
  return {
    renderer,
    setQuality(q) { renderer.setPixelRatio(SCALE[q]); post.setQuality(q); },
    resize(w, h) { renderer.setSize(w, h, false); },
    /** Wolane w kazdej klatce przed render(): post pamieta poprzednie polozenie kamery. cut: kamera przeskoczyla. */
    follow(camera, cut) { if (cut) post.cut(); post.follow(camera); },
    render(scene, camera, dt) {
      renderer.info.reset();
      if (scene.userData.post) post.render(scene, camera, scene.userData.post); else renderer.render(scene, camera);
    },
    info() {
      const { render, memory } = renderer.info;
      return { calls: render.calls, triangles: render.triangles, textures: memory.textures, geometries: memory.geometries };
    },
  };
}

/** Swiatlo z otoczenia: niebo, pas gor i snieg jako mapa odbic. Bez niej kask i gogle wygladaja jak plastik. */
export function skyLight(renderer, { top = '#5f86b8', horizon = '#d3dfec', far = '#51606f', snow = '#dfe6ee' } = {}) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'), fill = g.createLinearGradient(0, 0, 0, 256);
  for (const [at, color] of [[0, top], [0.44, horizon], [0.46, far], [0.505, far], [0.53, snow], [1, snow]]) fill.addColorStop(at, color);
  g.fillStyle = fill; g.fillRect(0, 0, 4, 256);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 32), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide }));
  scene.add(dome);
  const maker = new THREE.PMREMGenerator(renderer), env = maker.fromScene(scene, 0.01).texture;
  maker.dispose(); map.dispose(); dome.geometry.dispose(); dome.material.dispose();
  return env;
}
