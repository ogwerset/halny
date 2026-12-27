// Tryby gry: menu, skok gracza, ogladanie rywala, wynik, tabele i powtorka. Prowadzi symulacje i rozsyla zdarzenia skoku.
import { BY_SIZE as HILLS, hillById } from '../core/hills.js'; // ta sama kolejnosc co w menu, bo wedlug niej czekaja gotowe sasiednie skocznie
import * as assets from './assets.js';
import { siteOf } from './sites.js';
import { DT, TUNING, createJump, load, release, step, timeToGround, groundIn, LAND } from '../core/physics.js';
import { nextPose } from '../core/arcade.js';
import { createSki, stepSki } from '../core/ski.js';
import { frameOf, mixFrames } from '../core/frame.js';
import { createWind, createCustomWind } from '../core/wind.js';
import { spotRange } from '../core/hands.js';
import { createRide } from '../core/ride.js';
import { createGateRide } from './zjazd.js';
import { forceOf, num } from './ui/dom.js';
import { FAIR, coarse, createTape, doTo, finishTape, judgeTape } from '../core/tape.js';
import { createCoast, settled } from '../core/coast.js';
import { createRunout } from './odjazd.js';
import { chooseGate, createPilot, trainingGate } from '../core/pilot.js';
import { createRng } from '../core/rng.js';
import { judgeJump, noJump } from '../core/scoring.js';
import { createCountdown, createStart, windSteady } from '../core/start.js';
import { TIMES, cleanCode } from '../core/room.js';
import { CATCH } from '../online/naraz.js';
import { LESSONS, createGuide, finishLesson, lessonTerms, lessonVerdict } from '../core/lesson.js';
import { createContest } from './contest.js';
import { createInput } from './input.js';
import { createReplay } from './replay.js';
import { modeOf, ruinOf, recordKey } from './store.js';
import { download, sharer } from './film.js';
import { createGhost } from './duch.js';
import { createRoomShow } from '../online/konkurs.js';
import { barred, createRecords } from '../online/rekordy.js';
import { T } from '../online/teksty.js';
import { MOST, airOf, createJumps, framesOf, hillOf, jumpOf, termsOf } from './skoki.js';
import { czeka, dogrywka, ileDogrywa, postoj } from './maskotka.js';

const AFTER_SAFE = 1, AFTER_FALL = 3.2; // s od ustania skoku albo upadku na snieg do karty wyniku
const SKIP_FROM = 0.4; // s od ladowania albo od poczatku upadku: od tej chwili jedno klikniecie pokazuje noty. Wczesniej to jeszcze ta sama spacja, ktora ladowala
const RIVAL_WAIT = 0.7; // s na belce, zanim rywal ruszy
const SHORT_FROM = 1.5; // skrot skoku rywala zaczyna sie tyle s przed ladowaniem
const HOLD = 0.45; // s trzymania spacji, po ktorych przewijamy do kolejki gracza
const TAP = 0.45; // s od belki: krotsze przytrzymanie to stukniecie. Skoczek jedzie w przysiadzie sam, a wybicie to nastepne wcisniecie
const BLOW = 0.9; // s przed ziemia: wyzej spacja w arcade odpala podmuch, nizej laduje
const BIB = 47; // numer na plastronie poza konkursem
const LAST = 1.8; // s ostatniego kadru z punktami na koncu filmu
const SPARE = 0.7; // s spokoju w menu, zanim gra zacznie szykowac sasiednie skocznie
const CLUTCH = 1; // s po wspolnym starcie: pierwsze wcisniecie to jeszcze przysiad, a nie wybicie, bo belka puszcza sama i reka chce odruchowo nacisnac
const LAG = 17; // ms, o ktore obraz uczciwego skoku idzie za zegarem: tyle potrafi sie spoznic wiadomosc o nacisnieciu
const DIRECTOR = 'director', RED = { on: 'red', left: null }, GREEN = { on: 'green', left: null };

/** quality: { changed(), measure() }: gracz zmienil jakosc obrazu albo chce ja zmierzyc. film: nagrywanie powtorki (film.js), scenes: sceny.js z pierwsza skocznia w srodku, loading: ekran wczytywania. */
export function createFlow({ canvas, save, store, ui, audio, rig, jumper, touch, quality: picture, scenes, loading, film }) {
  let hill = hillById(save.hill), world = null, fx = null, jump = null, ski = null, prev = null, frame = null;
  let mode = 'menu', paused = false, contest = null, replay = null, frames = [], lastResult = null, rival = null;
  let seed = (Date.now() / 1000) | 0, fixedSeed = null, acc = 0, excitement = 0, wait = 0, held = 0, grip = false, gripped = 0, early = false, queued = false; // early: wcisniete przed zielonym, queued: w treningu stukniete, gdy belka jeszcze jechala, wiec skoczek rusza, jak tylko stanie, grip: gracz trzyma przysiad od belki, wiec wybicie to puszczenie
  let fitting = false; // gracz wybiera barwy stroju: kamera menu stoi przy skoczku
  let warm = false, calm = 0, way = 1, swapped = false; // warm: karta ma juz te scene, calm: s spokoju w menu, way: w ktora strone gracz przeglada, swapped: skocznia wlasnie sie zmienila, a zdjecie jej nie zaslanialo
  let coast = null; // coast: gracz kliknal po noty, a na ekranie skok dojezdza do konca ta sama reka, ktora policzyla wynik (core/coast.js)
  let goal = null; // ile m daje prowadzenie, a w treningu rekord
  const ride = createRide(), runout = createRunout(); let tape = null, wants = null, source = null, fair = null; // tape: zapis ruchow tego skoku, source: z czego powstal wiatr, wants: ziarno wiatru na skok w uczciwych warunkach, fair: { from: ms ruszenia z belki, n: kroki }, null: zwykly skok
  const records = createRecords({ save, store }); let chase = null, said = ''; // chase: ten skok treningowy moze wejsc do tabeli wszystkich graczy, said: co o nim powiedzial serwer
  let start = null; // start: swiatlo startowe, dopoki skoczek siedzi na belce
  const jumps = createJumps(); let mine = null, from = null, filming = null; // mine: wlasnie oddany albo ogladany skok, gotowy do listy, from: powtorka otwarta z listy, filming: { hold: s ostatniego kadru }
  const ghost = createGhost({ assets }); let field = null; // field: wszyscy naraz (online/naraz.js), dopoki trwa wspolna seria
  let lesson = null, sure = false; // lesson: { number, terms, back: co po samouczku, last: napis na ostatnim przycisku, guide }, sure: gra widziala juz, czym gracz skacze
  const slide = createGateRide(); let gateNow = 1, who = null; // slide: belka jedzie na nowe miejsce, gateNow: gdzie naprawde stoi
  const trainGate = {}, modules = () => [jumper, world, fx, rig, audio, ui.tv];

  function setHill(next) {
    if (world && hill === next) return;
    if (world) world.scene.remove(jumper.root, ghost.root);
    hill = next; const set = scenes.take(hill); ({ world, fx } = set); warm = set.warm;
    world.scene.add(jumper.root, ghost.root); jumper.setHill(hill); world.wear(jumper.root);
    rig.snap(); calm = 0;
  }
  /** Menu: skocznia powstaje w tle, a na ekranie stoi poprzednia. Zapas robi sie sam, najpierw w te strone, w ktora gracz idzie. */
  function browse(dt) {
    const to = scenes.arrived; if (to === hill) scenes.take(hill); else if (to) { setHill(to); backdrop(); swapped = !ui.covers; } if (to) ui.hillShown(hill);
    scenes.work(scenes.awaited ? (ui.covers ? 24 : 10) : 0); if (scenes.busy || (calm += dt) < SPARE) return;
    const at = HILLS.indexOf(hill), near = [way, -way, 2 * way].map((k) => HILLS[(at + k + 2 * HILLS.length) % HILLS.length]); scenes.spare(near);
  }
  /** Wybrana w menu skocznia ma stac na ekranie teraz, chocby trzeba bylo poczekac. */
  const ready = (then) => () => reach(hillById(save.hill), then);
  let waiting = null, leaving = 0; // waiting: { next, then } gracz czeka na te skocznie
  /** Skocznia na ekran, a potem then(). Gotowa wchodzi od razu, a na brakujaca czeka sie przy pasku postepu. */
  function reach(next, then) {
    if (next !== hill && !scenes.has(next)) { waiting = { next, then }; return loading.wait(next.name); }
    if (next !== hill) { setHill(next); backdrop(); } then();
  }
  function await_() {
    const { next, then } = waiting; loading.set(scenes.rush(next), next.name); if (!scenes.has(next)) return;
    waiting = null; leaving = 2; setHill(next); backdrop(); then();
  }

  // --- skok ---
  /** Wspolny poczatek skoku gracza i rywala. number: numer startowy, w treningu bez konkursu zostaje stary; yellow: plastron lidera pucharu. */
  function stage(next, gate, { suit, suitArt, trim, helmet, helmetArt, goggles, skis, country, id }, number = BIB, yellow = false) {
    jump = next; ski = createSki(); prev = frame = frameOf(jump, ski);
    frames = []; acc = 0; tape = fair = mine = coast = null; input.hold(false); replay = rig.tape = null; wait = 0; soon = land = null; grip = early = queued = false; excitement = rest_ = 0; paused = false; rival = null;
    gateNow = gate; slide.stop(); world.setGate(gate); aim(null);
    jumper.setLook({ suit, suitArt, trim, helmet, helmetArt, goggles, skis, number, yellow, country, id, place: hill.name, title: siteOf(hill).boards.title }); jumper.setHill(hill); jumper.snap(frame);
    ui.clear();
  }
  /** Belka przyjezdza z miejsca from, razem ze skoczkiem. */
  function moveFrom(from, kept) { if (kept) slide.resume(kept); slide.push(hill.gateU(from) - hill.gateU(gateNow)); world.setGate(gateNow, slide.bar); jumper.snap(slide.seen(frame, hill)); }
  const aim = (far) => { goal = far ?? null; world.setLine(goal); };
  /** Reakcja po skoku: turn liczy skoki tego zawodnika, wiec za kazdym razem jest inna. Zapis skoku pamieta swoja, zeby powtorka byla taka sama. */
  const turns = new Map(), feel = (name, kept = null) => { const turn = kept?.turn ?? (turns.get(name) ?? [...name].reduce((n, c) => n + c.charCodeAt(0), 0)); turns.set(name, turn + 1); const mood = kept ?? { turn, goal }; jumper.setMood(mood); return mood; };
  /** entry: kto skacze, info: co pokaza zegary na belce (seria, lider, potrzebna odleglosc albo rekord) */
  function begin(wind, gate, at, entry, info, { pro, arcade } = lesson ? { pro: false, arcade: false } : modeOf(save), all = null) {
    const even = wants !== null; if (even) arcade = FAIR.arcade;
    stage(createJump(hill, wind, { gate, assist: even ? FAIR.assist : save.assist, startTime: at, pro, arcade, ruin: even ? FAIR.ruin : ruinOf(save) }), gate, save, entry.bib, entry.yellow);
    who = { bib: entry.bib ?? null, yellow: !!entry.yellow, name: entry.name, look: outfit() }; aim(info.round ? info.goal : info.best); who.mood = feel(entry.name);
    ui.tv.jumper(entry, { hill, gate, force: forceOf(wind), wild: !!wind.wild, arcade, ...info });
    ui.smak(!contest, hill); ui.hud.init({ hints: save.hints, bars: save.bars, touch, act: (e, ...a) => input.later(e, () => act(...a)), wild: !!wind.wild, training: !contest, pro, arcade, hs: hill.HS, line: hill.fallLine, ghost: !!contest?.online, lesson: lesson && { number: lesson.number, skip: () => skipLesson() } }); field = all; ghost.race(field, hill);
    start = field ? createCountdown(() => -field.since(performance.now()) / 1000, all.led ? TIMES.three / 1000 : Infinity) : createStart({ free: !contest });
    mode = 'play'; rig.select(save.camera);
  }
  /** Skoczek rusza z belki: swiatlo wraca na czerwone. */
  function go(at = input.stamp) {
    release(jump); load(jump); center(); grip = input.gripping; gripped = 0; input.capture(); early = queued = false; sure = true; contest?.started();
    tape = lesson ? null : createTape(jump, { wind: source, hands: ride.state, by: input.device, fair: wants !== null });
    if (wants !== null) { fair = { from: at, n: 0 }; acc = 0; input.hold(true); }
    contest?.launched?.(tape, field ? Math.max(0, at - field.start) : 0); chase?.go();
  }
  const center = () => { input.center(); runout.reset(); ride.center(); tape?.center(); };
  /** Ruch gracza, ktory zmienia skok: trafia do fizyki i do zapisu. */
  const move = (what, value) => { tape?.act(what, value); return doTo(jump, what, value); };
  let seen = 0, soon = null, land = null; // land: sposob ladowania, ktory czeka na zielone pole; seen: chwila ostatniej klatki, soon: za ile s ruszy wybicie, ktore przyszlo miedzy klatkami
  /** Wybicie w kroku, w ktorym gracz naprawde nacisnal, a nie na poczatku klatki: przy 30 FPS to do 33 ms roznicy. Uczciwy skok ma na to wlasna kolejke. */
  const kick = () => { const late = fair ? 0 : Math.min(50, input.stamp - seen) / 1000; if (late < DT) move('push'); else soon ??= late; };
  /** Ladowanie. Kto kliknie za wczesnie, wyladuje na poczatku zielonego pola; w trudnym sterowaniu chwile trzeba wyczuc samemu. */
  const landing = (how) => { const left = groundIn(jump); if (jump.landing || jump.airTime < LAND.air && left > LAND.best || left > LAND.from) return; if (jump.pro || left <= LAND.best) { land = null; move('land', how); } else land = how; };
  let barrier = null; // czemu ten skok nie idzie do tabeli; ustalone na belce, bo w pauzie mozna zmienic wiatr i fizyke na nastepny
  function train() {
    leaveLesson(); contest = null; barrier = barred(save); if (chase || wants === null) { chase = records.run(hill.id); wants = chase?.seed ?? null; } // ziarno od serwera to uczciwe warunki, bez polaczenia skok jest zwykly
    const own = wants === null && save.wind.on; if (wants !== null) seed = wants;
    const wind = own ? createCustomWind(hill, save.wind, seed) : createWind(hill, seed); source = own ? { seed, custom: structuredClone(save.wind) } : { seed };
    const key = `${hill.id}:${wind.custom ? Math.round((wind.gateMean ?? wind.mean) * 4) : ''}`;
    if (trainGate[hill.id]?.key !== key) trainGate[hill.id] = { key, gate: trainingGate(hill, wind) };
    startTraining(wind, trainGate[hill.id].gate, 0);
  }
  const startTraining = (wind, gate, at) => begin(wind, gate, at, { name: save.name, country: save.country }, { best: save.best[recordKey(hill.id, !!wind.custom, modeOf(save))] });

  // --- samouczek (core/lesson.js) ---
  /** Kto skacze pierwszy raz: bez rekordu i bez samouczka za soba. */
  const novice = () => !save.lesson && !Object.keys(save.best).length;
  /** Trzy skoki na skoczni, ktora stoi na ekranie. back: co po ostatnim, last: jak sie to nazywa na przycisku. */
  function teach(number = 1, back = train, last = 'Skacz') {
    contest = chase = wants = null; const terms = lesson?.terms ?? lessonTerms(hill); lesson = { number, terms, back, last, high: [0, 0] };
    begin(terms.wind, terms.gate, 0, { name: save.name, country: save.country }, {}); lesson.guide = createGuide(number, jump);
  }
  const repeat = () => teach(lesson.number, lesson.back, lesson.last);
  function leaveLesson() { if (!lesson) return; lesson = null; if (!save.lesson) { save.lesson = true; store(); } }
  function skipLesson() { const { back } = lesson; paused = false; leaveLesson(); back(); }
  /** Koniec skoku z samouczka: jedno zdanie zamiast calej karty. */
  function taught() {
    const { number, back, last, high: [sum, n] } = lesson, by = (touch_, mouse, keys) => (touch ? touch_ : input.device === 'mouse' ? mouse : keys), r = judgeJump(jump, createRng(1));
    mode = 'result'; ui.hud.hide(); input.hold(false); mine = null; const said = lessonVerdict(number, jump, { high: n ? sum / n : 0 });
    audio.event({ type: 'verdict', first: false, mine: true, slow: false }); ui.tv.result(r, { total: r.total, mine: true });
    ui.lesson(number, said, { by, last }, { again: repeat, skip: skipLesson, next: () => (number < LESSONS.length ? teach(number + 1, back, last) : skipLesson()) });
  }

  /** Kroki symulacji mieszczace sie w dt, migawka miedzy dwoma ostatnimi krokami i zdarzenia z tej klatki. */
  function simulate(dt, leanOf) {
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      if (acc < DT) prev = frameOf(jump, ski);
      advance(leanOf);
    }
    frame = mixFrames(prev, frameOf(jump, ski), acc / DT);
    tell();
  }
  /** Ruch gracza na ten krok; po ladowaniu palec i mysz prowadza znacznik (odjazd.js). */
  const led = () => runout.read(jump, input.now, input.runout);
  /** Jeden krok: z leanOf prowadzi komputer, bez niego gracz. */
  function advance(leanOf) {
    if (land && (jump.phase !== 'flight' || jump.landing || jump.fall)) land = null; if (land && groundIn(jump) <= LAND.best) { const how = land; land = null; move('land', how); }
    if (soon !== null) { if (soon > DT / 2) soon -= DT; else { soon = null; if (jump.phase === 'inrun' || jump.phase === 'flight') move('push'); } }
    if (leanOf) step(jump, leanOf(DT)); else if (lesson) guided(); else if (coast) step(jump, ...ride.read(jump, coast(jump), DT)); else { const now = fair ? coarse(led()) : led(); if (tape) tape.note(now); step(jump, ...ride.read(jump, now, DT)); }
    stepSki(ski, jump, DT);
  }
  /** Krok samouczka: ster gracza tylko tam, gdzie to jego zadanie. */
  function guided() {
    const { guide, high } = lesson, auto = guide.lean(); if (guide.mine) step(jump, ...ride.read(jump, led(), DT)); else step(jump, auto); // reka gracza zostawia slad w locie (hands.js), wiec gdy leci komputer, w ogole jej nie czytamy: inaczej jego lot bylby krotszy, a wina spadlaby na wybicie
    if (jump.phase === 'flight' && jump.airTime > 0.6 && !jump.fall) { high[0] += jump.balance; high[1]++; }
  }
  /**
   * Uczciwy skok idzie wedlug zegara, a nie wedlug klatek: kazde zdarzenie dziala w kroku, w ktorym zaszlo, a po zacieciu gra nadrabia wszystko, co minelo.
   * Wolny komputer widzi wiec rwany obraz, ale ma tyle samo czasu co wszyscy.
   */
  function catchUp(now) {
    const ms = DT * 1000, till = (now - LAG - fair.from) / ms;
    while (fair && !paused && mode === 'play' && fair.n + 1 <= till) {
      input.due(fair.from + fair.n * ms); if (!fair || paused || mode !== 'play') return;
      prev = frameOf(jump, ski); advance(); fair.n++;
      if (jump.events.length) tell();
    }
    if (fair && !paused) frame = mixFrames(prev, frameOf(jump, ski), Math.max(0, Math.min(1, till - fair.n)));
  }
  /** Zdarzenia skoku dla obrazu, dzwieku i wyniku. */
  function tell() {
    for (const ev of jump.events.splice(0)) {
      // zawod po bliskim skoku, radosc rosnaca od 80% punktu K
      if (ev.type === 'touchdown') excitement = jump.fall ? 0.25 : Math.min(1, Math.max(0.15, (ev.distance / hill.K - 0.8) * 3.2));
      if (ev.type === 'fall') excitement = Math.min(excitement, 0.25);
      // odruch tuz za progiem zmienia ocene wybicia, dlatego takze push w locie
      if (mode === 'play' && (ev.type === 'takeoff' || (ev.type === 'push' && jump.phase === 'flight'))) ui.hud.takeoff(jump);
      if (mode === 'play' && ev.type === 'fall' && ev.cause === 'early') ui.hud.early();
      if (['trick', 'joined', 'tricked', 'fall'].includes(ev.type)) ui.hud.figure(jump, ev.type);
      if (mode === 'play' && ev.type === 'tricked') excitement = Math.min(1, excitement + 0.35);
      if (mode === 'play' && ['takeoff', 'touchdown', 'trick', 'tricked'].includes(ev.type)) center(); // ster zaczyna od zera
      for (const m of modules()) m.event(ev);
    }
  }
  /** Rosnie, odkad skok jest rozstrzygniety: ustany za linia upadku albo lezy na sniegu. */
  const settle = (dt) => { if (jump.safe || jump.phase === 'crash') wait += dt; };
  function play(dt, now) {
    if (jump.phase === 'gate') {
      start.step(dt, wants !== null || windSteady(hill, jump.wind, jump.clock));
      if (field) { const late = field.since(now); if (late >= 0 && !field.missed(now)) go(late < CATCH ? field.start : now); } // belka puszcza wszystkich w tej samej chwili, a kto ja przegapil, rusza sam („Skacz teraz”)
      // kto trzyma juz na zoltym, rusza z zielonym
      if (early && !input.holding) early = false;
      if (!field && (early || queued) && !slide.moving && start.go()) go(now);
      if (start.late) return timeout();
    }
    if (jump.trick) input.flick();
    if (fair) { catchUp(now); if (mode !== 'play') return; contest?.stream?.(tape); }
    else { simulate(dt); if (wants !== null || (lesson && jump.phase === 'gate')) jump.clock = 0; } // w uczciwych warunkach wiatr rusza razem ze skoczkiem, wiec czekanie na belce niczego nie zmienia
    if (jump.phase !== 'gate') frames.push(frame);
    settle(dt); seen = now;
    if (wait > (jump.fall ? AFTER_FALL : AFTER_SAFE)) (lesson ? taught : finish)();
  }
  /** Skoczek juz stoi albo lezy, a na niektorych skoczniach dopiero teraz cos sie dzieje: czas migawki plynie dalej i trafia do powtorki. */
  let rest_ = 0;
  function linger(dt) {
    const still = frameOf(jump, ski), long = ileDogrywa(still, hill); if (!long) return;
    rest_ += dt; frame = postoj(still, rest_); if (rest_ < long && frames.at(-1)?.t < frame.t) frames.push(frame);
  }
  /** Zielone minelo, a gracz nie ruszyl: 0 punktow i od razu dalej. */
  function timeout() {
    if (contest.online) return void contest.forfeit(cutOff);
    cutOff(contest.forfeit());
  }
  /** Koniec skoku bez skoku: czas minal albo w pokoju serwer go zamknal. */
  function cutOff({ r, shown, note, next, online }) {
    mode = 'result'; ui.hud.hide(); input.hold(false); mine = null; fair = null; audio.event({ type: 'verdict', first: false, mine: true, slow: false });
    lastResult = () => { ui.tv.result(r, { ...shown, mine: true }); ui.result(r, { note, next, touch, online, kept: true, still: true }, { next: contest.turn, menu: online ? contest.ask : menu }); }; lastResult();
  }
  /** Co jeszcze zalezy od gracza: po ladowaniu i po spalonym wybiciu juz nic. Upadek w locie leci do sniegu, bo gracz jeszcze naciska klawisze. */
  const decided = () => wait > SKIP_FROM || (jump.fall ? jump.fall === 'early' && jump.fallT > SKIP_FROM : jump.phase === 'outrun' && jump.landedT > SKIP_FROM);
  /** Jedno klikniecie i sa noty. Reszte skoku liczy zapis ruchow, a obraz spokojnie dojezdza za karta wyniku. */
  function hurry() {
    if (lesson) { finishLesson(jump); return taught(); }
    if (jump.safe || jump.phase === 'crash') return finish(tape?.cut(), jump, true);
    const { tape: whole, jump: end } = finishTape(tape.cut()); coast = createCoast(); acc = 0; finish(whole, end, true);
  }
  function finish(taken = tape?.cut(), jump_ = jump, now = false) {
    const jump = jump_, kind = contest ? (contest.cup ? 'Puchar' : 'Konkurs') : 'Trening';
    mode = 'result'; ui.hud.hide(); fair = null; input.hold(false);
    if (contest?.online) { ui.tv.hide(); const full = judgeTape(taken, jump); return contest.submit(jump, taken, (v) => { if (mode === 'result' && contest?.online) verdict({ ...v, r: { ...full, ...v.r } }, contest.turn, jump, taken, kind, now); }); }
    let r, shown = {}, note, next, on;
    if (contest) {
      ({ r, shown, note, next } = contest.submit(jump));
      on = contest.turn;
    } else {
      r = judgeJump(jump, createRng(wants !== null ? seed : seed + jump.t * 1000), jump.gate);
      shown = { total: r.total }; next = 'Kolejny skok'; on = train; if (wants === null) seed++; send(jump, taken, r);
    }
    verdict({ r, shown, note, next }, on, jump, taken, kind, now);
  }
  /** Skok z treningu idzie do tabeli wszystkich graczy, a gdy nie moze, gra mowi dlaczego. Odpowiedz serwera wpada w karte, ktora juz stoi. */
  function send(jump, taken, r) {
    const now = chase, why = barrier, tell = (text) => { if (jump !== newest) return; said = text; ui.worldNote(text); }; newest = jump; said = '';
    if (r.fall || r.void || !(r.distance > 0)) return; if (why) { said = T.world.local[why]; return; } if (!now || !taken) { said = T.world.local[records.soon ? 'baza' : 'siec']; return; } if (now.off) { said = T.world.local.pauza; return; }
    said = T.world.checking; now.end(taken, r.distance).then((a) => tell(!a ? T.world.local.siec : a.why ? T.world.no[a.why] ?? T.world.no.zle : a.better ? T.world.place(a.place) : T.world.best(num(a.distance), a.place)));
  }
  let newest = null;
  /** Wynik na ekranie. W pokoju przychodzi dopiero z serwera. */
  function verdict({ r, shown, note, next, online }, on, jump, taken, kind, now) {
    mine = taken?.wind ? jumpOf(taken, r, { ...who, kind, place: shown.place ?? null, air: airOf(frames) }) : null;
    const wild = !!jump.wind.wild, own = !!jump.wind.custom, key = recordKey(hill.id, own, jump), record = (wants === null || !!chase) && !r.fall && r.distance > (save.best[key] ?? 0);
    if (record) { save.best[key] = r.distance; store(); }
    audio.event({ type: 'verdict', first: !r.fall && (record || (shown.place === 1 && !!shown.top)), mine: true, slow: !!contest });
    const shaky = (jump.wobble * 9 + jump.deviation * 24) / Math.max(jump.airTime, 1), hard = jump.strain > 0.5; // tak samo licza sedziowie
    lastResult = (slow = false) => {
      ui.tv.result(r, { ...shown, record, mine: true }, slow);
      // pierwszy Enter odslania reszte wyniku, drugi idzie dalej; w pokoju karta i tak zostaje, wiec „Gotowe” dziala od razu
      ui.result(r, { note, next, online, still: online, mouse: input.device === 'mouse', world: contest ? undefined : said, force: forceOf(jump.wind), wild, mad: !!jump.wind.mad, shaky, hard, touch, arcade: jump.arcade, pro: jump.pro, kept: !mine || jumps.has(mine.id) }, { next: () => { const more = ui.tv.skip(); if (!more || online) on(); }, replay: startReplay, keep, menu: online ? contest.ask : menu });
    };
    lastResult(!!contest && !now);
  }

  // --- rywal na ekranie ---
  /** full: caly skok od belki, w przeciwnym razie samo ladowanie. falls: ten skok skonczy sie upadkiem. */
  function watch(pilot, { gate, look, bib, yellow, full, falls, goal: line }) {
    stage(pilot.jump, gate, look, bib, yellow); aim(line); feel(look.id ?? String(bib));
    rival = { pilot, falls, hold: full ? RIVAL_WAIT : 0, stay: full ? 2.2 : 1.1 };
    if (!full) {
      const s = pilot.jump;
      while (s.phase === 'inrun' || (s.phase === 'flight' && timeToGround(s) > SHORT_FROM)) { step(s, pilot.lean()); stepSki(ski, s, DT); }
      s.events.length = 0;
      for (const m of modules()) m.event({ type: 'release', t: s.t, x: s.x, y: s.y, quiet: true });
      prev = frame = frameOf(s, ski);
      jumper.snap(frame);
    }
    ui.hud.init({ touch, act: (e, ...a) => act(...a), watching: true }); mode = 'watch'; rig.select(DIRECTOR);
  }
  /** Cudzy skok na zywo: ruchy przychodza z pokoju, a fizyka liczy sie tutaj. */
  function follow(live, { gate, look, bib, goal: line, all = null, id = null, at = null }) {
    contest = online; stage(live.jump, gate, look, bib); aim(line); feel(look.id); rival = { live, id, at };
    ui.hud.init({ touch, act: (e, ...a) => act(...a), watching: true, online: true }); if (!all) ghost.set(null); else if (field !== all) ghost.race(all, hill); field = all; mode = 'watch'; rig.select(all ? 'side' : DIRECTOR);
  }
  function playLive(dt) {
    const { live } = rival; for (let left = live.due(dt); left > 0; left--) { if (left === 1) prev = frameOf(jump, ski); if (!live.step()) break; stepSki(ski, jump, DT); }
    frame = mixFrames(prev, frameOf(jump, ski), live.part); if (jump.done && ileDogrywa(frame, hill)) frame = postoj(frame, rest_ += dt); tell(); settle(dt); contest.seen(jump, wait);
  }
  function playRival(dt) {
    if (rival.live) return playLive(dt);
    held = input.holding ? held + dt : 0;
    if (held > HOLD) { held = 0; return contest.skipAll(); }
    if (rival.hold > 0) { rival.hold -= dt; return; }
    simulate(dt, rival.pilot.lean);
    if (rival.falls ? jump.phase === 'crash' && (wait += dt) > 0.9 : jump.landedT > rival.stay) contest.rivalDone(dt);
  }
  const startContest = (cup) => {
    contest = createContest({
      save, store, ui, audio, watch,
      begin: (...a) => { source = contest.source; begin(...a); }, menu, reach, moveFrom,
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
  /** Stroj, sprzet i kraj gracza. */
  const outfit = () => { const { suit, suitArt, trim, helmet, helmetArt, goggles, skis, country } = save; return { suit, suitArt, trim, helmet, helmetArt, goggles, skis, country }; };
  /** Pusta skocznia w tle menu: skoczek siedzi na belce. */
  function backdrop() {
    const gate = Math.round(hill.gates / 2), breeze = { mean: 0.5, at: () => 0.5 };
    gateNow = gate; slide.stop(); world.setGate(gate);
    frame = frameOf(createJump(hill, breeze, { gate }));
    jumper.setLook({ ...outfit(), number: BIB, yellow: false, id: undefined, place: hill.name, title: siteOf(hill).boards.title }); jumper.snap(frame);
  }
  /** Tlo wyboru trybu i menu: nikt nie skacze, a uczciwe warunki sie koncza. */
  function rest() { leaveLesson(); mode = 'menu'; mine = from = null; if (filming) { filming = null; film.drop(); } wants = fair = tape = chase = null; input.hold(false); paused = false; contest = field = null; ghost.set(null); jump = null; replay = rig.tape = null; rival = null; ui.hud.hide(); ui.tv.hide(); backdrop(); }
  const settings = (back, fit = (on) => { fitting = on; }) => ui.settings(save, () => { store(); jumper.setLook(outfit()); }, back, picture, fit, ready(() => teach(1, menu, 'Do menu')));
  /** Gra otwiera sie tutaj: jeden gracz albo multiplayer. */
  function opening() { rest(); ui.start({ one: menu, many: () => (invited ? invitation(invited) : lobbyDoor()), settings: ready(() => settings(opening)) }); }

  // --- multiplayer ---
  let invited = null; // kod z linku, dopoki gracz nie wszedl albo nie zrezygnowal
  const online = createRoomShow({ save, store, ui, audio, touch, outfit: () => outfit(), flow: {
    begin(src, wind, gate, entry, info, modes, all = null) { contest = online; wants = src.seed; source = src; begin(wind, gate, 0, entry, info, modes, all); },
    follow, reach, cut: (v) => { if (contest && jump) cutOff(v); }, /* odswiezona strona jeszcze wczytuje skocznie, a skok juz przepadl: nie ma czego zamykac, pokaze go tabela */ ghost: (...a) => ghost.set(...a), table() { if (mode === 'menu') contest = online; field = null; ghost.set(null); ghost.warm(); mode = 'table'; contest = online; ui.hud.hide(); ui.tv.hide(); input.hold(false); },
    lobby(next) { if (hill !== next) scenes.want(next); if (mode !== 'menu') rest(); }, stand(next) { if (hill !== next) scenes.want(next); }, want: (next) => scenes.want(next), ready: (next) => hill === next && drawn,
    records: (back, control) => openRecords(back, control), editor: (back) => ui.wind(save, hill, store, { back, jump: back }),
    leave() { rest(); scenes.want(hillById(save.hill)); opening(); }, closed(why) { rest(); scenes.want(hillById(save.hill)); invited = null; lobbyDoor(T.why[why] ?? T.why.siec); },
  } });
  /** Wejscie do multiplayera: nowy pokoj albo kod. */
  function lobbyDoor(why = '') { rest(); ui.entry(save, { why }, { create: () => enter(null), join: enter, back: opening, change: () => { store(); jumper.setLook(outfit()); } }); }
  function enter(code) { invited = null; ui.joining({ back: () => { online.close(); lobbyDoor(); } }); online.open(code); }
  function invitation(code) { rest(); invited = code; ui.invite(save, code, { enter: () => enter(code), first: novice(), practice: () => (novice() ? ready(() => teach(1, () => invitation(code), 'Do zaproszenia'))() : menu()), back: opening, change: store, bad: (why) => { invited = null; lobbyDoor(T.why[why] ?? T.why.siec); } }); }
  /** Strona otwarta z linku z kodem. Kto byl juz w srodku i odswiezyl strone, wraca od razu. */
  function arrive() { const code = cleanCode(new URLSearchParams(globalThis.location?.search).get('pokoj') ?? ''); if (!code) return opening(); let inside = false; try { inside = sessionStorage.getItem('halny-pokoj') === code; } catch { /* podglad w ramce */ } if (inside) { rest(); enter(code); } else invitation(code); }
  function menu() {
    rest();
    ui.menu(save, hill, {
      train: ready(() => (novice() ? teach() : train())), comp: ready(() => startContest(false)), change: store,
      cup: (fresh) => { if (fresh) { save.cup = null; store(); } startContest(true); }, // nowy puchar kasuje trwajacy dopiero, gdy rusza
      hill: (id) => { const next = hillById(id), step = HILLS.indexOf(next) - HILLS.indexOf(hill); way = Math.abs(step) > HILLS.length / 2 ? -Math.sign(step) : Math.sign(step) || 1; save.hill = id; store(); scenes.want(next); records.warm(id); },
      wind: ready(() => ui.wind(save, hill, store, { back: menu, jump: train })),
      settings: ready(() => settings(menu)), jumps: () => openJumps(), records: ready(() => openRecords(menu)), back: opening,
    }); records.warm(hill.id);
  }
  /** Tabela wszystkich graczy: w menu i w poczekalni pokoju. */
  const openRecords = (back, control = save.control) => ui.records(save, { hill: hill.id, control }, { back, table: records.table, soon: () => records.soon, sign: () => { store(); return records.sign(); } });
  /** To, od czego zalezy skok: gdy zmieni sie w pauzie na belce, skok zaczyna sie od nowa. */
  const terms = () => JSON.stringify([save.wind, save.physics, save.control, save.assist, ruinOf(save)]);
  /** since: chwila zatrzymania, was: warunki sprzed pauzy; edytor wiatru i ustawienia wracaja do tej samej pauzy. */
  function pause(since = performance.now(), was = terms()) {
    paused = true; if (fair) { chase.off = true; input.hold(false); } // skok na rekord wolno zatrzymac, ale wtedy zostaje tylko u gracza
    const back = () => { const other = terms() !== was; ui.hud.tune({ hints: save.hints, bars: save.bars }); if (other && !contest && !lesson && jump?.phase === 'gate') return train(); // jeszcze nie ruszyl, wiec kolejny skok to ten
      paused = false; if (jump?.phase !== 'gate') input.capture(); if (fair) { fair.from += performance.now() - since; input.hold(true); } ui.clear(); };
    const costs = mode === 'play' && !!contest?.cup && jump.phase !== 'gate';
    ui.pause(save, { resume: back, restart: lesson ? repeat : train, wind: () => ui.wind(save, hill, store, { back: () => pause(since, was), jump: train }), settings: () => settings(() => pause(since, was), () => {}), menu, change: store, again: () => contest.again(false), fresh: () => contest.again(true) }, !contest, costs, !!contest?.cup, !!lesson);
  }
  function startReplay() {
    if (coast && mine && !settled(jump)) { const done = framesOf(mine.tape); ({ jump, ski, frames } = done); acc = 0; } // skok na ekranie jeszcze jechal, a powtorka ma miec caly
    if (czeka(hill) && (jump.phase === 'outrun' || jump.phase === 'crash')) for (let i = 1; !jump.done && i < 6000; i++) { step(jump, 0); stepSki(ski, jump, DT); if (i % 4 === 0 || jump.done) frames.push(frameOf(jump, ski)); } // maskotka i gejzer maja swoja chwile dopiero wtedy, gdy skoczek stanie
    mode = 'replay'; replay = createReplay(dogrywka(frames, hill), { tv: true }); frame = replay.first;
    jumper.snap(frame); ui.tv.hide(); rig.select(DIRECTOR); rig.tape = { land: replay.land }; winding = 0;
    openDeck();
  }
  const openDeck = () => { deck = ui.replayBar(replay, { wind: (way) => { winding = way; }, end: endReplay, act, keep: () => { if (keep()) openDeck(); }, film: startFilm }, { kept: !mine || jumps.has(mine.id), film: !!mine && !!film.kind, terms: mine && termsOf(mine) }); };
  /** Skok trafia na liste. -> czy sie udalo */
  function keep() {
    if (!mine || jumps.has(mine.id)) return false;
    if (jumps.full) { ui.toast(`Lista jest pełna (${MOST}). Usuń któryś skok w Moich skokach`, 3); return false; }
    const ok = jumps.add(mine); ui.toast(ok ? 'Skok zapisany w Moich skokach' : 'Przeglądarka nie ma już miejsca na zapis', ok ? 1.8 : 3); return ok;
  }
  /** Lista zapisanych skokow. at: id skoku, na ktorym ma stac zaznaczenie. */
  function openJumps(at = null) { rest(); ui.jumps(jumps, { at, back: ready(menu), play: (it) => reach(hillOf(it), () => playKept(it)) }); }
  /** Skok z listy: obraz liczy sie z zapisanych ruchow, a skoczek ma stroj z tamtego dnia. */
  function playKept(it) {
    const done = framesOf(it.tape); stage(done.jump, done.jump.gate, it.look, it.bib ?? BIB, it.yellow); feel(it.name ?? '', it.mood); frames = done.frames; mine = from = it; startReplay();
  }
  /** Film: powtorka leci raz od poczatku w tempie transmisji i nagrywa sie razem z podpisami. */
  function startFilm() {
    if (!mine || !film.kind) return;
    winding = 0; deck = null; rig.select(DIRECTOR); replay.broadcast(); replay.rewind(); if (replay.paused) replay.toggle(); replay.rewind();
    filming = { hold: 0, bar: ui.filmBar({ stop: () => dropFilm() }) }; film.start(mine, hill, frames.find((f) => f.phase === 'flight')?.speed ?? 0);
  }
  function dropFilm(why = 'Nagrywanie przerwane') { if (!filming) return; filming = null; film.drop(); ui.toast(why); openDeck(); }
  async function endFilm() {
    const now = replay; filming = null; let done = null; try { done = await film.stop(); } catch { /* koder przegladarki padl */ }
    if (replay !== now) return; // gracz wyszedl z powtorki, zanim plik byl gotowy
    if (!done) { ui.toast('Nie udało się nagrać filmu'); return openDeck(); }
    const share = touch ? sharer(done) : null; if (!share) download(done);
    ui.filmDone(done, { share, save: () => download(done), back: openDeck });
  }
  function endReplay() { if (filming) return dropFilm(); replay = deck = rig.tape = null; if (from) { const at = from.id; from = mine = null; return openJumps(at); } mode = 'result'; frame = frames.at(-1); rig.select(save.camera); lastResult(); }
  function playReplay(dt) {
    const was = frame, { frame: next, cut } = replay.next(dt, filming ? 0 : winding || input.winding || nudge), back = !!was.fall && !next.fall;
    frame = next; nudge = 0;
    if (cut || back) { jumper.snap(frame); if (cut) rig.snap(); }
    if (!filming) return deck?.show(frame);
    filming.bar.show(replay.place); if (replay.paused && (filming.hold += dt) > LAST) endFilm();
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
      return start && jump?.phase === 'gate' && mode === 'play' ? undefined : ui.toast(rig.current.name); // na belce nazwe pokazuje wybierak
    }
    if (what === 'zoom') {
      const z = rig.zoomBy(v); store(); if (mode === 'play' && jump?.phase === 'gate') return;
      return ui.toast(z === 1 ? 'Zwykły kadr' : `Zoom ${z.toFixed(1).replace('.', ',')}x`);
    }
    // czego w samouczku pilnuje komputer, tego gracz nie zepsuje
    if (lesson && mode === 'play' && !paused && jump.phase === 'flight' && !['pause', 'blur', 'restart'].includes(what) && !lesson.guide.may('land') && !(jump.pushT === null && jump.airTime < TUNING.pushAfter) && !decided()) return;
    if (what === 'click' || what === 'two') { // mysz: drugi przycisk i dwuklik przychodza po pierwszym, wiec poprawiaja to, co zaczal
      const air = mode === 'play' && !paused && jump.phase === 'flight' && !jump.fall, two = what === 'two'; if (mode === 'play' && !paused && jump.phase === 'inrun' && !jump.fall && jump.t < TAP) return;
      if (air && jump.landing) return two ? move('both') : undefined; what = air && two && jump.pushT !== null ? 'parallel' : 'main';
    }
    const main = what === 'main' || what === 'touch';
    if (mode === 'replay' && filming) { if (what === 'pause' || what === 'blur') dropFilm(); return; }
    if (mode === 'replay') {
      if (main) replay.toggle();
      else if (what === 'tempo') replay.faster(v);
      else if (what === 'gate') nudge = v; // stukniecie krotsze niz klatka tez przesuwa
      else if (what === 'restart') replay.rewind();
      else if (what === 'pause') endReplay();
      return;
    }
    if (contest?.online && what === 'pause' && (mode === 'watch' || (mode === 'play' && jump.phase === 'gate'))) return contest.ask();
    if (what === 'cheer') return mode === 'watch' && contest?.online ? contest.cheer(v) : undefined;
    if (what === 'ghost') return mode === 'play' && contest?.online && (field || jump.phase === 'gate') ? contest.nextGhost(v) : undefined;
    if (mode === 'watch' && contest?.online) { if ((main && what !== 'touch') || what === 'launch') contest.turn(); return; } // skoczylem i ogladam reszte: „Gotowe”
    if (mode === 'watch' && !paused) {
      if (main) contest.skip();
      if (what === 'pause' || what === 'blur') pause();
      return;
    }
    if (mode !== 'play' || paused) return;
    const { phase } = jump;
    if (fair && !chase && ['pause', 'blur', 'restart'].includes(what)) return; // uczciwego skoku nie da sie zatrzymac ani powtorzyc w polowie
    if (what === 'pause' || (what === 'blur' && phase !== 'gate')) return pause();
    if (what === 'restart' && !contest) return lesson ? repeat() : train();
    if (what === 'touch' && phase === 'outrun' && !settled(jump) && !(lesson && !lesson.guide.mine)) return; // palec na sniegu lapie rownowage, a noty otwiera dopiero za linia upadku
    if (main && phase !== 'gate' && decided()) return hurry();
    if (lesson && (what === 'wind' || what === 'gate')) return; // w samouczku warunki sa stale
    if (what === 'wind' && !contest && phase === 'gate') { paused = true; return ui.wind(save, hill, store, { back: train, jump: train }); }
    if (what === 'let') { // puszczenie to wybicie, kiedykolwiek przyjdzie: duzo za wczesnie to upadek z progu, za pozno pusty ruch za progiem
      if (!grip) return;
      grip = false;
      if (phase !== 'inrun' || jump.t - gripped > TAP) kick();
      return;
    }
    if (phase === 'flight' && jump.arcade) { // w trakcie figury kazdy kierunek doklada nastepna
      if (again) return;
      if (what === 'gate' && (!jump.pro || jump.trick)) return move('trick', v < 0 ? 'left' : 'right');
      if (what === 'tempo' && jump.trick) return move('trick', v > 0 ? 'front' : 'back');
      if (what === 'flip' && !jump.trick) return move('trick', 'front');
      if (what === 'heli') return move('trick', v < 0 ? 'heliL' : 'heliR');
      if (what === 'pose') return move('trick', nextPose(jump));
      if (main && move('clutch')) return;
    }
    if (what === 'gate' && !contest && phase === 'gate') {
      const gate = trainGate[hill.id].gate = Math.max(1, Math.min(hill.gates, jump.gate - v)); // w lewo wyzej, w prawo nizej
      const from = jump.gate, kept = slide.now; startTraining(jump.wind, gate, jump.clock); return moveFrom(from, kept);
    }
    if ((main || what === 'launch') && phase === 'gate' && field) { const c = contest.call?.what; if (c === 'late') go(); else if (c === 'start' && what !== 'touch') contest.launch(); return; } // wspolny start puszcza gospodarz; palec polozony na obrazie to jeszcze nie decyzja
    if (main && phase === 'gate') { if (slide.moving && !contest) queued = true; else if (!slide.moving && start.go()) go(); else early = true; } // z belki, ktora jeszcze jedzie, nikt nie rusza
    else if (main && phase === 'inrun' && field && jump.t < CLUTCH && jump.pushT === null) { grip = input.gripping; gripped = jump.t; }
    else if (main && phase === 'inrun') kick(); // kto tylko stuknal na belce, wybija sie wcisnieciem
    else if (main && phase === 'flight' && jump.pushT === null && jump.airTime < TUNING.pushAfter) kick();
    else if (phase !== 'flight') return;
    else if (main && jump.arcade && !jump.landing && groundIn(jump) > BLOW) move('gust');
    else if (what === 'touch' && !v && groundIn(jump) > LAND.best) return; // palec wraca na ekran, zeby prowadzic
    else if (['main', 'touch', 'telemark', 'parallel'].includes(what)) landing(what === 'parallel' ? 'parallel' : 'telemark');
  }
  const input = createInput(canvas, act, () => (mode === 'play' && jump?.phase === 'flight' ? { ...ui.hud.scale(), range: spotRange(jump) } : mode === 'play' && jump?.phase === 'outrun' ? { ...ui.hud.scale(true), range: [-1, 1], snow: true } : null));
  input.when(() => ((mode === 'play' || mode === 'watch') && !paused) || mode === 'replay' || mode === 'still');

  let drawn = false; jumper.ready.then(() => { drawn = true; });
  setHill(hill); arrive();
  jumper.ready.then(() => world.wear(jumper.root)); // model wczytuje sie w tle, a swiatlo dostaje od swiata
  return {
    /** Wiatr nad stokiem w tej chwili skoku, takze w powtorce. W menu wieje tak, jak zwykle na tej skoczni. */
    windAt(x, high) { const w = jump?.wind, t = jump ? jump.clock - jump.t + (frame?.t ?? 0) : 0; return w ? [w.at(t, x, high), w.up?.(t, x, high) ?? 0, w.side?.(t, x, high) ?? 0] : [hill.windBase * 2, 0, 0]; },
    get mode() { return mode; }, get jump() { return jump; }, get frames() { return frames; }, get frame() { return frame && slide.seen(frame, hill); },
    get hill() { return hill; }, get world() { return world; }, get fx() { return fx; }, get excitement() { return excitement; }, get goal() { return goal; },
    /** Jak wazny jest ten skok dla trybun (0-1). */
    get stake() { if (!contest) return 0.35; const last = contest.comp?.round === 2 ? 0.3 : 0; return mode === 'watch' ? 0.35 + last + (rival?.stay > 2 ? 0.2 : 0) : 0.6 + last; },
    /** Tylko w trybie still: klatka tuz przed zatrzymaniem. */
    get before() { return before; },
    freeze, menu, online, ghost,
    /** Duch jest w kadrze tylko przy wlasnym skoku w pokoju. */
    get haunted() { return !!contest?.online && (mode === 'play' || (!!field && (mode === 'result' || mode === 'watch'))); },
    /** Wszyscy naraz: s od wspolnego startu dla duchow i kto jest na ekranie. Przy ogladaniu zegar idzie za ogladanym, bo jego obraz jest o ulamek sekundy z tylu. */
    crowd: (now = performance.now()) => (field ? { clock: mode === 'watch' && rival?.live ? (jump.phase === 'gate' ? 0 : jump.t + (rival.at?.() ?? 0) / 1000) : field.clock(now), watched: mode === 'watch' ? rival?.id : null } : {}),
    get racing() { return !!field; },
    get training() { return !contest; },
    get fitting() { return fitting; },
    /** Czy wybicie to puszczenie (przysiad trzymany od belki), czy wcisniecie. */
    get grip() { return grip; },
    /** Czy wiadomo juz, czym gracz skacze: do pierwszego ruszenia z belki tylko zgadujemy. */
    get sure() { return sure || input.device !== 'key'; },
    /** Ktory skok samouczka trwa: 1-3 albo null. */
    get lesson() { return lesson?.number ?? null; },
    /** Skok mysza albo gladzikiem: podpowiedzi mowia wtedy o przyciskach, a nie o klawiszach. */
    get mouse() { return input.device === 'mouse'; },
    /** Skok palcem: czy lezy na ekranie. Przy klawiaturze i myszy null. */
    /** Ladowanie, ktore czeka na zielone pole: telemark, parallel albo null. */
    get waiting() { return land; },
    /** Wspolny start: co ma teraz do zrobienia ten, kto siedzi na belce (konkurs.js), albo null. */
    get call() { return field && (mode === 'watch' || (mode === 'play' && jump?.phase === 'gate')) ? contest?.call ?? null : null; },
    get touching() { return input.device === 'touch' ? input.touching : null; },
    /** Swiatlo startowe: { on, left: sekundy zielonego albo null, windy: czekamy na wiatr }. Poza belka pali sie czerwone. */
    /** Numer belki, z ktorej ruszy skoczek. */
    get gate() { return jump?.gate ?? 0; },
    get light() {
      if (jump?.phase !== 'gate') return RED;
      if (mode === 'watch') return GREEN;
      return mode === 'play' && start ? { on: start.light, left: start.left, windy: start.windy } : RED;
    },
    /** Tempo obrazu: 0 w pauzie, 0,1-2 w powtorce, ujemne przy cofaniu. */
    get rate() { return paused || mode === 'still' ? 0 : replay?.rate ?? 1; },
    act,
    /** Trening na danej skoczni, z pominieciem menu: dla pomiaru i narzedzi. */
    trainOn(id) { setHill(hillById(id)); train(); },
    /** Skok w uczciwych warunkach (docs/PLAN-ONLINE.md, sekcja 4). Na razie bez wejscia z menu: tryb testowy i proby. */
    fairOn(id, wind = 1) { wants = wind; setHill(hillById(id)); train(); },
    /** Film: skok juz sie skonczyl i stoi ostatni kadr. */
    get over() { return !!filming && replay.paused; },
    /** Zapis ruchow tego skoku albo null. */
    get tape() { return tape?.cut() ?? null; },
    /** Menu ze skocznia z zapisu, po pomiarze. */
    home() { setHill(hillById(save.hill)); menu(); },
    setQuality(q) { scenes.setQuality(q); warm = false; },
    /** Karta ma juz te scene, wiec rozgrzewka jest niepotrzebna. */
    get warm() { return warm; }, heated() { warm = true; },
    /** Trwa szykowanie skoczni w tle: klatki moga sie spoznic i nie mowia nic o jakosci. */
    get awaiting() { return !!waiting; }, get busy() { return mode === 'menu' && scenes.busy; }, get awaited() { return mode === 'menu' && scenes.awaited; },
    /** Raz po zmianie skoczni w menu: obraz ma wejsc miekko. */
    get swapped() { const was = swapped; swapped = false; return was; },
    /** To samo ziarno wiatru i konkursu przy kazdym uruchomieniu; null przywraca losowanie. */
    setSeed(n) { fixedSeed = n; if (n !== null) seed = n; },
    /** now: chwila klatki w ms, ten sam zegar co zdarzenia przegladarki. */
    update(dt, now = performance.now()) {
      online.tick(); if (mode !== 'play' || paused) input.free(); if (waiting) return await_();
      if (leaving && !--leaving) loading.hide(); // pierwszy obraz nowej skoczni juz jest
      if (mode === 'play' && !paused) play(dt, now);
      else if (mode === 'watch' && !paused) playRival(dt);
      else if (mode === 'result' && jump.done) linger(dt);
      else if (mode === 'result' && !jump.done && jump.phase !== 'gate') { simulate(dt, coast ? null : () => 0); if (frames.at(-1).t < frame.t) frames.push(frame); } // odpiete narty jeszcze spadaja
      else if (mode === 'replay') playReplay(dt);
      else if (mode === 'menu') browse(dt);
      else if (mode === 'table' && contest?.ahead) { scenes.work(contest.online ? 6 : 0); scenes.spare([contest.ahead]); }
      excitement *= Math.exp(-dt * 0.3);
      if (slide.moving && !paused) { slide.update(dt, frame.phase === 'gate'); world.setGate(gateNow, slide.bar); }
    },
  };
}
