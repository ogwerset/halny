// Start strony: sklada moduly i prowadzi petle klatki. Zasady gry sa w flow.js.
import * as THREE from 'three';
import './ui/pismo.css';
import './style.css';
import './ui/hud.css';
import './ui/tv.css';
import './ui/telegazeta.css';
import './ui/wind-editor.css';
import { HILLS } from '../core/hills.js';
import * as assets from './assets.js';
import { createAudio } from './audio/index.js';
import { createCameraRig } from './cameras.js';
import { costs } from './koszty.js';
import { createFlow } from './flow.js';
import { createJumper } from './jumper/index.js';
import { createKadr, kadrAsked } from './kadr.js';
import { createPerf, measureSave, measuring } from './perf.js';
import { RANGE, START, STEPS, createGovernor, ratioFor } from './quality.js';
import { createRender } from './render.js';
import { load, save as persist } from './store.js';
import { createUi } from './ui/index.js';

const save = load(), canvas = document.querySelector('#stage');
const view = createRender(canvas), ui = createUi(), audio = createAudio(), rig = createCameraRig(innerWidth / innerHeight, save.zoom), jumper = createJumper(assets, save);
const touch = matchMedia('(pointer: coarse)').matches;
/** Szczebel jakosci z quality.js: rozdzielczosc obrazu, a czasem takze wyglad. */
function setStep(n) { if (view.setStep(n)) flow.setQuality(STEPS[n].look); }
let governor = null, perf = null;
/** Automat zaczyna tam, gdzie skonczyl ostatnio, i zostaje w granicach wyboru gracza. */
function chooseQuality() {
  const [bottom, most] = RANGE[save.quality] ?? RANGE.auto, ratio = (i) => ratioFor(i, innerWidth, innerHeight, devicePixelRatio);
  let top = most; while (top > bottom && STEPS[top - 1].look === STEPS[top].look && ratio(top - 1) >= ratio(top) - 0.01) top--; // wyzej na tym ekranie nic sie juz nie zmienia
  governor = createGovernor({ step: save.step ?? START, bottom, top, apply: (n) => { setStep(n); save.step = n; persist(save); } });
  setStep(governor.step);
}
/** Pomiar gra na wlasnych ustawieniach i niczego nie zapisuje. */
function measure() {
  const kept = structuredClone(save);
  Object.assign(save, measureSave(save)); governor = null; perf.start();
  perf.end = () => { Object.assign(save, kept); chooseQuality(); flow.home(); };
}
const flow = createFlow({ canvas, save, store: () => { if (!perf?.on) persist(save); }, ui, audio, rig, jumper, touch, quality: { changed: chooseQuality, measure } });

/** Tlo menu: spokojny przelot nad wybrana skocznia. */
function flyover(camera, hill, time) {
  const a = time * 0.05, r = 70 + hill.n * 0.55;
  camera.position.set(hill.n * 0.62 + Math.cos(a) * r * 0.5, hill.surface(hill.n * 0.5) + 45 + hill.n * 0.16, Math.sin(a * 0.7 + 1.3) * r);
  camera.fov = 52; camera.lookAt(hill.n * 0.36, hill.surface(hill.n * 0.45) + 6, 0); camera.updateProjectionMatrix();
}


perf = createPerf({ flow, view, camera: rig.camera, jumper, setStep, closed: () => perf.end() });

const head = new THREE.Vector3(), facing = new THREE.Vector3(), { camera } = rig;
let time = 0, last = performance.now(), ready = null;
function tick(now) {
  requestAnimationFrame(tick);
  const delta = now - last, dt = Math.min(0.1, delta / 1000), began = performance.now(); last = now; time += dt;
  flow.update(dt);
  const { mode, frame, hill, world, fx, rate, excitement } = flow;
  jumper.update(dt * rate, frame);
  jumper.setHeadVisible(rig.current.id !== 'visor' || mode === 'menu');
  jumper.head.getWorldPosition(head);
  if (mode === 'menu') flyover(camera, hill, time);
  else if (mode === 'still') { rig.snap(); rig.update(dt, flow.before, hill, world.anchors, head); view.follow(camera, true); rig.update(1 / 60, frame, hill, world.anchors, head); }
  else rig.update(dt, frame, hill, world.anchors, head);
  world.update(dt, { time, frame, camera, excitement, view: mode === 'menu' ? null : rig.current.id });
  fx.update(dt, { frame, sockets: jumper.sockets, camera, time, rate });
  audio.update(dt, frame, { mode, excitement, rate, camera });
  if (mode === 'play' || mode === 'watch' || mode === 'result') {
    ui.tv.update(dt * rate, frame, { heading: camera.getWorldDirection(facing), mode, cut: rig.cut });
    if (mode !== 'result') ui.hud.update(dt * rate, frame, { paused: rate === 0, grip: flow.grip });
  }
  // karta wyniku stoi po lewej, wiec skoczek przesuwa sie w prawo
  const aside = mode === 'result' && innerWidth > 820 ? innerWidth * 0.2 : 0;
  if (aside) camera.setViewOffset(innerWidth, innerHeight, -aside, 0, innerWidth, innerHeight); else if (camera.view?.enabled) camera.clearViewOffset();
  view.follow(camera, rig.cut);
  const js = performance.now() - began;
  if (ui.covers) return;
  view.render(world.scene, camera, dt);
  if (ready !== world) { ready = world; Promise.all([jumper.ready, world.ready]).then(() => { if (flow.world === world) view.warm(world.scene, camera); }); }
  if (perf.on) perf.frame(delta, js);
  // na belce, w menu i na wyniku nikt nie zauwazy zmiany ostrosci, w locie tak
  else governor?.frame(delta, mode !== 'play' && mode !== 'watch' && mode !== 'replay' || frame?.phase === 'gate');
}
function resize() {
  view.resize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
addEventListener('pointerdown', () => audio.unlock());

const asked = kadrAsked(), kadr = asked ? createKadr({ flow }) : null;
resize(); chooseQuality(); if (measuring()) measure(); kadr?.show(Math.min(3, asked) - 1); requestAnimationFrame(tick);

// Uchwyt dla narzedzi z tools/: tryb deweloperski albo ?test=1
if (import.meta.env.DEV || new URLSearchParams(location.search).get('test') === '1') {
  window.__halny = {
    get jump() { return flow.jump; }, get mode() { return flow.mode; }, get frames() { return flow.frames; }, get frame() { return flow.frame; }, get ready() { return Promise.all([jumper.ready, flow.world.ready]); },
    get scene() { return flow.world.scene; }, parts: () => costs({ view, world: flow.world, jumper }), rig, view, jumper, train: flow.trainOn, setQuality: (q) => { governor = null; setStep(RANGE[q][1]); }, get step() { return view.step; }, renderer: view.renderer, act: flow.act, setSeed: flow.setSeed, HILLS,
  };
}
