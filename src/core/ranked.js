// Skok na rekord w treningu: ziarno wiatru wydaje serwer, a wynik liczy z zapisu ruchow. Same zasady, bez sieci i bazy (server/sedzia.js, server/rekordy.js).
import { DT, PHYSICS } from './tuning.js';
import { HILLS } from './hills.js';
import { FAIR, judgeTape, playTape, ranked } from './tape.js';

export const CONTROLS = ['simple', 'hard'];
/** ms: SLOW: o tyle dluzej niz zegar skoku moze trwac wysylka, AHEAD: tyle konca skoku gracz moze pominac klikaniem, REST: najszybciej co tyle rusza nastepny skok */
const SLOW = 6000, AHEAD = 12000, REST = 2500, KEPT = 3, AGAIN = 20000; // AGAIN: tyle ms po ruszeniu to samo zgloszenie jest powtorka po zerwanej sieci, a nie nowym skokiem
export const isHill = (id) => HILLS.some((h) => h.id === id);
/** Stan rak na belce: dwie osie [wychylenie, kierunek, od jak dawna]. */
export const goodHands = (h) => Array.isArray(h) && h.length === 2 && h.every((a) => Array.isArray(a) && a.length === 3 && Math.abs(a[0]) <= 1 && [-1, 0, 1].includes(a[1]) && a[2] >= 0);

/** Karta sedziego: { seeds: { 'skocznia:sterowanie': ziarno }, going: [{ seed, hill, control, at }] }. Ziarno stoi, dopoki gracz z niego nie ruszy, wiec nie da sie przebierac w wiatrach. */
export const createSheet = () => ({ seeds: {}, going: [] });
const slot = (hill, control) => `${hill}:${control}`;
const valid = ({ hill, control }) => isHill(hill) && CONTROLS.includes(control);
/** random: () => 0-1. -> { seed } albo null */
export function ticket(sheet, ask, random) { if (!valid(ask)) return null; const key = slot(ask.hill, ask.control); return { seed: (sheet.seeds[key] ??= 1 + Math.floor(random() * 0xfffffffe)) }; }
/** Gracz ruszyl z belki na wydanym ziarnie. -> { seed: nastepne } albo { why } */
export function depart(sheet, ask, now, random) {
  if (!valid(ask)) return { why: 'zle' }; const key = slot(ask.hill, ask.control), just = sheet.going.at(-1);
  if (just && just.seed === ask.seed && just.hill === ask.hill && just.control === ask.control && now - just.at < AGAIN) return ticket(sheet, ask, random); // odpowiedz zginela po drodze: czas liczy sie dalej od pierwszego zgloszenia
  if (sheet.seeds[key] !== ask.seed) return { why: 'ziarno', ...ticket(sheet, ask, random) };
  if (now - (sheet.going.at(-1)?.at ?? -Infinity) < REST) return { why: 'tempo', seed: ask.seed };
  sheet.going = [...sheet.going.slice(1 - KEPT), { seed: ask.seed, hill: ask.hill, control: ask.control, at: now }]; delete sheet.seeds[key]; return ticket(sheet, ask, random);
}
/** Skok skonczony: czy moze byc rekordem i jaki ma wynik. Ten sam zapis wyslany drugi raz dostaje te sama odpowiedz. -> { r } albo { why } */
export function arrive(sheet, tape, now) {
  const text = JSON.stringify(tape); if (sheet.last && sheet.last.text === text) return sheet.last.out;
  const out = verdict(sheet, tape, now); if (out.why !== 'ziarno') sheet.last = { text, out }; return out;
}
function verdict(sheet, tape, now) {
  const at = sheet.going.findIndex((g) => g.seed === tape?.wind?.seed && g.hill === tape.hill && g.control === tape.control); if (at < 0) return { why: 'ziarno' };
  const [run] = sheet.going.splice(at, 1);
  try {
    if (tape.physics !== PHYSICS) return { why: 'wersja' }; if (!ranked(tape) || Object.keys(tape.wind).length !== 1 || tape.assist !== FAIR.assist || !goodHands(tape.hands)) return { why: 'warunki' };
    const lag = now - run.at - tape.steps * DT * 1000; if (lag > SLOW) return { why: 'wolno' }; if (lag < -AHEAD) return { why: 'szybko' };
    const r = judgeTape(tape, playTape(tape)); return counts(r) ? { r } : { why: 'upadek' };
  } catch { return { why: 'zle' }; }
}
/** Rekordem jest tylko ustany skok. */
export const counts = (r) => !!r && !r.void && !r.fall && r.distance > 0;
