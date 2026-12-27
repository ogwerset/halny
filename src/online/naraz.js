// Wszyscy naraz: kto leci w tej serii obok mnie. Skok czlowieka idzie z jego ruchow i z przewidywania (rywal.js), a skok komputera kazda gra liczy sama z tego samego ziarna.
import { DT } from '../core/tuning.js';
import { TIMES, headOf, robotPilot } from '../core/room.js';
import { fromPilot, createLive } from './podglad.js';
import { createRival } from './rywal.js';

export const CATCH = 400;        // ms: tyle spoznienia klatki przy wspolnym starcie gra nadrabia, zeby kazdy ruszyl rowno
const LAG = 17;                  // ms, o ktore obraz idzie za zegarem, tyle samo co moj skok (LAG w flow.js)
const STARTS = [40, 260];        // ms po starcie, w ktorych ruszaja skoczkowie komputera: rowno co do kroku wygladaloby jak jeden skoczek
const spread = (id) => { let n = 7; for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 997; return STARTS[0] + ((STARTS[1] - STARTS[0]) * n) / 997; };

/** Skoczek komputera pod tym samym adresem co rywal. */
function createRobot(pilot) {
  const { jump, step } = fromPilot(pilot); let n = 0, over = false;
  return { jump, truth: jump, live: true, off: [0, 0], ahead: 0, get n() { return n; }, get over() { return over; }, to(t, dt, each = () => {}) { const want = Math.floor(t / DT + 1e-6), was = n; while (n < want && !over) { if (step()) { n++; each(jump, want - n); } else over = true; } return n > was; } };
}

/** room: stan pokoju w etapie race. start: chwila wspolnego startu w ms zegara tej strony. */
export function createField(room, me, start) {
  const list = room.entries.filter((e) => e.id !== me && e.jumps.length < room.round).map((e) => ({ id: e.id, name: e.name, bot: !!e.bot, at: e.bot ? spread(e.id) : 0, hands: null, known: 0, moves: [], done: false, run: e.bot ? createRobot(robotPilot(room, room.source, e)) : createRival(headOf(room, null)) }));
  const of = (id) => list.find((e) => e.id === id), field = {
    list, led: !!room.led, round: room.round, seed: room.source.seed, get start() { return start; },
    /** Kolejny stan pokoju: najszybsza wiadomosc najlepiej mowi, kiedy jest start. */
    sooner(at) { if (at < start) start = at; },
    /** ms po wspolnym starcie, z minusem przed nim. */
    since: (now) => now - start,
    /** Start uciekl na dobre: skocznia sie wczytywala, siec padla albo karta spala. Drobne spoznienie klatki gra nadrabia sama. */
    missed: (now) => !!room.led && now - start >= CATCH, left: (now) => Math.max(0, start + TIMES.miss - now),
    /** s po starcie w chwili now, tyle samo z tylu za zegarem co moj skok. */
    clock: (now) => (now - start - LAG) / 1000,
    go(id, hands, at = 0) { const e = of(id); if (!e || e.bot || e.run.live) return e; Object.assign(e, { hands, at }); e.run.start(hands); return e; },
    feed(id, n, at, m) { const e = of(id); if (!e?.run.live || e.bot || !e.run.feed(n, at, m)) return; e.moves.push(...m.slice(Math.max(0, e.moves.length - at))); e.known = Math.max(e.known, n); },
    end(id) { const e = of(id); if (!e) return; e.done = true; if (!e.bot) e.run.end(); },
    /** Czy ten czlowiek jeszcze zjezdza albo leci. */
    aloft: (e) => !e.bot && !e.done && e.run.live && ['gate', 'inrun', 'flight'].includes(e.run.truth.phase),
    /** Skok tego czlowieka do ogladania od tej chwili: ruchy z malym zapasem, bez zgadywania. */
    live(id) { const e = of(id), tape = createLive(headOf(room, null)); if (e.run.live) { tape.start(e.hands); if (e.known) tape.feed(e.known, 0, e.moves); tape.join(); } if (e.done) tape.end(); return tape; },
  };
  return field;
}
