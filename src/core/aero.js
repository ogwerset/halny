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

/**
 * Powierzchnie nosna i oporu w m2.
 * attack: kat natarcia nart, body: kat miedzy cialem a nartami, open: rozlozenie V 0..1, prep: przygotowanie do ladowania 0..1
 */
export function aero(attack, body = TUNING.bestBody, open = 1, prep = 0) {
  const d = (attack - TUNING.bestAttack) / RAD, b = body - TUNING.bestBody;
  const shape = Math.exp(-((d / (d > 0 ? 25 : 21)) ** 2)) * Math.exp(-((b / (55 * RAD)) ** 2));
  // powietrze z gory: narty przestaja niesc i zaczynaja dociskac
  const side = clamp(attack / (8 * RAD), -1, 1);
  const lift = side * TUNING.liftArea * shape * (0.45 + 0.55 * open) * (1 - 0.12 * prep);
  const drag = TUNING.dragBase + TUNING.dragGain * Math.max(0, attack / TUNING.bestAttack) ** 1.7 + TUNING.dragBody * Math.sin(b) ** 2;
  return { lift, drag };
}
