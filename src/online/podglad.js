// Skok innego gracza na zywo: ruchy przychodza co 0,1 s, a obraz idzie za nimi rowno, troche z tylu, zeby drgania sieci nie szarpaly skoczkiem.
import { DT } from '../core/tuning.js';
import { followTape } from '../core/tape.js';

/** s: START zapasu na poczatku i po przestoju, od FAR gra przyspiesza tym mocniej, im wiecej ma do nadrobienia (HURRY na sekunde, najwyzej o MOST), a od LOST przeskakuje */
const START = 0.3, FAR = 0.5, HURRY = 0.9, MOST = 0.5, LOST = 1.8;

export function createLive(head) {
  const tape = followTape(head); let going = false, ended = false, acc = 0;
  const lag = () => (tape.known - tape.n) * DT;
  return {
    jump: tape.jump, start: tape.start, step: tape.step,
    feed: (n, at, m) => tape.feed(n, at, m),
    /** Skoczek skonczyl: wiecej ruchow nie bedzie, reszta idzie zwyklym tempem. */
    end() { ended = true; }, get ended() { return ended; },
    /** s, o ktore obraz jest za tym, co juz przyszlo. */
    get lag() { return lag(); }, get over() { return ended && tape.n >= tape.known; },
    /** Ulamek kroku miedzy dwoma ostatnimi. */
    get part() { return Math.min(1, acc / DT); },
    /** Ile krokow zrobic w tej klatce. */
    due(dt) {
      if (!going) { if (!(ended ? lag() > 0 : lag() >= START)) return 0; going = true; }
      if (!ended && lag() > LOST) { acc = 0; return Math.round((lag() - START) / DT); }
      acc += dt * (ended ? 1 : lag() < START / 2 ? 0.93 : 1 + Math.min(MOST, Math.max(0, lag() - FAR) * HURRY));
      const want = Math.floor(acc / DT + 1e-9), have = tape.known - tape.n;
      if (want > have) { acc = 0; going = ended; return have; } // zabraklo ruchow: skoczek stoi, az zbierze sie zapas
      acc -= want * DT; return want;
    },
  };
}
