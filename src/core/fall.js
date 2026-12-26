// Upadek: przyczyna, kierunek i chwila, w ktorej skok przejmuje cialo z ragdoll.js. Bez grafiki i bez losowania.
import { createRagdoll, stepLoose, stepRagdoll } from './ragdoll.js';
import { clamp, lerp } from './hill.js';
import { skiAim } from './ski.js';
import { DT, PRO_TUNING, RAD } from './tuning.js';

// dir: -1 przez dzioby (do przodu), 1 na plecy (do tylu); null = tam, gdzie skoczek juz lecial
const DIRECTION = { tumble: -1, stall: 1, unprepared: -1, early: -1, impact: 1, balance: null, blown: 1, side: null, trick: null };
const STILL = 0.35, LONGEST = 16; // s bez ruchu, po ktorych cialo lezy, i najdluzsza wywrotka

/** Katy lezacego skoczka do nart (stopnie) z kata ciala: nogi i tulow. Ponizej LOWEST nogi oparly sie juz o kostki, wiec dalej sklada sie sam tulow. */
export function lying(body) {
  const up = body - 16, high = Math.max(0, up), under = Math.min(0, body - LOWEST);
  return { legs: Math.max(LOWEST + 1, body + 1) + 0.2 * under, torso: -1.5 + up * 0.3 + high * high * 0.0097 + under * 1.4 };
}
const LOWEST = 8;

/** Jak skoczek jest ulozony w chwili upadku; te same katy rysuje jumper/poses.js. */
function figureOf(s) {
  if (s.phase === 'outrun') { const a = -s.hill.floorSlope(s.x); return { ski: a, legs: a + (86 - 8 * s.balance) * RAD, reach: 0.775 - Math.min(0.24, s.dip), torso: a + (72 + 16 * s.balance) * RAD }; }
  const lie = s.pitch + s.flap + s.turn, prep = s.landing ? clamp(s.landT / 0.35, 0, 1) : 0, figure = lying((s.body - prep * 40 * RAD) / RAD), slope = s.hill.floorSlope(s.x);
  const ski = s.height > 0 ? lie : clamp(skiAim(s), -slope - 3 * RAD, -slope + 3 * RAD); // przy ziemi snieg zdazyl juz polozyc narty prawie plasko
  return { ski, legs: lie + lerp(figure.legs, 88, prep) * RAD, reach: 0.847, torso: lie + lerp(figure.torso, 58, prep) * RAD };
}

/** Zapisuje pierwsza przyczyne upadku i oddaje cialo fizyce zderzen. Zwraca true tylko wtedy, gdy upadek wlasnie sie zaczal. */
export function beginFall(s, cause) {
  if (s.fall) return false;
  s.fall = cause;
  s.fallDir = DIRECTION[cause] ?? (cause === 'trick' ? (s.trick.to[0] > s.trick.from[0] ? 1 : -1) : s.balance < 0 ? -1 : 1);
  s.fallT = 0;
  s.fallSpin = s.spin;
  const riding = s.phase === 'outrun', a = s.hill.floorSlope(s.x), { side } = s;
  s.doll = createRagdoll({
    ruin: s.ruin, cracks: s.cracks, hill: s.hill, x: s.x, y: s.y, vx: riding ? s.v * Math.cos(a) : s.vx, vy: riding ? -s.v * Math.sin(a) : s.vy, figure: figureOf(s),
    spin: (riding ? 1.2 * s.spin + 1.6 * s.fallDir : s.spin) + (s.trick ? clamp(0.6 * s.trick.v[0], -7, 7) : 0),
    bank: s.barrel + side * PRO_TUNING.bank + 0.07 * Math.sin(5 * s.x), open: riding ? 0 : s.open * (s.landing ? 0.3 : 1), vee: riding ? [0, 0] : [s.veeL, s.veeR], twist: 2 * side + 1.2 * s.fallDir * Math.sin(7 * s.x) + (s.trick ? clamp(0.6 * s.trick.v[1], -7, 7) : 0), yaw: s.yaw, wind: s.trick ? clamp(0.6 * s.trick.v[2], -7, 7) : 0, // kazdy przewraca sie troche inaczej, ale ten sam skok zawsze tak samo
  });
  if (s.distance < s.hill.distanceAt(s.hill.endX) - 20) s.doll.end = s.hill.endX - 2;
  return true;
}

/** Krok przewracajacego sie ciala. along: wiatr pod stok, up: prad w gore. Zwraca true w chwili pierwszego dotkniecia sniegu. */
export function stepFall(s, along, up) {
  const r = s.doll, { hill } = s, air = s.phase === 'flight', a = hill.floorSlope(s.x), { vx, vy } = r; // predkosc sprzed zderzenia
  s.fallT += DT;
  if (s.stopped === false) stepRagdoll(r, hill, air ? [-along * Math.cos(a), along * Math.sin(a) + up, s.windSide] : [0, 0, 0]);
  const k = air ? Math.exp(-s.fallT / 0.25) : 0; // tor prowadza najpierw stopy, a po chwili srodek ciala
  if (air) { s.airTime += DT; s.x = r.com[0] - r.feet[0] * k; s.y = r.com[1] - r.feet[1] * k; s.vx = r.vx; s.vy = r.vy; } else { s.landedT += DT; s.slip *= Math.exp(-DT / 0.25); s.x = r.com[0] - s.slip; }
  if (air && r.contact && (s.fall !== 'early' || r.com[1] - hill.floor(Math.max(0, r.com[0])) < 1.2)) { // kto spada z progu, ten ociera sie jeszcze o krawedz stolu
    s.vx = vx; s.vy = vy; return true; }
  if (air) return false;
  const now = hill.floorSlope(s.x);
  s.y = hill.floor(s.x); s.pitch = -now; s.bounce = Math.max(0, r.com[1] - s.y - 0.4);
  s.v = Math.max(0, r.vx * Math.cos(now) - r.vy * Math.sin(now));
  s.load += (1 + r.hit * 0.35 - s.load) * Math.min(1, (r.hit > 0 ? 200 : 9) * DT);
  if (s.stopped === false && (r.calm > STILL || s.landedT > LONGEST)) { s.stopped = true; s.v = 0; }
  else if (s.stopped !== false) { s.v = 0; if (stepLoose(r, hill, [0, 0, 0]) && s.landedT > 2) s.done = true; } // narta albo kawalek w powietrzu doleci na snieg takze wtedy, gdy cialo juz lezy
  return false;
}

/** Upadek na rozbiegu: cialo sunie po stole az za prog, a stamtad spada na bule jak kazdy, kto przewrocil sie w powietrzu. */
export function slideFall(s) {
  const r = s.doll, { hill } = s, k = Math.exp(-(s.fallT += DT) / 0.25);
  if (s.stopped === false) stepRagdoll(r, hill, [0, 0]);
  s.x = r.com[0] - r.feet[0] * k; s.y = r.com[1] - r.feet[1] * k; s.vx = r.vx; s.vy = r.vy; s.v = Math.hypot(r.vx, r.vy);
  s.load += (1 + r.hit * 0.35 - s.load) * Math.min(1, (r.hit > 0 ? 200 : 9) * DT);
  if (s.x >= 0) { s.u = 0; s.takeoffSpeed = s.v; s.fallSpin = 0; s.phase = 'flight'; return; }
  s.u = hill.underU(s.x); s.pitch = -hill.inrunAt(s.u).angle;
  if (r.calm > STILL || s.fallT > LONGEST) { s.stopped = true; s.v = s.vx = s.vy = 0; s.phase = 'crash'; s.slip = 0; } // za wolno, zeby dojechac do progu
}
