// Start strony: sklada moduly i prowadzi petle klatki. Zasady gry sa w flow.js.
import { uniformsOf } from './world/night/lit.js';
import * as THREE from 'three';
import './ui/pismo.css';
import './style.css';
import './ui/hud.css';
import './ui/pasek.css';
import './ui/start.css';
import './ui/tv.css';
import './ui/plansze.css';
import './ui/plakat.css';
import './ui/wind-editor.css';
import '../online/pokoj.css';
import './ui/ser.css';
import './ui/pig.css';
import './ui/dzo.css';
import { HILLS, hillById } from '../core/hills.js';
import * as assets from './assets.js';
import { createAudio } from './audio/index.js';
import { createEar } from './audio/ucho.js';
import { createCameraRig } from './cameras.js';
import { costs } from './koszty.js';
import { createFilm } from './film.js';
import { createFlow } from './flow.js';
import { createJumper } from './jumper/index.js';
import { createKadr, kadrAsked } from './kadr.js';
import { createFitting } from './przymiarka.js';
import { createPerf, measureSave, measuring } from './perf.js';
import { calmTouch } from './ui/palce.js';
import { RANGE, START, START_PHONE, STEPS, createGovernor, createPace, createProbe, createRest, rangeOf, ratioFor } from './quality.js';
import { createRender } from './render.js';
import { createScenes } from './sceny.js';
import { load, save as persist } from './store.js';
import { createUi } from './ui/index.js';
import { createLoading } from './wczytywanie.js';
import { groundHeight } from './world/ground.js';

const loading = createLoading(), save = load(), canvas = document.querySelector('#stage');
if (new URLSearchParams(location.search).get('test') !== '1') save.camera = 'side'; // kazde otwarcie gry zaczyna z boku, a inna kamera zostaje do jej zamkniecia; narzedzia wybieraja swoja w zapisie
calmTouch(); const inApp = !!window.__APLIKACJA, touch = matchMedia('(pointer: coarse)').matches, phone = touch && Math.min(screen.width, screen.height) < 600; // tablet ma ekran jak laptop
const view = createRender(canvas, phone), ui = createUi(), audio = createAudio(), ear = createEar(), rig = createCameraRig(innerWidth / innerHeight, save.zoom), jumper = createJumper(assets, save);
/** Szczebel jakosci z quality.js: rozdzielczosc obrazu, a czasem takze wyglad. */
function setStep(n, squeeze) { if (view.setStep(n, squeeze)) { flow.setQuality(STEPS[n].look); ready = null; } }
/** Pelne tekstury lasu i kibicow: telefon na Niskiej i Sredniej zostaje przy dwa razy mniejszych, bo na jego ekranie roznicy nie widac, a pobiera o 4,6 MB mniej. */
const fine = () => !phone || ['high', 'ultra'].includes(STEPS[view.step].look);
const pace = createPace(), rest = createRest(), probe = createProbe(); let governor = null, perf = null, ready = null;
/** Automat zaczyna tam, gdzie skonczyl ostatnio, i zostaje w granicach wyboru gracza. */
function chooseQuality() {
  const [bottom, most] = rangeOf(save.quality, inApp), ratio = (i) => ratioFor(i, innerWidth, innerHeight, devicePixelRatio, 1, phone);
  let top = most; while (top > bottom && STEPS[top - 1].look === STEPS[top].look && ratio(top - 1) >= ratio(top) - 0.01) top--; // wyzej na tym ekranie nic sie juz nie zmienia
  governor = createGovernor({ probe: true, step: phone ? Math.max(save.step ?? 0, START_PHONE) : save.step ?? (inApp ? RANGE.ultra[0] : START), bottom, top, apply: (n, squeeze) => { setStep(n, squeeze); if (save.step !== n) { save.step = n; persist(save); } } });
  setStep(governor.step);
}
/** Pomiar gra na wlasnych ustawieniach i niczego nie zapisuje. */
function measure() {
  const kept = structuredClone(save);
  Object.assign(save, measureSave(save)); governor = null; perf.start();
  perf.end = () => { Object.assign(save, kept); chooseQuality(); flow.home(); };
}
// pierwsza skocznia powstaje po kawalku, zeby pasek wczytywania mial kiedy isc
const scenes = createScenes({ prepare: (scene) => view.prepare(scene, rig.camera), jumper, keep: touch ? 2 : 4 }); await scenes.open(hillById(save.hill), loading.built);
const film = createFilm({ source: canvas, sound: () => audio.stream() });
const flow = createFlow({ canvas, film, scenes, loading, save, store: () => { if (!perf?.on) persist(save); }, ui, audio, rig, jumper, touch, quality: { changed: chooseQuality, measure } });

/** Tlo menu: cala skocznia jak na pocztowce, od domku na gorze do wybiegu, z powolnym obejsciem. */
function flyover(camera, hill, time) {
  const top = hill.inrunAt(hill.maxU), end = hill.giant ? hill.n * 0.42 : hill.flatX + 45, low = hill.surface(end), long = Math.hypot(end - top.x, top.y - low);
  // zwykle skocznie widac znad zabudowan za wybiegiem: na pierwszym planie okolica, w glebi cala skocznia. Na gigantach dolina jest za daleko
  const near = !hill.giant, yaw = near ? 0.3 + Math.sin(time * 0.045) * 0.16 : 0.5 + Math.sin(time * 0.045) * 0.22, x = top.x + (end - top.x) * 0.5, y = low + (top.y - low) * (near ? 0.24 : 0.47), close = long * 0.92 * Math.max(1, 0.62 / camera.aspect), away = near ? Math.max(close, hill.endX + 125 + long * 0.28 - x) : close, under = camera.aspect < 1 ? long * 0.2 : 0; // na telefonie dol ekranu zajmuje menu
  const px = x + Math.cos(yaw) * away, pz = Math.sin(yaw) * away;
  camera.position.set(px, Math.max(near ? hill.flatY + 40 + long * 0.1 : y + long * 0.2, groundHeight(hill, px, pz) + 24), pz);
  camera.fov = 44; camera.lookAt(x, y - under, 0); camera.updateProjectionMatrix();
}

/** Przymiarka w ustawieniach: skoczek z bliska, obok listy. Ruch kamery i lapanie skoczka sa w przymiarka.js. */
const fitting = createFitting({ active: () => near });

perf = createPerf({ flow, view, camera: rig.camera, jumper, setStep, closed: () => perf.end() });

/** Zmiana calego obrazu (inna skocznia, wejscie do przymiarki) wchodzi miekko. */
const soften = () => canvas.animate?.([{ opacity: 0.15 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
const head = new THREE.Vector3(), facing = new THREE.Vector3(), { camera } = rig;
let time = 0, came = 0, seen = null, near = false; // came: kiedy skocznia weszla na ekran menu. Obejscie zaczyna sie wtedy od nowa, wiec zgadza sie ze zdjeciem z ui/podglad.js
/** Pierwszy pelny obraz jest gotowy: ekran wczytywania schodzi. Brak drzew czy desek nie zatrzymuje gry, brak skoczka tak. */
let files = false, heat = null; // heat: krok szykowania karty, prawda gdy gotowa
 Promise.allSettled([jumper.ready, flow.world.ready]).then(() => { files = true; });
let first = true; const loaded = () => { if (!first) return; first = false; jumper.ready.then(loading.hide, loading.failed); };
function tick(now) {
  requestAnimationFrame(tick);
  if (!files) return; if (heat !== true) { heat ??= view.prepare(flow.world.scene, camera); const over = heat(24); loading.warmed(heat.at); if (over) { heat = true; flow.heated(); } return; } // pod ekranem wczytywania nie ma czego rysowac. Karta dostaje wszystko po trochu, bo naraz zatrzymalaby strone na kilka sekund
  // w menu, na belce i na wyniku nikt nie zauwazy zmiany ostrosci, w locie tak
  const calm = flow.mode !== 'play' && flow.mode !== 'watch' && flow.mode !== 'replay' || flow.frame?.phase === 'gate';
  if (governor?.asks && calm && !flow.racing && !perf.on && !film.on) { const ms = probe.frame(now); if (ms === null) return; governor.told(ms); } // 0,4 s stojacego obrazu raz na dlugo
  const step = pace.frame(now, calm); if (!step) return;
  // przymiarka skoczka i pomiar chodza zawsze w pelnym tempie
  const beat = rest.frame(step, !perf.on && !film.on && !near && !flow.awaiting && !flow.awaited && (flow.mode === 'menu' || flow.mode === 'table' || flow.rate === 0), now); if (!beat) return;
  const delta = beat.ms, dt = Math.min(0.1, beat.dt / 1000), began = performance.now(); time += dt;
  flow.update(dt, step.at); if (flow.awaiting) return; // zaslona wczytywania jest nieprzezroczysta: cala klatka idzie na budowe nowej skoczni, nie na rysowanie starej
  const { mode, frame, hill, world, fx, excitement } = flow, rate = Math.abs(flow.rate); // cofana powtorka wygladza ruch tak samo, tylko od konca
  flow.ghost.update(dt * rate, frame, { gain: 1 / (world.scene.userData.post?.exposure ?? 1), show: flow.haunted, who: save.others, ...flow.crowd(step.at) }); { const born = flow.ghost.fresh; if (born) view.warm(world.scene, camera, born); } // pierwszy obraz ducha sklada jego program, a w locie byloby to zaciecie
  jumper.update(dt * rate, frame);
  jumper.setHeadVisible(rig.current.id !== 'visor' || mode === 'menu');
  jumper.head.getWorldPosition(head);
  if (seen !== world) { seen = world; came = time; }
  const moved = near !== (near = mode === 'menu' && flow.fitting);
  if (moved) { fitting.leave(); soften(); }
  if (near) fitting.place(camera, frame, head, dt, near);
  else if (mode === 'menu' || mode === 'table') flyover(camera, hill, time - came); // plansze konkursu stoja na tle calej skoczni, jak w transmisji
  else if (mode === 'still') { rig.snap(); rig.update(dt, flow.before, hill, world.anchors, head); view.follow(camera, true); rig.update(1 / 60, frame, hill, world.anchors, head); }
  else rig.update(dt, frame, hill, world.anchors, head);
  flow.ghost.tags(camera, innerWidth, innerWidth < 620 ? 3 : 6);
  world.update(dt, { time, frame, camera, light: flow.light, excitement, windAt: flow.windAt, streams: save.streams, rate, view: mode === 'menu' || mode === 'table' ? null : rig.current.id });
  fx.update(dt, { frame, sockets: jumper.sockets, camera, time, rate });
  audio.update(dt, frame, { mode, excitement, rate, view: rig.current.id, hill, crowd: world.crowd, ear: ear.listen(dt, camera, frame, world.anchors.stands, hill), goal: flow.goal, stake: flow.stake, light: flow.light });
  if (mode === 'play' || mode === 'watch' || mode === 'result') {
    ui.tv.update(dt * rate, frame, { heading: camera.getWorldDirection(facing), mode, cut: rig.cut, light: flow.light });
    if (mode !== 'result') ui.hud.update(dt * rate, frame, { paused: rate === 0, grip: flow.grip, mouse: flow.mouse, sure: flow.sure, light: flow.light, touching: flow.touching, waiting: flow.waiting, call: flow.call, shot: rig.index, name: rig.current.name, zoom: rig.zoom, gate: flow.gate, gates: flow.hill.gates, ghost: flow.haunted ? flow.online.ghostName : '' });
  }
  // karta wyniku stoi po lewej, wiec skoczek przesuwa sie w prawo, a na telefonie w pionie do gory
  const shown = mode === 'result', tall = innerHeight > innerWidth, aside = shown && innerWidth > 820 && !tall ? innerWidth * 0.2 : 0, above = shown && tall ? innerHeight * 0.13 : 0;
  if (aside || above) camera.setViewOffset(innerWidth, innerHeight, -aside, above, innerWidth, innerHeight); else if (camera.view?.enabled) camera.clearViewOffset();
  view.follow(camera, rig.cut || moved);
  // pelne tekstury dochodza po starcie, a wchodza tylko wtedy, gdy nikt nie zobaczy zmiany: w menu, na planszy i przy cieciu na belke
  const board = mode === 'menu' || mode === 'table'; if (!first && fine()) assets.finish(board || (rig.cut && frame?.phase === 'gate'), !board);
  const js = performance.now() - began;
  if (ui.covers) return;
  if (perf.blank) return perf.frame(delta, js);
  view.render(world.scene, camera, dt); film.draw(frame, flow.over);
  if (flow.swapped) soften();
  if (ready !== world) { ready = world; if (flow.warm) jumper.ready.then(() => { if (flow.world === world) view.warm(jumper.root.parent, camera, jumper.root); }).then(loaded, loaded); else Promise.all([jumper.ready, world.ready]).then(() => { if (flow.world === world) view.warm(world.scene, camera); }).then(loaded, loaded); }
  if (perf.on) perf.frame(delta, js);
  else if (!flow.busy && !beat.rested) governor?.frame(delta, calm);
}
function resize() {
  view.resize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
for (const kind of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'focus']) addEventListener(kind, () => rest.touch(performance.now()), { passive: true, capture: true });
for (const touch of ['pointerdown', 'keydown']) addEventListener(touch, () => audio.unlock()); // przegladarka wlacza dzwiek dopiero po ruchu gracza, takze klawiszem

const asked = kadrAsked(), kadr = asked ? createKadr({ flow }) : null;
resize(); chooseQuality(); if (measuring()) measure(); kadr?.show(Math.min(3, asked) - 1); requestAnimationFrame(tick);

// Czy ta przegladarka liczy skok tak samo jak serwer: ?test=1&liczby=1
if (import.meta.env.MODE !== 'plik' && new URLSearchParams(location.search).get('test') === '1' && new URLSearchParams(location.search).get('liczby') === '1') import('./proba/okno.js').then((m) => m.show());
// Uchwyt dla narzedzi z tools/: tryb deweloperski albo ?test=1
if (import.meta.env.DEV || new URLSearchParams(location.search).get('test') === '1') {
  window.__halny = {
    arrive() { came = time; },
    flow, save,
    get jump() { return flow.jump; }, get mode() { return flow.mode; }, get frames() { return flow.frames; }, get frame() { return flow.frame; }, get ready() { return Promise.all([jumper.ready, flow.world.ready]).then(() => fine() && assets.finest()).then(() => { heat = true; loading.hide(); }); },
    get scene() { return flow.world.scene; }, get world() { return flow.world; }, audio, parts: () => costs({ view, world: flow.world, jumper }), rig, view, jumper, train: flow.trainOn, fair: flow.fairOn, get tape() { return flow.tape; }, setQuality: (q) => { governor = null; setStep(RANGE[q][1]); }, get step() { return view.step; }, renderer: view.renderer, act: flow.act, uniformsOf, setSeed: flow.setSeed, HILLS,
  };
}
