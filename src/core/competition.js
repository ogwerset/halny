// Konkurs: 24 zawodnikow, dwie serie, w drugiej 12 najlepszych w odwroconej kolejnosci.
import { createRng } from './rng.js';
import { createWind } from './wind.js';
import { chooseGate, createPilot, flyOut } from './pilot.js';
import { distanceFor, judgeJump } from './scoring.js';

export const CUP_POINTS = [100, 80, 60, 50, 45, 40, 36, 32, 29, 26, 24, 22, 20, 18, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7];
export const FINALISTS = 12;
const LOWER_BY = 2, MAX_LOWERED = 6; // stopnie, o ktore jury obniza belke po skoku za HS

// Fikcyjni zawodnicy i fikcyjne kluby
export const RIVALS = [
  ['Bruno Szrenik', 'Kosy', 0.97], ['Eskil Tornvang', 'Fiord', 0.96], ['Matteo Brinaldi', 'Lawa', 0.95], ['Ignacy Wichrowicz', 'Kosy', 0.94],
  ['Rentaro Yukimori', 'Żuraw', 0.93], ['Leif Askedal', 'Fiord', 0.92], ['Anže Medvoz', 'Orlik', 0.91], ['Korbinian Firnhaber', 'Granit', 0.9],
  ['Oskari Lumivaara', 'Zorza', 0.89], ['Tymon Śnieżko', 'Kosy', 0.88], ['Jakob Eiswald', 'Granit', 0.87], ['Žiga Burjanec', 'Orlik', 0.86],
  ['Haruki Shimobashira', 'Żuraw', 0.85], ['Aatu Hankiniemi', 'Zorza', 0.84], ['Dario Nevicelli', 'Lawa', 0.82], ['Olaf Zamiećka', 'Kosy', 0.8],
  ['Sindre Rimfoss', 'Fiord', 0.78], ['Milo Frostner', 'Granit', 0.76], ['Veikko Jäärinne', 'Zorza', 0.74], ['Colton Drifthall', 'Kojot', 0.72],
  ['Pavel Závějka', 'Orlik', 0.69], ['Wyatt Snowmere', 'Kojot', 0.66], ['Luc Congère', 'Lawa', 0.62],
].map(([name, club, skill], i) => ({ id: `r${i}`, name, club, skill }));

export function createCompetition(hill, player, seed, { wind = createWind(hill, seed ^ 0x51ed), arcade = false } = {}) {
  const rng = createRng(seed), gate = chooseGate(hill, wind.gateMean ?? wind.mean);
  const entries = RIVALS.map((r) => ({ ...r, form: Math.min(0.99, r.skill + rng.gauss() * 0.03), jumps: [], total: 0 }));
  entries.push({ id: 'player', name: player.name, club: 'Halny', player: true, jumps: [], total: 0 });
  const comp = { hill, wind, seed, gate, baseGate: gate, entries, round: 1, order: [], index: 0, finished: false, ...(arcade ? { arcade } : {}) };
  comp.order = entries.filter((e) => !e.player).sort((a, b) => a.skill - b.skill);
  comp.order.splice(14, 0, entries.at(-1));
  comp.order.forEach((e, i) => { e.bib = i + 1; });
  return comp;
}

export const current = (comp) => (comp.finished ? null : comp.order[comp.index]);
export const ranking = (comp) =>
  comp.entries.filter((e) => e.jumps.length).sort((a, b) => b.jumps.length - a.jumps.length || b.total - a.total || b.bib - a.bib);
/** Miejsce z remisami: rowne noty daja to samo miejsce. */
export const placeOf = (comp, entry) => 1 + comp.entries.filter((e) => e.jumps.length > entry.jumps.length || (e.jumps.length === entry.jumps.length && e.total > entry.total)).length;
export const startTime = (comp) => (comp.round - 1) * 900 + comp.index * 40;
/** Najlepszy z tych, ktorzy skoczyli juz w tej serii. */
export const leader = (comp) => ranking(comp).find((e) => e.jumps.length === comp.round) ?? null;
/** Odleglosc, ktora przy solidnych notach daje biezacemu zawodnikowi prowadzenie; null, gdy otwiera serie. */
export function distanceToLead(comp) {
  const first = leader(comp);
  return first && distanceFor(comp.hill, first.total - current(comp).total + 0.1, { wind: comp.wind.mean, gates: comp.baseGate - comp.gate });
}

/** Kazdy skok ma wlasne ziarno, wiec wynik nie zalezy od tego, czy ktos go ogladal ani co skoczyl gracz. */
const rngFor = (comp, entry, salt) => createRng((comp.seed ^ Math.imul(entry.bib * 2 + salt, 0x9e3779b1)) + comp.round * 7919);
export const rivalPilot = (comp) => {
  const e = current(comp);
  return createPilot(comp.hill, comp.wind, { gate: comp.gate, skill: e.form, rng: rngFor(comp, e, 0), startTime: startTime(comp), arcade: !!comp.arcade });
};

function record(comp, entry, result) {
  entry.jumps.push(result);
  entry.total = Math.round((entry.total + result.total) * 10) / 10;
  if (!comp.arcade && result.distance > comp.hill.HS && comp.baseGate - comp.gate < MAX_LOWERED) comp.gate = Math.max(1, comp.gate - LOWER_BY);
  comp.index++;
  if (comp.index < comp.order.length) return;
  if (comp.round === 2) { comp.finished = true; return; }
  comp.round = 2;
  comp.index = 0;
  // remis na ostatnim miejscu wpuszcza obu
  comp.order = ranking(comp).filter((e) => placeOf(comp, e) <= FINALISTS).reverse();
}
const submit = (comp, jump) => {
  const entry = current(comp), result = judgeJump(jump, rngFor(comp, entry, 1), comp.baseGate);
  record(comp, entry, result);
  return result;
};

const rivalNext = (comp) => !comp.finished && !current(comp).player;
/** Liczy od razu caly skok biezacego rywala i zapisuje wynik. */
export const playRival = (comp) => submit(comp, flyOut(rivalPilot(comp)));
/** Rozgrywa rywali az do kolejki gracza albo konca zawodow. */
export function advance(comp) {
  while (rivalNext(comp)) playRival(comp);
  return comp;
}
/** Konczy serie `round` i sie zatrzymuje, zeby tabela po niej nie znala skokow z nastepnej. */
export function finishRound(comp, round) {
  while (comp.round === round && rivalNext(comp)) playRival(comp);
  return comp;
}
export function submitPlayer(comp, jump) {
  if (!current(comp)?.player) throw new Error('To nie jest kolej gracza');
  return submit(comp, jump);
}
/** Skok przerwany po ruszeniu z belki: zero punktow, jak za brak startu. Inaczej wyjscie z gry dawaloby powtorke. */
const FORFEIT = { distance: 0, total: 0, fall: null, quit: true };

/** Skoki warte pokazania w calosci: dwoch przed graczem, ostatni w serii i trzech ostatnich w finale. */
export function isHighlight(comp) {
  const left = comp.order.length - comp.index, before = comp.order.findIndex((e) => e.player) - comp.index;
  return comp.round === 1 ? before === 1 || before === 2 || left === 1 : before === 1 || left <= 3;
}

// --- zapis w polowie konkursu ---
/** started: gracz ruszyl z belki i jeszcze nie ma wyniku. */
export const saveCompetition = (comp, started = false) => ({ seed: comp.seed, jumps: comp.entries.at(-1).jumps, ...(comp.arcade ? { arcade: true } : {}), ...(started ? { started } : {}) });
/** Odtwarza konkurs z ziarna i skokow gracza. Rywale wychodza tacy sami, bo zalezy to tylko od ziarna. */
export function restoreCompetition(hill, player, { seed, jumps, started = false, arcade = false }) {
  const comp = createCompetition(hill, player, seed, { arcade });
  for (const result of started ? [...jumps, FORFEIT] : jumps) {
    advance(comp);
    if (comp.finished) return comp;
    const { round } = comp;
    record(comp, current(comp), result);
    finishRound(comp, round);
  }
  return comp;
}

// --- puchar ---
/** Dopisuje punkty konkursu do klasyfikacji pucharu { round, points }. Remis daje obu te same punkty. */
export function scoreCup(cup, comp) {
  for (const e of comp.entries) cup.points[e.id] = (cup.points[e.id] ?? 0) + CUP_POINTS[placeOf(comp, e) - 1];
  cup.round++;
  delete cup.comp;
}
export const cupRanking = (cup, playerName) =>
  [...RIVALS, { id: 'player', name: playerName, club: 'Halny', player: true }]
    .map((e) => ({ ...e, points: cup.points[e.id] ?? 0 })).sort((a, b) => b.points - a.points);
