// Pokoj na zywo: 2-8 osob, dwie serie, wolne miejsca zajmuje komputer. Skacza naraz albo po kolei (mode). Same zasady, bez sieci i zegara: serwer (server/pokoj.js) podaje wiadomosci i czas, a tu powstaje stan i lista tego, co wyslac.
// Stan jest zwyklym obiektem JSON, wiec pokoj moze zasnac i wstac z zapisu. Wynik kazdego skoku liczy sie z zapisu ruchow (tape.js), nigdy z tego, co przyslal gracz.
import { PHYSICS, DT } from './tuning.js';
import { HILLS, hillById } from './hills.js';
import { cleanWind, createCustomWind, createWind } from './wind.js';
import { chooseGate, createPilot, flyOut } from './pilot.js';
import { createRng } from './rng.js';
import { judgeJump, noJump } from './scoring.js';
import { FAIR, judgeTape, playTape } from './tape.js';
import { RIVALS, ranking } from './competition.js';
import { goodHands } from './ranked.js';

/** all: w serii jedno wspolne zielone i wszyscy skacza naraz, turns: po kolei. Pokoj sprzed tej wersji nie ma tego pola i skacze po kolei. */
export const MODES = ['all', 'turns'];
export const together = (room) => room.mode === 'all';
/** Czy wspolna seria czeka na klikniecie gospodarza. Karta otwarta przed wydaniem tego nie zna i ruszylaby sama, wiec z nia w skladzie zostaje odliczanie jak dawniej. */
const led = (room) => together(room) && room.entries.length > 0 && room.entries.every((e) => e.bot || e.left || personOf(room, e.id)?.led);
export const SEATS = { min: 2, max: 8, usual: 4 };
/** Czasy pokoju w ms. list: lista startowa, gate: na belce razem ze swiatlami, wait: ile konkurs czeka na kogos, kto zerwal przed swoim skokiem, air: najdluzsza cisza w trakcie skoku i czas na doslanie reszty ruchow, hush: dopiero dluzsza przerwa w ruchach to cisza sieci, a nie zwykle drgania, cheer: najszybciej co tyle jedna reakcja, verdict: noty na ekranie, half: tabela po 1. serii, back: ile czeka miejsce po zerwaniu w poczekalni, empty: pusty pokoj znika, slow: o tyle wolniej niz zegar moze isc skok.
 * rest: po podium tyle do nastepnego konkursu, pick: tyle najmniej zostaje, gdy gospodarz zmieni skocznie.
 * Naraz: count: odliczanie na belce, grace: tyle po starcie mozna jeszcze ruszyc (skocznia wczytuje sie wolniej, siec wraca), quiet: tyle ciszy w trakcie skoku i skok przepada, resend: a kto w tym czasie wrocil, ma jeszcze tyle na doslanie zapisu, cap: najdluzszy skok, notes: noty i tabela po ostatnim ladowaniu
 * Start gospodarza: arm: tyle belka czeka na jego klikniecie, potem rusza sama, three: odliczanie u wszystkich po kliknieciu, miss: tyle po starcie dziala „Skacz teraz” dla kogos, kto go przegapil, nod: tyle tabela postoi jeszcze, gdy wszyscy dali znac, ze sa gotowi */
export const TIMES = { list: 7000, gate: 20000, wait: 20000, air: 30000, hush: 1200, cheer: 700, verdict: 6500, half: 12000, resend: 2000, back: 15000, empty: 600000, slow: 4000, count: 7000, grace: 8000, quiet: 8000, cap: 75000, notes: 6000, rest: 18000, pick: 10000, arm: 15000, three: 3000, miss: 15000, nod: 1500 };
/** Swiatla: tyle zielonych mozna przesiedziec. Zerwania: tyle razy w jednej kolejce konkurs czeka na powrot. */
export const CHANCES = { lights: 2, drops: 2 };
/** Reakcje ogladajacych. Bez czatu. */
export const CHEERS = ['trabka', 'brawa', 'ooo'];
/** Skocznie w pokoju: wszystkie oprocz Konca Swiata, gdzie jeden skok trwa 51 s. */
export const ROOM_HILLS = HILLS.filter((h) => h.id !== 'koniec-swiata');
const LETTERS = 'ABCDEFGHJKLMNPRSTUWXYZ23456789'; // bez znakow, ktore myla sie przy dyktowaniu: O i 0, I i 1, Q, V
export const CODE = 5;
/** random: liczba 0-1, np. z crypto */
export const newCode = (random) => Array.from({ length: CODE }, () => LETTERS[Math.floor(random() * LETTERS.length)]).join('');
/** Kod wpisany z reki: wielkosc liter i odstepy nie maja znaczenia. -> kod albo null */
export function cleanCode(text) { const code = String(text ?? '').toUpperCase().replace(/[\s-]/g, ''); return code.length === CODE && [...code].every((c) => LETTERS.includes(c)) ? code : null; }

const text = (v, most) => [...String(v ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, most).join('');
const LOOK = { suit: '#c9401b', suitArt: 'gladki', trim: '#15263d', helmet: '#c9401b', helmetArt: 'fala', goggles: 'zar', skis: 'r1' }; // stroj, gdy ktos przyslal cos innego niz barwe albo nazwe wzoru
/** Kto wchodzi: tylko to, co pokazujemy innym, przyciete do rozsadnych rozmiarow. */
export const cleanPerson = (p) => ({ name: text(p?.name, 16) || 'Gracz', country: /^[A-Z]{3}$/.test(p?.country) ? p.country : 'POL', by: ['key', 'mouse', 'touch'].includes(p?.by) ? p.by : 'key', look: Object.fromEntries(Object.entries(LOOK).map(([k, usual]) => [k, typeof p?.look?.[k] === 'string' && (usual[0] === '#' ? /^#[0-9a-f]{6}$/i : /^[a-z0-9-]{1,16}$/).test(p?.look?.[k]) ? p.look[k] : usual])) });

/** seed: ziarno konkursu, losuje je serwer. */
export const createRoom = (code, seed) => ({ code, seed: seed >>> 0, physics: PHYSICS, stage: 'lobby', host: null, count: 0, people: [], hill: 'krucza-gran', seats: SEATS.usual, control: 'simple', mode: 'all', wind: null, entries: [], order: [], index: 0, round: 0, gate: 0, call: 0, due: null, live: null, tapes: {} });

/** Wiatr i belka serii. To samo ziarno dla wszystkich, a zegar wiatru rusza ze skoczkiem, wiec kazdy skacze w tym samym. */
export const windSourceOf = (room) => ({ seed: (room.seed + room.round * 1013) >>> 0, ...(room.wind ? { custom: room.wind } : {}) });
export function windOfRoom(room) { const hill = hillById(room.hill), { seed, custom } = windSourceOf(room); return custom ? createCustomWind(hill, custom, seed) : createWind(hill, seed); }
const personOf = (room, id) => room.people.find((p) => p.id === id);
export const entryOf = (room, id) => room.entries.find((e) => e.id === id);
export const currentId = (room) => (['gate', 'air', 'verdict'].includes(room.stage) ? room.order[room.index] : null);

/** To, co widza wszyscy: bez kluczy graczy i bez trwajacych ruchow. now: zeby kazdy odliczal od swojego zegara. go: za ile ms wspolny start (ujemne: ile temu byl), clock: zegar serwera, zeby wiadomosc spozniona w sieci nie opozniala startu, flying: kto juz ruszyl */
export const viewOf = (room, now) => { const { people, live, lives, due, startAt, count, seed, tapes, stir, ...rest } = room; return { ...rest, led: room.stage === 'race' ? !!room.led : led(room), people: people.map(({ key, gone, cheered, all, led: knows, ...p }) => p), left: due ? Math.max(0, due - now) : null, ...(room.stage === 'race' ? { go: startAt - now, clock: now, flying: Object.keys(lives) } : {}), source: room.round ? windSourceOf(room) : null }; };

/** „Gotowe”: na kogo czekamy. Tylko ci, ktorzy sa przy grze, wiec nieobecny nikogo nie zatrzymuje; na podium takze widzowie, bo w nastepnym konkursie skacza. */
export const voters = (room) => room.people.filter((p) => { const e = entryOf(room, p.id); return p.on && (room.stage === 'done' || (e && !e.left)); });
const agreed = (room) => { const all = voters(room); return all.length > 0 && all.every((p) => p.ok); };
/** Kiedy mozna dac znac: po wlasnym skoku, w przerwie i na podium. */
const canNod = (room, id) => { const e = entryOf(room, id); return room.stage === 'done' || (!!e && (['notes', 'half'].includes(room.stage) || (room.stage === 'race' && e.jumps.length >= room.round))); };
const unready = (room) => { for (const p of room.people) p.ok = false; };
/** Wszyscy gotowi: nie ma na co czekac. -> co wyslac albo null, gdy ktos jeszcze czyta */
function hurried(room, now) {
  if (!['notes', 'half', 'done'].includes(room.stage) || !agreed(room)) return null;
  if (room.stage === 'done') return rematch(room, now); const last = room.stage === 'notes' && room.round === 2; if (room.stage === 'notes') finale(room, now); return last ? [state(room, now)] : onward(room, now);
}

/** Jedna wiadomosc od serwera. to: id osoby, bez niego do wszystkich. */
const state = (room, now) => ({ t: 'room', room: viewOf(room, now) });
const no = (why) => [{ t: 'no', why }];

/** Wejscie do pokoju. key: losowy klucz z przegladarki; ten sam klucz to ta sama osoba po zerwaniu. -> { id, out }; id null: nie wpuszczamy, a powod jest w out */
export function join(room, { key, physics, all, led: knows, ...who }, now) {
  if (physics !== PHYSICS) return { id: null, out: no('wersja') };
  if (typeof key !== 'string' || key.length < 8 || key.length > 64) return { id: null, out: no('klucz') };
  let p = room.people.find((q) => q.key === key);
  if (!all && together(room)) { if (room.people.length) return { id: null, out: no('wersja') }; room.mode = 'turns'; } // karta otwarta przed wydaniem nie zna wspolnego startu: jej pokoj skacze po kolei
  if (!p) {
    if (room.stage === 'lobby' ? room.people.length >= room.seats : room.people.filter((q) => q.on || entryOf(room, q.id)).length >= SEATS.max) return { id: null, out: no('pelny') }; // po starcie wchodzi sie jako widz: oglada, reaguje, a skacze w nastepnym konkursie
    p = { id: `p${++room.count}`, key, ready: false }; room.people.push(p);
  }
  Object.assign(p, cleanPerson(who), { on: true, gone: null, all: !!all, led: !!knows }); const e = entryOf(room, p.id); if (e) Object.assign(e, { on: true, left: false });
  const mine = room.stage === 'race' && e && room.lives[p.id]; if (mine && e.drops <= CHANCES.drops) { mine.last = Math.max(mine.last, now - TIMES.quiet + TIMES.resend); patience(room); }
  room.host ??= p.id; if (room.stage === 'done' && room.next && !room.due && !room.held) room.due = now + TIMES.rest; if (room.stage === 'gate' && currentId(room) === p.id) call(room, now); // wrocil na belke: swiatla od nowa
  return { id: p.id, out: [{ t: 'you', id: p.id, to: p.id }, state(room, now), ...midway(room, p.id)] };
}
/** Kto wraca w trakcie czyjegos skoku, dostaje go od poczatku. */
const midway = (room, to) => (room.stage === 'race' ? Object.entries(room.lives).flatMap(([id, live]) => [{ t: 'go', to, id, round: room.round, hands: live.hands, at: live.at }, { t: 'mv', to, id, round: room.round, n: live.n, at: 0, m: live.moves }]) : room.live ? [{ t: 'go', to, ...whose(room), hands: room.live.hands }, { t: 'mv', to, ...whose(room), n: room.live.n, at: 0, m: room.live.moves }] : []);
const whose = (room) => ({ id: room.order[room.index], round: room.round });
/** Zerwane polaczenie (left: wyszedl sam). W poczekalni miejsce czeka chwile, w konkursie zostaje do konca. Kto wyszedl sam, na tego nikt juz nie czeka. since: od kiedy naprawde nic nie przychodzi, gdy serwer zauwazyl to pozniej. */
export function leave(room, id, now, left = false, since = now) {
  const p = personOf(room, id); if (!p) return [];
  p.on = false; p.gone = now; const e = entryOf(room, id); if (e) Object.assign(e, { on: false, left });
  if (left && (room.stage === 'lobby' || !e)) room.people = room.people.filter((q) => q !== p);
  heir(room, now, left);
  if (room.stage === 'race' && left && pending(room).includes(e)) return landed(room, e, noJump('quit'), now);
  if (left && currentId(room) === id && room.stage !== 'verdict') return verdict(room, noJump('quit'), now);
  if (room.stage === 'gate' && currentId(room) === id) { e.drops = (e.drops ?? 0) + 1; room.due = e.drops > CHANCES.drops ? now : Math.max(now, since + TIMES.wait); } // kto zrywa raz za razem, nie trzyma reszty bez konca
  return hurried(room, now) ?? [state(room, now)];
}
/** Gospodarz, ktory wyszedl albo nie wraca, oddaje role nastepnej osobie. */
function heir(room, now, left = false) {
  const host = personOf(room, room.host); if (host?.on || (host && !left && now - host.gone < TIMES.back)) return false;
  const next = room.people.find((p) => p.on); if (!next || next.id === room.host) { if (!room.people.length) room.host = null; return false; }
  room.host = next.id; return true;
}

// --- co moze zrobic gracz ---
const HOST = {
  /** Ustawienia pokoju. Kazde z osobna, a zle wartosci zostawiaja to, co bylo. */
  set(room, m) {
    if (ROOM_HILLS.some((h) => h.id === m.hill) && m.hill !== room.hill) { room.hill = m.hill; for (const p of room.people) p.ready = false; }
    if (Number.isInteger(m.seats)) room.seats = Math.max(SEATS.min, room.people.length, Math.min(SEATS.max, m.seats));
    if (['simple', 'hard'].includes(m.control)) room.control = m.control;
    if (MODES.includes(m.mode) && (m.mode === 'turns' || room.people.every((p) => p.all))) room.mode = m.mode;
    if (m.wind !== undefined) room.wind = m.wind ? cleanWind(m.wind) : null;
  },
};
/** Wiadomosc od osoby id. -> co wyslac */
export function act(room, id, m, now) {
  const p = personOf(room, id); if (!p) return [];
  if (m.t === 'ready') { if (p.ready || m.hill !== room.hill) return []; p.ready = true; return [state(room, now)]; }
  if (m.t === 'me' && room.stage === 'lobby') { Object.assign(p, cleanPerson(m)); return [state(room, now)]; }
  if (m.t === 'bye') return leave(room, id, now, true);
  if (room.host === id) {
    if (m.t === 'set' && room.stage === 'lobby') { HOST.set(room, m); return [state(room, now)]; }
    if (m.t === 'start' && room.stage === 'lobby') return start(room, now);
    if (m.t === 'next' && ['list', 'half'].includes(room.stage)) return onward(room, now);
    if (m.t === 'set' && room.stage === 'done') { if (!room.next || m.hill === room.next || !ROOM_HILLS.some((h) => h.id === m.hill)) return []; room.next = m.hill; if (room.due) room.due = Math.max(room.due, now + TIMES.pick); return [state(room, now)]; }
    if (m.t === 'hold' && room.stage === 'done') { room.held = true; room.due = null; unready(room); return [state(room, now)]; }
    if (m.t === 'next' && room.stage === 'done') return rematch(room, now);
    if (m.t === 'again' && room.stage === 'done') { fresh(room); room.stage = 'lobby'; room.people = room.people.filter((q) => q.on); room.seats = Math.max(room.seats, room.people.length); return [state(room, now)]; } // widzowie dostaja miejsca
  }
  if (m.t === 'ok') { if (p.ok || !canNod(room, id)) return []; p.ok = true; return hurried(room, now) ?? [state(room, now)]; }
  if (m.t === 'cheer') { if (room.stage === 'lobby' || !CHEERS.includes(m.kind) || now - (p.cheered ?? -Infinity) < TIMES.cheer) return []; p.cheered = now; return [{ t: 'cheer', id, kind: m.kind, quiet: true }]; }
  if (m.t === 'ghost') { const g = room.tapes?.[m.of]; return g ? [{ t: 'ghost', to: id, of: m.of, round: g.round, tape: g.tape, quiet: true }] : []; } // zapis skoku, ktory juz sie odbyl, na ducha
  if (m.t === 'launch') { if (room.host !== id || room.stage !== 'race' || !room.led || room.startAt - now <= TIMES.three) return []; room.startAt = now + TIMES.three; patience(room); return [state(room, now)]; }
  if (room.stage === 'race') return racing(room, entryOf(room, id), m, now);
  if (currentId(room) !== id) return [];
  if (m.t === 'go' && room.stage === 'gate') return go(room, m, now);
  if (m.t === 'mv' && room.stage === 'air') return flow(room, room.live, whose(room), m, now);
  if (m.t === 'end' && room.stage === 'air') { stirred(room, m.tape); const { live } = room, r = judged(room, m.tape, now), fine = known(r); if (!r.void) (room.tapes ??= {})[id] = { round: room.round, tape: m.tape }; return [...(fine ? [rest(whose(room), live, m.tape)] : []), ...verdict(room, r, now)]; } // koncowka, ktora ogladajacy jeszcze beda dogrywac
  if (m.t === 'late' && room.stage === 'gate') return m.call !== undefined && m.call !== room.call ? [] : missed(room, now); // spozniona wiadomosc o poprzednich swiatlach nie zabiera nastepnych
  if (m.t === 'lost' && room.stage === 'air') return verdict(room, noJump('quit'), now); // odswiezona strona nie ma juz tego skoku, wiec nie ma na co czekac
  return [];
}

/** Koncowka skoku, ktora ogladajacy jeszcze beda dogrywac, chyba ze zapis byl podrobiony. */
const rest = (who, live, tape) => ({ t: 'mv', ...who, n: tape.steps, at: live.moves.length, m: tape.moves.slice(live.moves.length) }), known = (r) => !['bad', 'slow'].includes(r.void);

// --- wszyscy naraz ---
/** Kto jeszcze nie ma skoku w tej serii. */
const pending = (room) => room.entries.filter((e) => !e.bot && e.jumps.length < room.round);
/** Ile po starcie mozna jeszcze ruszyc. */
const graceOf = (room) => (room.led ? TIMES.miss : TIMES.grace);
/** Do kiedy czekamy: kazdy ma swoj termin, wiec jedna osoba nie zatrzymuje reszty dluzej niz o chwile. */
const limitOf = (room, e) => { const live = room.lives[e.id]; return live ? Math.min(live.last + TIMES.quiet, live.from + TIMES.cap) : room.startAt + graceOf(room); };
const patience = (room) => { room.due = Math.min(...pending(room).map((e) => limitOf(room, e))); };
/** Seria: wszyscy siadaja na belce, a gospodarz puszcza ich kliknieciem albo po TIMES.arm belka rusza sama. Gdy gospodarz nie skacze, nie ma na kogo czekac i zostaje zwykle odliczanie. Tak samo w skladzie z karta sprzed wydania; tam czas idzie od konca planszy, a nie od obudzenia serwera, wiec gra zna te chwile juz z planszy i spozniona wiadomosc jej nie przesuwa. */
function race(room, now) {
  const leads = led(room), lead = entryOf(room, room.host); Object.assign(room, { stage: 'race', index: 0, led: leads, startAt: leads ? now + (lead?.on ? TIMES.arm + TIMES.three : TIMES.count) : Math.max(now + TIMES.count / 2, Math.min(now, room.due ?? now) + TIMES.count), lives: {} }); for (const e of pending(room)) if (e.left) keep(e, noJump('quit'));
  return over(room, now) ?? [state(room, now)];
}
/** Wszyscy ludzie maja juz skok: dochodza skoki komputera i noty. -> null, gdy ktos jeszcze leci */
function over(room, now) {
  if (pending(room).length) { patience(room); return null; }
  for (const e of room.entries) if (e.bot && e.jumps.length < room.round) keep(e, robot(room, e));
  const stood = room.entries.some((e) => { const r = e.jumps[room.round - 1]; return !r.fall && !r.void; });
  room.stage = 'notes'; room.lives = {}; room.due = now + (agreed(room) ? TIMES.nod : TIMES.notes) + (stood ? (hillById(room.hill).after ?? 0) * 1000 : 0); return [state(room, now)];
}
/** Skok tej osoby jest policzony, reszta leci dalej. */
function landed(room, e, r, now, tail = []) { keep(e, r); delete room.lives[e.id]; return [...tail, { t: 'jump', id: e.id, round: room.round, r }, ...(over(room, now) ?? [state(room, now)])]; }
/** Wiadomosc skoczka w trakcie wspolnej serii. */
function racing(room, e, m, now) {
  if (!e || !pending(room).includes(e)) return []; const { id } = e, who = { id, round: room.round }, live = room.lives[id];
  if (m.t === 'go' && !live && now >= room.startAt - 1000) { const mine = room.lives[id] = liveOf(room, id, m, now); mine.at = Math.round(Math.max(0, Math.min(graceOf(room), +m.at || 0))); patience(room); return [{ t: 'go', ...who, hands: mine.hands, at: mine.at }]; } // at: ile ms po wspolnym starcie ruszyl u siebie, tylko dla obrazu u innych
  if (m.t === 'late' && !live) return landed(room, e, noJump('late'), now);
  if (!live) return []; // ruszyl za wczesnie albo zapis nalezy do poprzedniej serii
  if (m.t === 'mv') { const out = flow(room, live, who, m, now); patience(room); return out; }
  if (m.t === 'end') { stirred(room, m.tape); const r = judged(room, m.tape, now, live); return landed(room, e, r, now, known(r) ? [rest(who, live, m.tape)] : []); }
  return m.t === 'lost' ? landed(room, e, noJump('quit'), now) : [];
}

// --- przebieg konkursu ---
/** Rusza seria: wspolna albo kolejka. */
const onward = (room, now) => { unready(room); return together(room) ? race(room, now) : turn(room, now); };
function start(room, now, here = room.people.filter((p) => p.on)) {
  const rng = createRng(room.seed); room.people = here; room.stir = false;
  const free = [...RIVALS], one = () => free.splice(rng.int(0, free.length - 1), 1)[0];
  room.entries = here.map((p) => ({ id: p.id, name: p.name, country: p.country, look: p.look, on: p.on, left: false, missed: 0, drops: 0, moved: 0, jumps: [], total: 0 }));
  while (room.entries.length < room.seats) { const { id, name, country, skill } = one(); room.entries.push({ id, name, country, bot: true, skill, jumps: [], total: 0 }); }
  room.order = room.entries.map((e) => e.id); for (let i = room.order.length - 1; i > 0; i--) { const j = rng.int(0, i); [room.order[i], room.order[j]] = [room.order[j], room.order[i]]; }
  room.order.forEach((id, i) => { entryOf(room, id).bib = i + 1; });
  round(room, 1); room.stage = 'list'; room.due = now + TIMES.list; return [state(room, now)];
}
function round(room, n) { room.round = n; room.index = 0; for (const e of room.entries) if (!e.bot) Object.assign(e, { missed: 0, drops: 0 }); const wind = windOfRoom(room); room.gate = chooseGate(hillById(room.hill), wind.gateMean ?? wind.mean); }
/** Rusza kolejka: skoki komputera licza sie od razu, a na czlowieka czeka belka. */
function turn(room, now) {
  for (; room.index < room.order.length; room.index++) {
    const e = entryOf(room, room.order[room.index]);
    if (!e.bot && !e.left) { call(room, now); return [state(room, now)]; }
    keep(e, e.bot ? robot(room, e) : noJump('quit'));
  }
  return finale(room, now);
}
/** Po serii: tabela i druga seria albo koniec. */
function finale(room, now) {
  if (room.round === 1) { const order = ranking(room).map((e) => e.id).reverse(); round(room, 2); room.order = order; room.stage = 'half'; room.due = now + TIMES.half; }
  else { room.stage = 'done'; unready(room); room.next = after(room.hill); room.held = !room.stir; room.due = room.stir && room.people.some((p) => p.on) ? now + TIMES.rest : null; }
  return [state(room, now)];
}

// --- rewanz ---
/** Ktos naprawde gral, a nie tylko zostawil otwarta karte: bez jednego wybicia w calym konkursie nastepny nie rusza sam, inaczej pusty pokoj gralby bez konca. */
const stirred = (room, tape) => { try { if (tape.moves.some(([, what]) => what === 'push')) room.stir = true; } catch { /* podrobiony zapis */ } };
const after = (id) => ROOM_HILLS[(ROOM_HILLS.findIndex((h) => h.id === id) + 1) % ROOM_HILLS.length].id;
/** Czysta karta na nastepny konkurs, na skoczni, ktora stala przy odliczaniu. */
function fresh(room) { Object.assign(room, { hill: room.next ?? room.hill, next: null, held: false, entries: [], order: [], index: 0, round: 0, due: null, live: null, tapes: {}, seed: createRng(room.seed).int(1, 2 ** 31) }); for (const p of room.people) p.ready = p.ok = false; }
/** Nastepny konkurs bez poczekalni: widzowie wchodza do gry, a kto przed chwila zerwal, ma swoje miejsce. */
function rematch(room, now) {
  const here = room.people.filter((p) => p.on || (now - p.gone < TIMES.back && !entryOf(room, p.id)?.left)); room.next ??= after(room.hill); fresh(room); room.seats = Math.max(room.seats, here.length); return start(room, now, here);
}
/** Zawodnik na belke. call rosnie przy kazdym nowym wejsciu, wiec gra wie, ze swiatla ida od nowa. */
function call(room, now) { const e = entryOf(room, room.order[room.index]); room.stage = 'gate'; room.live = null; room.call = (room.call ?? 0) + 1; room.due = now + (e.on ? TIMES.gate : TIMES.wait); }
/** Zielone zgaslo, a on siedzi. Jest jeszcze jedno, potem 0 punktow. */
function missed(room, now) { const e = entryOf(room, room.order[room.index]); if ((e.missed = (e.missed ?? 0) + 1) >= CHANCES.lights) return verdict(room, noJump('late'), now); call(room, now); return [state(room, now)]; }
/** Nie wrocil na czas. Raz w konkursie skacze na koncu kolejki, drugi raz to 0 punktow. */
function absent(room, now) {
  const e = entryOf(room, room.order[room.index]); if (e.moved) return verdict(room, noJump('gone'), now);
  e.moved = room.round; e.drops = 0; room.order.push(...room.order.splice(room.index, 1)); return turn(room, now);
}
const keep = (e, r) => { e.jumps.push(r); e.total = Math.round((e.total + r.total) * 10) / 10; };
/** Pilot komputera na te serie. source: wiatr serii ({ seed, custom }). Gra liczy z tego samego ducha zawodnika z komputera. */
export function robotPilot({ hill: id, gate }, { seed, custom }, e) { const hill = hillById(id), wind = custom ? createCustomWind(hill, custom, seed) : createWind(hill, seed); return createPilot(hill, wind, { gate, skill: e.skill, rng: createRng((seed ^ Math.imul(e.bib, 0x9e3779b1)) >>> 0), startTime: 0 }); }
/** Wiatr i belka innej serii tego konkursu. source: wiatr serii round. */
export function roundOf({ hill: id, round }, source, n) { const hill = hillById(id), s = { ...source, seed: (source.seed + (n - round) * 1013) >>> 0 }, wind = s.custom ? createCustomWind(hill, s.custom, s.seed) : createWind(hill, s.seed); return { hill: id, source: s, gate: chooseGate(hill, wind.gateMean ?? wind.mean) }; }
/** Skok komputera: ten sam wiatr, belka i ci sami sedziowie, co u ludzi. */
const robot = (room, e) => { const source = windSourceOf(room); return slim(judgeJump(flyOut(robotPilot(room, source, e)), createRng(source.seed), room.gate)); };
/** Z wyniku zostaje to, co stoi na planszach. */
const slim = ({ distance, notes, dropped, style, distancePts, windPts, gatePts, total, wind, speed, tau, landing, fall, void: why, gap }) => ({ distance, notes, dropped, style, distancePts, windPts, gatePts, total, wind, speed, tau, landing, fall, ...(why ? { void: why } : {}), ...(gap ? { gap } : {}) });

/** Skoczek ruszyl z belki. head: naglowek zapisu, zeby inni mogli ogladac skok w trakcie. */
function go(room, { hands, by }, now) {
  room.stage = 'air'; room.due = now + TIMES.air; room.live = liveOf(room, room.order[room.index], { hands, by }, now);
  return [{ t: 'go', ...whose(room), hands: room.live.hands }, state(room, now)];
}
/** Skok, ktory wlasnie trwa: co z niego przyszlo i kiedy. */
function liveOf(room, id, { hands, by }, now) { const p = personOf(room, id); if (['key', 'mouse', 'touch'].includes(by)) p.by = by; return { from: now, last: now, hush: 0, n: 0, moves: [], lag: [], hands: JSON.stringify(hands ?? null).length < 2000 ? hands : null }; }
/** Naglowek zapisu w tym pokoju. Zapis gracza musi miec dokladnie takie warunki. */
export const headOf = (room, hands, by = 'key') => ({ physics: PHYSICS, hill: room.hill, gate: room.gate, wind: room.source ?? windSourceOf(room), clock: 0, assist: FAIR.assist, control: room.control, arcade: FAIR.arcade, ruin: { ...FAIR.ruin }, by, fair: true, hands });
/** Kolejne ruchy w trakcie skoku: ida dalej do ogladajacych, a serwer pamieta je do porownania z calym zapisem. n: ile krokow juz minelo, at: numer pierwszego ruchu z m */
function flow(room, live, who, { n, at, m }, now) {
  if (!Number.isInteger(n) || n < live.n || !Array.isArray(m) || m.length > 20000) return [];
  const old = live.moves.length - at; if (old >= 0) live.moves.push(...m.slice(old)); else live.torn = true; // pokoj zasnal w trakcie i nie zna poczatku, wiec nie ma z czym porownac
  live.n = n; hushed(live, now); live.lag = [...live.lag.slice(-4), now - live.from - live.hush - n * DT * 1000]; room.due = now + TIMES.air;
  return [{ t: 'mv', ...who, n, at, m, quiet: true }];
}
/** Siec stala, a gra szla dalej: ten czas nie jest zwolnieniem gry. Skok z taka cisza liczy sie w pokoju, ale nie do rekordow, bo przez cisze nikt nie pilnowal zegara. */
const hushed = (live, now) => { const gap = now - live.last; if (gap > TIMES.hush) live.hush += gap; live.last = now; };
/** Zapis calego skoku na wynik. Inne warunki, inny poczatek niz ten, ktory plynal na zywo, albo zwolniona gra to skok nieuznany. */
export function judged(room, tape, now, live = room.live) {
  try {
    const { steps, moves, ...head } = tape, want = headOf(room, head.hands, head.by);
    if (JSON.stringify(sorted(head)) !== JSON.stringify(sorted(want))) return noJump('bad');
    if (!goodHands(head.hands)) return noJump('bad');
    if (!live.torn && live.moves.length && JSON.stringify(moves.slice(0, live.moves.length)) !== JSON.stringify(live.moves)) return noJump('bad');
    hushed(live, now); if (Math.min(...live.lag, now - live.from - live.hush - steps * DT * 1000) > TIMES.slow || live.hush > TIMES.air) return noJump('slow');
    return slim({ ...judgeTape(tape, playTape(tape)), gap: live.hush > 0 });
  } catch { return noJump('bad'); }
}
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
function verdict(room, r, now) {
  const e = entryOf(room, room.order[room.index]); keep(e, r); room.stage = 'verdict'; room.live = null; room.due = now + TIMES.verdict + (r.fall || r.void ? 0 : (hillById(room.hill).after ?? 0) * 1000);
  return [{ t: 'jump', ...whose(room), r }, state(room, now)];
}

/** Komu we wspolnej serii minal termin: nie ruszyl, zerwal i nie wrocil albo przestal nadawac. */
function overdue(room, now) {
  const out = []; for (const e of pending(room)) if (now >= limitOf(room, e)) { const live = room.lives[e.id]; out.push(...landed(room, e, noJump(!personOf(room, e.id)?.on ? 'gone' : live ? 'quit' : 'late'), now).filter((m) => m.t !== 'room')); }
  if (room.stage === 'race') patience(room); return [...out, state(room, now)];
}

/** Minal termin albo przyszla pora sprzatania. -> co wyslac; room.over: pokoj mozna skasowac */
export function tick(room, now) {
  const out = []; let changed = heir(room, now);
  if (room.stage === 'lobby') { const had = room.people.length; room.people = room.people.filter((p) => p.on || now - p.gone < TIMES.back); if (room.people.length !== had) { heir(room, now); changed = true; } }
  if (room.due && now >= room.due) {
    if (room.stage === 'gate') return entryOf(room, currentId(room)).on ? missed(room, now) : absent(room, now);
    if (room.stage === 'air') return verdict(room, noJump('quit'), now);
    if (room.stage === 'race') return overdue(room, now);
    if (room.stage === 'notes') return finale(room, now);
    if (room.stage === 'done') { if (room.people.some((p) => p.on)) return rematch(room, now); room.due = null; return []; } // nikogo nie ma: odliczanie ruszy, gdy ktos wroci
    if (room.stage === 'verdict') room.index++;
    return onward(room, now);
  }
  if (!room.people.some((p) => p.on)) { room.empty ??= now; if (now - room.empty >= TIMES.empty) room.over = true; } else room.empty = null;
  if (changed) out.push(state(room, now)); return out;
}
/** Kiedy obudzic pokoj: ms zegara albo null, gdy nic nie czeka. */
export function wakeAt(room, now) {
  const away = room.people.filter((p) => !p.on && p.gone && (room.stage === 'lobby' || p.id === room.host)).map((p) => p.gone + TIMES.back), empty = room.people.some((p) => p.on) ? [] : [(room.empty ?? now) + TIMES.empty], all = [...(room.due ? [room.due] : []), ...away.filter((t) => t > now), ...empty];
  return all.length ? Math.max(now + 5, Math.min(...all)) : null;
}
