// Komputerowy skoczek: steruje ta sama fizyka co gracz, bez zadnych ulatwien.
import { RAD } from './tuning.js';
import { TRICKS } from './arcade.js';
import { TUNING, createJump, gust, load, release, push, idealAttack, leanFor, prepareLanding, step, timeToGround, trick } from './physics.js';
import { calm } from './wind.js';
import { clamp } from './hill.js';

const LIMIT = 48000; // krokow, czyli 200 s
const REACH = 7.5 * RAD; // o tyle kat natarcia slabszego skoczka odbiega od wzorca
const EDGE = 0.09; // tak blisko przedniej krawedzi leci najlepszy: odrobine nizej na nartach niz wzorzec niesie dalej
const LUCK = 0.2; // od tej slabosci szczescie juz nie rosnie: bez tego przy 50 osobach co szosty konkurs wygrywal ktos z samego konca listy
const SPARE = 1.9;   // s do ziemi, od ktorych rywal w arcade odwazy sie na figure
/** Figury rywala w arcade: im lepszy, tym wiecej, ale kazdy ma swoje. */
const FIGURES = ['back', 'corkL', 'left', 'daffy', 'fullR', 'front', 'heliR', 'rodeoL', 'right', 'spread'];
const showFor = (skill, rng) => { const from = rng.int(0, FIGURES.length - 1); return Array.from({ length: skill > 0.92 ? 2 : skill > 0.78 ? 1 : 0 }, (_, i) => FIGURES[(from + 3 * i) % FIGURES.length]); };

/** Skok rozstrzygniety: wynik juz sie nie zmieni. */
export const settled = (s) => s.done || s.safe || (!!s.fall && s.phase !== 'flight');

/**
 * Skok do odegrania krok po kroku: step(pilot.jump, pilot.lean()). Krokowany i policzony naraz daja ten sam wynik.
 * Samouczek (lesson.js): jump: cudzy skok, ktory jeszcze stoi na belce i rusza bez pilota, push: s od startu, w ktorej ma sie wybic (null: wcale), hands: ktorych rzeczy pilot nie dotyka.
 */
export function createPilot(hill, wind, { gate, skill = 1, rng = null, startTime = 0, arcade = false, assist = 0, jump = null, push: at, hands = {} }) {
  const s = jump ?? createJump(hill, wind, { gate, startTime, arcade, assist });
  const g = () => (rng ? rng.gauss() : 0);
  const slack = 1 - skill;
  const tau = TUNING.pushIdeal + g() * (0.012 + slack * 0.08);
  // slabszy leci zbyt wysoko na nartach i hamuje, a czasem ktos przeszarzuje i kladzie sie za nisko
  const off = REACH * clamp(slack * 1.6 + g() * Math.min(slack, LUCK) * 1.4, -1.1, 1.6), sway = REACH * slack * 0.5, beat = 1.1 + Math.abs(g()) * 0.4;
  const landAt = clamp(0.56 + g() * (0.05 + slack * 0.44), 0.12, 0.95);
  const show = arcade && rng ? showFor(skill, rng) : [];
  if (!jump) { release(s); load(s); }
  return {
    jump: s,
    /** Ster na najblizszy krok. Po drodze sam sie wybija i przygotowuje ladowanie. */
    lean() {
      if (s.fall) return 0;
      if (!hands.push && s.pushT === null && (at === undefined ? s.phase === 'inrun' && s.u / Math.max(s.v, 1) <= tau : at !== null && s.t >= at)) push(s);
      if (s.phase === 'outrun') return clamp((-2.6 * s.balance - 1.1 * s.spin) * (1 - 0.8 * slack), -1, 1);
      if (s.phase !== 'flight') return 0;
      if (arcade && !s.landing && s.airTime > 0.8) {
        const left = timeToGround(s), next = show[s.tricks.length];
        if (next && !s.trick && left > SPARE + (TRICKS[next].time ?? 0.95) - 0.95) trick(s, next); else if (!s.trick && left < SPARE + 0.7 && left > 1) gust(s);
      }
      if (!hands.land && !s.trick && timeToGround(s) < landAt) prepareLanding(s, s.distance > hill.HS * 1.02 ? 'parallel' : 'telemark');
      return leanFor(s, idealAttack(s) - (hill.giant ? 0.09 : EDGE) * s.front + off + sway * Math.sin(beat * s.airTime));
    },
  };
}

/** Dolicza skok pilota do rozstrzygniecia. */
export function flyOut({ jump, lean }) {
  for (let i = 0; i < LIMIT && !settled(jump); i++) step(jump, lean());
  return jump;
}
export const pilotJump = (hill, wind, options) => flyOut(createPilot(hill, wind, options));

/** Jury: najwyzsza belka, z ktorej wzorcowy skok nie przekracza 95% HS. Na gigantach wiatr i kazdy stopien robia wiecej, wiec 88%. */
export function chooseGate(hill, windMean, most = hill.giant ? 0.88 : 0.95) {
  const steady = windMean ? { mean: windMean, at: () => windMean } : calm;
  let lo = 1, hi = hill.gates;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (pilotJump(hill, steady, { gate: mid }).distance <= hill.HS * most) lo = mid; else hi = mid - 1;
  }
  return lo;
}

/**
 * Belka na trening. Nie zalezy od tego, jak akurat wieje: gdyby jury poprawialo ja pod kazdy skok, kazdy wiatr dawalby te sama odleglosc.
 * We wlasnym wietrze stoi jak w ciszy, a w dol idzie dopiero wtedy, gdy wzorcowy skok wyladowalby za HS na plaskim. W plecy nikt jej nie podnosi.
 */
export const trainingGate = (hill, wind) => (wind.custom ? Math.min(chooseGate(hill, 0), chooseGate(hill, wind.gateMean ?? wind.mean, hill.giant ? 0.96 : 1.02)) : chooseGate(hill, hill.windBase));
