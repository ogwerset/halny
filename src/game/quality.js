// Jakosc obrazu. Automat trzyma plynnosc: gdy klatki trwaja za dlugo, rysuje mniej pikseli, a potem prostszy obraz. Czyste liczenie, bez grafiki.

/** Kolejne szczeble, od najtanszego. mpx: najwiecej milionow pikseli na klatke. */
export const STEPS = [
  { look: 'low', mpx: 0.9 },
  { look: 'medium', mpx: 1.2 },
  { look: 'medium', mpx: 1.7 },
  { look: 'high', mpx: 1.6 },
  { look: 'high', mpx: 2.2 },
  { look: 'high', mpx: 3.1 },
  { look: 'ultra', mpx: 2.4 },
  { look: 'ultra', mpx: 4 },
  { look: 'ultra', mpx: 6.5 },
];
/** Wybor gracza -> najnizszy i najwyzszy szczebel. Wybor ustala wyglad, a liczbe pikseli i tak pilnuje automat, zeby gra nie zwalniala. */
export const RANGE = { auto: [0, 5], low: [0, 0], medium: [1, 2], high: [3, 5], ultra: [6, 8] };
/** Granice automatu. W aplikacji na Maca gra ma cala karte dla siebie, wiec sam siega po Ultra; w przegladarce Ultra wlacza gracz. */
export const rangeOf = (choice, app = false) => (choice in RANGE && choice !== 'auto' ? RANGE[choice] : app ? [RANGE.auto[0], RANGE.ultra[1]] : RANGE.auto);
export const CHOICES = [['auto', 'Automatyczna'], ['low', 'Niska'], ['medium', 'Średnia'], ['high', 'Wysoka'], ['ultra', 'Ultra']];
export const START = 3;
/** Telefon ma maly ekran, wiec limit z mpx nigdy tam nie dziala i kazdy szczebel rysowalby tyle samo. Dlatego ma wlasna liste: ile najwyzej pikseli na punkt ekranu na kolejnych szczeblach. Lista rosnie, wiec lepsza jakosc nigdy nie jest mniej ostra. */
export const PHONE = [1.2, 1.35, 1.6, 1.8, 2, 2.25, 2.35, 2.5, 3], START_PHONE = 2, FLOOR = 1.1; // FLOOR: rzadziej niz tyle nawet w locie, bo skoczek robi sie plama. Ekran ma 3 piksele na punkt, wiec przy jednym kazda krawedz jest w schodki
const DENSEST = { ultra: 2 }, USUAL = 1.5; // wiecej pikseli na punkt ekranu juz nie widac w ruchu; Ultra rysuje kazdy piksel Retiny

/** Ile pikseli na punkt ekranu przy tym szczeblu. squeeze: jaka czesc pikseli zostaje, gdy w locie trzeba ulzyc karcie. */
export const ratioFor = (step, width, height, screen, squeeze = 1, phone = false) => {
  const full = Math.min(screen, phone ? PHONE[step] : DENSEST[STEPS[step].look] ?? USUAL, Math.sqrt((STEPS[step].mpx * 1e6) / Math.max(1, width * height))); return phone ? Math.max(Math.min(full, FLOOR), full * Math.sqrt(squeeze)) : full * Math.sqrt(squeeze);
};

const SLOW = 18.4, AWFUL = 30, FULL = 1000 / 56; // ms: ponizej 54, 33 i ok. 60 klatek na sekunde
const ROUGH = 0.08, LONG = 1.45; // rwie, gdy tyle klatek trwa o tyle dluzej niz zwykla: srednia jeszcze dobra, a ruch juz szarpie
const SQUEEZE = 0.72, LEAST = 0.5; // w locie tniemy same piksele, bo zmiana wygladu przerabia materialy i sama zacina obraz
const WINDOW = 90, HURRY = 40, SKIP = 12; // klatki: zwykla ocena, ocena w potrzebie, ile pominac po zmianie
const PROVEN = 900, FORGIVE = 5400; // tyle dobrych klatek, zanim sprobujemy lepszego obrazu, i tyle, zanim wrocimy do szczebla, ktory juz raz zawiodl
const HELPS = 0.93, SAME = 1.15; // zmiana ma skrocic klatke chociaz o tyle, inaczej nie pomogla; dluzsza od znanej granicy o tyle to juz prawdziwa praca

/**
 * apply(step, squeeze): przestawia obraz; squeeze ponizej 1 to chwilowa ulga w locie, znika na belce. bottom: ponizej tego szczebla nie schodzi. top: najwyzszy szczebel, ktory cos zmienia na tym ekranie.
 * frame(ms, calm): po kazdej klatce; calm = teraz zmiany nikt nie zauwazy (menu, belka, wynik).
 * probe: gra umie sprawdzic, ile klatek daje sama przegladarka (createProbe). asks: automat prosi o takie sprawdzenie, told(ms): oto wynik.
 * iPhone na oszczedzaniu baterii daje 30 klatek na sekunde bez wzgledu na obraz. Zegar pokazuje wtedy 33 ms jak przy slabej karcie i automat bez pytania zjezdzal na najgorszy obraz.
 */
export function createGovernor({ step = START, bottom = 0, top = STEPS.length - 1, apply, probe = false }) {
  let held = 0, asks = false, sure = 0; // held: ms, ktorych pilnuje przegladarka i ktore sa tu zwyklym tempem; sure: tyle klatek nie pytamy drugi raz
  const slow = () => (held ? held * 1.1 : SLOW), awful = () => (held ? held * 1.5 : AWFUL), full = () => (held ? held * 1.06 : FULL);
  let times = [], skip = SKIP, good = 0, ceiling = top, before = 0, from = null, cap = 0, raised = false, forgive = FORGIVE, squeeze = 1;
  // from: szczebel, od ktorego kolejne obnizki nic nie daja. cap: ms, przy ktorych klatki trzyma przegladarka (np. oszczedzanie energii), a nie karta
  step = Math.max(bottom, Math.min(step, top));
  /** Srednia bez 5% najgorszych: pojedyncze zaciecie nie jest powodem do zmiany. */
  const usual = (list) => { const s = [...list].sort((a, b) => a - b).slice(0, Math.ceil(list.length * 0.95)); return s.reduce((a, b) => a + b, 0) / s.length; };
  const rough = (list) => { const s = [...list].sort((a, b) => a - b), usualOne = s[s.length >> 1]; return s.filter((v) => v > usualOne * LONG).length > s.length * ROUGH; };
  const move = (to, part = 1) => { step = to; squeeze = part; times = []; skip = SKIP; good = 0; apply(step, squeeze); };
  return {
    get step() { return step; }, get held() { return held; },
    get asks() { return asks; },
    told(ms) {
      asks = false; sure = ASK; if (ms <= CAPPED) return void (times = []);
      held = ms; cap = before = 0; from = null; ceiling = top; raised = false; if (squeeze < 1) return move(step); times = []; skip = SKIP; good = 0;
    },
    frame(ms, calm) {
      if (asks) return; if (sure > 0) sure--;
      if (ms > 250) { times = []; skip = SKIP; return; } // karta byla schowana albo wczytywala sie skocznia
      if (skip > 0) { skip--; return; }
      times.push(ms); if (times.length > WINDOW) times.shift();
      good = ms < slow() ? good + 1 : Math.max(0, good - 30);
      if (times.length < HURRY) return;
      const now = usual(times), hurry = now > awful(); if (held && now < held * 0.8) { held = 0; ceiling = top; times = []; return; } // oszczedzanie sie skonczylo
      if (cap && (now < FULL || now > cap * SAME)) { cap = 0; if (now < FULL) { ceiling = top; times = []; return; } } // granica zniknela albo to juz nie ona
      if (cap) return;
      const doubt = probe && !held && !sure && now > CAPPED && now < CAPPED * 1.6; if (doubt && calm) { asks = true; return; }
      if (doubt) return; // w locie nie ma jak sprawdzic, wiec obraz zostaje do belki
      if (!calm) { if (hurry && squeeze > LEAST) move(step, Math.max(LEAST, squeeze * SQUEEZE)); return; }
      if (squeeze < 1) { before = 0; return move(Math.max(bottom, step - 1)); } // w locie bylo za ciezko: na stale szczebel nizej, za to w pelnej ostrosci
      if (before && times.length >= HURRY) {
        // czy ostatnie obnizenie cos dalo? Ekran 60 Hz pokazuje klatke po 17 albo po 33 ms, wiec karta moze byc o krok od plynnosci, a zegar nic nie powie. Dlatego schodzimy do konca.
        // Dopiero gdy i najnizszy szczebel niczego nie zmienil, winna jest przegladarka (np. 30 klatek na oszczedzaniu energii) i lepszy obraz wraca
        if (now <= before * HELPS) from = null; before = 0;
        if (from !== null && step === bottom && now > slow()) { ceiling = from; from = null; cap = now; return move(ceiling); }
      }
      if (step > bottom && (hurry || (times.length >= WINDOW && (now > slow() || rough(times))))) {
        const to = hurry && !raised ? Math.max(bottom, step - 2) : step - 1; // po nieudanej probie wracamy tam, gdzie bylo dobrze
        if (raised) forgive *= 4; else { before = now; from ??= step; }
        ceiling = step - 1; raised = false; return move(to);
      }
      if (good > forgive && ceiling === step && ceiling < top) ceiling++;
      if (good > (held ? PROVEN / 2 : PROVEN) && step < ceiling && now < full()) { raised = true; move(step + 1); }
    },
  };
}

const CAPPED = 25, ASK = 1800; // ms: puste klatki rzadsze niz co tyle to juz przegladarka, a nie karta; po ilu klatkach wolno zapytac znowu
/** Tempo samej przegladarki: przez kilkanascie klatek nic nie rysujemy i patrzymy, jak czesto wola. frame(now) -> null albo wynik w ms. */
export function createProbe() {
  let last = null, gaps = [];
  return { frame(now) { const gap = last === null ? 0 : now - last; last = now; gaps.push(gap); if (gaps.length < 13) return null; const ms = gaps.slice(4).sort((a, b) => a - b)[4]; last = null; gaps = []; return ms; } }; // pierwsze klatki oddaja jeszcze to, co karta miala w kolejce
}

const IDLE = 10000, REST = 30; // ms: po tylu bez ruchu gracza menu odpoczywa i rysuje najwyzej tyle klatek co 30 na sekunde
/** Gdy gracz niczego nie dotyka w menu, na planszy albo w pauzie, karta dostaje polowe klatek: laptop bez wiatraka wchodzi wtedy w skok chlodny. frame(beat, still, now) -> null albo klatka, ktora nadrabia pominiety czas. touch(now): gracz sie ruszyl. */
export function createRest() {
  let last = 0, ms = 0, dt = 0;
  return {
    touch(now) { last = now; }, idle: (now) => now - last > IDLE,
    frame(beat, still, now) { if (!still) last = Math.max(last, now - IDLE / 2); if (!still || now - last <= IDLE) { const own = { ms: beat.ms + ms, dt: beat.dt + dt, rested: ms > 0 }; ms = dt = 0; return own; } ms += beat.ms; dt += beat.dt; if (ms < REST) return null; const own = { ms, dt, rested: true }; ms = dt = 0; return own; },
  };
}

const FAST = 12, EVEN = 1.5, TOOMANY = 0.12, SEEN = 120, AGAIN = 60000; // ms: ekran szybszy niz 83 Hz; klatka spozniona; ile spoznionych znosimy; na ilu klatkach to widac; po ilu ms sprobowac znowu
/**
 * Rowny rytm. Ekran 120 Hz, za ktorym karta nie nadaza, dostaje klatki raz po 8, raz po 17 ms i ruch szarpie bardziej niz przy rownych 60.
 * Wtedy rysujemy co drugie odswiezenie. Czas klatki dociagamy do wielokrotnosci odswiezenia, bo zegar przegladarki drzy, a ekran nie.
 * frame(now, calm) -> null (te klatke pomijamy) albo { ms: ile trwala, dt: ile czasu ma minac w grze }.
 */
export function createPace() {
  let last = null, seen = [], period = 0, every = 1, drawn = null, owed = 0, rest = AGAIN, since = 0, late = [], trying = false;
  return {
    get every() { return every; }, get period() { return period; },
    frame(now, calm = false) {
      if (last === null) { last = drawn = now; return { ms: 1000 / 60, dt: 1000 / 60, at: now }; }
      const gap = now - last; last = now;
      if (gap > 0 && gap < 60) { seen.push(gap); if (seen.length > SEEN) seen.shift(); if (seen.length >= 20) period = [...seen].sort((a, b) => a - b)[seen.length >> 2]; }
      const ms = now - drawn; if (every > 1 && period && ms < period * (every - 0.5)) return null;
      drawn = now;
      if (period && ms < 250) {
        late.push(ms > period * every * EVEN); if (late.length > SEEN) late.shift();
        if (every === 1 && period < FAST && late.length === SEEN && late.filter(Boolean).length > SEEN * TOOMANY) { if (trying) rest *= 4; every = 2; trying = false; late = []; since = now; }
        else if (every === 2 && calm && now - since > rest) { every = 1; trying = true; late = []; since = now; }
      } else late = [];
      const whole = period ? Math.max(1, Math.round(ms / period)) * period : ms;
      if (!period || ms > 250 || Math.abs(ms - whole) > period * 0.3) { owed = 0; return { ms, dt: ms, at: now }; }
      owed += ms - whole; const back = owed * 0.1; owed -= back; // co zaokraglenie ujelo, wraca po trochu, wiec zegar gry nie ucieka
      return { ms, dt: whole + back, at: now - owed }; // at: ta sama chwila na rownym zegarze. Safari zaokragla czas klatki do 1 ms, a przy 25 m/s to 2,5 cm
    },
  };
}
