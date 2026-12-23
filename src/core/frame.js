// Migawka skoku: jedyne, co widza skoczek, kamery, efekty, dzwiek, UI i powtorka.
// Pola i jednostki opisuje docs/INTERFEJSY.md. Czego fizyka jeszcze nie liczy, dostaje wartosc neutralna.
import { timeToGround } from './physics.js';
import { lerp } from './hill.js';

const RIGID = { l: { tip: 0, tail: 0 }, r: { tip: 0, tail: 0 } };
const FAR = 99;

export function frameOf(s, ski = RIGID) {
  const { phase } = s, gate = phase === 'gate', flying = phase === 'flight', landed = phase === 'outrun' || phase === 'crash';
  const slope = gate || phase === 'inrun' ? s.hill.inrunAt(s.u).angle : s.hill.slope(Math.max(s.x, 1));
  // po ladowaniu fizyka prowadzi tylko predkosc wzdluz stoku
  const vx = gate ? 0 : landed ? s.v * Math.cos(slope) : s.vx, vy = gate ? 0 : landed ? -s.v * Math.sin(slope) : s.vy;
  return {
    t: s.t, phase, x: s.x, y: s.y, vx, vy, speed: Math.hypot(vx, vy),
    pitch: s.pitch, spin: s.spin, slope, attack: s.attack, gamma: s.gamma,
    lean: s.lean, balance: s.balance ?? 0,
    pushed: s.pushT !== null, pushAge: s.pushT === null ? 0 : s.t - s.pushT, takeoff: s.takeoff,
    air: s.airTime, height: flying ? s.height : 0, ttg: flying ? timeToGround(s) : landed ? 0 : FAR,
    distance: s.distance, landing: s.landing, landAge: s.landT + s.landedT,
    landedT: s.landedT, impact: s.impact, load: s.load ?? 1,
    wind: s.windNow, windUp: s.windUp ?? 0,
    ski: { l: { ...ski.l }, r: { ...ski.r } },
    fall: s.fall && { cause: s.fall, dir: s.fallDir, t: s.fallT ?? (phase === 'crash' ? s.landedT : 0), spin: s.fallSpin ?? s.spin, speed: landed ? s.v : Math.hypot(vx, vy) },
    u: s.u,
  };
}

// Pola liczbowe, ktore przy zmianie fazy skacza: wtedy nie ma czego mieszac
const STEPPED = new Set(['distance', 'takeoff', 'impact', 'pitch', 'spin', 'slope', 'attack', 'gamma', 'vx', 'vy', 'speed', 'ttg', 'height', 'load', 'balance']);

/** Stan miedzy a i b, k 0..1. Przy zmianie fazy pola dyskretne i skokowe pochodza z b. */
export function mixFrames(a, b, k) {
  const same = a.phase === b.phase, out = { ...b };
  for (const key in b) {
    if (typeof b[key] !== 'number' || typeof a[key] !== 'number') continue;
    if (same || !STEPPED.has(key)) out[key] = lerp(a[key], b[key], k);
  }
  const side = (p, q) => ({ tip: lerp(p.tip, q.tip, k), tail: lerp(p.tail, q.tail, k) });
  out.ski = { l: side(a.ski.l, b.ski.l), r: side(a.ski.r, b.ski.r) };
  if (b.fall) out.fall = a.fall ? { ...b.fall, t: lerp(a.fall.t, b.fall.t, k), spin: lerp(a.fall.spin, b.fall.spin, k), speed: lerp(a.fall.speed, b.fall.speed, k) } : { ...b.fall };
  return out;
}
