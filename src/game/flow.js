// Tryby gry: menu, skok, wynik, konkurs, puchar i powtorka. Prowadzi symulacje i rozsyla zdarzenia skoku.
import { hillById, CUP_HILLS } from '../core/hills.js';
import { DT, createJump, release, push, prepareLanding, step } from '../core/physics.js';
import { createSki, stepSki } from '../core/ski.js';
import { frameOf, mixFrames } from '../core/frame.js';
import { createWind, createCustomWind } from '../core/wind.js';
import { chooseGate } from '../core/pilot.js';
import { createRng } from '../core/rng.js';
import { judgeJump } from '../core/scoring.js';
import { createCompetition, advance, cupRanking, finishRound, ranking, scoreCup, startTime, submitPlayer, FINALISTS } from '../core/competition.js';
import * as assets from './assets.js';
import * as ground from './world/ground.js';
import { createWorld } from './world/index.js';
import { createFx } from './fx/index.js';
import { THEMES } from './themes.js';
import { CAMERAS } from './cameras.js';
import { createInput } from './input.js';
import { createReplay } from './replay.js';
import { num } from './ui/dom.js';

const RESULT_AFTER = 3.2; // s od kontaktu do karty wyniku
const DIRECTOR = CAMERAS.findIndex((c) => c.id === 'director');

export function createFlow({ canvas, save, store, ui, audio, rig, jumper, touch }) {
  let hill = hillById(save.hill), world = null, fx = null, jump = null, ski = null, prev = null, frame = null;
  let mode = 'menu', paused = false, comp = null, replay = null, frames = [], lastResult = null;
  let seed = (Date.now() / 1000) | 0, fixedSeed = null, acc = 0, excitement = 0, resultTimer = 0;
  const trainGate = {};

  function setHill(next) {
    if (world && hill === next) return;
    if (world) { world.scene.remove(jumper.root, fx.object); fx.dispose(); world.dispose(); }
    hill = next;
    const theme = THEMES[hill.theme];
    world = createWorld(hill, theme, assets);
    fx = createFx({ hill, theme, assets, anchors: world.anchors, ground, rng: createRng(hill.K * 7919 + 1), quality: 'high', scene: world.scene });
    world.scene.add(jumper.root, fx.object);
    rig.snap();
  }

  // --- skok ---
  const makeWind = () => (save.wind.on ? createCustomWind(hill, save.wind, seed) : createWind(hill, seed));
  function begin(wind, gate, at, title, sub) {
    jump = createJump(hill, wind, { gate, assist: save.assist, startTime: at });
    ski = createSki();
    prev = frame = frameOf(jump, ski);
    frames = []; acc = 0; replay = null; resultTimer = 0; excitement = 0; paused = false;
    world.setGate(gate);
    jumper.setLook(save); jumper.snap(frame);
    ui.clear(); ui.hud.init(title, sub, { hints: save.hints, touch, act });
    mode = 'play'; rig.select(save.camera);
  }
  function train() {
    comp = null;
    const wind = makeWind(), key = `${hill.id}:${Math.round(wind.mean * 4)}`;
    if (trainGate[hill.id]?.key !== key) trainGate[hill.id] = { key, gate: chooseGate(hill, wind.mean) };
    startTraining(wind, trainGate[hill.id].gate, 0);
  }
  const startTraining = (wind, gate, at) => begin(wind, gate, at, `${hill.name}, trening`, `Belka ${gate}`);

  /** Kroki symulacji mieszczace sie w dt, migawka miedzy dwoma ostatnimi krokami i zdarzenia z tej klatki. */
  function simulate(dt, leanOf) {
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      if (acc < DT) prev = frameOf(jump, ski);
      step(jump, leanOf(DT));
      stepSki(ski, jump, DT);
    }
    frame = mixFrames(prev, frameOf(jump, ski), acc / DT);
    for (const ev of jump.events.splice(0)) {
      // zawod po bliskim skoku, radosc rosnaca od 80% punktu K
      if (ev.type === 'touchdown') excitement = jump.fall ? 0.25 : Math.min(1, Math.max(0.15, (ev.distance / hill.K - 0.8) * 3.2));
      for (const m of [jumper, world, fx, rig, audio, ui.tv]) m.event(ev);
    }
  }
  function play(dt) {
    simulate(dt, input.lean);
    if (jump.phase !== 'gate') frames.push(frame);
    if (jump.phase !== 'outrun' && jump.phase !== 'crash') return;
    resultTimer += dt;
    if (resultTimer > RESULT_AFTER) finish();
  }
  function finish() {
    mode = 'result'; ui.hud.hide();
    let r, title, next, on;
    if (comp) {
      const { round } = comp;
      r = submitPlayer(comp, jump);
      finishRound(comp, round);
      const rows = ranking(comp), place = rows.findIndex((e) => e.player);
      title = `${rows[place].name}, ${place + 1}. miejsce`; next = 'Wyniki'; on = standings;
    } else {
      r = judgeJump(jump, createRng(seed + jump.t * 1000), jump.gate);
      title = `${save.name}, belka ${jump.gate}`; next = 'Kolejny skok'; on = train; seed++;
    }
    const record = !r.fall && r.distance > (save.best[hill.id] ?? 0);
    if (record) { save.best[hill.id] = r.distance; store(); }
    lastResult = () => ui.result(r, { title, next, record }, { next: on, replay: startReplay, menu });
    lastResult();
  }

  // --- konkurs i puchar ---
  function startComp(cup = false) {
    seed = fixedSeed ?? (Math.random() * 1e9) | 0;
    comp = createCompetition(hill, { name: save.name }, seed);
    if (!cup && save.wind.on) { comp.wind = createCustomWind(hill, save.wind, seed); comp.gate = chooseGate(hill, comp.wind.mean); }
    comp.cup = cup;
    nextTurn();
  }
  function startCup() {
    save.cup ??= { round: 0, points: {} };
    setHill(CUP_HILLS[save.cup.round]);
    startComp(true);
  }
  function nextTurn() {
    advance(comp);
    if (comp.finished) return standings();
    const lead = ranking(comp).filter((e) => e.jumps.length === comp.round)[0];
    begin(comp.wind, comp.gate, startTime(comp), `${hill.name}, seria ${comp.round}`, `Belka ${comp.gate}. ${lead ? `Prowadzi ${lead.name}: ${num(lead.total)}` : 'Otwierasz serię'}`);
  }
  function standings() {
    mode = 'table'; ui.hud.hide();
    const rows = ranking(comp), place = rows.findIndex((e) => e.player) + 1;
    const view = rows.map((e) => ({ ...e, detail: e.jumps.map((j) => num(j.distance)).join(' / '), points: num(e.total) }));
    if (!comp.finished) return ui.standings(`${hill.name}, po 1. serii`, `Jesteś na ${place}. miejscu. Do drugiej serii wchodzi ${FINALISTS}.`, view, place > FINALISTS ? 'Wyniki końcowe' : 'Druga seria', { next: nextTurn, menu }, FINALISTS);
    const cup = comp.cup && save.cup;
    if (cup && !comp.scored) { comp.scored = true; scoreCup(cup, comp); store(); }
    if (place === 1) audio.play('chime');
    ui.standings(place === 1 ? 'Wygrywasz!' : `${place}. miejsce`, `${hill.name}, wyniki końcowe`, view, cup ? 'Klasyfikacja pucharu' : 'Jeszcze raz', { next: cup ? cupTable : () => startComp(), menu });
  }
  function cupTable() {
    const cup = save.cup, rows = cupRanking(cup, save.name).map((e) => ({ ...e, detail: '' }));
    const place = rows.findIndex((e) => e.player) + 1, over = cup.round >= CUP_HILLS.length;
    if (over) { save.cup = null; store(); }
    const title = !over ? 'Klasyfikacja pucharu' : place === 1 ? 'Puchar jest Twój!' : `Puchar: ${place}. miejsce`;
    const sub = over ? 'Koniec sezonu' : `Po ${cup.round} z ${CUP_HILLS.length} konkursów. Dalej: ${CUP_HILLS[cup.round].name}`;
    ui.standings(title, sub, rows, over ? 'Menu' : 'Następny konkurs', { next: over ? menu : startCup, menu });
  }

  // --- menu, pauza, powtorka ---
  function menu(focusHill = false) {
    mode = 'menu'; paused = false; comp = null; jump = null; replay = null;
    ui.hud.hide(); ui.tv.hide();
    const gate = Math.round(hill.gates / 2), breeze = { mean: 0.5, at: () => 0.5 };
    world.setGate(gate);
    frame = frameOf(createJump(hill, breeze, { gate }));
    jumper.snap(frame);
    ui.menu(save, hill, {
      train, comp: () => startComp(), cup: startCup,
      hill: (id) => { setHill(hillById(id)); save.hill = id; store(); menu(true); },
      wind: () => ui.wind(save, hill, store, () => menu()),
      settings: () => ui.settings(save, () => { store(); jumper.setLook(save); }, () => menu()),
    }, focusHill === true);
  }
  function pause() {
    paused = true;
    ui.pause({ resume: () => { paused = false; ui.clear(); }, restart: train, wind: () => ui.wind(save, hill, store, train), menu }, !comp);
  }
  function startReplay() {
    mode = 'replay'; replay = createReplay(frames); frame = replay.first;
    jumper.snap(frame); ui.replayBar(); rig.select(DIRECTOR);
  }
  function endReplay() { replay = null; mode = 'result'; frame = frames.at(-1); rig.select(save.camera); lastResult(); }
  function playReplay(dt) {
    const next = replay.next(dt);
    if (next) frame = next; else endReplay();
  }

  // --- wejscie gracza ---
  function act(what, v) {
    audio.unlock();
    if (what === 'mute') return ui.toast(audio.toggle() ? 'Dźwięk wyłączony' : 'Dźwięk włączony');
    if (what === 'camera') {
      rig.select(v ?? rig.index + 1);
      if (mode === 'play') { save.camera = rig.index; store(); }
      return ui.toast(rig.current.name);
    }
    const main = what === 'main' || what === 'touch';
    if (mode === 'replay') {
      if (main) ui.toast(replay.toggleSlow() ? 'Zwolnione tempo' : 'Normalne tempo');
      if (what === 'pause') endReplay();
      return;
    }
    if (mode !== 'play' || paused) return;
    const { phase } = jump;
    if (what === 'pause' || (what === 'blur' && phase !== 'gate')) return pause();
    if (what === 'restart' && !comp) return train();
    if (what === 'wind' && !comp && phase === 'gate') { paused = true; return ui.wind(save, hill, store, train); }
    if (what === 'gate' && !comp && phase === 'gate') {
      const gate = trainGate[hill.id].gate = Math.max(1, Math.min(hill.gates, jump.gate + v));
      return startTraining(jump.wind, gate, jump.clock);
    }
    if (main && phase === 'gate') release(jump);
    else if (main && (phase === 'inrun' || (phase === 'flight' && jump.pushT === null))) {
      // przypadkowe drugie klikniecie zaraz po starcie nie marnuje wybicia
      if (phase === 'inrun' && jump.u / Math.max(jump.v, 1) > 1.2) return;
      push(jump); input.center();
    } else if (phase === 'flight' && (what === 'main' || what === 'parallel')) prepareLanding(jump, what === 'main' ? 'telemark' : 'parallel');
  }
  const input = createInput(canvas, act);
  input.when(() => (mode === 'play' && !paused) || mode === 'replay');

  setHill(hill); menu();
  return {
    get mode() { return mode; }, get jump() { return jump; }, get frames() { return frames; }, get frame() { return frame; },
    get hill() { return hill; }, get world() { return world; }, get fx() { return fx; }, get excitement() { return excitement; },
    get training() { return !comp; },
    /** Tempo obrazu: 0 w pauzie, 0,3 w zwolnionej powtorce. */
    get rate() { return paused ? 0 : replay?.rate ?? 1; },
    act,
    /** To samo ziarno wiatru i konkursu przy kazdym uruchomieniu; null przywraca losowanie. */
    setSeed(n) { fixedSeed = n; if (n !== null) seed = n; },
    update(dt) {
      if (mode === 'play' && !paused) play(dt);
      else if (mode === 'result' && !jump.done) simulate(dt, () => 0);
      else if (mode === 'replay') playReplay(dt);
      excitement *= Math.exp(-dt * 0.3);
    },
  };
}
