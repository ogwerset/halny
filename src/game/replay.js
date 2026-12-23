// Powtorka: idzie po nagranych migawkach w wybranym tempie.
import { mixFrames } from '../core/frame.js';

const FROM = -28; // zaczyna sie na koncu rozbiegu
const SLOW = 0.3;

export function createReplay(frames) {
  let at = Math.max(0, frames.findIndex((f) => f.x > FROM)), rate = 1;
  return {
    first: frames[at],
    get rate() { return rate; },
    /** Zwraca true, gdy wlacza zwolnione tempo. */
    toggleSlow() { rate = rate === 1 ? SLOW : 1; return rate === SLOW; },
    /** Kolejna migawka albo null, gdy nagranie sie skonczylo. */
    next(dt) {
      const i = Math.floor(at), a = frames[i], b = frames[i + 1];
      if (!b) return null;
      const frame = mixFrames(a, b, at % 1);
      at += (dt * rate) / Math.max(b.t - a.t, 1e-3);
      return frame;
    },
  };
}
