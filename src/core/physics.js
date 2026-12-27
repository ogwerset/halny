// Symulacja jednego skoku: bez DOM, bez losowosci, staly krok 240 Hz. Rozbieg liczy inrun.js, lot flight.js, ladowanie landing.js.
import { clamp } from './hill.js';
import { emit, fallFrom } from './events.js';
import { stepFall } from './fall.js';
import { stepFlight } from './flight.js';
import { stepInrun } from './inrun.js';
import { stepOutrun } from './landing.js';
import { ARCADE_TUNING, DT, TUNING, WILD_TUNING } from './tuning.js';
import { cracksOf, RUIN } from './wreck.js';

export { aero, takeoffQuality } from './aero.js';
export { grab, trick } from './arcade.js';
export { idealAttack, leanFor } from './flight.js';
export { push } from './inrun.js';
export { ARCADE_TUNING, BASE_ASSIST, DT, PRO_TUNING, TUNING, WILD_TUNING } from './tuning.js';

/** pro: trudne sterowanie, arcade: fizyka arcade. Bez nich skok liczy sie dokladnie tak jak zawsze. */
export function createJump(hill, wind, { gate = 1, assist = 0, startTime = 0, pro = false, arcade = false, ruin = RUIN } = {}) {
  const start = hill.inrunAt(hill.gateU(gate));
  return {
    hill, wind, gate, assist, clock: startTime,
    pro, arcade, soft: arcade ? ARCADE_TUNING : wind.wild ? WILD_TUNING : null, // soft: lagodniejsze zasady lotu i ladowania
    ruin, // co wolno zniszczyc: RUIN w wreck.js
    cracks: cracksOf(wind.at(0.7, 40) * 31 + wind.at(2.9, 90) * 17 + gate), // gdzie pekna narty, jesli pekna: inaczej w kazdym skoku, a w powtorce tak samo
    steer: 0, side: 0, sideSpin: 0, loadT: null, aim: 0, // side: -1 lewo .. 1 prawo, aim: ster w chwili wybicia
    hop: 0, hopV: 0, flung: false, unfolding: 0, // jak wysoko nad rozbiegiem wisi po za wczesnym wybiciu (m, m/s)
    trick: null, tricks: [], turn: 0, barrel: 0, yaw: 0, linkT: 0, gusts: 0, gustT: 0, // arcade; turn, barrel i yaw: suma obrotow w radianach, linkT: ile s zostalo na polaczenie z nastepna figura
    phase: 'gate', t: 0, x: start.x, y: start.y, vx: 0, vy: 0,
    u: hill.gateU(gate), v: 0, pitch: -start.angle, spin: 0, attack: 0, gamma: 0,
    flap: 0, flapV: 0, shiftV: 0, dip: 0, dipV: 0, // odchylenie samych nart (rad) i ugiecie nog po ladowaniu (m)
    front: TUNING.frontStart, back: TUNING.backGap, // rad, od wzorcowego kata natarcia do krawedzi
    lie: 0, lieV: 0, deep: 0, pressT: 0, veeL: 0, veeR: 0, veeLV: 0, veeRV: 0, vane: 0, calmPath: 0, sinking: 0, flow: 0, upMean: 0, alongMean: null, steady: 0, // kat ciala do nart i jego predkosc, o ile rad cialo zeszlo jeszcze nizej i ile s gracz dociska je do konca, polowy V (rad) i ich predkosci, obrot nart za pionowym pradem, spozniony za nartami oplyw (rad), opadanie toru bez tego pradu (rad) i jak szybko rosnie, wolna czesc obrotu
    lean: 0, idle: 0, shift: 0, press: 0, led: false, touched: false, spot: 0, spotV: 0, free: 0, body: 0, open: 0, balance: 0, load: 1, // press: jak mocno gracz trzyma ↑ (0..1); led: czy w locie w ogole czegos dotknal, touched: czy prowadzi palec, spot i spotV: miejsce, ktore wskazuje palec (rad), i jego ruch, free: ile s temu palec sie podniosl; ustawia hands.js
    pushT: null, tau: null, takeoff: 0, takeoffSpeed: 0,
    pullX: 0, pullY: 0, landing: null, landT: 0, airTime: 0, height: 0, maxHeight: 0, distance: 0,
    windSum: 0, windNow: wind.at(startTime, start.x), windUp: 0, windSide: 0, gust: 0, gusting: false,
    // squat: 0 zwykle ladowanie, do 1 skoczek siada prawie na narty
    wobble: 0, deviation: 0, sway: 0, edgeT: 0, impact: 0, strain: 0, squat: 0, landedT: 0, safe: false, stopped: false, swerve: 0, swerveV: 0,
    fall: null, fallDir: 0, fallT: 0, fallSpin: 0, doll: null, slip: 0, bounce: 0, hole: null, slam: 0, // doll: przewracajace sie cialo z ragdoll.js, hole: lej w sniegu z wreck.js, slam: m/s w glab sniegu przy pierwszym zetknieciu
    done: false, events: [],
  };
}

export function release(s) {
  if (s.phase !== 'gate') return;
  s.phase = 'inrun';
  emit(s, 'release');
}
/** Gleboki przysiad: mniejszy opor i nogi gotowe do wybicia. */
export function load(s) {
  if (s.phase !== 'inrun' || s.pushT !== null || s.loadT !== null) return;
  s.loadT = s.t;
  emit(s, 'load');
}
/** Puszczone za wczesnie: skoczek unosi sie w kolanach i moze przysiasc od nowa. */
export function unload(s) { if (s.pushT === null) s.loadT = null; }
export function prepareLanding(s, type) {
  if (s.phase !== 'flight' || s.landing || s.fall || s.airTime <= 0.4) return;
  s.landing = type;
  emit(s, 'prepare', { landing: type });
}

/** Mysz: drugi przycisk tuz po pierwszym zmienia telemark na dwie nogi. O sposobie ladowania decyduje dopiero dotkniecie sniegu, wiec skok nic na tym nie traci. */
export function bothFeet(s) { if (s.phase === 'flight' && !s.fall && s.landing === 'telemark' && s.landT < TUNING.bothIn) s.landing = 'parallel'; }

/** Arcade: podmuch pod narty. Zwraca false, gdy nie ma czym dmuchnac. */
export function gust(s) {
  if (s.phase !== 'flight' || s.fall || s.gusts < 1 || s.gustT > 0 || s.landing) return false;
  s.gusts--; s.gustT = ARCADE_TUNING.gustTime;
  emit(s, 'boost');
  return true;
}

/** lean: -1 (na narty) .. 1 (do pionu): w locie polozenie ciala, w chwili wybicia jego kierunek, na sniegu przeciwwaga. steer: -1 (w lewo) .. 1 (w prawo), liczy sie tylko w trudnym sterowaniu */
export function step(s, lean = 0, steer = 0) {
  if (s.done) return;
  s.clock += DT;
  s.windNow = s.wind.at(s.clock, s.x, s.height);
  s.lean = clamp(lean, -1, 1);
  if (s.phase === 'gate') return;
  s.t += DT; if (s.hole) s.hole.age += DT;
  if (s.pro) s.steer = clamp(steer, -1, 1);
  noteGust(s);
  if (s.phase === 'inrun') stepInrun(s);
  else if (s.phase === 'flight') stepFlight(s);
  else {
    if (s.fall) stepFall(s, 0, 0);
    else if (stepOutrun(s)) { fallFrom(s, 'balance'); s.slip = s.doll.feet[0]; s.phase = 'crash'; }
    if (s.stopped === true) { s.stopped = null; emit(s, 'stop'); }
  }
}

function noteGust(s) {
  const off = Math.abs(s.windNow - s.wind.mean);
  if (!s.gusting && off > TUNING.gustOn) emit(s, 'gust', { wind: s.windNow, windUp: s.windUp });
  s.gusting = off > (s.gusting ? TUNING.gustOff : TUNING.gustOn);
}

export const averageWind = (s) => (s.airTime > 0 ? s.windSum / s.airTime : 0);
const AHEAD = 0.04, SEEN = 3.2; // s: krok i zasieg patrzenia w przod
/** Prawdziwe sekundy do ziemi: lot toczy sie w przod po profilu zeskoku, z przyspieszeniem z ostatniej chwili. Na sekunde przed ziemia myli sie o 0,04 s. Dalej niz SEEN s: 99. To jest zegar dla gracza; rywale i upadki licza po staremu, bo zmiana zmienilaby ich skoki. */
export function groundIn(s) {
  let { x, y, vx, vy } = s, high = s.height; const { hill, pullX, pullY } = s;
  for (let t = 0; t < SEEN; t += AHEAD) {
    x += vx * AHEAD; y += vy * AHEAD; const next = y - hill.floor(x); if (next <= 0) return t + (AHEAD * high) / Math.max(1e-6, high - next);
    high = next; vx += pullX * AHEAD; vy += pullY * AHEAD;
  }
  return 99;
}
/** Kiedy gracz moze ladowac, w prawdziwych sekundach do ziemi. from: od tej chwili gra slucha i widac przyciski; best i last: zielone pole. Za wczesne klikniecie czeka na poczatek pola. */
export const LAND = { from: 2, air: 0.8, best: 0.75, last: 0.42 };
/** Sekundy do kontaktu ze stokiem w linii prostej, po nachyleniu pod nartami. Na malych skoczniach zawyza nawet dwa razy. */
export function timeToGround(s) {
  const a = s.hill.slope(Math.max(s.x, 1));
  const closing = -(s.vy + s.vx * Math.tan(a));
  return closing > 0.2 ? s.height / closing : 99;
}
