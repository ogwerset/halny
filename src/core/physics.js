// Symulacja jednego skoku: bez DOM, bez losowosci, staly krok 240 Hz.
import { clamp, lerp } from './hill.js';
import { aero, bestAt, extension, smooth, takeoffQuality, takeoffSpin } from './aero.js';
import { beginTrick, spinTrick } from './arcade.js';
import { beginFall, stepFall } from './fall.js';
import { stepOutrun, touchDown } from './landing.js';
import { sideInAir } from './pro.js';
import { ARCADE_TUNING, DT, G, MASS, PRO_TUNING, RAD, RHO, TUNING, WILD_TUNING } from './tuning.js';

export { aero, takeoffQuality } from './aero.js';
export { ARCADE_TUNING, BASE_ASSIST, DT, PRO_TUNING, TUNING, WILD_TUNING } from './tuning.js';

const SHELTER = 25; // m za progiem w strone rozbiegu, na ktorych wiatr z zeskoku slabnie do zera
const CALM_AFTER = 100, CALM_IN = 30; // s lotu, po ktorych chory wiatr cichnie, zeby kazdy skok sie skonczyl

/** Zdarzenia dla obrazu i dzwieku. Czyta i oproznia je flow.js, fizyka nigdy do nich nie zaglada. */
const emit = (s, type, data) => { s.events.push({ type, t: s.t, x: s.x, y: s.y, ...data }); };
const fallFrom = (s, cause) => { if (cause && beginFall(s, cause)) emit(s, 'fall', { cause, dir: s.fallDir }); };

/** pro: trudne sterowanie, arcade: fizyka arcade. Bez nich skok liczy sie dokladnie tak jak zawsze. */
export function createJump(hill, wind, { gate = 1, assist = 0, startTime = 0, pro = false, arcade = false } = {}) {
  const start = hill.inrunAt(hill.gateU(gate));
  return {
    hill, wind, gate, assist, clock: startTime,
    pro, arcade, soft: arcade ? ARCADE_TUNING : wind.wild ? WILD_TUNING : null, // soft: lagodniejsze zasady lotu i ladowania
    steer: 0, side: 0, sideSpin: 0, loadT: null, aim: 0, // trudne sterowanie; side: -1 lewo .. 1 prawo
    drift: 0, idle: 0, // chwianie, ktore liczy hands.js, i ile s nikt nie steruje
    trick: null, tricks: [], turn: 0, barrel: 0, gusts: 0, gustT: 0, // arcade; turn i barrel: suma obrotow w radianach
    phase: 'gate', t: 0, x: start.x, y: start.y, vx: 0, vy: 0,
    u: hill.gateU(gate), v: 0, pitch: -start.angle, spin: 0, attack: 0, gamma: 0,
    flap: 0, flapV: 0, shiftV: 0, dip: 0, dipV: 0, // odchylenie samych nart (rad) i ugiecie nog po ladowaniu (m)
    front: TUNING.frontLimit, back: TUNING.backLimit, // rad, ile w tej chwili wytrzyma powietrze do przodu i do tylu
    dev: 0, devV: 0, // rad, o ile sam wiatr i samo wybicie odchylaja skoczka: + dzioby w gore
    lean: 0, shift: 0, body: 0, open: 0, ref: 0, path: 0, balance: 0, load: 1,
    pushT: null, tau: null, takeoff: 0, takeoffSpeed: 0,
    landing: null, landT: 0, airTime: 0, height: 0, maxHeight: 0, distance: 0,
    windSum: 0, windNow: wind.at(startTime, start.x), windUp: 0, gusting: false,
    wobble: 0, deviation: 0, sway: 0, edgeT: 0, impact: 0, strain: 0, landedT: 0, safe: false, stopped: false,
    fall: null, fallDir: 0, fallT: 0, fallSpin: 0, doll: null, slip: 0, bounce: 0, // doll: przewracajace sie cialo z ragdoll.js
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
export function push(s) {
  if (s.phase === 'inrun' && s.pushT === null) {
    s.pushT = s.t;
    if (s.pro) s.aim = s.lean;
    emit(s, 'push', { tau: s.u / Math.max(s.v, 1) }); // przewidywany czas do progu
  } else if (s.phase === 'flight' && s.pushT === null && s.airTime < 0.1) {
    // odruch juz za progiem: nie ma sie od czego odbic, zostaje sam obrot do przodu
    s.pushT = s.t;
    s.tau = -s.airTime;
    s.spin += takeoffSpin(s.tau) - takeoffSpin(null);
    emit(s, 'push', { tau: s.tau });
  }
}
export function prepareLanding(s, type) {
  if (s.phase !== 'flight' || s.landing || s.fall || s.airTime <= 0.4) return;
  s.landing = type;
  emit(s, 'prepare', { landing: type });
}

/** Arcade: figura w locie na zadanie. kind: back | front | left | right */
export function trick(s, kind) { if (beginTrick(s, kind)) emit(s, 'trick', { kind }); }
/** Arcade: podmuch pod narty. Zwraca false, gdy nie ma czym dmuchnac. */
export function gust(s) {
  if (s.phase !== 'flight' || s.fall || s.gusts < 1 || s.gustT > 0 || s.landing) return false;
  s.gusts--; s.gustT = ARCADE_TUNING.gustTime;
  emit(s, 'boost');
  return true;
}

/** lean: -1 (do przodu) .. 1 (do tylu); w locie to pochylenie, ktore gracz trzyma, na sniegu przeciwwaga. steer: -1 (w lewo) .. 1 (w prawo), liczy sie tylko w trudnym sterowaniu */
export function step(s, lean = 0, steer = 0) {
  if (s.done) return;
  s.clock += DT;
  s.windNow = s.wind.at(s.clock, s.x, s.height);
  if (s.phase === 'gate') return;
  s.t += DT;
  s.lean = clamp(lean, -1, 1);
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

function stepInrun(s) {
  const p = s.hill.inrunAt(s.u), since = s.pushT === null ? 0 : s.t - s.pushT;
  const up = s.pushT === null ? 0 : extension(since);
  const area = lerp(s.loadT === null ? TUNING.highArea : TUNING.crouchArea, TUNING.standArea, up);
  const normal = G * Math.cos(p.angle) + (p.curved ? (s.v * s.v) / s.hill.inrunRadius : 0);
  s.v += (G * Math.sin(p.angle) - TUNING.inrunFriction * normal - (0.5 * RHO * area * s.v * s.v) / MASS) * DT;
  s.v = Math.max(s.v, 0.2);
  s.u -= s.v * DT;
  s.body = TUNING.takeoffBody * up;
  // nacisk: sciana luku na rozbiegu, potem odepchniecie nogami
  s.load = normal / G + (since > 0 && since < TUNING.pushIdeal ? Math.sin((Math.PI * since) / TUNING.pushIdeal) * 1.3 : 0);
  if (s.u > 0) {
    const q = s.hill.inrunAt(s.u);
    s.x = q.x; s.y = q.y; s.pitch = -q.angle;
    s.vx = s.v * Math.cos(q.angle); s.vy = -s.v * Math.sin(q.angle);
    return;
  }
  leaveTable(s);
}

function leaveTable(s) {
  const a = s.hill.inrunAt(0).angle;
  s.tau = s.pushT === null ? null : s.t - s.pushT;
  s.takeoff = takeoffQuality(s.tau);
  if (s.pro) s.takeoff **= PRO_TUNING.sharp;
  const jump = TUNING.pushSpeed * lerp(TUNING.pushBase, 1, s.takeoff) * (s.arcade ? ARCADE_TUNING.push : 1) * (1 + PRO_TUNING.aimLift * s.aim);
  s.takeoffSpeed = s.v;
  s.x = 0; s.y = 0;
  s.vx = s.v * Math.cos(a) + jump * Math.sin(a);
  s.vy = -s.v * Math.sin(a) + jump * Math.cos(a);
  s.pitch = 6 * RAD;
  s.path = Math.atan2(-s.vy, s.vx); s.upMean = 0;
  s.ref = s.pitch + s.path; // naturalny kat natarcia tuz za progiem, dalej rosnie z rozkladaniem V
  s.edgeRef = s.ref; s.dev = 0;
  s.spin = takeoffSpin(s.tau) + (s.pro ? PRO_TUNING.aimSpin * s.aim : 0);
  if (s.arcade && s.takeoff >= ARCADE_TUNING.great) s.gusts = 1;
  s.devV = s.spin;
  s.phase = 'flight';
  emit(s, 'takeoff', { quality: s.takeoff, speed: s.takeoffSpeed });
}

function stepFlight(s) {
  const { hill, wind } = s;
  if (!s.fall) s.airTime += DT;
  const shelter = clamp(1 + s.x / SHELTER, 0, 1) * clamp(1 - (s.airTime - CALM_AFTER) / CALM_IN, 0, 1), along = s.windNow * shelter;
  s.windUp = wind.up ? wind.up(s.clock, s.x, s.height) * shelter : 0;
  if (s.fall) return fallInAir(s, along);
  const slope = hill.slope(Math.max(s.x, 1));
  const ax = s.vx + along * Math.cos(slope), ay = s.vy - along * Math.sin(slope) - s.windUp;
  const speed = clamp(Math.hypot(ax, ay), 1e-3, 95), speed2 = speed * speed;
  s.gamma = Math.atan2(-ay, ax);
  s.attack = s.pitch + s.flap + s.gamma;
  const prep = s.landing ? clamp((s.landT += DT) / 0.35, 0, 1) : 0;
  s.open = smooth(s.airTime / (TUNING.openTime * (s.tau === null ? 1.5 : 1) * (1 + PRO_TUNING.aimOpen * s.aim)));
  const best = bestAt(s.airTime), quick = 1.6 / (s.pro ? PRO_TUNING : TUNING).bodyLag; // cialo ma mase: rusza z opoznieniem i lekko przelatuje
  s.shiftV += (quick * quick * (s.lean - s.shift) - 1.6 * quick * s.shiftV) * DT; s.shift += s.shiftV * DT;
  flapSkis(s, along - wind.mean * shelter);
  // im lepsze wybicie, tym szybciej skoczek kladzie sie na nartach
  const lay = Math.exp(-s.airTime / (TUNING.layTime * (s.tau === null ? 1.5 : 1.2 - 0.2 * Math.min(1, s.takeoff)) * (1 + 0.3 * s.shift)));
  s.body = lerp(TUNING.bestBody, TUNING.takeoffBody, lay) + s.shift * TUNING.bodyRange + prep * 40 * RAD - s.flap * TUNING.flapBody;

  const q = (0.5 * RHO * speed2) / MASS;
  let { lift, drag } = aero(s.attack, s.body, s.open, prep, best);
  if (s.pro) lift *= Math.cos(PRO_TUNING.bank * s.side);
  let weight = G;
  if (s.arcade) {
    const A = ARCADE_TUNING;
    weight *= A.gravity; lift *= A.lift;
    if (s.trick) { lift *= A.trickLift; drag += A.trickDrag; }
    if (s.gustT > 0) { const k = Math.sin((Math.PI * s.gustT) / A.gustTime); s.gustT -= DT; weight -= A.gustUp * k; s.vx += A.gustOn * k * DT; }
  }
  s.vx += ((-q * drag * ax - q * lift * ay) / speed) * DT;
  s.vy += ((-q * drag * ay + q * lift * ax) / speed - weight) * DT;
  s.x += s.vx * DT;
  s.y += s.vy * DT;
  s.load = (q * lift) / G;

  if (s.trick) turnInAir(s);
  else balanceInAir(s, speed, along - wind.mean * shelter, prep);

  s.windSum += along * DT;
  s.height = s.y - hill.floor(s.x);
  s.maxHeight = Math.max(s.maxHeight, s.height);
  s.distance = hill.distanceAt(s.x);
  if (s.x < 0 && s.airTime > 0.3) fallFrom(s, 'blown');
  if (s.fall || s.height > 0) return;
  land(s);
}
function land(s) {
  fallFrom(s, touchDown(s));
  s.phase = s.fall ? 'crash' : 'outrun';
  if (s.fall) s.slip = s.doll.com[0] - s.x; else { s.pitch = -s.hill.floorSlope(s.x); s.flap = s.flapV = 0; }
  emit(s, 'touchdown', { impact: s.impact, landing: s.landing, distance: s.distance });
}
/** Skoczek juz sie przewraca, ale jeszcze nie dotknal sniegu. */
function fallInAir(s, along) {
  const hit = stepFall(s, along, s.windUp);
  s.windSum += along * DT;
  s.height = Math.max(0, s.y - s.hill.floor(s.x)); s.maxHeight = Math.max(s.maxHeight, s.height); s.distance = s.hill.distanceAt(s.x);
  s.pitch += s.fallSpin * DT; s.gamma = Math.atan2(-s.vy, s.vx); s.attack = s.pitch + s.gamma;
  if (hit) land(s);
}

/** Narty na kostkach: podmuch podrywa dzioby, ciezar do przodu je dociska, a kostki sciagaja z powrotem z lekkim rozkolysaniem. */
function flapSkis(s, gust) {
  const T = TUNING, w = 2 * Math.PI * T.flapHz, free = !!s.trick;
  const to = free ? 0 : clamp(T.flapGust * (gust + 0.5 * (s.windUp - (s.upMean ?? 0))), -T.flapMax, T.flapMax) + T.flapLean * s.shift;
  s.flapV += (w * w * (to - s.flap) - 2 * T.flapDamping * w * s.flapV) * DT; s.flap += s.flapV * DT;
}

/** Uklad narty-cialo dochodzi do pochylenia, ktore trzyma gracz, a wiatr go spycha i przesuwa granice, za ktora sie leci na glowe. */
function balanceInAir(s, speed, gust, prep) {
  const T = TUNING, W = s.soft, power = Math.min(T.powerMax, speed / 26.5), room = (W ? W.room : 1) * (s.pro ? PRO_TUNING.room : 1), hard = (W ? W.kick : 1) * (s.pro ? PRO_TUNING.gust : 1);
  const ref = lerp(s.edgeRef, bestAt(s.airTime), s.open), path = Math.atan2(s.windUp - s.vy, Math.max(s.vx, 4)), off = s.attack - s.flap - ref;
  const shove = clamp(T.frontLimit + T.edgeGust * gust, T.frontLimit * (W?.least ?? T.edgeLeast), T.frontLimit * T.edgeMost) * room;
  s.front += (shove - s.front) * Math.min(1, 4 * DT); s.back = T.backLimit * room;
  // asysta nie puszcza gracza za granice, a pelna sama kladzie go na nartach; przygotowanie do ladowania prostuje
  const hold = s.shift * T.steerRange, want = lerp(hold, clamp(hold - s.front * 0.55 * s.assist, -s.front * 0.75, s.back * 0.6), s.assist) * (1 - prep) + T.flare * prep;
  const kick = T.kickMax * Math.tanh((gust * T.gustKick + (s.windUp - s.upMean) * 0.12) / T.kickMax) * hard * (1 - 0.6 * s.assist);
  s.spin += (power * T.steerPull * (want - off) + kick - T.damping * s.spin) * DT;
  s.devV += (kick - power * T.steerPull * s.dev - T.damping * s.devV) * DT; s.dev += s.devV * DT;
  s.upMean += (s.windUp - s.upMean) * DT; // do stalego pradu skoczek sie przyzwyczaja, rzuca nim wejscie i wyjscie
  s.pitch += s.spin * DT + (ref - s.ref) - (s.windUp < 0 ? (W ?? T).followDown : (W ?? T).follow) * (path - s.path);
  s.ref = ref; s.path = path;
  const lead = off + T.lookAhead * s.spin;
  s.balance = clamp(lead / (lead < 0 ? s.front : s.back), -1, 1);
  if (!s.landing && s.airTime > 0.8) {
    s.wobble += Math.abs(s.spin) * DT;
    s.deviation += Math.max(0, Math.abs(s.balance) - 0.8) * 0.3 * DT;
  }
  if (s.pro) { sideInAir(s, power, W, prep); if (!s.landing && s.airTime > 0.8) s.deviation += Math.max(0, Math.abs(s.side) - 0.3) * 0.35 * DT; }
  const over = Math.abs(s.side) >= 1;
  s.edgeT = (over || Math.abs(s.balance) >= 1) && s.airTime > 0.35 ? s.edgeT + DT : 0;
  if (s.edgeT <= (W ? W.rescue : T.edgeTime)) return;
  if (s.arcade) trick(s, over ? (s.side < 0 ? 'left' : 'right') : s.balance < 0 ? 'front' : 'back');
  else fallFrom(s, over ? 'side' : s.balance < 0 ? 'tumble' : 'stall');
}

/** Obrot w arcade: narty trzymaja sie toru lotu, a po figurze skoczek wychodzi prosto. */
function turnInAir(s) {
  const path = Math.atan2(-s.vy, Math.max(s.vx, 4)), ref = lerp(s.edgeRef, bestAt(s.airTime), s.open), calm = Math.exp(-6 * DT);
  s.pitch += ref - s.ref - (path - s.path); s.ref = ref; s.path = path;
  s.pitch -= (s.attack - s.flap - ref) * (1 - calm);
  s.spin *= calm; s.side *= calm; s.sideSpin *= calm; s.balance *= calm; s.edgeT = 0;
  const kind = spinTrick(s);
  if (kind) emit(s, 'tricked', { kind, count: s.tricks.length });
}

/** Ile pochylenia dzwigni zostalo do przodu i do tylu, w jednostkach steru: to gracz widzi jako czerwone pola. */
export const roomAhead = (s) => (s.front + s.dev) / TUNING.steerRange;
export const roomBehind = (s) => (s.back - s.dev) / TUNING.steerRange;

export const averageWind = (s) => (s.airTime > 0 ? s.windSum / s.airTime : 0);
/** Sekundy do kontaktu ze stokiem przy obecnym torze. */
export function timeToGround(s) {
  const a = s.hill.slope(Math.max(s.x, 1));
  const closing = -(s.vy + s.vx * Math.tan(a));
  return closing > 0.2 ? s.height / closing : 99;
}
