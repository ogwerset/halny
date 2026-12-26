// Kontakt ze sniegiem i odjazd do linii upadku. Wynik zawsze wynika ze stanu skoku, nigdy z losowania.
import { clamp, lerp } from './hill.js';
import { smooth } from './aero.js';
import { trickDone } from './arcade.js';
import { sideOnSnow } from './pro.js';
import { bowl, makeHole } from './wreck.js';
import { slam } from './ragdoll.js';
import { ARCADE_TUNING, DT, G, MASS, PRO_TUNING, RAD, RHO, TUNING } from './tuning.js';

/** Jak bardzo stok ucieka spod nart: 1 na zeskoku, 0 na plaskim. from, to: stopnie nachylenia, miedzy ktorymi to przechodzi. */
const falls = (s, [from, to]) => smooth((s.hill.floorSlope(s.x) / RAD - from) / (to - from));

/** Ile metrow rownowaznego upadku skoczek teraz wytrzyma: typ, czas przygotowania i rownowaga. */
function landingHold(s) {
  const telemark = s.landing === 'telemark', full = telemark ? 0.44 : 0.34;
  const ready = smooth((s.landT - 0.09) / (full - 0.09));
  const crooked = Math.max(0.1, 1 - (s.soft ?? TUNING).offBalance * Math.abs(s.balance));
  // wykrok trzyma tylko na stoku: im blizej wybiegu, tym szybciej narty staja pod skoczkiem i tylna noga sie sklada
  const [least, slope] = telemark ? [TUNING.telemarkFlat, TUNING.telemarkSlope] : [TUNING.parallelFlat, TUNING.parallelSlope];
  return (telemark ? TUNING.telemarkHold : TUNING.parallelHold) * lerp(least, 1, falls(s, slope)) * (s.hill.giant ? TUNING.giantHold : 1) * ready * (s.pro ? Math.max(0.1, crooked - PRO_TUNING.offSide * s.side ** 2) : crooked);
}

/** Gleboki przysiad, tylko dwie nogi i tylko zwykla fizyka: tyle wytrzyma skoczek, ktory siada prawie na narty. Spoznione przygotowanie i krzywy lot kosztuja tu wiecej niz przy zwyklym ladowaniu. */
function squatHold(s) {
  if (s.soft || s.landing !== 'parallel') return 0;
  const T = TUNING, even = smooth((s.landT - 0.09) / 0.25) * Math.max(0, 1 - T.offBalance * Math.abs(s.balance)) * (s.pro ? Math.max(0, 1 - PRO_TUNING.offSide * s.side ** 2) : 1);
  return T.squatHold * lerp(T.squatFlat, 1, falls(s, T.parallelSlope)) * (s.hill.giant ? T.giantHold : 1) * even ** 1.5;
}

/**
 * Chory wiatr i arcade: ile z tego uderzenia dochodzi do nog. Gleboki snieg na stromym stoku splaszcza je do pewnej wysokosci, dalej juz nie nadaza,
 * a na plaskim nie pomaga wcale: tam cala predkosc w dol idzie w nogi. W arcade puch lezy wszedzie.
 */
function wildStrain(s) {
  const W = s.soft, slam = clamp(-s.windUp / W.slam, 0, 1), soft = W.cushion + (W.slamCushion - W.cushion) * slam, deep = s.arcade ? s.impact : Math.min(s.impact, W.most);
  const felt = lerp(s.impact, (deep * soft) / (deep + soft) + (s.impact - deep) * W.over, s.arcade ? 1 : falls(s, W.slope));
  return felt / Math.max(0.05, landingHold(s) * (s.landing === 'telemark' ? 1 - (1 - W.slamTelemark) * slam : 1));
}

/** Kto siedzi nisko, tym slabiej rzuca. */
const calmed = (s) => 1 - TUNING.squatCalm * smooth(s.squat / 0.3);

/** Zwraca przyczyne upadku albo null. Ustawia poczatek odjazdu. */
export function touchDown(s) {
  const a = s.hill.floorSlope(s.x);
  const vn = Math.max(0, -(s.vx * Math.sin(a) + s.vy * Math.cos(a)));
  s.impact = (vn * vn) / (2 * G); // rownowazna wysokosc upadku
  s.v = Math.max(0, s.vx * Math.cos(a) - s.vy * Math.sin(a));
  s.y = s.hill.floor(s.x);
  s.distance = Math.round(s.hill.distanceAt(s.x) * 2) / 2;
  s.load = 1 + vn * 1.1;
  s.dip = 0; s.dipV = 0.72 * vn; // reszte przejmuja kostki i wygiete narty
  s.slam = vn;
  if (s.fall) return null;
  if (s.trick && trickDone(s) < ARCADE_TUNING.done) return 'trick';
  if (!s.landing || s.landT < TUNING.minPrep) return 'unprepared';
  // za malo czasu na wykrok: skoczek laduje na dwie nogi
  if (s.landing === 'telemark' && (s.landT < TUNING.telemarkPrep || (s.pro && Math.abs(s.side) > PRO_TUNING.sideTelemark))) s.landing = 'parallel';
  const hold = Math.max(0.05, landingHold(s)), strain = s.soft ? wildStrain(s) : s.impact / hold, most = squatHold(s);
  s.strain = Math.min(strain, 1);
  if (strain >= 1 && s.impact >= most) return 'impact';
  const from = TUNING.squatFrom * hold; if (most > hold) s.squat = clamp((s.impact - from) / (most - from), 0, 1); // siada juz troche przed granica zwyklego ladowania
  // im blizej granicy, tym mocniej rzuca skoczkiem; strona wynika z tego, jak lecial
  // miekkie ladowanie nogi przejmuja w calosci
  const side = s.balance + 0.3 * s.spin >= 0 ? 1 : -1, kick = (s.soft ? s.soft.kickback : 1) * clamp((strain - 0.3) / 0.7, 0, 1) ** 2 * calmed(s);
  s.balance = clamp(0.4 * s.balance + side * 0.3 * kick, -0.8, 0.8);
  s.spin = side * TUNING.landingKick * kick;
  s.side *= 0.6; s.sideSpin *= 0.6;
  return null;
}

/** Po zetknieciu ze sniegiem, gdy juz wiadomo, czy skoczek ustal: z ogromnej wysokosci zostaje po nim lej, a po upadku takze polamany sprzet. */
export function digIn(s) {
  const { doll } = s, body = doll ? doll.com : [s.x, s.y, 0], x = Math.max(1, body[0]), a = s.hill.floorSlope(x);
  if (s.ruin.holes) s.hole = makeHole({ vn: s.slam, vt: s.vx * Math.cos(a) - s.vy * Math.sin(a), x, z: body[2], stands: !s.fall });
  if (doll) slam(doll, s.slam, s.hole);
}
/** Nogi przejmuja predkosc uderzenia jak amortyzator: siad, lekkie odbicie i spokoj. */
function bendLegs(s) {
  const hard = Math.max(0, s.slam - TUNING.legsFrom), w = (2 * Math.PI * TUNING.legsHz) / (1 + TUNING.legsGive * hard) / (1 + (s.dipV > 0 ? TUNING.squatGive : TUNING.squatRise) * smooth(s.squat / 0.6)), most = TUNING.legsMax + TUNING.squatDip * smooth(s.squat / 0.6);
  const damping = s.dipV > 0 ? TUNING.legsDamping : lerp(TUNING.legsDamping, 1, Math.min(1, hard / TUNING.legsRise)), end = 1 + 2 * (s.dip / most) ** 6; // przy koncu zakresu nogi twardnieja, zamiast stanac w miejscu
  s.dipV -= (w * w * end * s.dip + 2 * damping * w * s.dipV) * DT; s.dip += s.dipV * DT;
  if (s.dip > most) { s.dip = most; s.dipV = Math.min(0, s.dipV); }
}

/** Zwraca true, gdy skoczek stracil rownowage na odjezdzie. */
export function stepOutrun(s) {
  s.landedT += DT;
  bendLegs(s);
  const { hill } = s, a = hill.floorSlope(s.x), flat = s.x > hill.flatX - 5;
  // na plaskim narty jada na wprost, a gdy zwolnia, ida w poprzek i hamuja krawedziami
  const wants = flat && s.landedT > 1.6 ? TUNING.stopTurn * clamp((TUNING.stopAt - s.v) / 3, 0, 1) : 0, w = TUNING.stopRate;
  s.swerveV += (w * w * (wants - s.swerve) - 2 * w * s.swerveV) * DT; s.swerve += s.swerveV * DT;
  const across = Math.sin(s.swerve) ** 2, braking = flat ? TUNING.glide + (TUNING.skid - TUNING.glide) * across : 0.05;
  const before = s.v;
  s.v += (G * Math.sin(a) - braking * G * Math.cos(a) - (0.5 * RHO * 0.6 * s.v * s.v) / MASS) * DT;
  if (before > 0 && s.v <= 0.3) { s.v = 0; s.stopped = true; }
  // poza zbudowanym wybiegiem teren hamuje sam, wiec nikt nie jedzie w nieskonczonosc
  s.x += s.v * Math.cos(a) * DT;
  if (s.x > hill.endX - 3 && s.distance < hill.distanceAt(hill.endX) - 20) s.x = hill.endX - 3;
  s.y = hill.floor(s.x) - bowl(s.hole, s.x, 0);
  const bend = (hill.floorSlope(s.x) - a) / Math.max(1e-6, s.v * DT); // krzywizna stoku, ujemna w przejsciu
  s.load += (Math.cos(a) - (s.v * s.v * Math.min(0, Math.max(-0.05, bend))) / G - s.load) * Math.min(1, 9 * DT);
  s.pitch = -a;
  if ((s.v === 0 && s.landedT > 2) || s.landedT > 24) s.done = true;
  if (!s.safe && s.x > hill.fallLine && s.landedT > 1.5) s.safe = true;
  return balanceOnSnow(s);
}

function balanceOnSnow(s) {
  if (s.safe) { s.balance *= 1 - 3 * DT; s.spin *= 1 - 3 * DT; s.side *= 1 - 3 * DT; s.sideSpin *= 1 - 3 * DT; return false; }
  const { basin, outrunPull, outrunControl, outrunDamping } = TUNING, grip = s.soft ? s.soft.grip : 1, b = s.balance, pace = clamp(s.v / 25, 0.4, 1.3);
  const shake = TUNING.shake * s.strain * calmed(s) * Math.exp(-s.landedT * 0.5) + 0.35 * Math.max(0, s.load - 1);
  const bumps = shake * (Math.sin(s.x * 0.43) + 0.6 * Math.sin(s.x * 1.07 + 1.3));
  const help = -s.assist * (16 * b + 4 * s.spin);
  s.spin += (pace * (outrunPull * b * ((b / basin) ** 2 - 1) + bumps) + outrunControl * grip * s.lean + help - outrunDamping * s.spin) * DT;
  s.balance += s.spin * DT;
  s.sway = Math.max(s.sway, Math.abs(s.balance));
  if (s.pro && sideOnSnow(s, pace, shake)) return true;
  if (!s.pro && s.side) s.side *= 1 - 3 * DT; // po wietrze z boku skoczek prostuje sie sam
  return Math.abs(s.balance) >= 1;
}
