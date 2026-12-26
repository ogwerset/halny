// Konkurs jak w Pucharze Swiata: 50 zawodnikow, dwie serie, w drugiej 30 najlepszych w odwroconej kolejnosci.
import { createRng } from './rng.js';
import { createCustomWind, createWind, windDuring } from './wind.js';
import { chooseGate, createPilot, flyOut } from './pilot.js';
import { distanceFor, judgeJump, noJump } from './scoring.js';

export const FINALISTS = 30;
export const CUP_POINTS = [100, 80, 60, 50, 45, 40, 36, 32, 29, 26, 24, 22, 20, 18, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]; // dalej niz 30. miejsce nie ma punktow
const BEFORE = 30, EVERY = 40, BREAK = 600; // ilu rywali skacze przed graczem, co ile sekund rusza nastepny i ile trwa przerwa miedzy seriami
const LOWER_BY = 2, MAX_LOWERED = 6; // stopnie, o ktore jury obniza belke po skoku za HS
const MEASURED = 3, WORTH = 3;        // z ilu ostatnich skokow jury bierze wiatr i od ilu stopni oplaca sie ruszyc belke

// Zmysleni zawodnicy: brzmieniem nawiazuja do stawki Pucharu Swiata, ale nikt z nich nie jest prawdziwa osoba
export const RIVALS = [
  ['Domen Prelec', 'SLO', 0.97], ['Ryota Kobayakawa', 'JPN', 0.96], ['Stefan Krafner', 'AUT', 0.95], ['Daniel Tschofner', 'AUT', 0.94],
  ['Anže Lanišnik', 'SLO', 0.93], ['Jan Hörtner', 'AUT', 0.92], ['Kacper Tomalik', 'POL', 0.91], ['Halvard Granrud', 'NOR', 0.9],
  ['Philipp Raimer', 'GER', 0.89], ['Kamil Stolarz', 'POL', 0.88], ['Marius Lindvåg', 'NOR', 0.87], ['Andreas Wellinghof', 'GER', 0.86],
  ['Timi Zajec', 'SLO', 0.85], ['Johan Forfjord', 'NOR', 0.84], ['Dawid Kubik', 'POL', 0.82], ['Karl Geigner', 'GER', 0.8],
  ['Ren Nikawa', 'JPN', 0.78], ['Antti Aaltola', 'FIN', 0.76], ['Gregor Deschwald', 'SUI', 0.74], ['Piotr Żyłka', 'POL', 0.72],
  ['Naoki Nakahara', 'JPN', 0.69], ['Tate Franzen', 'USA', 0.66], ['Giovanni Bresanin', 'ITA', 0.62],
  // po numerze na liscie licza sie zapisane puchary i stroje, wiec nowi dochodza zawsze na koncu
  ['Manuel Fettauer', 'AUT', 0.83], ['Pius Paschold', 'GER', 0.81], ['Kristoffer Sundli', 'NOR', 0.79], ['Lovro Kosmač', 'SLO', 0.79],
  ['Aleksander Zniszczak', 'POL', 0.77], ['Maximilian Orthuber', 'AUT', 0.77], ['Artti Aigsaar', 'EST', 0.75], ['Stephan Leyhoff', 'GER', 0.75],
  ['Benjamin Østvik', 'NOR', 0.73], ['Keiichi Satomura', 'JPN', 0.73], ['Peter Prevolnik', 'SLO', 0.72], ['Michael Haybach', 'AUT', 0.71],
  ['Niko Kytömäki', 'FIN', 0.71], ['Valentin Fouchard', 'FRA', 0.7], ['Paweł Wąsowicz', 'POL', 0.7], ['Felix Hoffstätter', 'GER', 0.69],
  ['Kevin Bickley', 'USA', 0.68], ['Killian Peierl', 'SUI', 0.68], ['Robin Pedersli', 'NOR', 0.67], ['Jewhen Marusenko', 'UKR', 0.67],
  ['Žak Mogelnik', 'SLO', 0.66], ['Alex Insamer', 'ITA', 0.65], ['Wasil Zografow', 'BUL', 0.64], ['Eetu Nousila', 'FIN', 0.63],
  ['Sho Takenami', 'JPN', 0.62], ['Roman Koudelník', 'CZE', 0.61],
].map(([name, country, skill], i) => ({ id: `r${i}`, name, country, skill }));

/** Ilu zawodnikow startuje razem z graczem. */
export const FIELD = RIVALS.length + 1;

/** custom: ustawienia wiatru z edytora, wieje wtedy tak samo przez caly konkurs. cup: punkty pucharu po poprzednich konkursach { id: punkty }. Wtedy skacza od ostatniego w klasyfikacji, a lider zamyka stawke w zoltym plastronie. */
export function createCompetition(hill, player, seed, { wind: given, custom, arcade = false, cup } = {}) {
  const own = given ?? (custom && createCustomWind(hill, custom, seed)), wind = own ?? createWind(hill, seed ^ 0x51ed), rng = createRng(seed), gate = chooseGate(hill, wind.gateMean ?? wind.mean);
  const entries = RIVALS.map((r) => ({ ...r, form: Math.min(0.99, r.skill + rng.gauss() * 0.03), jumps: [], total: 0 }));
  entries.push({ id: 'player', name: player.name, country: player.country ?? 'POL', player: true, jumps: [], total: 0 });
  const comp = { hill, wind, day: own ? null : wind, seed, gate, baseGate: gate, lowered: 0, shift: 0, winds: [], moved: null, entries, round: 1, order: [], index: 0, finished: false, ...(arcade ? { arcade } : {}), ...(custom ? { custom } : {}) };
  comp.order = entries.filter((e) => !e.player).sort((a, b) => a.skill - b.skill);
  comp.order.splice(BEFORE, 0, entries.at(-1));
  const won = (e) => cup?.[e.id] ?? 0, most = Math.max(...entries.map(won));
  if (most) { comp.order.sort((a, b) => won(a) - won(b)); for (const e of entries) if (won(e) === most) e.yellow = true; } // przy rownych punktach zostaje kolejnosc z pierwszego konkursu
  comp.order.forEach((e, i) => { e.bib = i + 1; });
  return comp;
}

export const current = (comp) => (comp.finished ? null : comp.order[comp.index]);
export const ranking = (comp) =>
  comp.entries.filter((e) => e.jumps.length).sort((a, b) => b.jumps.length - a.jumps.length || b.total - a.total || b.bib - a.bib);
/** Miejsce z remisami: rowne noty daja to samo miejsce. */
export const placeOf = (comp, entry) => 1 + comp.entries.filter((e) => e.jumps.length > entry.jumps.length || (e.jumps.length === entry.jumps.length && e.total > entry.total)).length;
/** Sekundy zawodow, wedlug ktorych powoli zmienia sie wiatr. */
export const startTime = (comp) => (comp.round - 1) * (comp.entries.length * EVERY + BREAK) + comp.index * EVERY;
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

/** Wiatr na nastepny skok. Ten z edytora jest zawsze taki, jaki ustawil gracz. */
const weather = (comp) => { if (comp.day) comp.wind = windDuring(comp.hill, comp.day, comp.seed, startTime(comp)); };
/** Z czego powstal wiatr biezacego skoku, dla zapisu ruchow (tape.js). */
export const windSource = (comp) => (comp.day ? { seed: comp.seed ^ 0x51ed, day: { seed: comp.seed, time: startTime(comp) } } : comp.custom ? { seed: comp.seed, custom: comp.custom } : null);
/** Belka na nastepny skok: nizej po skoku za HS, a gdy wiatr niesie inaczej niz przy ustawianiu, tyle stopni w dol albo w gore, zeby skoki byly tak samo dlugie. */
function jury(comp, result) {
  const { hill, day } = comp, from = comp.gate; comp.moved = null; if (comp.arcade || result.void) return;
  const far = result.distance > hill.HS && comp.lowered < MAX_LOWERED; if (far) comp.lowered += LOWER_BY;
  if (day && Number.isFinite(result.wind)) {
    comp.winds.push(result.wind); if (comp.winds.length > MEASURED) comp.winds.shift();
    const usual = day.gateMean ?? day.mean, off = comp.winds.reduce((a, b) => a + b, 0) / comp.winds.length - usual;
    if (!far && comp.winds.length === MEASURED && Math.abs(off) > 0.2) { comp.steps ??= (chooseGate(hill, usual - 1) - chooseGate(hill, usual + 1)) / 2; const shift = Math.round(off * comp.steps); if (Math.abs(shift - comp.shift) >= WORTH) comp.shift = shift; }
    else if (!far && Math.abs(off) <= 0.2 && comp.winds.length === MEASURED) comp.shift = 0;
  }
  comp.gate = Math.max(1, Math.min(hill.gates, comp.baseGate - comp.lowered - comp.shift));
  if (comp.gate !== from) comp.moved = { from, to: comp.gate, why: far ? 'hs' : 'wind' };
}
function record(comp, entry, result) {
  entry.jumps.push(result);
  entry.total = Math.round((entry.total + result.total) * 10) / 10;
  jury(comp, result);
  comp.index++;
  if (comp.index < comp.order.length) return weather(comp);
  if (comp.round === 2) { comp.finished = true; return; }
  comp.round = 2;
  comp.index = 0;
  // remis na ostatnim miejscu wpuszcza obu
  comp.order = ranking(comp).filter((e) => placeOf(comp, e) <= FINALISTS).reverse();
  weather(comp);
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
/** Zielone minelo, a gracz nie ruszyl: zero punktow za ten skok. */
export function forfeit(comp) { if (!current(comp)?.player) throw new Error('To nie jest kolej gracza'); const r = noJump('late'); record(comp, current(comp), r); return r; }

/** Skoki warte pokazania w calosci: dwoch przed graczem, ostatni w serii i trzech ostatnich w finale. */
export function isHighlight(comp) {
  const left = comp.order.length - comp.index, before = comp.order.findIndex((e) => e.player) - comp.index;
  return comp.round === 1 ? before === 1 || before === 2 || left === 1 : before === 1 || left <= 3;
}

// --- zapis w polowie konkursu ---
/** started: gracz ruszyl z belki i jeszcze nie ma wyniku. */
export const saveCompetition = (comp, started = false) => ({ seed: comp.seed, jumps: comp.entries.at(-1).jumps, ...(comp.arcade ? { arcade: true } : {}), ...(comp.custom ? { custom: comp.custom } : {}), ...(started ? { started } : {}) });
/** Skok przerwany po ruszeniu z belki to zero punktow, inaczej wyjscie z gry dawaloby powtorke. Odtwarza konkurs z ziarna, skokow gracza i punktow pucharu sprzed konkursu. Rywale wychodza tacy sami. */
export function restoreCompetition(hill, player, { seed, jumps, started = false, arcade = false, custom }, cup) {
  const comp = createCompetition(hill, player, seed, { arcade, custom, cup });
  for (const result of started ? [...jumps, noJump('quit')] : jumps) {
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
  for (const e of comp.entries) cup.points[e.id] = (cup.points[e.id] ?? 0) + (CUP_POINTS[placeOf(comp, e) - 1] ?? 0);
  cup.round++;
  delete cup.comp;
}
export const cupRanking = (cup, player) =>
  [...RIVALS, { id: 'player', name: player.name, country: player.country ?? 'POL', player: true }]
    .map((e) => ({ ...e, points: cup.points[e.id] ?? 0 })).sort((a, b) => b.points - a.points);
