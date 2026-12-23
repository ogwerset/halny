// Jakosc obrazu. Automat trzyma plynnosc: gdy klatki trwaja za dlugo, rysuje mniej pikseli, a potem prostszy obraz. Czyste liczenie, bez grafiki.

/** Kolejne szczeble, od najtanszego. mpx: najwiecej milionow pikseli na klatke. */
export const STEPS = [
  { look: 'low', mpx: 0.9 },
  { look: 'medium', mpx: 1.2 },
  { look: 'medium', mpx: 1.7 },
  { look: 'high', mpx: 1.6 },
  { look: 'high', mpx: 2.2 },
  { look: 'high', mpx: 3.1 },
];
/** Wybor gracza -> najnizszy i najwyzszy szczebel. Wybor ustala wyglad, a liczbe pikseli i tak pilnuje automat, zeby gra nie zwalniala. */
export const RANGE = { auto: [0, 5], low: [0, 0], medium: [1, 2], high: [3, 5] };
export const CHOICES = [['auto', 'Automatyczna'], ['low', 'Niska'], ['medium', 'Średnia'], ['high', 'Wysoka']];
export const START = 3;
const DENSEST = 1.5; // wiecej pikseli na punkt ekranu juz nie widac w ruchu

/** Ile pikseli na punkt ekranu przy tym szczeblu. */
export const ratioFor = (step, width, height, screen) => Math.min(screen, DENSEST, Math.sqrt((STEPS[step].mpx * 1e6) / Math.max(1, width * height)));

const SLOW = 21, AWFUL = 30, FULL = 1000 / 56; // ms: ponizej 50, 33 i ok. 60 klatek na sekunde
const WINDOW = 90, HURRY = 40, SKIP = 12; // klatki: zwykla ocena, ocena w potrzebie, ile pominac po zmianie
const PROVEN = 900, FORGIVE = 5400; // tyle dobrych klatek, zanim sprobujemy lepszego obrazu, i tyle, zanim wrocimy do szczebla, ktory juz raz zawiodl
const HELPS = 0.93; // zmiana ma skrocic klatke chociaz o tyle, inaczej to nie obraz hamuje

/**
 * apply(step): przestawia obraz. bottom: ponizej tego szczebla nie schodzi. top: najwyzszy szczebel, ktory cos zmienia na tym ekranie.
 * frame(ms, calm): po kazdej klatce; calm = teraz zmiany nikt nie zauwazy (menu, belka, wynik).
 */
export function createGovernor({ step = START, bottom = 0, top = STEPS.length - 1, apply }) {
  let times = [], skip = SKIP, good = 0, ceiling = top, before = 0, useless = 0, raised = false, forgive = FORGIVE;
  step = Math.max(bottom, Math.min(step, top));
  /** Srednia bez 5% najgorszych: pojedyncze zaciecie nie jest powodem do zmiany. */
  const usual = (list) => { const s = [...list].sort((a, b) => a - b).slice(0, Math.ceil(list.length * 0.95)); return s.reduce((a, b) => a + b, 0) / s.length; };
  const move = (to) => { step = to; times = []; skip = SKIP; good = 0; apply(step); };
  return {
    get step() { return step; },
    frame(ms, calm) {
      if (ms > 250) { times = []; skip = SKIP; return; } // karta byla schowana albo wczytywala sie skocznia
      if (skip > 0) { skip--; return; }
      times.push(ms); if (times.length > WINDOW) times.shift();
      good = ms < SLOW ? good + 1 : Math.max(0, good - 30);
      if (times.length < HURRY) return;
      const now = usual(times), hurry = now > AWFUL;
      if (before && times.length >= HURRY) {
        // czy ostatnie obnizenie cos dalo? Przegladarka na oszczedzaniu energii trzyma np. 30 klatek i zadna jakosc jej nie ruszy
        useless = now > before * HELPS ? useless + 1 : 0; before = 0;
        if (useless >= 2) { ceiling = Math.min(top, step + 2); useless = -Infinity; return move(ceiling); }
      }
      if (useless === -Infinity) return;
      if (now > SLOW && step > bottom && (calm || hurry) && (hurry || times.length >= WINDOW)) {
        const to = hurry && !raised ? Math.max(bottom, step - 2) : step - 1; // po nieudanej probie wracamy tam, gdzie bylo dobrze
        if (raised) forgive *= 4; else before = now;
        ceiling = step - 1; raised = false; return move(to);
      }
      if (good > forgive && ceiling === step && ceiling < top) ceiling++;
      if (calm && good > PROVEN && step < ceiling && now < FULL) { raised = true; move(step + 1); }
    },
  };
}
