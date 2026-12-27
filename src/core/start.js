// Swiatlo startowe jak w regulaminie FIS (ICR 415.4.1): zolte od zajecia belki, zielone 10 s, w ktorych trzeba ruszyc, i czerwone. Kto nie zdazy, ma za ten skok 0 punktow.
// Zolte czeka na wiatr w korytarzu. Prawdziwe trwa 10-60 s, u nas jest krotsze, zeby nikt nie siedzial na belce bez sensu.
export const LIGHT = { yellow: 2.2, wait: 7, green: 10, corridor: 0.5 }; // s; korytarz: jaka czesc podmuchow skoczni wolno wiatrowi odejsc od sredniej

/** free: trening, zielone swieci bez odliczania. */
export function createStart({ free = false } = {}) {
  let light = free ? 'green' : 'yellow', t = 0;
  const to = (next) => { light = next; t = 0; };
  return {
    get light() { return light; },
    /** Sekundy zielonego, ktore zostaly, w gore; null, gdy nic nie odlicza. */
    get left() { return light === 'green' && !free ? Math.max(0, Math.ceil(LIGHT.green - t)) : null; },
    /** Zielone minelo bez skoku: koniec, czerwone juz nie gasnie. */
    get late() { return light === 'red'; },
    /** Jury trzyma zolte, bo wiatr wyszedl z korytarza. */
    get windy() { return light === 'yellow' && t > LIGHT.yellow; },
    /** steady: czy wiatr miesci sie teraz w korytarzu. */
    step(dt, steady = true) {
      if (free) return;
      t += dt;
      if (light === 'yellow' && t >= LIGHT.yellow && (steady || t >= LIGHT.wait)) to('green');
      else if (light === 'green' && t >= LIGHT.green) to('red');
    },
    /** Skoczek chce ruszyc. -> czy wolno */
    go() { return light === 'green'; },
  };
}

/** Wspolny start: zolte odlicza, a w zerze belka puszcza wszystkich. left(): s do startu wedlug zegara pokoju, from: od ilu sekund je widac, bo wczesniej wszyscy czekaja na gospodarza. */
export const createCountdown = (left, from = Infinity) => ({ get light() { return left() > 0 ? 'yellow' : 'green'; }, get left() { return left() > 0 && left() <= from ? Math.ceil(left()) : null; }, late: false, windy: false, step() {}, go: () => left() <= 0 });

/** Czy sredni wiatr nad zeskokiem jest blisko tego, ktory jury przyjelo dla tej serii. Kominy i huragan z edytora puszczamy zawsze. */
export function windSteady(hill, wind, clock) {
  if (wind.wild) return true;
  const spots = [0.05, 0.35, 0.65, 0.95].map((k) => k * Math.min(hill.n, 130)); // na mamucie liczy sie gorna polowa, bo dol i tak wieje w innej chwili
  const now = spots.reduce((sum, x) => sum + wind.at(clock, x), 0) / spots.length, usual = wind.gateMean ?? wind.mean;
  return Math.abs(now - usual) <= LIGHT.corridor * Math.max(0.4, wind.gust ?? hill.gust);
}
