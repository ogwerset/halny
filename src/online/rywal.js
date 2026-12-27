// Rywal, ktory skacze w tej samej chwili co ja. Jego ruchy dochodza z opoznieniem, wiec to, czego jeszcze nie wiadomo, liczy ta sama fizyka: skoczek robi dalej to, co robil.
// Gdy ruchy dojda, zgadywanie zaczyna sie od nowa z prawdziwego miejsca, a roznica na obrazie znika plynnie. Wynik liczy serwer, tu jest tylko obraz.
import { DT, TUNING } from '../core/tuning.js';
import { idealAttack, leanFor, prepareLanding, push, step, timeToGround } from '../core/physics.js';
import { IDLE } from '../core/ride.js';
import { followTape } from '../core/tape.js';

const FAR = 1.2;    // s: dalej w przod nie zgadujemy. Kto milczy dluzej, zostaje z tylu
const SOFT = 0.22;  // s, w ktorych poprawka znika z obrazu
const LAND = 0.5;   // s przed ziemia zwykly gracz szykuje ladowanie
const HAND = 0.35;  // s, przez ktore wierzymy, ze reka zostaje tam, gdzie byla; dalej skoczek trzyma swoj kat

/** Skok liczony dalej bez ruchow gracza. */
export function guess({ jump: s, ride, now }) {
  const miss = s.phase === 'flight' ? s.attack - idealAttack(s) : 0, from = s.t;
  return {
    jump: s,
    step() {
      if (s.done || s.phase === 'crash') return; // cudzego upadku nie zgadujemy: cialo turla sie za kazdym razem inaczej i drogo kosztuje
      let lean = 0, steer = 0;
      if (s.phase === 'inrun') { if (s.pushT === null && s.u / Math.max(1, s.v) <= TUNING.pushIdeal) push(s); }
      else if (s.phase === 'flight' && !s.fall) {
        if (!s.landing && timeToGround(s) < LAND) prepareLanding(s, s.distance > s.hill.HS * 0.98 ? 'parallel' : 'telemark');
        [lean, steer] = ride.read(s, now, DT); const k = Math.min(1, (s.t - from) / HAND); lean += (leanFor(s, idealAttack(s) + miss) - lean) * k; steer *= 1 - k;
      } else if (s.phase === 'outrun') { lean = Math.max(-1, Math.min(1, -2.6 * s.balance - 1.1 * s.spin)); steer = s.pro ? Math.max(-1, Math.min(1, -3 * s.side - 1.2 * s.sideSpin)) : 0; }
      step(s, lean, steer);
    },
  };
}

/** head: naglowek zapisu (headOf w room.js). to(t): prowadzi skok do chwili t sekund od ruszenia. */
export function createRival(head) {
  const tape = followTape(head); let live = false, over = false, jump = tape.jump, more = tape.step, n = 0, heard = -1, back = 0, down = false, dx = 0, dy = 0, last = null; // back: o tyle krokow obraz idzie za zegarem, odkad widac upadek
  const cap = () => (over || down ? tape.known : tape.known + Math.round(FAR / DT));
  return {
    get jump() { return jump; }, get live() { return live; },
    /** Prawdziwy skok, tak daleko, jak go znamy. */
    get truth() { return tape.jump; }, get known() { return tape.known; }, get n() { return n; },
    /** Ile krokow obraz jest przed tym, co naprawde przyszlo. */
    get ahead() { return Math.max(0, n - tape.known); },
    /** Caly skok doszedl i jest juz na ekranie: wiecej ruchow nie bedzie. */
    get over() { return over && n >= tape.known; },
    /** O ile metrow obraz stoi jeszcze obok policzonego miejsca. */
    get off() { return [dx, dy]; },
    start(hands) { live = true; tape.start(hands); }, feed: (to, from, m) => tape.feed(to, from, m), end() { over = true; },
    /** each(jump, left): po kazdym kroku, z ktorego widac obraz, left: ile krokow zostalo w tej klatce. -> czy cos sie ruszylo */
    to(t, dt, each = () => {}) {
      if (!live) return false; const clock = Math.floor(t / DT + 1e-6), fade = Math.exp(-dt / SOFT); dx *= fade; dy *= fade;
      if (tape.known !== heard) { // doszly ruchy: najpierw prawda, potem od niej zgadywanie
        heard = tape.known; const goal = Math.max(n, Math.min(clock - back, tape.known));
        while (tape.n < Math.min(goal, tape.known) && tape.jump.phase !== 'crash') { const seen = tape.n >= n; if (!tape.step()) break; if (seen) { n = tape.n; jump = tape.jump; each(jump, goal - n); } else tape.jump.events.length = 0; }
        if (!down && tape.jump.phase === 'crash') { down = true; back = Math.max(0, clock - tape.n); n = tape.n; jump = tape.jump; more = tape.step; } // cialo turla sie juz tylko tak, jak naprawde, wiec obraz zostaje z tylu
        else if (!down) { if (n > tape.n) { const g = guess(tape.fork()); for (let i = tape.n; i < n; i++) g.step(); g.jump.events.length = 0; jump = g.jump; more = g.step; } else { jump = tape.jump; more = null; } }
        if (last) { dx = last.x - jump.x; dy = last.y - jump.y; if (Math.hypot(dx, dy) > 25) dx = dy = 0; }
      }
      const want = Math.min(clock - back, cap()), was = n;
      while (n < want) {
        if (tape.n === n && n < tape.known) { if (!tape.step()) break; jump = tape.jump; more = null; } // znany krok
        else { if (!more) { const g = guess(tape.fork()); jump = g.jump; more = g.step; } more(); }
        n++; each(jump, want - n);
      }
      if (n > was || last) last = { x: jump.x + dx, y: jump.y + dy }; else last = { x: jump.x, y: jump.y }; return n > was;
    },
  };
}
