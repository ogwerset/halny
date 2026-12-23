import * as THREE from 'three';
import './style.css';
import { hillById, CUP_HILLS, HILLS } from '../core/hills.js';
import { DT, createJump, release, push, prepareLanding, step, timeToGround } from '../core/physics.js';
import { createWind, createCustomWind } from '../core/wind.js';
import { chooseGate } from '../core/pilot.js';
import { createRng } from '../core/rng.js';
import { judgeJump } from '../core/scoring.js';
import { createCompetition, advance, submitPlayer, ranking, startTime, CUP_POINTS, FINALISTS, RIVALS } from '../core/competition.js';
import { buildWorld } from './world.js';
import { createJumper } from './jumper.js';
import { createCameraRig, CAMERAS } from './cameras.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createUi, num } from './ui.js';
import { load, save as persist } from './store.js';

const save = load();
const store = () => persist(save);
const canvas = document.querySelector('#stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const ui = createUi(), audio = createAudio(), rig = createCameraRig(innerWidth / innerHeight), jumper = createJumper(save);
rig.select(save.camera);
const touch = matchMedia('(pointer: coarse)').matches;

let hill = hillById(save.hill), world = null, jump = null, prev = null;
let mode = 'menu', paused = false, comp = null, trainGate = {}, seed = (Date.now() / 1000) | 0;
let acc = 0, time = 0, excitement = 0, frames = [], replay = null, resultTimer = 0, lastResult = null, frame = null;

function setHill(next) {
  if (world && hill === next) return;
  world?.dispose();
  hill = next;
  world = buildWorld(hill);
  world.scene.add(jumper.root);
  rig.snap();
}
const makeWind = () => (save.wind.on ? createCustomWind(hill, save.wind, seed) : createWind(hill, seed));
const snapState = (s) => ({ x: s.x, y: s.y, vx: s.phase === 'gate' ? 0 : s.phase === 'outrun' || s.phase === 'crash' ? s.v * Math.cos(s.pitch) : s.vx, vy: s.phase === 'gate' ? 0 : s.phase === 'outrun' || s.phase === 'crash' ? s.v * Math.sin(s.pitch) : s.vy, pitch: s.pitch, phase: s.phase, pushed: s.pushT !== null, air: s.airTime, landing: s.landing, landedT: s.landedT, lean: s.lean, wind: s.windNow, distance: s.distance });

function begin(wind, gate, at, title, sub) {
  jump = createJump(hill, wind, { gate, assist: save.assist, startTime: at });
  jump.windNow = wind.at(at);
  prev = snapState(jump); frame = prev; frames = []; acc = 0; replay = null; resultTimer = 0; excitement = 0; paused = false;
  world.setGate(gate);
  jumper.snap('sit'); jumper.setColors(save.suit, save.trim);
  ui.clear(); ui.hudInit(title, sub, save.hints, touch); ui.onTouch(act);
  mode = 'play'; rig.select(save.camera);
}
function train() {
  comp = null;
  const wind = makeWind(), key = `${hill.id}:${Math.round(wind.mean * 4)}`;
  trainGate[hill.id] = trainGate[hill.id]?.key === key ? trainGate[hill.id] : { key, gate: chooseGate(hill, wind.mean) };
  begin(wind, trainGate[hill.id].gate, 0, `${hill.name}, trening`, `Belka ${trainGate[hill.id].gate}`);
}
function startComp(cup = false) {
  seed = (Math.random() * 1e9) | 0;
  comp = createCompetition(hill, { name: save.name }, seed);
  if (!cup && save.wind.on) { comp.wind = createCustomWind(hill, save.wind, seed); comp.gate = chooseGate(hill, comp.wind.mean); }
  comp.cup = cup;
  nextTurn();
}
function nextTurn() {
  advance(comp);
  if (comp.finished) return standings();
  const lead = ranking(comp).filter((e) => e.jumps.length === comp.round)[0];
  begin(comp.wind, comp.gate, startTime(comp), `${hill.name}, seria ${comp.round}`, `Belka ${comp.gate}. ${lead ? `Prowadzi ${lead.name}: ${num(lead.total)}` : 'Otwierasz serię'}`);
}
function startCup() {
  save.cup ??= { round: 0, points: {} };
  setHill(CUP_HILLS[save.cup.round]);
  startComp(true);
}
function standings() {
  mode = 'table'; ui.hudHide();
  const rows = ranking(comp), place = rows.findIndex((e) => e.player) + 1;
  const view = rows.map((e) => ({ ...e, detail: e.jumps.map((j) => num(j.distance)).join(' / '), points: num(e.total) }));
  if (!comp.finished) return ui.standings(`${hill.name}, po 1. serii`, `Jesteś na ${place}. miejscu. Do drugiej serii wchodzi ${FINALISTS}.`, view, 'Druga seria', { next: nextTurn, menu }, FINALISTS);
  const cup = comp.cup && save.cup;
  if (cup && !comp.scored) {
    comp.scored = true;
    rows.forEach((e, i) => { cup.points[e.id] = (cup.points[e.id] ?? 0) + CUP_POINTS[i]; });
    cup.round++; store();
  }
  if (place === 1) audio.chime();
  ui.standings(place === 1 ? 'Wygrywasz!' : `${place}. miejsce`, `${hill.name}, wyniki końcowe`, view, cup ? 'Klasyfikacja pucharu' : 'Jeszcze raz', { next: cup ? cupTable : () => startComp(), menu });
}
function cupTable() {
  const cup = save.cup, all = [...RIVALS, { id: 'player', name: save.name, club: 'Halny', player: true }];
  const rows = all.map((e) => ({ ...e, detail: '', points: cup.points[e.id] ?? 0 })).sort((a, b) => b.points - a.points);
  const place = rows.findIndex((e) => e.player) + 1, over = cup.round >= CUP_HILLS.length;
  if (over) { save.cup = null; store(); }
  ui.standings(over ? (place === 1 ? 'Puchar jest Twój!' : `Puchar: ${place}. miejsce`) : 'Klasyfikacja pucharu', over ? 'Koniec sezonu' : `Po ${cup.round} z ${CUP_HILLS.length} konkursów. Dalej: ${CUP_HILLS[cup.round].name}`, rows, over ? 'Menu' : 'Następny konkurs', { next: over ? menu : startCup, menu });
}
function menu(focusHill = false) {
  mode = 'menu'; paused = false; comp = null; jump = null; replay = null;
  ui.hudHide(); jumper.snap('sit');
  const p = hill.inrunAt(hill.gateU(Math.round(hill.gates / 2)));
  world.setGate(Math.round(hill.gates / 2));
  frame = { x: p.x, y: p.y, vx: 0, vy: 0, pitch: -p.angle, phase: 'gate', wind: 0.5, lean: 0, air: 0, landedT: 0 };
  ui.menu(save, hill, {
    train, comp: () => startComp(), cup: startCup,
    hill: (id) => { setHill(hillById(id)); save.hill = id; store(); menu(true); },
    wind: () => ui.wind(save, hill, store, () => menu()),
    settings: () => ui.settings(save, () => { store(); jumper.setColors(save.suit, save.trim); }, () => menu()),
  }, focusHill === true);
}
function finish() {
  mode = 'result'; ui.hudHide();
  let r, title, next, on;
  if (comp) {
    r = submitPlayer(comp, jump);
    advance(comp);
    const e = comp.entries.find((x) => x.player), pos = ranking(comp).findIndex((x) => x.player) + 1;
    title = `${e.name}, ${pos}. miejsce`; next = 'Wyniki'; on = standings;
  } else {
    r = judgeJump(jump, createRng(seed + jump.t * 1000), jump.gate);
    title = `${save.name}, belka ${jump.gate}`; next = 'Kolejny skok'; on = train; seed++;
  }
  const record = !r.fall && r.distance > (save.best[hill.id] ?? 0);
  if (record) { save.best[hill.id] = r.distance; store(); }
  lastResult = () => ui.result(r, { title, next, record }, { next: on, replay: startReplay, menu });
  lastResult();
}
function startReplay() {
  mode = 'replay'; replay = { t: Math.max(0, frames.findIndex((f) => f.x > -28)), rate: 1 };
  jumper.snap('crouch'); ui.replayBar(); rig.select(CAMERAS.findIndex((c) => c.id === 'director'));
}
function endReplay() { replay = null; mode = 'result'; frame = frames.at(-1); rig.select(save.camera); lastResult(); }
function pause() {
  if (mode !== 'play' || paused) return;
  paused = true;
  const resume = () => { paused = false; ui.clear(); };
  ui.pause({ resume, restart: train, wind: () => ui.wind(save, hill, store, train), menu }, !comp);
}

function act(what, v) {
  audio.unlock();
  if (what === 'mute') return ui.toast(audio.toggle() ? 'Dźwięk wyłączony' : 'Dźwięk włączony');
  if (what === 'camera') {
    rig.select(v ?? rig.index + 1);
    if (mode === 'play') { save.camera = rig.index; store(); }
    return ui.toast(rig.current.name);
  }
  if (mode === 'replay') {
    if (what === 'main' || what === 'touch') { replay.rate = replay.rate === 1 ? 0.3 : 1; ui.toast(replay.rate === 1 ? 'Normalne tempo' : 'Zwolnione tempo'); }
    if (what === 'pause') endReplay();
    return;
  }
  if (mode !== 'play' || paused) return;
  if (what === 'pause' || (what === 'blur' && jump.phase !== 'gate')) return pause();
  if (what === 'restart' && !comp) return train();
  if (what === 'wind' && !comp && jump.phase === 'gate') { paused = true; return ui.wind(save, hill, store, train); }
  if (what === 'gate' && !comp && jump.phase === 'gate') {
    const g = Math.max(1, Math.min(hill.gates, jump.gate + v));
    trainGate[hill.id].gate = g;
    begin(jump.wind, g, jump.clock, `${hill.name}, trening`, `Belka ${g}`);
    return;
  }
  const main = what === 'main' || what === 'touch';
  if (main && jump.phase === 'gate') { release(jump); audio.go(); }
  else if (main && (jump.phase === 'inrun' || (jump.phase === 'flight' && jump.pushT === null))) {
    // przypadkowe drugie klikniecie zaraz po starcie nie marnuje wybicia
    if (jump.phase === 'inrun' && jump.u / Math.max(jump.v, 1) > 1.2) return;
    push(jump); input.center();
  } else if (jump.phase === 'flight' && (what === 'main' || what === 'parallel')) prepareLanding(jump, what === 'main' ? 'telemark' : 'parallel');
}
const input = createInput(canvas, act);
input.when(() => (mode === 'play' && !paused) || mode === 'replay');

function hint() {
  if (!jump || paused) return '';
  if (jump.phase === 'gate') return touch ? 'Dotknij, żeby ruszyć' : comp ? 'Spacja lub klik: start' : 'Spacja lub klik: start.  ← → belka,  V wiatr';
  if (!save.hints) return '';
  if (jump.phase === 'inrun') { const t = jump.u / Math.max(jump.v, 1); return jump.pushT === null && t < 1.2 ? 'Wybicie w zielonym polu' : ''; }
  if (jump.phase === 'flight' && !jump.landing && timeToGround(jump) < 1 && jump.airTime > 1) return 'Ląduj: spacja telemark, X dwie nogi';
  return '';
}
function poseOf(f) {
  if (f.phase === 'gate') return ['sit', 10];
  if (f.phase === 'inrun') return f.pushed ? ['push', 11] : ['crouch', 6];
  if (f.phase === 'flight') return f.landing ? ['reach', 7] : f.air < 0.12 ? ['push', 14] : ['flight', 6];
  if (f.phase === 'crash') return ['sprawl', 9];
  return f.landedT < 1.5 ? [f.landing, 13] : f.landedT < 2.6 ? ['stand', 5] : ['cheer', 5];
}
function simulate(dt) {
  acc += Math.min(dt, 0.1);
  while (acc >= DT) {
    acc -= DT;
    prev = snapState(jump);
    const before = jump.phase, takeoff = jump.phase === 'inrun';
    step(jump, input.lean(DT));
    if (takeoff && jump.phase === 'flight') audio.push(jump.takeoff);
    if (before === 'flight' && jump.phase !== 'flight') {
      audio.land(!jump.fall); rig.kick(jump.fall ? 0.5 : 0.12 + jump.impact * 0.04);
      excitement = jump.fall ? 0.25 : Math.min(1, Math.max(0.15, (jump.distance / hill.K - 0.8) * 3.2));
    }
  }
  const s = snapState(jump), k = acc / DT, mix = (a, b) => a + (b - a) * k;
  frame = { ...s, x: mix(prev.x, s.x), y: mix(prev.y, s.y), pitch: prev.phase === s.phase ? mix(prev.pitch, s.pitch) : s.pitch };
  if (jump.phase !== 'gate') frames.push({ ...frame, t: jump.t });
  if (jump.phase === 'outrun' || jump.phase === 'crash') { resultTimer += dt; if (resultTimer > 3.2) finish(); }
}
function playReplay(dt) {
  const i = Math.floor(replay.t), a = frames[i], b = frames[i + 1];
  if (!b) return endReplay();
  const k = replay.t % 1, m = (p, q) => p + (q - p) * k;
  frame = { ...a, x: m(a.x, b.x), y: m(a.y, b.y), pitch: a.phase === b.phase ? m(a.pitch, b.pitch) : b.pitch };
  replay.t += (dt * replay.rate) / Math.max(b.t - a.t, 1e-3);
}

const headAt = new THREE.Vector3();
let last = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.1, (now - last) / 1000); last = now; time += dt;
  if (mode === 'play' && !paused) simulate(dt);
  else if (mode === 'result' && jump && !jump.done) { for (acc += dt; acc >= DT; acc -= DT) step(jump); frame = snapState(jump); }
  else if (mode === 'replay') playReplay(dt);
  if (!frame) return;
  const rate = mode === 'replay' ? replay?.rate ?? 1 : 1, [pose, speed] = poseOf(frame), adt = paused ? 0 : dt * rate;
  jumper.root.position.set(frame.x, frame.y + 0.02, 0);
  const slide = frame.phase === 'crash' ? Math.min(frame.landedT * 3, 6) : 0;
  jumper.root.rotation.set(slide * 0.26, slide * 0.55, frame.pitch, 'YXZ');
  jumper.update(adt, pose, speed, frame.phase === 'flight' ? frame.lean : 0);
  jumper.root.updateMatrixWorld();
  jumper.head.getWorldPosition(headAt);
  jumper.head.visible = !(rig.current.id === 'visor' && mode !== 'menu');
  if (mode === 'menu') {
    // spokojny przelot nad wybrana skocznia
    const a = time * 0.05, r = 70 + hill.n * 0.55, c = rig.camera;
    c.position.set(hill.n * 0.62 + Math.cos(a) * r * 0.5, hill.surface(hill.n * 0.5) + 45 + hill.n * 0.16, Math.sin(a * 0.7 + 1.3) * r);
    c.fov = 52; c.lookAt(hill.n * 0.36, hill.surface(hill.n * 0.45) + 6, 0); c.updateProjectionMatrix();
  } else rig.update(dt, { ...frame, rate, paused }, hill, headAt);
  excitement *= Math.exp(-dt * 0.3);
  world.update(dt, time, jumper.root.position, rig.camera, jump?.windNow ?? frame.wind, excitement);
  audio.frame(paused || mode === 'menu' || mode === 'table' ? { vx: 0, vy: 0, phase: 'gate' } : { ...frame, vx: frame.vx * rate, vy: frame.vy * rate }, excitement);
  if (mode === 'play') ui.hudFrame(jump, rig.index, hint());
  renderer.render(world.scene, rig.camera);
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  rig.camera.aspect = innerWidth / innerHeight; rig.camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
addEventListener('pointerdown', () => audio.unlock());

setHill(hill); resize(); menu(); requestAnimationFrame(tick);
// Uchwyt diagnostyczny tylko w trybie deweloperskim
if (import.meta.env.DEV) window.__halny = { get jump() { return jump; }, get mode() { return mode; }, get frames() { return frames; }, rig, renderer, act, HILLS };
