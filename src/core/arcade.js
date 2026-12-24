// Fizyka arcade: salta zamiast upadkow w powietrzu i podmuch na zadanie. Zwykly skok nigdy tu nie zaglada.
import { smooth } from './aero.js';
import { emit } from './events.js';
import { DT, ARCADE_TUNING as A } from './tuning.js';

const TURN = 2 * Math.PI;
/** Kierunki obrotu: salto w tyl i w przod wokol osi barkow, beczka wokol osi lotu. */
export const TRICKS = { back: { turn: 1 }, front: { turn: -1 }, right: { barrel: 1 }, left: { barrel: -1 } };

export function beginTrick(s, kind) {
  if (!s.arcade || s.phase !== 'flight' || s.trick || s.fall || s.airTime < 0.35) return false;
  s.trick = { kind, t: 0, turn: s.turn, barrel: s.barrel };
  return true;
}
/** Figura w locie na zadanie. kind: back | front | left | right */
export function trick(s, kind) { if (beginTrick(s, kind)) emit(s, 'trick', { kind }); }
/** Ulamek obrotu 0..1. Bez obrotu 1. */
export const trickDone = (s) => (s.trick ? smooth(s.trick.t / A.trickTime) : 1);

/** Jeden krok obrotu. Zwraca nazwe figury w chwili, gdy sie skonczyla. */
export function spinTrick(s) {
  const { trick } = s, way = TRICKS[trick.kind];
  trick.t += DT;
  const k = trickDone(s);
  s.turn = trick.turn + (way.turn ?? 0) * TURN * k; s.barrel = trick.barrel + (way.barrel ?? 0) * TURN * k;
  if (trick.t < A.trickTime) return null;
  s.trick = null; s.tricks.push(trick.kind);
  s.gusts = Math.min(A.gusts, s.gusts + 1);
  return trick.kind;
}

/** Punkty za figury: kazda kolejna warta wiecej, powtorzona w tym samym skoku polowe. */
export function trickPoints(tricks) {
  let points = 0;
  tricks.forEach((kind, i) => { points += (10 + 4 * i) * (tricks.indexOf(kind) === i ? 1 : 0.5); });
  return Math.round(points * 10) / 10;
}
