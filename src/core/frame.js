// Migawka skoku: jedyne, co widza skoczek, kamery, efekty, dzwiek, UI i powtorka.
// Pola i jednostki opisuje docs/INTERFEJSY.md. Czego fizyka jeszcze nie liczy, dostaje wartosc neutralna.
import { timeToGround } from './physics.js';
import { lerp } from './hill.js';
import { ARCADE_TUNING, TUNING } from './tuning.js';
import { bitsFrom, capFrom, pointsFrom, turnsFrom } from './ragdoll.js';
import { skiAim } from './ski.js';

/** Bez symulacji nart: proste, pod katem, ktorego chce skoczek. */
const rigid = (s) => ({ l: { tip: 0, tail: 0, turn: skiAim(s, 'l') }, r: { tip: 0, tail: 0, turn: skiAim(s, 'r') } });
const FAR = 99;

export function frameOf(s, ski = null) {
  const { phase } = s, gate = phase === 'gate', flying = phase === 'flight', landed = phase === 'outrun' || phase === 'crash';
  const slope = gate || phase === 'inrun' ? s.hill.inrunAt(s.u).angle : s.hill.floorSlope(s.x);
  // po ladowaniu fizyka prowadzi tylko predkosc wzdluz stoku
  const vx = gate ? 0 : landed ? s.v * Math.cos(slope) : s.vx, vy = gate ? 0 : landed ? -s.v * Math.sin(slope) : s.vy;
  return {
    t: s.t, phase, x: s.x, y: s.y, vx, vy, speed: Math.hypot(vx, vy),
    pitch: s.pitch + (flying ? s.flap : 0), spin: s.spin, body: s.body, vOpen: s.open, vL: s.veeL, vR: s.veeR, deep: s.deep / TUNING.deep, slope, attack: s.attack, gamma: s.gamma,
    lean: s.lean, balance: s.balance,
    pushed: s.pushT !== null, pushAge: s.pushT === null ? 0 : s.t - s.pushT, takeoff: s.takeoff,
    air: s.airTime, height: flying ? s.height : 0, ttg: flying ? timeToGround(s) : landed ? 0 : FAR,
    distance: s.distance, landing: s.landing, landAge: s.landT + s.landedT,
    landedT: s.landedT, swerve: s.swerve, impact: s.impact, dip: s.dip, squat: s.squat, load: s.load, safe: s.safe,
    wind: s.windNow, windUp: s.windUp, windSide: flying ? s.windSide : 0, gust: flying ? s.gust : 0, rise: flying ? s.windUp - s.upMean : 0, // gust i rise: o ile teraz wieje mocniej niz przed chwila, wzdluz stoku i w gore
    ski: ski?.was || (ski && s.doll) ? { l: { ...ski.l }, r: { ...ski.r } } : rigid(s),
    // upadek: polozenia stawow wzgledem (x, y), turns: obroty pietnastu czesci (PARTS w ragdoll.js, po cztery liczby), free: wypiete narty, hit: predkosc ostatniego uderzenia ciala w snieg (m/s), cichnie w 0,05 s; nowe uderzenie to wzrost, up: ile srodek ciala jest nad stokiem
    // slam: m/s w glab sniegu przy pierwszym zetknieciu (0: jeszcze leci), torn: to samo dla stroju i gogli (0: uszkodzenia wylaczone), broken: gdzie pekla narta (m od buta; dziob i tyl lewej, dziob i tyl prawej, 0: cala), bits: oderwane kawalki wedlug BITS w wreck.js, breach i tree: wyrwa w bandzie i drzewo, w ktore uderzylo cialo ({ side, x, v, age }, wyrwa od from do to), limp: cialo leci bezwladnie, cap: zerwany kask (polozenie i obrot, null: na glowie), hits: mocniejsze uderzenia o snieg od poczatku upadku, lista wspolna dla wszystkich klatek, wiec bierz z niej tylko te z t do fall.t
    fall: s.fall && { cause: s.fall, dir: s.fallDir, t: s.fallT, spin: s.fallSpin, speed: landed ? s.v : Math.hypot(vx, vy), hit: s.doll.felt ?? 0, up: s.bounce, z: s.doll.com[2], free: [...s.doll.free], slam: s.slam, torn: s.ruin.damage ? s.slam : 0, broken: [...s.doll.broken], bits: bitsFrom(s.doll, s.x, s.y), snap: s.doll.snap ?? null, cap: capFrom(s.doll, s.x, s.y), breach: s.doll.breach && { ...s.doll.breach }, tree: s.doll.tree && { ...s.doll.tree }, limp: s.doll.limp, hits: s.doll.hits, points: pointsFrom(s.doll, s.x, s.y), turns: turnsFrom(s.doll) },
    cracks: s.ruin.breaks ? s.cracks : null, // plan pekniec, zeby obraz przygotowal przyciete narty przed skokiem
    hole: s.hole && { ...s.hole }, // lej po uderzeniu z duzej wysokosci: srodek, glebokosc, polosie, czas powstawania i wiek (wreck.js)
    u: s.u,
    // trudne sterowanie i arcade; w zwyklym skoku zera
    pro: s.pro || !!s.wind.tilt, arcade: s.arcade, steer: s.steer, side: s.side, held: s.loadT !== null && s.pushT === null && phase === 'inrun' ? s.t - s.loadT : null,
    front: s.front, back: s.back,
    storm: !!s.wind.mad && s.ruin.damage, // wiatr ponad skale z wlaczonymi uszkodzeniami: przewraca drzewa
    trick: s.trick?.kind ?? null, turn: s.turn, barrel: s.barrel, yaw: s.yaw, grab: !!s.trick?.grab, tricks: s.tricks.length, gusts: s.gusts, boost: s.gustT > 0 ? Math.sin((Math.PI * s.gustT) / ARCADE_TUNING.gustTime) : 0,
  };
}

// Pola liczbowe, ktore przy zmianie fazy skacza: wtedy nie ma czego mieszac
const STEPPED = new Set(['distance', 'takeoff', 'impact', 'pitch', 'spin', 'slope', 'attack', 'gamma', 'vx', 'vy', 'speed', 'ttg', 'height', 'load', 'balance', 'tricks', 'gusts']);

/** Stan miedzy a i b, k 0..1. Przy zmianie fazy pola dyskretne i skokowe pochodza z b. */
export function mixFrames(a, b, k) {
  const same = a.phase === b.phase, out = { ...b };
  for (const key in b) {
    if (typeof b[key] !== 'number' || typeof a[key] !== 'number') continue;
    if (same || !STEPPED.has(key)) out[key] = lerp(a[key], b[key], k);
  }
  const side = (p, q) => ({ tip: lerp(p.tip, q.tip, k), tail: lerp(p.tail, q.tail, k), turn: lerp(p.turn, q.turn, k) });
  out.ski = { l: side(a.ski.l, b.ski.l), r: side(a.ski.r, b.ski.r) };
  if (a.hole && b.hole) out.hole = { ...b.hole, age: lerp(a.hole.age, b.hole.age, k) };
  if (b.fall) out.fall = a.fall ? { ...b.fall, t: lerp(a.fall.t, b.fall.t, k), spin: lerp(a.fall.spin, b.fall.spin, k), speed: lerp(a.fall.speed, b.fall.speed, k), up: lerp(a.fall.up, b.fall.up, k), z: lerp(a.fall.z, b.fall.z, k), points: b.fall.points.map((p, i) => lerp(a.fall.points[i], p, k)), cap: a.fall.cap && b.fall.cap ? b.fall.cap.map((v, i) => lerp(a.fall.cap[i], v, k)) : b.fall.cap, bits: a.fall.bits && b.fall.bits ? b.fall.bits.map((v, i) => lerp(a.fall.bits[i], v, k)) : b.fall.bits, turns: b.fall.turns.map((q, i) => lerp(a.fall.turns[i], q, k)) } : { ...b.fall };
  return out;
}
