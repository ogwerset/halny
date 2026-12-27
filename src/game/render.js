// Renderer i poziomy jakosci. Obraz konczy post.js.
import * as THREE from 'three';
import { createPost } from './post.js';
import { START, START_PHONE, STEPS, ratioFor } from './quality.js';
import { setLite } from './world/night/lit.js';

const LOOKS = 600; // po tylu klatkach nie czekamy dluzej na znak od karty
const HURRY = 24; // ms na klatke, gdy na ekranie stoi pasek wczytywania
const BATCH = 5, SPARE = 4; // ile rzeczy najwyzej i ile ms na klatke, gdy scena szykuje sie w tle: rzecz z nowym programem potrafi zajac cala klatke sama

export function createRender(canvas, phone = false) {
  // wygladzanie krawedzi robimy w swoim obrazie, wiec samo okno go nie potrzebuje
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.info.autoReset = false; // jedna klatka to kilka przejsc, licznik ma objac wszystkie
  const post = createPost(renderer);
  const parallel = renderer.getContext().getSupportedExtensions()?.includes('KHR_parallel_shader_compile'); // czy przegladarka umie skladac programy obok strony
  let step = phone ? START_PHONE : START, squeeze = 1, wanted = null; // wanted: rozmiar okna, ktory czeka na najblizsze rysowanie
  // te same probki i glebia co w prawdziwym obrazie, bo karta sklada osobny program na kazdy rodzaj celu
  const target = () => new THREE.WebGLRenderTarget(32, 32, { type: THREE.HalfFloatType, samples: post.samples, depthTexture: new THREE.DepthTexture(32, 32, THREE.FloatType) });
  const drawn = (scene) => { const list = []; scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) list.push(o); }); return list; };
  const heavy = (o) => Math.max(...[o.material].flat().map((m) => m?.fragmentShader?.length ?? 0)); // wlasne shadery (snieg, gory) skladaja sie najdluzej
  /** Rysuje do malego celu tylko te rzeczy z listy, za to na pewno: takze ukryte, za kadrem i puste gromady, ktore kiedys sie zapelnia. */
  function trial(scene, camera, small, only) {
    const mine = new Set(only), changed = [], groups = []; for (const o of only) for (let up = o.parent; up; up = up.parent) if (!up.visible) { up.visible = true; groups.push(up); } // takze to, co siedzi w ukrytej grupie
    for (const o of drawn(scene)) {
      const on = mine.has(o), g = o.geometry, empty = on && o.isInstancedMesh && !o.count, none = on && g.isInstancedBufferGeometry && !g.instanceCount;
      changed.push([o, o.visible, o.frustumCulled, empty, none]); o.visible = on; if (on) o.frustumCulled = false; if (empty) o.count = 1; if (none) g.instanceCount = 1;
    }
    try { renderer.setRenderTarget(small); renderer.render(scene, camera); } finally {
      renderer.setRenderTarget(null);
      for (const g of groups) g.visible = false;
      for (const [o, visible, culled, empty, none] of changed) { o.visible = visible; o.frustumCulled = culled; if (empty) o.count = 0; if (none) o.geometry.instanceCount = 0; }
    }
  }
  /** Raz zlozony program zostaje do konca gry. Inaczej znikalby razem ze stara skocznia i nastepna skladalaby te same od nowa. */
  function hold() { for (const p of renderer.info.programs) if (!p.held) { p.held = true; p.usedTimes++; } }
  return {
    renderer, post,
    get step() { return step; },
    /** Szczebel z quality.js. -> czy zmienil sie takze wyglad, a nie sama liczba pikseli */
    setStep(n, part = 1) { squeeze = part; const { look } = STEPS[step = n], changed = post.name !== look; if (changed) post.setQuality(look); setLite(look === 'low' || look === 'medium'); this.resize(innerWidth, innerHeight); return changed; },
    /** Zmiana rozmiaru czysci plotno na czarno, wiec robimy ja tuz przed rysowaniem. Automat jakosci odzywa sie juz po klatce i gracz widzialby pusty ekran. */
    resize(w, h) { wanted = [w, h]; },
    /** Ile naprawde trwa ta klatka na karcie: czekamy, az ja skonczy. */
    timed(scene, camera) { const t = performance.now(), gl = renderer.getContext(); this.render(scene, camera, 1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now() - t; },
    /** Wolane w kazdej klatce przed render(): post pamieta poprzednie polozenie kamery. cut: kamera przeskoczyla. */
    follow(camera, cut) { if (cut) post.cut(); post.follow(camera); },
    render(scene, camera, dt) {
      if (wanted) { const [w, h] = wanted; wanted = null; renderer.setPixelRatio(ratioFor(step, w, h, devicePixelRatio, squeeze, phone)); renderer.setSize(w, h, false); }
      renderer.info.reset();
      post.render(scene, camera, scene.userData.post);
    },
    /** Rysuje raz wszystko (albo sama czesc part), takze to za kadrem: tekstury i materialy trafiaja na karte teraz, a nie w srodku lotu. */
    warm(scene, camera, part = scene) { const small = target(); try { trial(scene, camera, small, drawn(part)); } finally { small.depthTexture.dispose(); small.dispose(); } hold(); },
    /** To samo dla sceny, ktorej jeszcze nie widac, po trochu: programy skladaja sie rownolegle, a siatki i tekstury ida na karte po kilka na klatke. -> krok, prawda gdy gotowe. krok.at mowi, ile za nami: { state, done, of, part }. hurry: gracz i tak patrzy na pasek, wiec kawalki moga byc wieksze */
    prepare(scene, camera) {
      let state = 'start', small = null, left = [], waits = [], total = 0, ripe = 0, fence = null, looks = 0, finished = false; const gl = renderer.getContext();
      /** Polecenia dla karty tylko staja w kolejce. Bez znacznika pasek mialby 100%, a karta jeszcze kilka sekund zaleglosci i pierwszy obraz by zamarzl. */
      const mark = () => { fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); looks = 0; gl.flush(); };
      const behind = () => { if (!fence) return false; if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED && ++looks < LOOKS) return true; gl.deleteSync(fence); fence = null; return false; };
      const step = (hurry = false) => {
        const spare = hurry ? HURRY : SPARE;
        if (state === 'start') {
          state = 'compile'; small = target(); left = drawn(scene); total = left.length; return false;
        }
        if (state === 'compile') { // po kilka materialow na klatke: przy nowym rodzaju swiatla dochodzi ich kilkadziesiat naraz
          const t = performance.now(); renderer.setRenderTarget(small);
          while (left.length && performance.now() - t < spare) { const o = left.pop(); if (parallel) waits.push(renderer.compileAsync(o, camera, scene).then(() => { ripe++; })); else { renderer.compile(o, camera, scene); ripe++; } }
          renderer.setRenderTarget(null); if (left.length) return false;
          state = 'wait'; Promise.all(waits).then(() => { left = drawn(scene).sort((a, b) => heavy(b) - heavy(a)); state = 'draw'; }); return false; // najciezsze najpierw: postoj na poczatku mniej drazni niz tuz przed koncem
        }
        if (state === 'wait' || behind()) return false;
        const t = performance.now(); for (let i = 0; i < (hurry ? BATCH * 3 : BATCH) && left.length && (!i || performance.now() - t < spare); i++) trial(scene, camera, small, left.splice(0, 1));
        if (left.length || !finished) { finished = !left.length; mark(); return false; }
        small.depthTexture.dispose(); small.dispose(); hold(); state = 'done'; return true;
      };
      return Object.defineProperty(step, 'at', { get() { const drawing = state === 'draw' || state === 'done', done = drawing ? total - left.length : ripe; return { state, done, of: total, part: total ? (drawing ? 0.5 + (0.5 * done) / total : (0.5 * done) / total) : 0 }; } });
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
