// Skok innego gracza na zywo: ruchy przychodza co 0,1 s, a obraz idzie za nimi rowno, troche z tylu, zeby drgania sieci nie szarpaly skoczkiem.
import { DT } from '../core/tuning.js';
import { settled } from '../core/coast.js';
import { step } from '../core/physics.js';
import { followTape } from '../core/tape.js';

/** s: START zapasu na poczatku i po przestoju, od FAR gra przyspiesza tym mocniej, im wiecej ma do nadrobienia (HURRY na sekunde, najwyzej o MOST), a od LOST przeskakuje. TAIL: gdy caly skok doszedl dopiero po zerwaniu, tyle jego konca jeszcze widac, bo noty stoja 6,5 s */
const START = 0.3, FAR = 0.5, HURRY = 0.9, MOST = 0.5, LOST = 1.8, TAIL = 5.2;

export function createLive(head) {
  const tape = followTape(head); let going = false, ended = false, acc = 0, quiet = 0, torn = false, skip = 0; // quiet: od ilu s nic nie przyszlo, torn: skoczek zerwal i dopiero teraz reszta doszla
  const lag = () => (tape.known - tape.n) * DT;
  return {
    jump: tape.jump, start: tape.start, step: tape.step,
    feed(n, at, m) { torn = quiet > LOST; quiet = 0; return tape.feed(n, at, m); },
    /** Ogladam od tej chwili: poczatek przewija sie w pierwszej klatce, nawet gdy skok skonczyl sie, zanim ona przyszla. */
    join() { skip = Math.max(0, Math.round((lag() - START) / DT)); },
    /** Skoczek skonczyl: wiecej ruchow nie bedzie, reszta idzie zwyklym tempem. */
    end() { ended = true; }, get ended() { return ended; },
    /** s, o ktore obraz jest za tym, co juz przyszlo. */
    get lag() { return lag(); }, get over() { return ended && tape.n >= tape.known; },
    /** Ulamek kroku miedzy dwoma ostatnimi. */
    get part() { return Math.min(1, acc / DT); },
    /** Ile krokow zrobic w tej klatce. */
    due(dt) {
      if (skip) { const n = skip; skip = 0; acc = 0; going = true; return n; }
      quiet += dt; if (ended && torn && lag() > TAIL) { torn = false; acc = 0; going = true; return Math.round((lag() - TAIL) / DT); }
      if (!going) { if (!(ended ? lag() > 0 : lag() >= START)) return 0; going = true; }
      if (!ended && lag() > LOST) { acc = 0; return Math.round((lag() - START) / DT); }
      acc += dt * (ended ? 1 : lag() < START / 2 ? 0.93 : 1 + Math.min(MOST, Math.max(0, lag() - FAR) * HURRY));
      const want = Math.floor(acc / DT + 1e-9), have = tape.known - tape.n;
      if (want > have) { acc = 0; going = ended; return have; } // zabraklo ruchow: skoczek stoi, az zbierze sie zapas
      acc -= want * DT; return want;
    },
  };
}

/** Z czego powstaje duch: { jump, step() -> czy byl jeszcze krok }. */
export function fromTape(tape) { const { steps, moves, ...head } = tape, f = followTape(head); f.start(head.hands); f.feed(steps, 0, moves); return { jump: f.jump, step: f.step }; }
export const fromPilot = ({ jump, lean }) => ({ jump, step() { if (settled(jump)) return false; step(jump, lean()); return true; } });
