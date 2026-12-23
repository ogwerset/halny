// Symulacja jednego skoku: bez DOM, bez losowosci, staly krok. Sily w ukladzie SI.
import { clamp } from './hill.js';
import { beginFall, slideFriction } from './fall.js';

export const DT = 1 / 240;
const G = 9.81;
const RHO = 1.2;
const MASS = 64;
const RAD = Math.PI / 180;

export const TUNING = {
  inrunFriction: 0.02, crouchArea: 0.2, standArea: 0.55,
  pushSpeed: 2.7, pushIdeal: 0.16, pushEarly: 0.15, pushLate: 0.085,
  bestAttack: 31 * RAD, liftArea: 1.05, dragBase: 0.3, dragGain: 0.42,
  instability: 1.7, control: 2.3, damping: 2.4, gustKick: 0.16,
  tumbleAttack: 3 * RAD, stallAttack: 68 * RAD,
  minPrep: 0.14, telemarkPrep: 0.36, telemarkLimit: 3.1, parallelLimit: 4.3,
  gustOn: 1, gustOff: 0.5, // m/s odchylki od sredniej: zdarzenie 'gust' i gotowosc na nastepne
};

/** Zdarzenia dla obrazu i dzwieku. Czyta i oproznia je flow.js, fizyka nigdy do nich nie zaglada. */
const emit = (s, type, data) => { s.events.push({ type, t: s.t, x: s.x, y: s.y, ...data }); };
const fallFrom = (s, cause) => { if (beginFall(s, cause)) emit(s, 'fall', { cause, dir: s.fallDir }); };

export function aero(attack) {
  const d = (attack - TUNING.bestAttack) / RAD;
  const lift = TUNING.liftArea * Math.exp(-((d / (d > 0 ? 25 : 21)) ** 2));
  const drag = TUNING.dragBase + TUNING.dragGain * Math.max(0, attack / TUNING.bestAttack) ** 1.7;
  return { lift, drag };
}

/** Jakosc wybicia 0..1; tau = ile sekund przed progiem wcisnieto wybicie. */
export function takeoffQuality(tau) {
  if (tau === null) return 0;
  const e = tau - TUNING.pushIdeal;
  return Math.exp(-((e / (e > 0 ? TUNING.pushEarly : TUNING.pushLate)) ** 2));
}

export function createJump(hill, wind, { gate = 1, assist = 0, startTime = 0 } = {}) {
  const start = hill.inrunAt(hill.gateU(gate));
  return {
    hill, wind, gate, assist, clock: startTime,
    phase: 'gate', t: 0, x: start.x, y: start.y, vx: 0, vy: 0,
    u: hill.gateU(gate), v: 0, pitch: -start.angle, spin: 0, attack: 0, gamma: 0,
    pushT: null, tau: null, takeoff: 0, takeoffSpeed: 0,
    landing: null, landT: 0, airTime: 0, height: 0, maxHeight: 0,
    distance: 0, windSum: 0, windNow: wind.at(startTime, start.x), gusting: false, wobble: 0, deviation: 0, impact: 0, landedT: 0, fall: null, fallDir: 0,
    lean: 0, done: false, events: [],
  };
}

export function release(s) {
  if (s.phase !== 'gate') return;
  s.phase = 'inrun';
  emit(s, 'release');
}
export function push(s) {
  if (s.phase === 'inrun' && s.pushT === null) {
    s.pushT = s.t;
    emit(s, 'push', { tau: s.u / Math.max(s.v, 1) }); // przewidywany czas do progu
  } else if (s.phase === 'flight' && s.pushT === null && s.airTime < 0.1) {
    // spozniony odruch za progiem: zostaje ulamek mocy
    s.pushT = s.t;
    s.tau = -s.airTime;
    s.takeoff = takeoffQuality(s.tau);
    s.vy += TUNING.pushSpeed * s.takeoff;
    emit(s, 'push', { tau: s.tau });
  }
}
export function prepareLanding(s, type) {
  if (s.phase !== 'flight' || s.landing || s.airTime <= 0.4) return;
  s.landing = type;
  emit(s, 'prepare', { landing: type });
}

/** lean: -1 (do przodu) .. 1 (do tylu) */
export function step(s, lean = 0) {
  if (s.done) return;
  s.clock += DT;
  s.windNow = s.wind.at(s.clock, s.x);
  if (s.phase === 'gate') return;
  s.t += DT;
  s.lean = clamp(lean, -1, 1);
  noteGust(s);
  if (s.phase === 'inrun') stepInrun(s);
  else if (s.phase === 'flight') stepFlight(s);
  else stepOutrun(s);
}

function noteGust(s) {
  const off = Math.abs(s.windNow - s.wind.mean);
  if (!s.gusting && off > TUNING.gustOn) emit(s, 'gust', { wind: s.windNow, windUp: s.windUp ?? 0 });
  s.gusting = off > (s.gusting ? TUNING.gustOff : TUNING.gustOn);
}

function stepInrun(s) {
  const p = s.hill.inrunAt(s.u);
  const up = s.pushT !== null ? clamp((s.t - s.pushT) / 0.3, 0, 1) : 0;
  const area = TUNING.crouchArea + (TUNING.standArea - TUNING.crouchArea) * up;
  const normal = G * Math.cos(p.angle) + (p.curved ? (s.v * s.v) / s.hill.inrunRadius : 0);
  s.v += (G * Math.sin(p.angle) - TUNING.inrunFriction * normal - (0.5 * RHO * area * s.v * s.v) / MASS) * DT;
  s.v = Math.max(s.v, 0.2);
  s.u -= s.v * DT;
  if (s.u > 0) {
    const q = s.hill.inrunAt(s.u);
    s.x = q.x; s.y = q.y; s.pitch = -q.angle;
    s.vx = s.v * Math.cos(q.angle); s.vy = -s.v * Math.sin(q.angle);
    return;
  }
  const a = s.hill.inrunAt(0).angle;
  s.tau = s.pushT === null ? null : s.t - s.pushT;
  s.takeoff = takeoffQuality(s.tau);
  const jump = TUNING.pushSpeed * s.takeoff;
  s.takeoffSpeed = s.v;
  s.x = 0; s.y = 0;
  s.vx = s.v * Math.cos(a) + jump * Math.sin(a);
  s.vy = -s.v * Math.sin(a) + jump * Math.cos(a);
  s.pitch = 9 * RAD;
  // wybicie za wczesne podrywa narty, spoznione rzuca do przodu
  s.spin = s.tau === null ? -0.12 : clamp((s.tau - TUNING.pushIdeal) * 1.2, -0.3, 0.3);
  s.phase = 'flight';
  emit(s, 'takeoff', { quality: s.takeoff, speed: s.takeoffSpeed });
}

function stepFlight(s) {
  const { hill } = s;
  s.airTime += DT;
  const slope = hill.slope(Math.max(s.x, 1));
  const ax = s.vx + s.windNow * Math.cos(slope);
  const ay = s.vy - s.windNow * Math.sin(slope);
  const speed2 = ax * ax + ay * ay;
  const speed = Math.sqrt(speed2);
  s.gamma = Math.atan2(-ay, ax);
  s.attack = s.pitch + s.gamma;
  const { lift, drag } = aero(s.attack);
  const prep = s.landing ? clamp((s.landT += DT) / 0.35, 0, 1) : 0;
  const q = (0.5 * RHO * speed2) / MASS;
  const L = q * lift * (1 - 0.3 * prep);
  const D = q * drag * (1 + 0.3 * prep);
  s.vx += ((-D * ax - L * ay) / speed) * DT;
  s.vy += ((-D * ay + L * ax) / speed - G) * DT;
  s.x += s.vx * DT;
  s.y += s.vy * DT;

  // Balans: powietrze samo odchyla cialo od rownowagi, zawodnik to kontruje
  const off = s.attack - TUNING.bestAttack;
  const gust = (s.windNow - s.wind.mean) * TUNING.gustKick;
  const help = s.assist ? -s.assist * (3.4 * off + 1.2 * s.spin) : 0;
  const power = speed2 / 700;
  s.spin += (TUNING.instability * off * power + gust + help + TUNING.control * s.lean - TUNING.damping * s.spin) * DT * (1 - 0.6 * prep);
  s.pitch += s.spin * DT;

  s.windSum += s.windNow * DT;
  if (!s.landing && s.airTime > 0.6) {
    s.wobble += Math.abs(s.spin) * DT;
    s.deviation += Math.max(0, Math.abs(off) - 6 * RAD) * DT;
  }
  if (s.attack < TUNING.tumbleAttack && s.airTime > 0.5) fallFrom(s, 'tumble');
  if (s.attack > TUNING.stallAttack) fallFrom(s, 'stall');

  const ground = hill.surface(s.x);
  s.height = s.y - ground;
  s.maxHeight = Math.max(s.maxHeight, s.height);
  s.distance = hill.distanceAt(s.x);
  if (s.height <= 0) touchDown(s);
}

function touchDown(s) {
  const a = s.hill.slope(s.x);
  const vn = Math.max(0, -(s.vx * Math.sin(a) + s.vy * Math.cos(a)));
  s.impact = (vn * vn) / (2 * G); // rownowazna wysokosc upadku
  s.v = s.vx * Math.cos(a) - s.vy * Math.sin(a);
  s.y = s.hill.surface(s.x);
  s.distance = Math.round(s.hill.distanceAt(s.x) * 2) / 2;
  if (!s.landing || s.landT < TUNING.minPrep) fallFrom(s, 'unprepared');
  else {
    if (s.landing === 'telemark' && s.landT < TUNING.telemarkPrep) s.landing = 'parallel';
    const limit = s.landing === 'telemark' ? TUNING.telemarkLimit : TUNING.parallelLimit;
    if (s.impact > limit) fallFrom(s, 'impact');
  }
  s.phase = s.fall ? 'crash' : 'outrun';
  emit(s, 'touchdown', { impact: s.impact, landing: s.landing, distance: s.distance });
}

function stepOutrun(s) {
  s.landedT += DT;
  const a = s.hill.slope(s.x);
  const braking = s.phase === 'crash' ? slideFriction(s) : s.x > s.hill.flatX - 5 ? 0.32 : 0.05;
  const before = s.v;
  s.v += (G * Math.sin(a) - braking * G * Math.cos(a) - (0.5 * RHO * 0.6 * s.v * s.v) / MASS) * DT;
  if (before > 0 && s.v <= 0.3) { s.v = 0; emit(s, 'stop'); }
  s.x = Math.min(s.x + s.v * Math.cos(a) * DT, s.hill.endX - 3);
  s.y = s.hill.surface(s.x);
  s.pitch = -a;
  if ((s.v === 0 && s.landedT > 2) || s.landedT > 14) s.done = true;
}

export const averageWind = (s) => (s.airTime > 0 ? s.windSum / s.airTime : 0);
/** Sekundy do kontaktu ze stokiem przy obecnym torze. */
export function timeToGround(s) {
  const a = s.hill.slope(s.x);
  const closing = -(s.vy + s.vx * Math.tan(a));
  return closing > 0.2 ? s.height / closing : 99;
}
