// Konkurs: 24 zawodnikow, dwie serie, w drugiej 12 najlepszych w odwroconej kolejnosci.
import { createRng } from './rng.js';
import { createWind } from './wind.js';
import { pilotJump, chooseGate } from './pilot.js';
import { judgeJump } from './scoring.js';

export const CUP_POINTS = [100, 80, 60, 50, 45, 40, 36, 32, 29, 26, 24, 22, 20, 18, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7];
export const FINALISTS = 12;

// Fikcyjni zawodnicy i fikcyjne kluby
export const RIVALS = [
  ['Bruno Szrenik', 'Kosy', 0.97], ['Eskil Tornvang', 'Fiord', 0.96], ['Matteo Brinaldi', 'Lawa', 0.95], ['Ignacy Wichrowicz', 'Kosy', 0.94],
  ['Rentaro Yukimori', 'Żuraw', 0.93], ['Leif Askedal', 'Fiord', 0.92], ['Anže Medvoz', 'Orlik', 0.91], ['Korbinian Firnhaber', 'Granit', 0.9],
  ['Oskari Lumivaara', 'Zorza', 0.89], ['Tymon Śnieżko', 'Kosy', 0.88], ['Jakob Eiswald', 'Granit', 0.87], ['Žiga Burjanec', 'Orlik', 0.86],
  ['Haruki Shimobashira', 'Żuraw', 0.85], ['Aatu Hankiniemi', 'Zorza', 0.84], ['Dario Nevicelli', 'Lawa', 0.82], ['Olaf Zamiećka', 'Kosy', 0.8],
  ['Sindre Rimfoss', 'Fiord', 0.78], ['Milo Frostner', 'Granit', 0.76], ['Veikko Jäärinne', 'Zorza', 0.74], ['Colton Drifthall', 'Kojot', 0.72],
  ['Pavel Závějka', 'Orlik', 0.69], ['Wyatt Snowmere', 'Kojot', 0.66], ['Luc Congère', 'Lawa', 0.62],
].map(([name, club, skill], i) => ({ id: `r${i}`, name, club, skill }));

export function createCompetition(hill, player, seed) {
  const rng = createRng(seed);
  const wind = createWind(hill, seed ^ 0x51ed);
  const gate = chooseGate(hill, wind.mean);
  const entries = RIVALS.map((r) => ({ ...r, form: Math.min(0.99, r.skill + rng.gauss() * 0.03), jumps: [], total: 0 }));
  entries.push({ id: 'player', name: player.name, club: 'Halny', player: true, jumps: [], total: 0 });
  const comp = { hill, wind, gate, rng, entries, round: 1, order: [], index: 0, finished: false };
  comp.order = entries.filter((e) => !e.player).sort((a, b) => a.skill - b.skill);
  comp.order.splice(14, 0, entries.at(-1));
  return comp;
}

export const ranking = (comp) =>
  comp.entries.filter((e) => e.jumps.length).sort((a, b) => b.jumps.length - a.jumps.length || b.total - a.total);
export const startTime = (comp) => (comp.round - 1) * 900 + comp.index * 40;

function record(comp, entry, result) {
  entry.jumps.push(result);
  entry.total = Math.round((entry.total + result.total) * 10) / 10;
  comp.index++;
  if (comp.index < comp.order.length) return;
  if (comp.round === 2) { comp.finished = true; return; }
  comp.round = 2;
  comp.index = 0;
  comp.order = ranking(comp).slice(0, FINALISTS).reverse();
}

const rivalNext = (comp) => !comp.finished && !comp.order[comp.index].player;
function rivalJump(comp) {
  const e = comp.order[comp.index];
  const jump = pilotJump(comp.hill, comp.wind, { gate: comp.gate, skill: e.form, rng: comp.rng, startTime: startTime(comp) });
  record(comp, e, judgeJump(jump, comp.rng, comp.gate));
}
/** Rozgrywa rywali az do kolejki gracza albo konca zawodow. */
export function advance(comp) {
  while (rivalNext(comp)) rivalJump(comp);
  return comp;
}
/** Konczy serie `round` i sie zatrzymuje, zeby tabela po niej nie znala skokow z nastepnej. */
export function finishRound(comp, round) {
  while (comp.round === round && rivalNext(comp)) rivalJump(comp);
  return comp;
}
/** Dopisuje punkty konkursu do klasyfikacji pucharu { round, points }. */
export function scoreCup(cup, comp) {
  ranking(comp).forEach((e, i) => { cup.points[e.id] = (cup.points[e.id] ?? 0) + CUP_POINTS[i]; });
  cup.round++;
}
export const cupRanking = (cup, playerName) =>
  [...RIVALS, { id: 'player', name: playerName, club: 'Halny', player: true }]
    .map((e) => ({ ...e, points: cup.points[e.id] ?? 0 })).sort((a, b) => b.points - a.points);

export function submitPlayer(comp, jump) {
  const entry = comp.order[comp.index];
  if (!entry?.player) throw new Error('To nie jest kolej gracza');
  const result = judgeJump(jump, comp.rng, comp.gate);
  record(comp, entry, result);
  return result;
}
