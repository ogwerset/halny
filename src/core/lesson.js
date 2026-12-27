// Samouczek: trzy prawdziwe skoki. W pierwszym gracz robi jedna rzecz, w drugim dwie, w trzecim wszystko, a reszte robi pilot na tej samej fizyce.
import { TUNING, step } from './physics.js';
import { createPilot, flyOut, trainingGate } from './pilot.js';
import { judgeJump } from './scoring.js';
import { createRng } from './rng.js';
import { createWind } from './wind.js';

export const LESSONS = ['wybicie', 'lot', 'ladowanie'];
const SEED = 7; // zawsze ten sam wiatr, wiec powtorzony skok rozni sie tylko tym, co zrobil gracz
const GREAT = 0.93; // ocena wybicia, od ktorej gra mowi "idealne" (tak samo na zegarach i w hud.js)
const SMALL = 1.5, LOOSE = 0.035, FEW = 2; // m na progu, czesc skoku w locie i pkt, ponizej ktorych nie ma o czym mowic: nikt nie leci jak komputer
const PLACE = 0.12; // rad: tyle srodek zielonego pola lezy przed wzorcowym katem

/** Warunki lekcji na tej skoczni. */
export const lessonTerms = (hill) => { const wind = createWind(hill, SEED); return { wind, gate: trainingGate(hill, wind) }; };

/** number: 1-3, jump: skok gracza na belce. lean(): ster komputera, mine: czy w tej chwili steruje gracz, may(what): czy gracz moze teraz push, land albo lean. */
export function createGuide(number, jump) {
  const hands = { push: true, lean: number > 1, land: number > 2, ride: number > 2 }, { lean } = createPilot(jump.hill, jump.wind, { jump, hands });
  return { number, lean, may: (what) => hands[what], get mine() { return jump.phase === 'flight' ? hands.lean : jump.phase === 'outrun' ? hands.ride : true; } };
}

/** Reszta skoku od reki komputera: gracz nie chce czekac do konca odjazdu. */
export function finishLesson(jump) { const { lean } = createPilot(jump.hill, jump.wind, { jump, hands: { push: true } }); return flyOut({ jump, lean }); }

/**
 * Co poszlo nie tak i ile kosztowalo. Ten sam skok liczymy jeszcze raz z bledem i bez niego, wiec metry sa prawdziwe, a nie z tabelki.
 * high: srednie odchylenie od wzorca w locie (rad, plus: za wysoko nad nartami). -> { what: null | wybicie | bez | za-wczesnie | lot | upadek | ladowanie, ms (plus: za wczesnie), high, metres, points, fall }
 */
export function lessonVerdict(number, s, { high = 0 } = {}) {
  const off = s.tau === null ? null : Math.round((s.tau - TUNING.pushIdeal) * 1000), said = { what: null, ms: off, high: high > -PLACE, metres: 0, points: 0, fall: s.fall, distance: s.distance, best: s.takeoff > GREAT };
  if (s.fall === 'early') return { ...said, what: 'za-wczesnie' };
  const again = (options) => flyOut(createPilot(s.hill, s.wind, { gate: s.gate, assist: s.assist, ...options })), ideal = again({}), pushed = again({ push: s.pushT });
  const takeoff = Math.max(0, ideal.distance - (number > 1 ? pushed : s).distance), flight = number > 1 ? Math.max(0, pushed.distance - s.distance) : 0;
  const score = (jump) => judgeJump(jump, createRng(1)).total;
  if (s.fall && number > 1 && ['tumble', 'stall', 'side'].includes(s.fall)) return { ...said, what: 'upadek', metres: flight };
  if (number > 2) { // ladowanie liczy sie w punktach: ten sam lot, ale z ladowaniem na telemark w pore
    const clean = { ...s, fall: null, landing: 'telemark', strain: 0, sway: 0, squat: 0 }, points = Math.round(score(clean) - score(s));
    if (s.fall || points / 1.8 > Math.max(takeoff, flight, FEW)) return { ...said, what: 'ladowanie', points, landing: s.landing, landMs: s.landing ? Math.round(s.landT * 1000) : null };
  }
  if (flight > Math.max(takeoff, SMALL, ideal.distance * LOOSE)) return { ...said, what: 'lot', metres: flight };
  if (off === null) return { ...said, what: 'bez', metres: takeoff };
  return takeoff > SMALL && !said.best ? { ...said, what: 'wybicie', metres: takeoff } : said;
}
