// Symulacja jednego skoku: bez DOM, bez losowosci, staly krok 240 Hz.
import { clamp, lerp } from './hill.js';
import { aero, extension, smooth, takeoffQuality, takeoffSpin } from './aero.js';
import { beginTrick, spinTrick } from './arcade.js';
import { beginFall, tumbleInAir } from './fall.js';
import { stepOutrun, touchDown } from './landing.js';
import { legPower, ride, sideInAir } from './pro.js';
import { ARCADE_TUNING, DT, G, MASS, PRO_TUNING, RAD, RHO, TUNING, WILD_TUNING } from './tuning.js';

export { aero, takeoffQuality } from './aero.js';
export { ARCADE_TUNING, BASE_ASSIST, DT, PRO_TUNING, TUNING, WILD_TUNING } from './tuning.js';

const PRO_FLIGHT = { ...TUNING, instability: PRO_TUNING.instability, control: PRO_TUNING.control, damping: PRO_TUNING.damping };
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
    steer: 0, side: 0, sideSpin: 0, sideShift: 0, loadT: null, power: 1, aim: 0, scrape: 0, // trudne sterowanie; side: -1 lewo .. 1 prawo
    trick: null, tricks: [], turn: 0, barrel: 0, gusts: 0, gustT: 0, // arcade; turn i barrel: suma obrotow w radianach
    phase: 'gate', t: 0, x: start.x, y: start.y, vx: 0, vy: 0,
    u: hill.gateU(gate), v: 0, pitch: -start.angle, spin: 0, attack: 0, gamma: 0,
    lean: 0, shift: 0, body: 0, open: 0, ref: 0, path: 0, balance: 0, load: 1,
    pushT: null, tau: null, takeoff: 0, takeoffSpeed: 0,
    landing: null, landT: 0, airTime: 0, height: 0, maxHeight: 0, distance: 0,
    windSum: 0, windNow: wind.at(startTime, start.x), windUp: 0, gusting: false,
    wobble: 0, deviation: 0, sway: 0, edgeT: 0, impact: 0, strain: 0, landedT: 0, safe: false, stopped: false,
    fall: null, fallDir: 0, fallT: 0, fallSpin: 0, roll: 0,
    done: false, events: [],
  };
}

export function release(s) {
  if (s.phase !== 'gate') return;
  s.phase = 'inrun';
  emit(s, 'release');
}
/** Trudne sterowanie: od tej chwili nogi zbieraja sile. */
export function load(s) {
  if (!s.pro || s.phase !== 'inrun' || s.pushT !== null || s.loadT !== null) return;
  s.loadT = s.t;
  emit(s, 'load');
}
/** Puszczone za wczesnie: skoczek wraca do pozycji i moze ladowac od nowa. */
export function unload(s) { if (s.pushT === null) s.loadT = null; }
export function push(s) {
  if (s.phase === 'inrun' && s.pushT === null) {
    s.pushT = s.t;
    if (s.pro) { s.power = legPower(s.loadT === null ? 0 : s.t - s.loadT); s.aim = s.lean; }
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

/** lean: -1 (do przodu) .. 1 (do tylu), steer: -1 (w lewo) .. 1 (w prawo), liczy sie tylko w trudnym sterowaniu */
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
    const lost = stepOutrun(s);
    if (lost) { fallFrom(s, 'balance'); s.phase = 'crash'; }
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
  const area = lerp(TUNING.crouchArea, TUNING.standArea, up) * (s.pro ? ride(s) : 1);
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
  if (s.pro) s.scrape /= s.t; // srednie zejscie ze srodka toru na calym rozbiegu
  if (s.pro) s.takeoff = s.takeoff ** PRO_TUNING.sharp * s.power;
  const jump = TUNING.pushSpeed * lerp(TUNING.pushBase, 1, s.takeoff) * (s.arcade ? ARCADE_TUNING.push : 1) * (1 + PRO_TUNING.aimLift * s.aim);
  s.takeoffSpeed = s.v;
  s.x = 0; s.y = 0;
  s.vx = s.v * Math.cos(a) + jump * Math.sin(a);
  s.vy = -s.v * Math.sin(a) + jump * Math.cos(a);
  s.pitch = 6 * RAD;
  s.path = Math.atan2(-s.vy, s.vx); s.upMean = 0;
  s.ref = s.pitch + s.path; // naturalny kat natarcia tuz za progiem, dalej rosnie z rozkladaniem V
  s.edgeRef = s.ref;
  s.spin = takeoffSpin(s.tau) + (s.pro ? PRO_TUNING.aimSpin * s.aim + PRO_TUNING.carry * s.balance : 0);
  s.side *= PRO_TUNING.carry; s.sideSpin *= PRO_TUNING.carry;
  if (s.arcade && s.takeoff >= ARCADE_TUNING.great) s.gusts = 1;
  s.phase = 'flight';
  emit(s, 'takeoff', { quality: s.takeoff, speed: s.takeoffSpeed });
}

function stepFlight(s) {
  const { hill, wind } = s;
  s.airTime += DT;
  const shelter = clamp(1 + s.x / SHELTER, 0, 1) * clamp(1 - (s.airTime - CALM_AFTER) / CALM_IN, 0, 1), along = s.windNow * shelter;
  s.windUp = wind.up ? wind.up(s.clock, s.x, s.height) * shelter : 0;
  const slope = hill.slope(Math.max(s.x, 1));
  const ax = s.vx + along * Math.cos(slope), ay = s.vy - along * Math.sin(slope) - s.windUp;
  const speed = clamp(Math.hypot(ax, ay), 1e-3, 95), speed2 = speed * speed;
  s.gamma = Math.atan2(-ay, ax);
  s.attack = s.pitch + s.gamma;
  const prep = s.landing ? clamp((s.landT += DT) / 0.35, 0, 1) : 0;
  s.open = smooth(s.airTime / (TUNING.openTime * (s.tau === null ? 1.5 : 1) * (1 + PRO_TUNING.aimOpen * s.aim)));
  s.shift += ((s.lean - s.shift) * DT) / (s.pro ? PRO_TUNING : TUNING).bodyLag;
  s.body = lerp(TUNING.takeoffBody, TUNING.bestBody, s.open) + s.shift * TUNING.bodyRange + prep * 40 * RAD;

  const q = (0.5 * RHO * speed2) / MASS;
  let { lift, drag } = aero(s.attack, s.body, s.open, prep);
  if (s.fall) { lift *= 0.15; drag = 0.85; }
  if (s.pro) lift *= Math.cos(PRO_TUNING.bank * s.side) ** 2;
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

  if (s.fall) tumbleInAir(s);
  else if (s.trick) turnInAir(s);
  else balanceInAir(s, speed, along - wind.mean * shelter, prep);

  s.windSum += along * DT;
  s.height = s.y - hill.floor(s.x);
  s.maxHeight = Math.max(s.maxHeight, s.height);
  s.distance = hill.distanceAt(s.x);
  if (s.x < 0 && s.airTime > 0.3) fallFrom(s, 'blown');
  if (s.height > 0) return;
  fallFrom(s, touchDown(s));
  s.phase = s.fall ? 'crash' : 'outrun';
  emit(s, 'touchdown', { impact: s.impact, landing: s.landing, distance: s.distance });
}

/** Powietrze samo wytraca z rownowagi, zawodnik kontruje cialem, a narty odpowiadaja z opoznieniem. */
function balanceInAir(s, speed, gust, prep) {
  const T = s.pro ? PRO_FLIGHT : TUNING, W = s.soft, power = Math.min(T.powerMax, speed / 26.5);
  const ref = lerp(s.edgeRef, T.bestAttack, s.open), path = Math.atan2(s.windUp - s.vy, Math.max(s.vx, 4));
  const off = s.attack - ref;
  const kick = T.kickMax * Math.tanh((gust * T.gustKick + (s.windUp - s.upMean) * 0.06) / T.kickMax);
  const help = -s.assist * (9 * off + 3 * s.spin);
  if (W) s.spin += wildTorque(s, T, off, power, kick, help) * DT;
  else s.spin += (power * (T.instability * off + T.control * s.shift) + kick + help - T.damping * s.spin) * DT * (1 - 0.5 * prep);
  s.upMean += (s.windUp - s.upMean) * DT; // do stalego pradu skoczek sie przyzwyczaja, rzuca nim wejscie i wyjscie
  // narty same ukladaja sie za torem lotu, ale nie do konca: reszte musi zrobic zawodnik
  s.pitch += s.spin * DT + (ref - s.ref) - (s.windUp < 0 ? (W ?? T).followDown : (W ?? T).follow) * (path - s.path);
  s.ref = ref; s.path = path;
  const lead = off + T.lookAhead * s.spin;
  s.balance = clamp(lead / (lead < 0 ? T.frontLimit : T.backLimit), -1, 1);
  if (!s.landing && s.airTime > 0.8) {
    s.wobble += Math.abs(s.spin) * DT;
    s.deviation += Math.max(0, Math.abs(off) - 5 * RAD) * DT;
  }
  if (s.pro) { sideInAir(s, power, W, prep); if (!s.landing && s.airTime > 0.8) s.deviation += Math.max(0, Math.abs(s.side) - 0.2) * 0.35 * DT; }
  const over = Math.abs(s.side) >= 1;
  s.edgeT = (over || Math.abs(s.balance) >= 1) && s.airTime > 0.35 ? s.edgeT + DT : 0;
  if (s.edgeT <= (W ? W.rescue : 0)) return;
  if (s.arcade) trick(s, over ? (s.side < 0 ? 'left' : 'right') : s.balance < 0 ? 'front' : 'back');
  else fallFrom(s, over ? 'side' : s.balance < 0 ? 'tumble' : 'stall');
}

/** Obrot w arcade: narty trzymaja sie toru lotu, a po figurze skoczek wychodzi prosto. */
function turnInAir(s) {
  const path = Math.atan2(-s.vy, Math.max(s.vx, 4)), ref = lerp(s.edgeRef, TUNING.bestAttack, s.open), calm = Math.exp(-6 * DT);
  s.pitch += ref - s.ref - (path - s.path); s.ref = ref; s.path = path;
  s.pitch -= (s.attack - ref) * (1 - calm);
  s.spin *= calm; s.side *= calm; s.sideSpin *= calm; s.balance *= calm; s.edgeT = 0;
  const kind = spinTrick(s);
  if (kind) emit(s, 'tricked', { kind, count: s.tricks.length });
}

/** Moment obracajacy w chorym wietrze: ster mocniejszy, a za granica rownowagi cialo odbija zamiast od razu koziolkowac. */
function wildTorque(s, T, off, power, kick, help) {
  const W = s.soft, lead = off + T.lookAhead * s.spin, over = lead - clamp(lead, -T.frontLimit, T.backLimit);
  return power * (T.instability * off + T.control * W.control * s.shift) + kick * W.kick + help - T.damping * W.damping * s.spin - W.wall * over;
}

export const averageWind = (s) => (s.airTime > 0 ? s.windSum / s.airTime : 0);
/** Sekundy do kontaktu ze stokiem przy obecnym torze. */
export function timeToGround(s) {
  const a = s.hill.slope(Math.max(s.x, 1));
  const closing = -(s.vy + s.vx * Math.tan(a));
  return closing > 0.2 ? s.height / closing : 99;
}
