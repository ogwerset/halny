// Komputerowy skoczek: steruje ta sama fizyka co gracz, bez zadnych ulatwien.
import { TUNING, createJump, gust, load, release, push, prepareLanding, roomAhead, roomBehind, step, timeToGround, trick } from './physics.js';
import { calm } from './wind.js';
import { clamp } from './hill.js';

const LIMIT = 48000; // krokow, czyli 200 s
export const BOLD = 0.62; // ulamek przedniej granicy, na ktorym leci wzorcowy skoczek
const SPARE = 1.9;   // s do ziemi, od ktorych rywal w arcade odwazy sie na figure
/** Figury rywala w arcade: im lepszy, tym wiecej, ale kazdy ma swoje. */
const FIGURES = ['back', 'left', 'front', 'right'];
const showFor = (skill, rng) => { const from = rng.int(0, 3); return Array.from({ length: skill > 0.92 ? 2 : skill > 0.78 ? 1 : 0 }, (_, i) => FIGURES[(from + i) % 4]); };

/** Skok rozstrzygniety: wynik juz sie nie zmieni. */
export const settled = (s) => s.done || s.safe || (!!s.fall && s.phase !== 'flight');

/** Skok do odegrania krok po kroku: step(pilot.jump, pilot.lean()). Krokowany i policzony naraz daja ten sam wynik. */
export function createPilot(hill, wind, { gate, skill = 1, rng = null, startTime = 0, arcade = false }) {
  const s = createJump(hill, wind, { gate, startTime, arcade });
  const g = () => (rng ? rng.gauss() : 0);
  const slack = 1 - skill;
  const tau = TUNING.pushIdeal + g() * (0.012 + slack * 0.08);
  // jak blisko przedniej granicy sie kladzie: lepszy smielej, slabszy zachowawczo, a czasem ktos przeszarzuje
  const aim = clamp(BOLD - slack * 0.9 + g() * slack * 0.75, -0.3, 0.97);
  const landAt = clamp(0.56 + g() * (0.05 + slack * 0.3), 0.15, 0.95);
  const show = arcade && rng ? showFor(skill, rng) : [];
  release(s); load(s);
  return {
    jump: s,
    /** Ster na najblizszy krok. Po drodze sam sie wybija i przygotowuje ladowanie. */
    lean() {
      if (s.fall) return 0;
      if (s.phase === 'inrun' && s.u / Math.max(s.v, 1) <= tau) push(s);
      if (s.phase === 'outrun') return clamp((-2.6 * s.balance - 1.1 * s.spin) * (1 - 0.8 * slack), -1, 1);
      if (s.phase !== 'flight') return 0;
      if (arcade && !s.landing && s.airTime > 0.8) {
        const left = timeToGround(s), next = show[s.tricks.length];
        if (next && !s.trick && left > SPARE) trick(s, next); else if (!s.trick && left < SPARE + 0.7 && left > 1) gust(s);
      }
      if (!s.trick && timeToGround(s) < landAt) prepareLanding(s, s.distance > hill.HS * 1.02 ? 'parallel' : 'telemark');
      const room = roomAhead(s);
      if (wind.wild && !arcade) return clamp((roomBehind(s) - room) / 2 - 0.1 * aim, -1, 1);
      if (room < 0.2) return clamp(0.45 - room, -1, 1); // wciska go na dzioby: caly do tylu
      return clamp(-aim * (aim > 0 ? room : roomBehind(s)), -1, 1);
    },
  };
}

/** Dolicza skok pilota do rozstrzygniecia. */
export function flyOut({ jump, lean }) {
  for (let i = 0; i < LIMIT && !settled(jump); i++) step(jump, lean());
  return jump;
}
export const pilotJump = (hill, wind, options) => flyOut(createPilot(hill, wind, options));

/** Jury: najwyzsza belka, z ktorej wzorcowy skok nie przekracza ok. 97% HS. */
export function chooseGate(hill, windMean) {
  const steady = windMean ? { mean: windMean, at: () => windMean } : calm;
  let lo = 1, hi = hill.gates;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (pilotJump(hill, steady, { gate: mid }).distance <= hill.HS * 0.97) lo = mid; else hi = mid - 1;
  }
  return lo;
}
