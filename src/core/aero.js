// Wybicie i sily w powietrzu: czyste funkcje bez stanu.
import { clamp } from './hill.js';
import { RAD, TUNING } from './tuning.js';

export const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };

/** Ile prostowania zdazyl zrobic skoczek po czasie t od rozpoczecia wybicia, 0..1. */
export const extension = (t) => Math.sin((Math.PI / 2) * clamp(t / TUNING.pushIdeal, 0, 1)) ** 2;

/** Jakosc wybicia 0..1. tau = ile sekund przed progiem zaczelo sie wybicie; null = brak. */
export function takeoffQuality(tau) {
  if (tau === null || tau <= 0) return 0;
  // spoznione: na progu ruch jest niedokonczony. Za wczesne: nogi sa juz proste i sila ucieka w powietrze
  return tau <= TUNING.pushIdeal ? extension(tau) : Math.exp(-(((tau - TUNING.pushIdeal) / TUNING.pushEarly) ** 2));
}

/** Obrot nadany na progu (rad/s): za wczesnie podrywa dzioby, spoznienie rzuca do przodu. */
export function takeoffSpin(tau) {
  if (tau === null) return -0.25;
  const e = tau - TUNING.pushIdeal;
  return e > 0 ? Math.min(0.35, e * 1.3) : e * 1.1 - Math.max(0, -e - 0.13) * 12;
}

/** Kat natarcia skoczka, ktory niczego nie dociska: zaraz po rozlozeniu V nizszy, potem rosnie do konca lotu. Kto kladzie sie na narty, leci kilka stopni nizej. */
export const bestAt = (t) => TUNING.attackOpen + (TUNING.attackLate - TUNING.attackOpen) * (1 - Math.exp(-Math.max(0, t - TUNING.attackFrom) / TUNING.attackRise));

/**
 * Powierzchnie nosna i oporu w m2.
 * attack: kat natarcia nart, best: wzorcowy w tej chwili lotu, body: kat miedzy cialem a nartami, open: rozlozenie V 0..1, prep: przygotowanie do ladowania 0..1
 */
export function aero(attack, body = TUNING.bestBody, open = 1, prep = 0, best = TUNING.bestAttack) {
  const d = (attack - best) / RAD, b = Math.max(0, body - TUNING.bestBody);
  const shape = Math.exp(-((d / (d > 0 ? TUNING.liftBack : TUNING.liftFront)) ** 2)) * Math.exp(-((b / (55 * RAD)) ** 2));
  // powietrze z gory: narty przestaja niesc i zaczynaja dociskac
  const side = clamp(attack / (8 * RAD), -1, 1);
  const lift = side * TUNING.liftArea * shape * (0.45 + 0.55 * open) * (1 + TUNING.flareLift * prep) * (1 + TUNING.liftLate * (best - TUNING.bestAttack));
  const drag = TUNING.dragBase + TUNING.dragGain * Math.max(0.1, 1 + (d > 0 ? TUNING.dragBack : TUNING.dragFront) * (attack - best) / TUNING.bestAttack) + TUNING.dragBody * Math.sin(b) ** 2;
  return { lift, drag };
}
