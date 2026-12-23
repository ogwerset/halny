// Renderer i poziomy jakosci. Obraz konczy post.js.
import * as THREE from 'three';
import { createPost } from './post.js';
import { START, STEPS, ratioFor } from './quality.js';

export function createRender(canvas) {
  // wygladzanie krawedzi robimy w swoim obrazie, wiec samo okno go nie potrzebuje
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.info.autoReset = false; // jedna klatka to kilka przejsc, licznik ma objac wszystkie
  const post = createPost(renderer);
  let step = START;
  return {
    renderer, post,
    get step() { return step; },
    /** Szczebel z quality.js. -> czy zmienil sie takze wyglad, a nie sama liczba pikseli */
    setStep(n) { const { look } = STEPS[step = n], changed = post.name !== look; if (changed) post.setQuality(look); this.resize(innerWidth, innerHeight); return changed; },
    resize(w, h) { renderer.setPixelRatio(ratioFor(step, w, h, devicePixelRatio)); renderer.setSize(w, h, false); },
    /** Ile naprawde trwa ta klatka na karcie: czekamy, az ja skonczy. */
    timed(scene, camera) { const t = performance.now(), gl = renderer.getContext(); this.render(scene, camera, 1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now() - t; },
    /** Wolane w kazdej klatce przed render(): post pamieta poprzednie polozenie kamery. cut: kamera przeskoczyla. */
    follow(camera, cut) { if (cut) post.cut(); post.follow(camera); },
    render(scene, camera, dt) {
      renderer.info.reset();
      post.render(scene, camera, scene.userData.post);
    },
    /** Rysuje raz wszystko, takze to za kadrem: tekstury i materialy trafiaja na karte teraz, a nie w srodku lotu. */
    warm(scene, camera) {
      const small = new THREE.WebGLRenderTarget(32, 32, { type: THREE.HalfFloatType }), changed = [];
      scene.traverse((o) => { if (!o.isMesh && !o.isPoints && !o.isLine) return; changed.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
      try { renderer.setRenderTarget(small); renderer.render(scene, camera); } finally {
        renderer.setRenderTarget(null); small.dispose();
        for (const [o, visible, culled] of changed) { o.visible = visible; o.frustumCulled = culled; }
      }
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
