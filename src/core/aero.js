// Wybicie i sily w powietrzu: czyste funkcje bez stanu.
import { clamp, lerp } from './hill.js';
import { G, RAD, TUNING } from './tuning.js';

export const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };

/** Ile prostowania zdazyl zrobic skoczek po czasie t od rozpoczecia wybicia, 0..1. */
export const extension = (t) => Math.sin((Math.PI / 2) * clamp(t / TUNING.pushIdeal, 0, 1)) ** 2;

/** Ile z pelnego odbicia zostaje skoczkowi, ktory wisi juz nad stolem. left: jaka czesc predkosci w gore jeszcze ma; ujemna, gdy opada. */
export const hung = (left) => left - TUNING.early * clamp(1 - left - (TUNING.spare * G) / TUNING.pushSpeed, 0, 1);

/** Jakosc wybicia 0..1: ile z pelnego odbicia zostaje na progu. tau = ile sekund przed progiem zaczelo sie wybicie; null = brak. */
export function takeoffQuality(tau) {
  if (tau === null || tau <= 0) return 0;
  // spoznione: na progu ruch jest niedokonczony. Za wczesne: skoczek juz wisi nad rozbiegiem i opada, zanim skonczy sie stol
  const off = tau - TUNING.pushIdeal;
  return Math.max(0, off <= 0 ? Math.min(extension(tau), 1 - TUNING.late * (-off - TUNING.spare)) : hung(1 - (off * G) / TUNING.pushSpeed));
}

/** Obrot nadany na progu (rad/s): za wczesnie podrywa dzioby, spoznienie rzuca do przodu. */
export function takeoffSpin(tau) {
  if (tau === null) return TUNING.noSpin;
  const e = tau - TUNING.pushIdeal;
  return TUNING.goodSpin + (e > 0 ? Math.min(TUNING.earlyMost, e * TUNING.earlySpin) : e * TUNING.lateSpin - Math.max(0, -e - 0.1) * TUNING.lateDive);
}

const polar = ([a, b, c], x) => a + b * x + c * x * x;
/**
 * Powierzchnie nosna i oporu w m2.
 * deep: 0..1, jak gleboko tulow zszedl miedzy narty, spread: o ile szersze niz zwykle jest V (rad)
 * attack: kat natarcia nart, body: kat miedzy cialem a nartami, open: rozlozenie V 0..1, prep: przygotowanie do ladowania 0..1
 */
export function aero(attack, body = TUNING.bestBody, open = 1, prep = 0, { deep = 0, spread = 0 } = {}) {
  const T = TUNING, a = attack / RAD, up = Math.sin(clamp(body - T.bestBody, 0, 1.4)) ** 2;
  // poza zakresem pomiaru: pod prad z gory narty dociskaja, a powyzej 50 stopni nosnosc sie zrywa
  const x = clamp(a, 8, 50), stall = Math.exp(-((Math.max(0, a - 50) / 26) ** 2));
  // cialo to plyta ustawiona do pradu pod katem natarcia nart plus swoim wlasnym: kazdy stopien wyzej to wiekszy przekroj, a nosnosc przy tych katach prawie stoi w miejscu
  const from = clamp(attack, 0, 0.96), face = Math.sin(clamp(from + body, 0, Math.PI / 2)) ** 2 - Math.sin(from + T.bestBody) ** 2;
  const lift = (a < 8 ? lerp(-0.35, polar(T.liftPolar, 8), clamp((a + 14) / 22, 0, 1)) : polar(T.liftPolar, x) * stall) * T.liftScale;
  const drag = polar(T.dragPolar, Math.max(6, Math.min(85, Math.abs(a)))) * T.dragScale;
  return { lift: lift * (0.5 + 0.5 * open) * (1 - T.liftBody * up) * (1 + T.flareLift * prep) * (1 + T.deepLift * deep) * (1 + T.vee.lift * spread), drag: Math.max(0.05, drag + T.dragBody * lerp(T.bodyShut, 1, open) * (face < 0 ? T.flat * face : face)) + T.dragFlat * (1 - open) };
}
