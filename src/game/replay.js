// Powtorka jak na magnetowidzie: nagrane migawki, piec temp, pauza, przewijanie w obie strony i skok w dowolne miejsce.
import { mixFrames } from '../core/frame.js';

const FROM = -28;            // m, od konca rozbiegu zaczyna sie sama; wczesniejszy najazd mozna cofnac
export const RATES = [0.1, 0.25, 0.5, 1, 2];
const FRAME = 1 / 60;        // s, o tyle przesuwa jedno stukniecie w pauzie
const WAIT = 0.3;            // s trzymania w pauzie, zanim zacznie sie przewijanie
const WIND = [3, 8], CREEP = [0.25, 2], GROW = 1.2; // tempo przewijania na poczatku i po GROW s: w biegu i z pauzy

export function createReplay(frames) {
  const begin = frames[0].t, end = Math.max(frames.at(-1).t, begin + 1e-3), long = end - begin;
  const first = frames.find((f) => f.x > FROM) ?? frames[0], air = frames.findIndex((f) => f.phase === 'flight'), down = air < 0 ? -1 : frames.findIndex((f, i) => i > air && f.phase !== 'flight');
  let at = first.t, step = 3, paused = false, held = 0, way = 0, speed = 1, jumped = false, i = 0;
  const share = (t) => (t - begin) / long;
  function frame() {
    while (i > 0 && frames[i].t > at) i--;
    while (i < frames.length - 2 && frames[i + 1].t <= at) i++;
    const a = frames[i], b = frames[i + 1] ?? a, gap = b.t - a.t;
    return gap > 1e-6 ? mixFrames(a, b, Math.max(0, Math.min(1, (at - a.t) / gap))) : b;
  }
  const to = (t) => { at = Math.max(begin, Math.min(end, t)); };
  return {
    first: frame(),
    /** Chwile do zaznaczenia na osi, 0-1; null, gdy jej w nagraniu nie ma. */
    marks: { takeoff: air < 0 ? null : share(frames[air].t), touchdown: down < 0 ? null : share(frames[down].t) },
    get place() { return share(at); }, get time() { return at - begin; }, get rates() { return RATES; }, get step() { return step; }, get paused() { return paused; },
    /** Ile razy szybciej niz naprawde plynie teraz obraz; ujemne, gdy wstecz, 0 w pauzie. */
    get rate() { return speed; },
    toggle() { if (paused && at >= end - 1e-6) { to(first.t); jumped = true; } paused = !paused; return paused; },
    pause() { paused = true; },
    faster(by) { step = Math.max(0, Math.min(RATES.length - 1, step + by)); return RATES[step]; },
    pick(n) { step = Math.max(0, Math.min(RATES.length - 1, n)); },
    /** Od poczatku: ostatnie metry rozbiegu. */
    rewind() { to(first.t); jumped = true; },
    /** Prosto do miejsca na osi, 0-1. */
    seek(k) { to(begin + k * long); jumped = true; },
    /** wind: -1 trzymane przewijanie wstecz, 1 w przod, 0 puszczone. -> { frame, cut }; cut: kadr z innego miejsca tasmy, wiec skoczka i kamere trzeba ustawic od nowa */
    next(dt, wind = 0) {
      const from = at; let cut = jumped; jumped = false;
      if (wind !== way) { way = wind; held = 0; if (way && paused) { to(at + way * FRAME); cut = true; } } else if (way) held += dt;
      const [slow, fast] = paused ? CREEP : WIND, hold = paused ? held - WAIT : held;
      speed = way ? (hold >= 0 ? way * (slow + (fast - slow) * Math.min(1, hold / GROW)) : 0) : paused ? 0 : RATES[step];
      to(at + speed * dt);
      if (at === from) speed = 0; // koniec tasmy
      if (at >= end && !way) paused = true; // zostaje ostatni kadr, Spacja puszcza od nowa
      return { frame: frame(), cut };
    },
  };
}
