// Ruch skoczka klatka po klatce: prawdziwa fizyka i prawdziwy skoczek z gry, spokojne swiatlo. Uruchamia to tools/ruch.mjs.
import * as THREE from 'three';
import * as assets from '../src/game/assets.js';
import { hillById } from '../src/core/hills.js';
import { createPilot, chooseGate } from '../src/core/pilot.js';
import { createWind } from '../src/core/wind.js';
import { createJump, prepareLanding, push, release, step, timeToGround } from '../src/core/physics.js';
import { createSki, stepSki } from '../src/core/ski.js';
import { frameOf } from '../src/core/frame.js';
import { createJumper } from '../src/game/jumper/index.js';
import { skyLight } from '../src/game/render.js';

const canvas = document.querySelector('#c'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 200);
renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setScissorTest(true); renderer.autoClear = false;
scene.background = new THREE.Color('#8fa3b8');
const sun = new THREE.DirectionalLight('#fff2e0', 2.4), jumper = createJumper(assets, { suit: '#ff6a3d', trim: '#16324f' }), snow = new THREE.MeshStandardMaterial({ color: '#dfe7ef', roughness: 0.95 });
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.01; Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.1, far: 14 });
scene.add(new THREE.HemisphereLight('#dfeaff', '#b9c0cc', 0.5), sun, sun.target, jumper.root); scene.environment = skyLight(renderer); scene.environmentIntensity = 0.6;

/** Snieg: zeskok albo tor rozbiegu jako pasek szerokosci 16 m. */
function strip(points) {
  const at = [], index = [];
  for (const [x, y] of points) at.push(x, y, -8, x, y, 8);
  for (let i = 0; i < points.length - 1; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  const m = new THREE.Mesh(g, snow); m.receiveShadow = true; snow.side = THREE.DoubleSide; return m;
}
let ground = null;
/** Skok gracza z zadanym wejsciem: landing, kiedy ladowac (s przed ziemia, null = wcale), lean(s), push: false = bez wybicia. */
function jumpOf(hill, { landing = 'telemark', at = 0.72, bad = null, seed = 7 }) {
  const wind = createWind(hill, seed), gate = chooseGate(hill, wind.mean);
  if (!bad) { const p = createPilot(hill, wind, { gate }), s = p.jump; return { s, lean() { if (s.phase === 'flight' && !s.landing && timeToGround(s) < at) prepareLanding(s, landing); return p.lean(); } }; }
  const s = createJump(hill, wind, { gate }), p = createPilot(hill, wind, { gate }); release(s);
  return { s, lean() {
    if (s.phase === 'inrun' && s.u / Math.max(s.v, 1) < 0.26) push(s);
    if (bad === 'przod' && s.phase === 'flight' && s.airTime > 1) return -1;
    if (bad === 'tyl' && s.phase === 'flight' && s.airTime > 1) return 1;
    if (bad === 'przewrotka' && s.phase === 'flight' && timeToGround(s) < 0.5) prepareLanding(s, 'telemark');
    if (bad === 'przewrotka' && s.phase === 'outrun') return 1;
    return s.phase === 'flight' ? Math.max(-1, Math.min(1, -4.5 * s.balance - 2 * s.spin)) : 0;
  } };
}
window.__ruch = {
  ready: jumper.ready,
  /** from: 'belka' | 'prog' | 'ziemia'; times: s wzgledem tej chwili; az, el, r: kamera wzgledem skoczka. Zwraca opis klatek. */
  strip({ hill: id = 'krucza-gran', from = 'ziemia', times, az = 90, el = 4, r = 9, size = 3, w = 420, h = 340, cols = 5, up = 0.7, stunt = null, ...jump }) {
    const hill = hillById(id), dry = jumpOf(hill, jump); let zero = 0;
    if (from !== 'belka') while (!(from === 'prog' ? dry.s.phase === 'flight' : dry.s.phase === 'outrun' || dry.s.phase === 'crash')) { step(dry.s, dry.lean()); zero = dry.s.t; }
    if (ground) scene.remove(...ground);
    ground = [strip(Array.from({ length: 900 }, (_, i) => [i * 0.3, hill.floor(i * 0.3)])), strip(Array.from({ length: 300 }, (_, i) => { const q = hill.inrunAt(hill.maxU * (1 - i / 299)); return [q.x, q.y]; }))]; scene.add(...ground);
    const { s, lean } = jumpOf(hill, jump), ski = createSki(), rows = Math.ceil(times.length / cols), info = [];
    renderer.setSize(cols * w, rows * h, false); canvas.style.width = `${cols * w}px`; renderer.setClearColor('#8fa3b8'); renderer.setScissor(0, 0, cols * w, rows * h); renderer.clear();
    jumper.setHill(hill, !!stunt); jumper.motion.show(stunt); jumper.snap(frameOf(s, ski)); let n = 0, k = 0;
    while (k < times.length && !s.done) {
      step(s, lean()); stepSki(ski, s); s.events.length = 0;
      if (++n % 4) continue;
      const f = frameOf(s, ski); jumper.update(1 / 60, f);
      if (s.t < zero + times[k]) continue;
      const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180, t = new THREE.Vector3(jumper.root.position.x + 0.2, jumper.root.position.y + up, 0);
      camera.position.set(t.x + r * Math.cos(e) * Math.cos(a), t.y + r * Math.sin(e), t.z + r * Math.cos(e) * Math.sin(a)); camera.lookAt(t); camera.aspect = w / h; camera.fov = (360 / Math.PI) * Math.atan(size / 2 / r); camera.updateProjectionMatrix();
      sun.target.position.copy(t); sun.position.set(t.x + 2.6, t.y + 5, t.z + (a > Math.PI ? -4 : 4));
      renderer.setViewport((k % cols) * w, (rows - 1 - Math.floor(k / cols)) * h, w, h); renderer.setScissor((k % cols) * w, (rows - 1 - Math.floor(k / cols)) * h, w, h);
      renderer.clear(); renderer.render(scene, camera);
      const j = jumper.body?.legs ?? []; info.push([times[k], f.phase, f.landing ?? '', j.map((l) => l.angles.knee.toFixed(0)).join('/')].join(' ')); k++;
    }
    return info;
  },
};
