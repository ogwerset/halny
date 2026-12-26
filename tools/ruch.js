// Ruch skoczka klatka po klatce: prawdziwa fizyka i prawdziwy skoczek z gry, spokojne swiatlo. Uruchamia to tools/ruch.mjs.
import * as THREE from 'three';
import * as assets from '../src/game/assets.js';
import { hillById } from '../src/core/hills.js';
import { createPilot, chooseGate } from '../src/core/pilot.js';
import { createCustomWind, createWind, wildWind } from '../src/core/wind.js';
import { createJump, prepareLanding, push, release, step, timeToGround } from '../src/core/physics.js';
import { createSki, stepSki } from '../src/core/ski.js';
import { frameOf, mixFrames } from '../src/core/frame.js';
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
/** Skok gracza z zadanym wejsciem: landing, kiedy ladowac (s przed ziemia, null = wcale), lean(s), push: false = bez wybicia, blow: gotowy wlasny wiatr, belka: o ile stopni wyzej. */
function jumpOf(hill, { landing = 'telemark', at = 0.72, bad = null, seed = 7, blow = null, belka = 0 }) {
  const wind = blow ? createCustomWind(hill, { on: true, ...wildWind(blow) }, seed) : createWind(hill, seed), gate = chooseGate(hill, wind.gateMean ?? wind.mean) + belka;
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
  strip({ hill: id = 'krucza-gran', from = 'ziemia', times, az = 90, el = 4, r = 9, size = 3, w = 420, h = 340, cols = 5, up = 0.7, ...jump }) {
    const hill = hillById(id), dry = jumpOf(hill, jump); let zero = 0;
    if (from !== 'belka') while (!(from === 'prog' ? dry.s.phase === 'flight' : dry.s.phase === 'outrun' || dry.s.phase === 'crash')) { step(dry.s, dry.lean()); zero = dry.s.t; }
    if (ground) scene.remove(...ground);
    ground = [strip(Array.from({ length: 900 }, (_, i) => [i * 0.3, hill.floor(i * 0.3)])), strip(Array.from({ length: 300 }, (_, i) => { const q = hill.inrunAt(hill.maxU * (1 - i / 299)); return [q.x, q.y]; }))]; scene.add(...ground);
    const { s, lean } = jumpOf(hill, jump), ski = createSki(), rows = Math.ceil(times.length / cols), info = [];
    renderer.setSize(cols * w, rows * h, false); canvas.style.width = `${cols * w}px`; renderer.setClearColor('#8fa3b8'); renderer.setScissor(0, 0, cols * w, rows * h); renderer.clear();
    jumper.setHill(hill); jumper.snap(frameOf(s, ski)); let n = 0, k = 0;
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
  /** Zblizenia: w kazdej chwili z times wszystkie widoki { on: kosc, az, el, size, up, ahead }. Wiersz to chwila, kolumna to widok. */
  near({ hill: id = 'krucza-gran', from = 'ziemia', times, views, w = 480, h = 480, r = 6, mood = null, ...jump }) {
    jumper.setMood(mood);
    const hill = hillById(id), dry = jumpOf(hill, jump); let zero = 0;
    if (from !== 'belka') while (!(from === 'prog' ? dry.s.phase === 'flight' : from === 'upadek' ? dry.s.fall : from === 'linia' ? dry.s.safe : dry.s.phase === 'outrun' || dry.s.phase === 'crash')) { step(dry.s, dry.lean()); zero = dry.s.t; }
    if (ground) scene.remove(...ground);
    ground = [strip(Array.from({ length: 900 }, (_, i) => [i * 0.3, hill.floor(i * 0.3)])), strip(Array.from({ length: 300 }, (_, i) => { const q = hill.inrunAt(hill.maxU * (1 - i / 299)); return [q.x, q.y]; }))]; scene.add(...ground);
    const { s, lean } = jumpOf(hill, jump), ski = createSki(), W = views.length * w, H = times.length * h; let n = 0, k = 0;
    renderer.setSize(W, H, false); canvas.style.width = `${W}px`; renderer.setScissor(0, 0, W, H); renderer.clear();
    jumper.setHill(hill); jumper.snap(frameOf(s, ski)); const to = new THREE.Vector3();
    while (k < times.length && !s.done) {
      step(s, lean()); stepSki(ski, s); s.events.length = 0; if (++n % 4) continue;
      jumper.update(1 / 60, frameOf(s, ski)); if (s.t < zero + times[k]) continue;
      views.forEach((v, i) => {
        const a = (v.az * Math.PI) / 180, e = ((v.el ?? 4) * Math.PI) / 180; ((jumper.body.bone?.(v.on) ?? jumper.root.getObjectByName(v.on))).getWorldPosition(to); to.y += v.up ?? 0; to.x += v.ahead ?? 0;
        camera.position.set(to.x + r * Math.cos(e) * Math.cos(a), to.y + r * Math.sin(e), to.z + r * Math.cos(e) * Math.sin(a)); camera.lookAt(to); camera.aspect = w / h; camera.fov = (360 / Math.PI) * Math.atan((v.size ?? 1) / 2 / r); camera.updateProjectionMatrix();
        sun.target.position.copy(to); sun.position.set(to.x + 2.6, to.y + 5, to.z + (a > Math.PI ? -4 : 4)); renderer.setViewport(i * w, (times.length - 1 - k) * h, w, h); renderer.setScissor(i * w, (times.length - 1 - k) * h, w, h); renderer.clear(); renderer.render(scene, camera);
      }); k++;
    }
  },
  /** Film: nagranie 60 klatek na sekunde odtworzone w tempie `slow`, dokladnie tak, jak robi to powtorka w grze. start, end: s wzgledem chwili `from`. Zwraca liczbe klatek; obraz oddaje shoot(i). */
  film({ hill: id = 'krucza-gran', from = 'ziemia', start = -0.5, end = 0.8, slow = 0.1, fps = 30, az = 90, el = 4, r = 9, size = 3, w = 960, h = 540, up = 0.5, ahead = 0.2, stay = false, ...jump }) {
    const hill = hillById(id), { s, lean } = jumpOf(hill, jump), ski = createSki(), frames = [frameOf(s, ski)]; let zero = null, n = 0;
    while (!s.done && (zero === null || s.t < zero + end + 0.1)) {
      step(s, lean()); stepSki(ski, s); s.events.length = 0;
      if (zero === null && (from === 'belka' || (from === 'prog' ? s.phase === 'flight' : from === 'upadek' ? s.fall : s.phase === 'outrun' || s.phase === 'crash'))) zero = s.t;
      if (++n % 4 === 0) frames.push(frameOf(s, ski));
    }
    if (ground) scene.remove(...ground);
    ground = [strip(Array.from({ length: 900 }, (_, i) => [i * 0.3, hill.floor(i * 0.3)])), strip(Array.from({ length: 300 }, (_, i) => { const q = hill.inrunAt(hill.maxU * (1 - i / 299)); return [q.x, q.y]; }))]; scene.add(...ground);
    renderer.setSize(w, h, false); canvas.style.width = `${w}px`; renderer.setScissor(0, 0, w, h); renderer.setViewport(0, 0, w, h);
    const dt = slow / fps, at = (t) => { let i = 0; while (i < frames.length - 2 && frames[i + 1].t <= t) i++; const a = frames[i], b = frames[i + 1], k = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))); return mixFrames(a, b, k); };
    jumper.setHill(hill); let t = zero + start, fixed = null; jumper.snap(at(Math.max(frames[0].t, t - 1))); for (let q = Math.max(frames[0].t, t - 1); q < t; q += 1 / 60) jumper.update(1 / 60, at(q));
    this.shoot = () => {
      const f = at(t); jumper.update(dt, f); t += dt;
      const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180, to = new THREE.Vector3(jumper.root.position.x + ahead, jumper.root.position.y + up, 0); if (stay) to.copy(fixed ??= to.clone());
      camera.position.set(to.x + r * Math.cos(e) * Math.cos(a), to.y + r * Math.sin(e), to.z + r * Math.cos(e) * Math.sin(a)); camera.lookAt(to); camera.aspect = w / h; camera.fov = (360 / Math.PI) * Math.atan(size / 2 / r); camera.updateProjectionMatrix();
      sun.target.position.copy(to); sun.position.set(to.x + 2.6, to.y + 5, to.z + (a > Math.PI ? -4 : 4));
      renderer.clear(); renderer.render(scene, camera);
      return canvas.toDataURL('image/jpeg', 0.9);
    };
    return Math.round((end - start) / dt);
  },
};
