// Fizyka arcade: figury zamiast upadkow w powietrzu, laczenie ich w locie i podmuch na zadanie. Zwykly skok nigdy tu nie zaglada.
import { emit } from './events.js';
import { clamp } from './hill.js';
import { DT, ARCADE_TUNING as A } from './tuning.js';

const TURN = 2 * Math.PI, AXES = ['turn', 'barrel', 'yaw'];
/**
 * Figury: obroty wokol osi barkow (turn), osi lotu (barrel) i osi ciala (yaw), time: s na calosc, worth: punkty.
 * pose: figura bez obrotu, sama poza. Zwykle obroty zaczyna gracz, zlozone powstaja z polaczenia dwoch (JOIN).
 */
export const TRICKS = {
  back: { turn: 1 }, front: { turn: -1 }, right: { barrel: 1 }, left: { barrel: -1 }, heliR: { yaw: 1 }, heliL: { yaw: -1 },
  back2: { turn: 2, time: 1.5, worth: 22 }, front2: { turn: -2, time: 1.5, worth: 22 }, right2: { barrel: 2, time: 1.4, worth: 20 }, left2: { barrel: -2, time: 1.4, worth: 20 }, heliR2: { yaw: 2, time: 1.4, worth: 20 }, heliL2: { yaw: -2, time: 1.4, worth: 20 },
  back3: { turn: 3, time: 2.05, worth: 40 }, front3: { turn: -3, time: 2.05, worth: 40 },
  corkR: { turn: 1, barrel: 1, time: 1.3, worth: 18 }, corkL: { turn: 1, barrel: -1, time: 1.3, worth: 18 }, rodeoR: { turn: -1, barrel: 1, time: 1.3, worth: 18 }, rodeoL: { turn: -1, barrel: -1, time: 1.3, worth: 18 },
  fullR: { turn: 1, yaw: 1, time: 1.3, worth: 18 }, fullL: { turn: 1, yaw: -1, time: 1.3, worth: 18 }, mistyR: { turn: -1, yaw: 1, time: 1.3, worth: 18 }, mistyL: { turn: -1, yaw: -1, time: 1.3, worth: 18 },
  daffy: { pose: true, time: 0.8, worth: 8 }, spread: { pose: true, time: 0.7, worth: 7 }, superman: { pose: true, time: 0.8, worth: 8 }, grab: { pose: true, time: 0.75, worth: 8 },
};
/** Co wychodzi, gdy w trakcie figury gracz doda druga. */
const JOIN = {
  back: { back: 'back2', left: 'corkL', right: 'corkR', heliL: 'fullL', heliR: 'fullR' }, front: { front: 'front2', left: 'rodeoL', right: 'rodeoR', heliL: 'mistyL', heliR: 'mistyR' },
  left: { left: 'left2', back: 'corkL', front: 'rodeoL' }, right: { right: 'right2', back: 'corkR', front: 'rodeoR' }, heliL: { heliL: 'heliL2', back: 'fullL', front: 'mistyL' }, heliR: { heliR: 'heliR2', back: 'fullR', front: 'mistyR' },
  back2: { back: 'back3' }, front2: { front: 'front3' },
};
export const POSES = Object.keys(TRICKS).filter((k) => TRICKS[k].pose);
/** Kolejna poza, ktorej w tym skoku jeszcze nie bylo. */
export const nextPose = (s) => { const done = [...s.tricks.map((id) => readTrick(id).kind), s.trick?.kind, s.trick?.next]; return POSES.find((k) => !done.includes(k)) ?? POSES[s.tricks.length % POSES.length]; };
const timeOf = (kind) => TRICKS[kind].time ?? A.trickTime;

/** Zapis figury w wyniku: '+' z przodu: polaczona z poprzednia, '*' z tylu: z chwytem za narty. */
export const readTrick = (id) => ({ kind: id.replace(/[+*]/g, ''), linked: id.startsWith('+'), grab: id.endsWith('*') });

/** Od tej chwili obrot idzie gladko z obecnego kata i predkosci do konca figury. left: ile sekund zostalo. */
function plan(s, left) {
  const { trick } = s, way = TRICKS[trick.kind]; trick.p = 0; trick.left = left;
  trick.from = AXES.map((k) => s[k]); trick.rate = [...trick.v]; trick.to = AXES.map((k, i) => trick.base[i] + (way[k] ?? 0) * TURN);
}

export function beginTrick(s, kind) {
  if (!s.arcade || s.phase !== 'flight' || s.trick || s.fall || s.airTime < 0.35 || !TRICKS[kind]) return false;
  s.trick = { kind, t: 0, linked: s.linkT > 0, grab: false, next: null, v: [0, 0, 0], base: AXES.map((k) => s[k]) }; plan(s, timeOf(kind));
  return true;
}
/** Figura w locie na zadanie: jedna z TRICKS. W trakcie innej laczy sie z nia albo czeka, az tamta sie skonczy. */
export function trick(s, kind) {
  const now = s.trick;
  if (!now) { if (beginTrick(s, kind)) emit(s, 'trick', { kind, linked: s.trick.linked }); return; }
  if (s.fall || !TRICKS[kind]) return;
  if (TRICKS[kind].pose && !TRICKS[now.kind].pose && grab(s)) return; // w obrocie poza to najpierw chwyt, a kto juz trzyma, dostanie ja po obrocie
  const both = JOIN[now.kind]?.[kind];
  if (both && now.t < timeOf(now.kind) * A.joinBy) { now.kind = both; plan(s, timeOf(both) - now.t); emit(s, 'joined', { kind: both }); } else now.next = kind;
}
/** Chwyt za narty w trakcie obrotu: wiecej punktow, ale obrot konczy sie pozniej. */
export function grab(s) {
  const now = s.trick; if (!now || now.grab || s.fall || TRICKS[now.kind].pose || now.p > 0.6) return false;
  now.grab = true; plan(s, now.left * (1 - now.p) + A.grabTime); emit(s, 'joined', { kind: now.kind, grab: true });
  return true;
}
/** Ile brakuje do ladowania na nogi: 1 to cialo znowu prosto. Bez figury 1. */
export function trickDone(s) {
  const { trick } = s; if (!trick) return 1; if (TRICKS[trick.kind].pose) return trick.p;
  return clamp(1 - Math.max(...AXES.map((k, i) => Math.abs(trick.to[i] - s[k]))) / TURN, 0, 1);
}

/** Jeden krok figury. Zwraca jej zapis w chwili, gdy sie skonczyla. */
export function spinTrick(s) {
  const { trick } = s; trick.t += DT; trick.p = Math.min(1, trick.p + DT / trick.left);
  const p = trick.p, T = trick.left;
  AXES.forEach((k, i) => { // gladki obrot od obecnej predkosci do zera na koncu
    const a = trick.from[i], b = trick.to[i], m = trick.rate[i] * T, e = p * p * (3 - 2 * p), h = p * (1 - p) * (1 - p); s[k] = a + (b - a) * e + m * h;
    trick.v[i] = ((b - a) * 6 * p * (1 - p) + m * (1 - 4 * p + 3 * p * p)) / T;
  });
  if (p < 1) return null;
  const id = `${trick.linked ? '+' : ''}${trick.kind}${trick.grab ? '*' : ''}`; s.trick = null; s.tricks.push(id); s.linkT = A.link;
  if (!TRICKS[trick.kind].pose) s.gusts = Math.min(A.gusts, s.gusts + 1);
  if (trick.next) follow(s, trick.next);
  return id;
}
const follow = (s, kind) => { if (beginTrick(s, kind)) emit(s, 'trick', { kind, linked: true }); };

/** Co ile dala: { kind, linked, grab, combo: ktora w kombo, times: mnoznik, points }. Kazda kolejna warta wiecej, powtorzona w tym samym skoku polowe, polaczone mnoza sie. */
export function trickList(tricks) {
  const seen = new Set(); let combo = 0;
  return tricks.map((id, i) => {
    const { kind, linked, grab } = readTrick(id), again = seen.has(kind + grab); seen.add(kind + grab); combo = linked ? combo + 1 : 1; const times = Math.min(A.most, 1 + A.step * (combo - 1));
    return { kind, linked, grab, combo, times, points: Math.round(((TRICKS[kind]?.worth ?? 10) + 4 * i + (grab ? A.grabWorth : 0)) * (again ? 0.5 : 1) * times * 10) / 10 };
  });
}
export const trickPoints = (tricks) => Math.round(trickList(tricks).reduce((sum, t) => sum + t.points, 0) * 10) / 10;
