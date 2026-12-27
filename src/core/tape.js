// Zapis ruchow skoku i odtworzenie co do bitu. Zapis to nie wynik: kto go dostanie (serwer, duch, powtorka), liczy ten sam skok od nowa.
// Format: naglowek z warunkami i lista ruchow [krok, co, ile], gdzie krok to liczba krokow po 1/240 s od ruszenia z belki, a ruch dziala przed tym krokiem.
import { DT, PHYSICS } from './tuning.js';
import { hillById } from './hills.js';
import { createCustomWind, createWind, windDuring } from './wind.js';
import { createRng } from './rng.js';
import { judgeJump } from './scoring.js';
import { IDLE, createRide } from './ride.js';
import { createCoast, settled } from './coast.js';
import { createJump, gust, load, prepareLanding, push, release, step, trick, bothFeet, grab as clutch } from './physics.js';

/** Wszystko, co gracz moze zrobic ze skokiem oprocz steru. */
const DO = { push: (s) => push(s), land: (s, how) => prepareLanding(s, how), both: (s) => bothFeet(s), gust: (s) => gust(s), trick: (s, kind) => trick(s, kind), clutch: (s) => clutch(s) };
export const doTo = (s, what, value) => DO[what](s, value);
/** Uczciwe warunki: ruch zaokraglony do 1/1000, zanim trafi do fizyki. Zapis jest wtedy krotszy, a dalej co do bitu ten sam. */
export const coarse = (now) => { const out = { ...now }; for (const k of ['y', 'x', 'spot', 'aside']) out[k] = Math.round(out[k] * 1000) / 1000 || 0; return out; };
const MOST = 240 * 90; // krokow: najdluzszy skok, ktory odtwarzamy. Zapis z sieci nie moze zajac serwera na zawsze

/**
 * Zapis trwajacego skoku. Zaczyna sie w chwili ruszenia z belki. wind: { seed }, { seed, custom: ustawienia z edytora } albo { seed, day: { seed, time } } w konkursie, gdzie wiatr powoli sie zmienia; clock: zegar wiatru; hands: stan osi z createRide(); fair: uczciwe warunki.
 */
export function createTape(s, { wind, hands, by = 'key', fair = false }) {
  const head = { physics: PHYSICS, hill: s.hill.id, gate: s.gate, wind, clock: s.clock, assist: s.assist, control: s.pro ? 'hard' : 'simple', arcade: s.arcade, ruin: { ...s.ruin }, by, fair, hands };
  const moves = []; let n = 0, last = IDLE;
  return {
    get steps() { return n; },
    /** Raz na krok, przed step(): zapisuje tylko to, co sie zmienilo. */
    note(now) {
      let diff = null; for (const k in IDLE) if (now[k] !== last[k]) (diff ??= {})[k] = now[k];
      if (diff) { moves.push([n, 'to', diff]); last = { ...now }; if (diff.by && !moves.some(([, what]) => what === 'push')) head.by = diff.by; }
      n++;
    },
    /** Ruchy od numeru i, do wyslania w trakcie skoku. */
    since: (i) => moves.slice(i), get count() { return moves.length; },
    act(what, value) { moves.push(value === undefined ? [n, what] : [n, what, value]); },
    center() { moves.push([n, 'center']); },
    cut: () => ({ ...structuredClone(head), steps: n, moves: structuredClone(moves) }),
  };
}

const windOf = (hill, { seed, custom, day }) => (custom ? createCustomWind(hill, custom, seed) : day ? windDuring(hill, createWind(hill, seed), day.seed, day.time) : createWind(hill, seed));
/** Czy tak moglo byc: klawisz ma trzy stany, a drazek i palec nie wychodza poza swoj zakres. */
const possible = (k, v) => Object.hasOwn(IDLE, k) && (k === 'by' ? ['key', 'mouse', 'touch'].includes(v) : k === 'down' ? typeof v === 'boolean' : k[0] === 'k' ? [-1, 0, 1].includes(v) : Math.abs(v) <= 1.6 && typeof v === 'number');
/** Zly zapis (inna fizyka, nieznana skocznia, ruchy nie po kolei) nie jest skokiem. */
export function checkTape(t) {
  if (t?.physics !== PHYSICS) return 'inna wersja fizyki';
  if (hillById(t.hill)?.id !== t.hill) return 'nieznana skocznia'; if (!Number.isInteger(t.gate) || t.gate < 1 || t.gate > hillById(t.hill).gates) return 'nieznana belka';
  if (!Number.isInteger(t.wind?.seed) || (t.wind.day && !(Number.isInteger(t.wind.day.seed) && Number.isFinite(t.wind.day.time)))) return 'nieznany wiatr';
  if (!Number.isInteger(t.steps) || t.steps < 1 || t.steps > MOST || !Array.isArray(t.moves)) return 'zla dlugosc';
  let at = 0; for (const [n, what, value] of t.moves) { if (!Number.isInteger(n) || n < at || n > t.steps || !(what === 'to' || what === 'center' || Object.hasOwn(DO, what)) || (what === 'to' && !Object.entries(value ?? {}).every(([k, v]) => possible(k, v)))) return 'zly ruch'; at = n; }
  return t.fair && (t.clock !== 0 || t.assist !== FAIR.assist || t.arcade || t.wind.day) ? 'warunki nie sa uczciwe' : null;
}
/** Do tabeli wszystkich graczy licza sie tylko uczciwe skoki w pogodzie skoczni. Wlasny wiatr jest uczciwy w pokoju, bo wszyscy skacza w tym samym, ale rekordu z niego nie ma. */
export const ranked = (t) => !!t.fair && !t.wind.custom;
/** Uczciwe warunki: ten sam wiatr od chwili ruszenia, ta sama asysta i zwykla fizyka dla kazdego. */
export const FAIR = { assist: 0.12, arcade: false, ruin: { holes: true, breaks: true, damage: true } };

/** Druga, niezalezna kopia skoku. Skocznia, wiatr i zasady sa stale, wiec zostaja wspolne. */
export const copyJump = ({ hill, wind, soft, ...s }) => ({ hill, wind, soft, ...structuredClone(s) });
/** Skok z naglowka zapisu, jeszcze na belce. */
const jumpFrom = (tape) => { const hill = hillById(tape.hill); return createJump(hill, windOf(hill, tape.wind), { gate: tape.gate, assist: tape.assist, startTime: tape.clock, pro: tape.control === 'hard', arcade: tape.arcade, ruin: tape.ruin }); };
/**
 * Skok, ktory jeszcze trwa: ruchy przychodza w kawalkach, a obraz idzie za nimi krok po kroku i wychodzi co do bitu ten sam. head: naglowek zapisu, hands moze dojsc pozniej.
 */
export function followTape(head) {
  const wrong = checkTape({ ...head, steps: 1, moves: [] }); if (wrong) throw new Error(`Zapis skoku: ${wrong}`);
  const s = jumpFrom(head), moves = []; let ride = createRide(head.hands ?? undefined), n = 0, known = 0, i = 0, now = IDLE;
  return {
    jump: s, get n() { return n; },
    /** Ile krokow juz przyszlo. */
    get known() { return known; },
    /** Skoczek ruszyl: stan rak z tej chwili. */
    start(hands) { ride = createRide(hands ?? undefined); },
    /** to: ile krokow minelo u skoczka, at: numer pierwszego ruchu z m. Powtorzone ruchy (po zerwaniu ida od poczatku) nie szkodza. */
    feed(to, at, m) { if (at > moves.length) return false; moves.push(...m.slice(moves.length - at)); known = Math.max(known, to); return true; },
    /** Kopia skoku z tej chwili razem z tym, co gracz trzyma: mozna isc nia dalej bez zapisu (online/rywal.js), a sledzony skok zostaje, jaki byl. */
    fork: () => ({ jump: copyJump(s), ride: createRide(structuredClone(ride.state)), now }),
    /** Jeden krok, jesli jest co odtwarzac. -> czy sie udal */
    step() {
      if (n >= known) return false; if (!n) { release(s); load(s); }
      for (; i < moves.length && moves[i][0] <= n; i++) { const [, what, value] = moves[i]; if (what === 'to') now = { ...now, ...value }; else if (what === 'center') ride.center(); else doTo(s, what, value); }
      step(s, ...ride.read(s, now, DT)); n++; return true;
    },
  };
}

/** Odtwarza skok. each(s, krok): po kazdym kroku. -> stan skoku po ostatnim zapisanym kroku */
export function playTape(tape, each = null, rest = false) {
  const wrong = checkTape(tape); if (wrong) throw new Error(`Zapis skoku: ${wrong}`);
  const s = jumpFrom(tape), ride = createRide(tape.hands);
  let i = 0, now = IDLE; const due = (n) => { for (; i < tape.moves.length && tape.moves[i][0] <= n; i++) { const [, what, value] = tape.moves[i]; if (what === 'to') now = { ...now, ...value }; else if (what === 'center') ride.center(); else doTo(s, what, value); } };
  release(s); load(s);
  for (let n = 0; n < tape.steps; n++) { due(n); step(s, ...ride.read(s, now, DT)); s.events.length = 0; each?.(s, n); }
  due(tape.steps);
  if (rest) { // gracz kliknal: reszte dojezdza coast.js, a jego ruchy trafiaja do zapisu
    const coast = createCoast();
    for (; !settled(s) && tape.steps < MOST; tape.steps++) { const next = coast(s); let diff = null; for (const k in IDLE) if (next[k] !== now[k]) (diff ??= {})[k] = next[k]; if (diff) { tape.moves.push([tape.steps, 'to', diff]); now = next; } step(s, ...ride.read(s, now, DT)); s.events.length = 0; }
  }
  return s;
}
/** Dokancza przerwany zapis za gracza. -> { tape, jump: stan skoku, gdy wszystko jest juz rozstrzygniete } */
export function finishTape(cut) { const tape = structuredClone(cut), jump = playTape(tape, null, true); return { tape, jump }; }
/** Noty: w uczciwych warunkach sedziowie zaleza tylko od ziarna wiatru, wiec sa tacy sami dla calej serii. */
export const judgeTape = (tape, s) => judgeJump(s, createRng(tape.fair ? tape.wind.seed : tape.wind.seed + s.t * 1000), tape.gate);
