// Od surowego ruchu gracza do steru: jedna droga dla gry, odtworzenia z zapisu i serwera. Klawisz i palec tlumaczy hands.js, mysz to drazek i idzie prosto do fizyki.
import { follow, followSide, grab, hold, holdSide } from './hands.js';
import { keyLean } from './keys.js';

/** Co gracz robi w tej chwili. by: 'key' | 'mouse' | 'touch'; ky i kx: wcisniete strzalki (-1, 0, 1); y i x: drazek myszy albo palca (-1..1); spot, aside i down: miejsce palca na pasku i czy palec lezy. */
export const IDLE = { by: 'key', ky: 0, kx: 0, y: 0, x: 0, spot: 0, aside: 0, down: false };

const axis = ([key = 0, dir = 0, since = 0] = []) => ({
  center() { key = 0; },
  read(now, dt) { since = now === dir ? since + dt : 0; dir = now; return (key = keyLean(key, dir, since, dt)); },
  get state() { return [key, dir, since]; },
});

/** Osie steru pamietaja, jak dlugo trzymany jest klawisz. state: skad zaczac, czyli to, co oddal inny createRide(). */
export function createRide(state = []) {
  const along = axis(state[0]), across = axis(state[1]);
  return {
    /** Ster od zera: na progu, po figurze i po ladowaniu. */
    center() { along.center(); across.center(); },
    get state() { return [along.state, across.state]; },
    /** Raz na krok, przed step(). -> [lean, steer] */
    read(s, now, dt) {
      const ky = along.read(now.ky, dt), kx = across.read(now.kx, dt), key = now.by === 'key', air = s.phase === 'flight', touch = air && now.by === 'touch';
      const lean = air && key ? hold(s, ky) : touch ? follow(s, now.spot, now.down) : grab(s, key ? ky : now.y);
      return [lean, air && key ? holdSide(s, kx) : touch ? followSide(s, now.aside) : key ? kx : now.x];
    },
  };
}
