// Tryby gry: menu, skok gracza, ogladanie rywala, wynik, tabele i powtorka. Prowadzi symulacje i rozsyla zdarzenia skoku.
import { BY_SIZE as HILLS, hillById } from '../core/hills.js'; // ta sama kolejnosc co w menu, bo wedlug niej czekaja gotowe sasiednie skocznie
import { DT, TUNING, createJump, gust, load, release, push, prepareLanding, step, timeToGround, trick, grab as clutch } from '../core/physics.js';
import { nextPose } from '../core/arcade.js';
import { createSki, stepSki } from '../core/ski.js';
import { frameOf, mixFrames } from '../core/frame.js';
import { createWind, createCustomWind } from '../core/wind.js';
import { follow, followSide, grab, hold, holdSide, spotRange } from '../core/hands.js';
import { chooseGate, createPilot, trainingGate } from '../core/pilot.js';
import { createRng } from '../core/rng.js';
import { judgeJump } from '../core/scoring.js';
import { createStart, windSteady } from '../core/start.js';
import { createScenes } from './sceny.js';
import { createContest } from './contest.js';
import { createInput } from './input.js';
import { createReplay } from './replay.js';
import { modeOf, ruinOf, recordKey } from './store.js';

const AFTER_SAFE = 1, AFTER_FALL = 3.2; // s od ustania skoku albo upadku na snieg do karty wyniku
const RIVAL_WAIT = 0.7; // s na belce, zanim rywal ruszy
const SHORT_FROM = 1.5; // skrot skoku rywala zaczyna sie tyle s przed ladowaniem
const HOLD = 0.45; // s trzymania spacji, po ktorych przewijamy do kolejki gracza
const TAP = 0.45; // s od belki: krotsze przytrzymanie to stukniecie. Skoczek jedzie w przysiadzie sam, a wybicie to nastepne wcisniecie
const LAND_FROM = 2; // s przed ziemia: wczesniejsze klikniecie nie zaczyna ladowania
const BLOW = 0.9; // s przed ziemia: wyzej spacja w arcade odpala podmuch, nizej laduje
const BIB = 47; // numer na plastronie poza konkursem
const SPARE = 0.7; // s spokoju w menu, zanim gra zacznie szykowac sasiednie skocznie
const DIRECTOR = 'director', RED = { on: 'red', left: null }, GREEN = { on: 'green', left: null };

/** quality: { changed(), measure() }: gracz zmienil jakosc obrazu albo chce ja zmierzyc. prepare(scene): karta wczytuje scene, ktorej jeszcze nie widac (render.js). */
export function createFlow({ canvas, save, store, ui, audio, rig, jumper, touch, quality: picture, prepare }) {
  const scenes = createScenes({ prepare, jumper, keep: touch ? 2 : 4 });
  let hill = hillById(save.hill), world = null, fx = null, jump = null, ski = null, prev = null, frame = null;
  let mode = 'menu', paused = false, contest = null, replay = null, frames = [], lastResult = null, rival = null;
  let seed = (Date.now() / 1000) | 0, fixedSeed = null, acc = 0, excitement = 0, wait = 0, held = 0, grip = false, early = false; // early: wcisniete przed zielonym, grip: gracz trzyma przysiad od belki, wiec wybicie to puszczenie
  let fitting = false; // gracz wybiera barwy stroju: kamera menu stoi przy skoczku
  let warm = false, calm = 0, way = 1, swapped = false; // warm: karta ma juz te scene, calm: s spokoju w menu, way: w ktora strone gracz przeglada, swapped: skocznia wlasnie sie zmienila
  let goal = null; // ile m daje prowadzenie, a w treningu rekord
  let start = null; // start: swiatlo startowe, dopoki skoczek siedzi na belce
  const trainGate = {}, modules = () => [jumper, world, fx, rig, audio, ui.tv];

  function setHill(next) {
    if (world && hill === next) return;
    if (world) world.scene.remove(jumper.root);
    hill = next; const set = scenes.take(hill); ({ world, fx } = set); warm = set.warm;
    world.scene.add(jumper.root); jumper.setHill(hill); world.wear(jumper.root);
    rig.snap(); calm = 0;
  }
  /** Menu: skocznia powstaje w tle, a na ekranie stoi poprzednia. Zapas robi sie sam, najpierw w te strone, w ktora gracz idzie. */
  function browse(dt) {
    const to = scenes.arrived; if (to === hill) scenes.take(hill); else if (to) { setHill(to); backdrop(); swapped = true; } if (to) ui.hillShown(hill);
    scenes.work(); if (scenes.busy || (calm += dt) < SPARE) return;
    const at = HILLS.indexOf(hill), near = [way, -way, 2 * way].map((k) => HILLS[(at + k + 2 * HILLS.length) % HILLS.length]); scenes.spare(near);
  }
  /** Wybrana w menu skocznia ma stac na ekranie teraz, chocby trzeba bylo poczekac. */
  const settled = (then) => () => { const chosen = hillById(save.hill); if (chosen !== hill) { setHill(chosen); backdrop(); } then(); };

  // --- skok ---
  /** Wspolny poczatek skoku gracza i rywala. number: numer startowy, w treningu bez konkursu zostaje stary; yellow: plastron lidera pucharu. */
  function stage(next, gate, { suit, trim, helmet, helmetArt, goggles, skis, country, id }, number = BIB, yellow = false) {
    jump = next; ski = createSki(); prev = frame = frameOf(jump, ski);
    frames = []; acc = 0; replay = rig.tape = null; wait = 0; grip = early = false; excitement = 0; paused = false; rival = null;
    world.setGate(gate); aim(null);
    jumper.setLook({ suit, trim, helmet, helmetArt, goggles, skis, number, yellow, country, id, place: hill.name }); jumper.setHill(hill); jumper.snap(frame);
    ui.clear();
  }
  const aim = (far) => { goal = far ?? null; world.setLine(goal); };
  /** entry: kto skacze, info: co pokaza zegary na belce (seria, lider, potrzebna odleglosc albo rekord) */
  function begin(wind, gate, at, entry, info, { pro, arcade } = modeOf(save)) {
    stage(createJump(hill, wind, { gate, assist: save.assist, startTime: at, pro, arcade, ruin: ruinOf(save) }), gate, save, entry.bib, entry.yellow);
    aim(info.round ? info.goal : info.best);
    ui.tv.jumper(entry, { hill, gate, own: !!wind.custom, wild: !!wind.wild, arcade, ...info });
    ui.hud.init({ hints: save.hints, touch, act, wild: !!wind.wild, training: !contest, pro, arcade, hs: hill.HS });
    start = createStart({ free: !contest });
    mode = 'play'; rig.select(save.camera);
  }
  /** Skoczek rusza z belki: swiatlo wraca na czerwone. */
  function go() { release(jump); load(jump); input.center(); grip = input.holding; early = false; contest?.started(); }
  function train() {
    contest = null;
    const wind = save.wind.on ? createCustomWind(hill, save.wind, seed) : createWind(hill, seed);
    const key = `${hill.id}:${wind.custom ? Math.round((wind.gateMean ?? wind.mean) * 4) : ''}`;
    if (trainGate[hill.id]?.key !== key) trainGate[hill.id] = { key, gate: trainingGate(hill, wind) };
    startTraining(wind, trainGate[hill.id].gate, 0);
  }
  const startTraining = (wind, gate, at) => begin(wind, gate, at, { name: save.name, country: 'POL' }, { best: save.best[recordKey(hill.id, !!wind.custom, modeOf(save))] });

  /** Kroki symulacji mieszczace sie w dt, migawka miedzy dwoma ostatnimi krokami i zdarzenia z tej klatki. */
  function simulate(dt, leanOf, steerOf = () => 0) {
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      if (acc < DT) prev = frameOf(jump, ski);
      step(jump, leanOf(DT), steerOf(DT));
      stepSki(ski, jump, DT);
    }
    frame = mixFrames(prev, frameOf(jump, ski), acc / DT);
    for (const ev of jump.events.splice(0)) {
      // zawod po bliskim skoku, radosc rosnaca od 80% punktu K
      if (ev.type === 'touchdown') excitement = jump.fall ? 0.25 : Math.min(1, Math.max(0.15, (ev.distance / hill.K - 0.8) * 3.2));
      if (ev.type === 'fall') excitement = Math.min(excitement, 0.25);
      // odruch tuz za progiem zmienia ocene wybicia, dlatego takze push w locie
      if (mode === 'play' && (ev.type === 'takeoff' || (ev.type === 'push' && jump.phase === 'flight'))) ui.hud.takeoff(jump);
      if (mode === 'play' && ev.type === 'fall' && ev.cause === 'early') ui.hud.early();
      if (['trick', 'joined', 'tricked', 'fall'].includes(ev.type)) ui.hud.figure(jump, ev.type);
      if (mode === 'play' && ev.type === 'tricked') excitement = Math.min(1, excitement + 0.35);
      if (mode === 'play' && ['takeoff', 'touchdown', 'trick', 'tricked'].includes(ev.type)) input.center(); // ster zaczyna od zera
      for (const m of modules()) m.event(ev);
    }
  }
  /** Rosnie, odkad skok jest rozstrzygniety: ustany za linia upadku albo lezy na sniegu. */
  const settle = (dt) => { if (jump.safe || jump.phase === 'crash') wait += dt; };
  function play(dt) {
    if (jump.phase === 'gate') {
      start.step(dt, windSteady(hill, jump.wind, jump.clock));
      // kto trzyma juz na zoltym, rusza z zielonym
      if (early && !input.holding) early = false;
      if (early && start.go()) go();
    }
    if (jump.trick) input.flick();
    // klawisz ma dwa stany, a palec wskazuje miejsce, wiec tlumaczy je hands.js; mysz to drazek i idzie prosto do fizyki
    const by = (device) => jump.phase === 'flight' && input.device === device;
    simulate(dt, (d) => { const stick = input.lean(d); return by('key') ? hold(jump, stick) : by('touch') ? follow(jump, input.spot, input.touching) : grab(jump, stick); }, (d) => { const steer = input.steer(d); return by('key') ? holdSide(jump, steer) : by('touch') ? followSide(jump, input.aside) : steer; });
    if (jump.phase !== 'gate') frames.push(frame);
    settle(dt);
    if (wait > (jump.fall ? AFTER_FALL : AFTER_SAFE)) finish();
  }
  function finish() {
    mode = 'result'; ui.hud.hide();
    let r, shown = {}, note, next, on;
    if (contest) {
      ({ r, shown, note, next } = contest.submit(jump));
      on = contest.turn;
    } else {
      r = judgeJump(jump, createRng(seed + jump.t * 1000), jump.gate);
      shown = { total: r.total }; next = 'Kolejny skok'; on = train; seed++;
    }
    const wild = !!jump.wind.wild, own = !!jump.wind.custom, key = recordKey(hill.id, own, jump), record = !r.fall && r.distance > (save.best[key] ?? 0);
    if (record) { save.best[key] = r.distance; store(); }
    audio.event({ type: 'verdict', first: !r.fall && (record || (shown.place === 1 && !!shown.top)), mine: true, slow: !!contest });
    const shaky = (jump.wobble * 9 + jump.deviation * 24) / Math.max(jump.airTime, 1), hard = jump.strain > 0.5; // tak samo licza sedziowie
    lastResult = (slow = false) => {
      ui.tv.result(r, { ...shown, record, mine: true }, slow);
      // pierwszy Enter odslania reszte wyniku, drugi idzie dalej
      ui.result(r, { note, next, own, wild, mad: !!jump.wind.mad, shaky, hard, touch, arcade: jump.arcade, pro: jump.pro }, { next: () => ui.tv.skip() || on(), replay: startReplay, menu });
    };
    lastResult(!!contest);
  }

  // --- rywal na ekranie ---
  /** full: caly skok od belki, w przeciwnym razie samo ladowanie. falls: ten skok skonczy sie upadkiem. */
  function watch(pilot, { gate, look, bib, yellow, full, falls, goal: line }) {
    stage(pilot.jump, gate, look, bib, yellow); aim(line);
    rival = { pilot, falls, hold: full ? RIVAL_WAIT : 0, stay: full ? 2.2 : 1.1 };
    if (!full) {
      const s = pilot.jump;
      while (s.phase === 'inrun' || (s.phase === 'flight' && timeToGround(s) > SHORT_FROM)) { step(s, pilot.lean()); stepSki(ski, s, DT); }
      s.events.length = 0;
      for (const m of modules()) m.event({ type: 'release', t: s.t, x: s.x, y: s.y, quiet: true });
      prev = frame = frameOf(s, ski);
      jumper.snap(frame);
    }
    ui.hud.init({ touch, act, watching: true }); mode = 'watch'; rig.select(DIRECTOR);
  }
  function playRival(dt) {
    held = input.holding ? held + dt : 0;
    if (held > HOLD) { held = 0; return contest.skipAll(); }
    if (rival.hold > 0) { rival.hold -= dt; return; }
    simulate(dt, rival.pilot.lean);
    if (rival.falls ? jump.phase === 'crash' && (wait += dt) > 0.9 : jump.landedT > rival.stay) contest.rivalDone(dt);
  }
  const startContest = (cup) => {
    contest = createContest({
      save, store, ui, audio, begin, watch, menu, setHill,
      seed: () => { seed = fixedSeed ?? (Math.random() * 1e9) | 0; return seed; },
      table: () => { mode = 'table'; ui.hud.hide(); ui.tv.hide(); },
    });
    if (cup) contest.startCup(); else contest.start(hill);
  };

  // --- zatrzymany kadr ---
  let shots = null, before = null, deck = null, winding = 0, nudge = 0; // deck: pasek powtorki, winding: przewijanie trzymanym przyciskiem na nim
  /** Skok pilota zatrzymany w chwili when(jump). before: migawka klatke wczesniej, z niej kamera bierze rozmycie ruchu. */
  function freeze(id, { when, camera }, { shot, close }) {
    setHill(hillById(id));
    const wind = createWind(hill, 7), gate = chooseGate(hill, wind.mean), pilot = createPilot(hill, wind, { gate });
    contest = null; stage(pilot.jump, gate, save);
    const last = [];
    while (!when(jump) && !jump.done) { last.push(frameOf(jump, ski)); if (last.length > 4) last.shift(); step(jump, pilot.lean()); stepSki(ski, jump, DT); } // 4 kroki = 1/60 s
    jump.events.length = 0; before = last[0]; prev = frame = frameOf(jump, ski);
    jumper.snap(frame); ui.hud.hide(); ui.tv.hide();
    mode = 'still'; shots = { shot, close }; rig.select(camera);
  }

  // --- menu, pauza, powtorka ---
  /** Pusta skocznia w tle menu: skoczek siedzi na belce. */
  function backdrop() {
    const gate = Math.round(hill.gates / 2), breeze = { mean: 0.5, at: () => 0.5 };
    world.setGate(gate);
    frame = frameOf(createJump(hill, breeze, { gate }));
    jumper.setLook({ suit: save.suit, trim: save.trim, helmet: save.helmet, helmetArt: save.helmetArt, goggles: save.goggles, skis: save.skis, number: BIB, yellow: false, country: undefined, id: undefined, place: hill.name }); jumper.snap(frame);
  }
  /** Tlo wyboru trybu i menu: nikt nie skacze. */
  function rest() { mode = 'menu'; paused = false; contest = null; jump = null; replay = rig.tape = null; rival = null; ui.hud.hide(); ui.tv.hide(); backdrop(); }
  const settings = (back) => ui.settings(save, () => { store(); jumper.setLook({ suit: save.suit, trim: save.trim, helmet: save.helmet, helmetArt: save.helmetArt, goggles: save.goggles, skis: save.skis }); }, back, picture, (on) => { fitting = on; });
  /** Gra otwiera sie tutaj: jeden gracz albo multiplayer. */
  function opening() { rest(); ui.start({ one: menu, settings: settled(() => settings(opening)) }); }
  function menu() {
    rest();
    ui.menu(save, hill, {
      train: settled(train), comp: settled(() => startContest(false)), cup: settled(() => (save.cup ? startContest(true) : pickHills())), fresh: settled(pickHills),
      set: () => store(), mute: () => act('mute'),
      hill: (id) => { const next = hillById(id), step = HILLS.indexOf(next) - HILLS.indexOf(hill); way = Math.abs(step) > HILLS.length / 2 ? -Math.sign(step) : Math.sign(step) || 1; save.hill = id; store(); scenes.want(next); },
      wind: settled(() => ui.wind(save, hill, store, { back: menu, jump: train })),
      ruin: settled(() => ruin(menu)),
      settings: settled(() => settings(menu)), back: opening,
    });
  }
  /** Nowy puchar: najpierw gracz wybiera skocznie. Trwajacy znika dopiero, gdy ruszy nastepny. */
  const pickHills = () => ui.cup(save, { change: () => store(), start: () => { save.cup = null; store(); startContest(true); }, back: menu });
  /** then: dokad wraca Gotowe. */
  const ruin = (then) => ui.ruin(save, { change: () => store(), back: then });
  function pause() {
    paused = true;
    const costs = mode === 'play' && !!contest?.cup && jump.phase !== 'gate';
    ui.pause(save, { resume: () => { paused = false; ui.clear(); }, restart: train, wind: () => ui.wind(save, hill, store, { back: train, jump: train }), ruin: () => ruin(train), menu, rivals: () => store(), again: () => contest.again(false), fresh: () => contest.again(true) }, !contest, costs, !!contest?.cup);
  }
  function startReplay() {
    mode = 'replay'; replay = createReplay(frames, { tv: true }); frame = replay.first;
    jumper.snap(frame); ui.tv.hide(); rig.select(DIRECTOR); rig.tape = { land: replay.land }; winding = 0;
    deck = ui.replayBar(replay, { wind: (way) => { winding = way; }, end: endReplay, act });
  }
  function endReplay() { replay = deck = rig.tape = null; mode = 'result'; frame = frames.at(-1); rig.select(save.camera); lastResult(); }
  function playReplay(dt) {
    const was = frame, { frame: next, cut } = replay.next(dt, winding || input.winding || nudge), back = !!was.fall && !next.fall;
    frame = next; nudge = 0;
    if (cut || back) { jumper.snap(frame); if (cut) rig.snap(); }
    deck.show(frame);
  }

  // --- wejscie gracza ---
  /** again: powtorzenie trzymanego klawisza. */
  function act(what, v, again = false) {
    audio.unlock();
    if (what === 'mute') return ui.toast(audio.toggle() ? 'Dźwięk wyłączony' : 'Dźwięk włączony');
    if (mode === 'still' && what !== 'zoom') return what === 'camera' ? shots.shot((v ?? 0) % 3) : what === 'pause' ? shots.close() : undefined;
    if (what === 'camera') {
      rig.select(v ?? rig.index + 1);
      if (mode === 'play') { save.camera = rig.current.id; store(); }
      return ui.toast(rig.current.name);
    }
    if (what === 'zoom') {
      const z = rig.zoomBy(v); store();
      return ui.toast(z === 1 ? 'Zwykły kadr' : `Zoom ${z.toFixed(1).replace('.', ',')}x`);
    }
    const main = what === 'main' || what === 'touch';
    if (mode === 'replay') {
      if (main) replay.toggle();
      else if (what === 'tempo') replay.faster(v);
      else if (what === 'gate') nudge = v; // stukniecie krotsze niz klatka tez przesuwa
      else if (what === 'restart') replay.rewind();
      else if (what === 'pause') endReplay();
      return;
    }
    if (mode === 'watch' && !paused) {
      if (main) contest.skip();
      if (what === 'pause' || what === 'blur') pause();
      return;
    }
    if (mode !== 'play' || paused) return;
    const { phase } = jump;
    if (what === 'pause' || (what === 'blur' && phase !== 'gate')) return pause();
    if (what === 'restart' && !contest) return train();
    if (main && wait > 0.4) return finish(); // nie trzeba czekac, skok jest rozstrzygniety
    if (what === 'wind' && !contest && phase === 'gate') { paused = true; return ui.wind(save, hill, store, { back: train, jump: train }); }
    if (what === 'let') { // puszczenie to wybicie, kiedykolwiek przyjdzie: duzo za wczesnie to upadek z progu, za pozno pusty ruch za progiem
      if (!grip) return;
      grip = false;
      if (phase !== 'inrun' || jump.t > TAP) push(jump);
      return;
    }
    if (phase === 'flight' && jump.arcade) { // w trakcie figury kazdy kierunek doklada nastepna
      if (again) return;
      if (what === 'gate' && (!jump.pro || jump.trick)) return trick(jump, v < 0 ? 'left' : 'right');
      if (what === 'tempo' && jump.trick) return trick(jump, v > 0 ? 'front' : 'back');
      if (what === 'flip' && !jump.trick) return trick(jump, 'front');
      if (what === 'heli') return trick(jump, v < 0 ? 'heliL' : 'heliR');
      if (what === 'pose') return trick(jump, nextPose(jump));
      if (main && clutch(jump)) return;
    }
    if (what === 'gate' && !contest && phase === 'gate') {
      const gate = trainGate[hill.id].gate = Math.max(1, Math.min(hill.gates, jump.gate - v)); // w lewo wyzej, w prawo nizej
      return startTraining(jump.wind, gate, jump.clock);
    }
    if (main && phase === 'gate') { if (start.go()) go(); else early = true; }
    else if (main && phase === 'inrun') push(jump); // kto tylko stuknal na belce, wybija sie wcisnieciem
    else if (main && phase === 'flight' && jump.pushT === null && jump.airTime < TUNING.pushAfter) push(jump);
    else if (phase !== 'flight') return;
    else if (main && jump.arcade && !jump.landing && timeToGround(jump) > BLOW) gust(jump);
    else if (['main', 'telemark', 'parallel'].includes(what) && timeToGround(jump) < LAND_FROM) prepareLanding(jump, what === 'parallel' ? 'parallel' : 'telemark');
  }
  const input = createInput(canvas, act, () => (mode === 'play' && jump?.phase === 'flight' ? { ...ui.hud.scale(), range: spotRange(jump) } : null));
  input.when(() => ((mode === 'play' || mode === 'watch') && !paused) || mode === 'replay' || mode === 'still');

  setHill(hill); opening();
  jumper.ready.then(() => world.wear(jumper.root)); // model wczytuje sie w tle, a swiatlo dostaje od swiata
  return {
    /** Wiatr nad stokiem w tej chwili skoku, takze w powtorce. W menu wieje tak, jak zwykle na tej skoczni. */
    windAt(x, high) { const w = jump?.wind, t = jump ? jump.clock - jump.t + (frame?.t ?? 0) : 0; return w ? [w.at(t, x, high), w.up?.(t, x, high) ?? 0, w.side?.(t, x, high) ?? 0] : [hill.windBase * 2, 0, 0]; },
    get mode() { return mode; }, get jump() { return jump; }, get frames() { return frames; }, get frame() { return frame; },
    get hill() { return hill; }, get world() { return world; }, get fx() { return fx; }, get excitement() { return excitement; }, get goal() { return goal; },
    /** Jak wazny jest ten skok dla trybun (0-1). */
    get stake() { if (!contest) return 0.35; const last = contest.comp?.round === 2 ? 0.3 : 0; return mode === 'watch' ? 0.35 + last + (rival?.stay > 2 ? 0.2 : 0) : 0.6 + last; },
    /** Tylko w trybie still: klatka tuz przed zatrzymaniem. */
    get before() { return before; },
    freeze, menu,
    get training() { return !contest; },
    get fitting() { return fitting; },
    /** Czy wybicie to puszczenie (przysiad trzymany od belki), czy wcisniecie. */
    get grip() { return grip; },
    /** Skok palcem: czy lezy na ekranie. Przy klawiaturze i myszy null. */
    get touching() { return input.device === 'touch' ? input.touching : null; },
    /** Swiatlo startowe: { on, left: sekundy zielonego albo null, windy: czekamy na wiatr }. Poza belka pali sie czerwone. */
    get light() {
      if (jump?.phase !== 'gate') return RED;
      if (mode === 'watch') return GREEN;
      return mode === 'play' && start ? { on: start.light, left: start.left, windy: start.windy, missed: start.missed } : RED;
    },
    /** Tempo obrazu: 0 w pauzie, 0,1-2 w powtorce, ujemne przy cofaniu. */
    get rate() { return paused || mode === 'still' ? 0 : replay?.rate ?? 1; },
    act,
    /** Trening na danej skoczni, z pominieciem menu: dla pomiaru i narzedzi. */
    trainOn(id) { setHill(hillById(id)); train(); },
    /** Menu ze skocznia z zapisu, po pomiarze. */
    home() { setHill(hillById(save.hill)); menu(); },
    setQuality(q) { scenes.setQuality(q); warm = false; },
    /** Karta ma juz te scene, wiec rozgrzewka jest niepotrzebna. */
    get warm() { return warm; },
    /** Trwa szykowanie skoczni w tle: klatki moga sie spoznic i nie mowia nic o jakosci. */
    get busy() { return mode === 'menu' && scenes.busy; },
    /** Raz po zmianie skoczni w menu: obraz ma wejsc miekko. */
    get swapped() { const was = swapped; swapped = false; return was; },
    /** To samo ziarno wiatru i konkursu przy kazdym uruchomieniu; null przywraca losowanie. */
    setSeed(n) { fixedSeed = n; if (n !== null) seed = n; },
    update(dt) {
      if (mode === 'play' && !paused) play(dt);
      else if (mode === 'watch' && !paused) playRival(dt);
      else if (mode === 'result' && !jump.done) { simulate(dt, () => 0); if (frames.at(-1).t < frame.t) frames.push(frame); } // odpiete narty jeszcze spadaja
      else if (mode === 'replay') playReplay(dt);
      else if (mode === 'menu') browse(dt);
      else if (mode === 'table' && contest?.ahead) { scenes.work(); scenes.spare([contest.ahead]); }
      excitement *= Math.exp(-dt * 0.3);
    },
  };
}
