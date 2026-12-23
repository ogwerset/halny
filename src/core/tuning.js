// Wszystkie stale fizyki w jednym miejscu. Jednostki SI, katy w radianach.
// Zrodla i to, co jest decyzja projektowa, opisuje docs/ZRODLA.md.
export const RAD = Math.PI / 180;
export const DT = 1 / 240;
export const G = 9.81;
export const RHO = 1.2;
export const MASS = 64;
export const BASE_ASSIST = 0.12;

export const TUNING = {
  // rozbieg i wybicie
  inrunFriction: 0.02, crouchArea: 0.2, highArea: 0.27, standArea: 0.55, // m2: przysiad na trzymaniu, bez trzymania, wyprostowany
  pushSpeed: 2.6,      // m/s prostopadle do progu przy pelnym wybiciu
  pushBase: 0.5,       // czesc, ktora zostaje bez wybicia: samo zejscie z progu
  pushTime: 0.3,       // s, tyle trwa prostowanie
  pushIdeal: 0.26,     // s przed progiem: ruch konczy sie rowno z progiem
  pushEarly: 0.13,     // jak szybko traci sie na zbyt wczesnym wybiciu
  // lot
  bestAttack: 31 * RAD, // skala oporu i ugiecia nart; wzorcowy kat natarcia rosnie przez caly lot, patrz bestAt()
  attackOpen: 32 * RAD, attackLate: 47 * RAD, attackFrom: 0.6, attackRise: 1.5, // od pelnego V do konca lotu, s
  bestBody: 16 * RAD, takeoffBody: 62 * RAD, layTime: 0.85, // kat nog do nart: z progu do minimum, s
  bodyRange: 9 * RAD,  // o tyle gracz odchyla cialo od nart
  bodyLag: 0.1,       // s opoznienia miedzy sterem a cialem
  // narty sa lekkie i wisza na kostkach: podmuch podrywa najpierw je, ciezkie cialo zostaje na miejscu
  flapHz: 1.5, flapDamping: 0.3, flapGust: 0.9 * RAD, flapMax: 6 * RAD, flapLean: 3.5 * RAD, flapBody: 0.8,
  openTime: 0.75,      // s od progu do pelnego V
  liftFront: 90, liftBack: 34, dragFront: 0.55, dragBack: 0.9, // stopnie, w ktorych ginie nosnosc, gdy narty ida za bardzo w dol albo w gore; o ile zmienia sie opor
  liftLate: 0, liftArea: 0.97, dragBase: 0.31, dragGain: 0.4, dragBody: 0.7,
  // ster w locie: gracz ustawia pochylenie, a uklad dochodzi do niego jak na sprezynie
  steerRange: 15 * RAD, steerPull: 26, damping: 8.4, follow: 0.8,
  gustKick: 0.9, kickMax: 3, powerMax: 1.3,
  followDown: 0.3,   // przy wietrze z gory narty nie nadazaja, wiec traca nosnosc
  // dalej do przodu = dalej, ale za granica powietrze lapie narty z gory. Granica idzie za wiatrem: podmuch pod narty ja odsuwa, dziura przybliza
  frontLimit: 12 * RAD, backLimit: 14 * RAD, edgeGust: 1.3 * RAD, edgeLeast: 0.5, edgeMost: 1.3, edgeTime: 0.3, lookAhead: 0.1,
  // przed ziemia skoczek staje na nartach i wiesza sie na powietrzu: narty w gore, wiecej nosnosci i oporu
  flare: 7 * RAD, flareLift: 0.45,
  // ladowanie: ile metrow rownowaznego upadku wytrzyma skoczek
  minPrep: 0.1, telemarkPrep: 0.36, telemarkHold: 2.4, parallelHold: 3.1, offBalance: 0.85,
  legsHz: 1.55, legsDamping: 0.5, legsMax: 0.36, // nogi po dotknieciu sniegu: sprezyna z tlumieniem, m
  // odjazd: |tilt| ponizej `basin` prostuje sie samo, powyzej trzeba ratowac
  outrunPull: 6, basin: 0.34, outrunControl: 7, outrunDamping: 2.2, landingKick: 2.5, shake: 2.4,
  // zdarzenie 'gust': m/s odchylki od sredniej i gotowosc na nastepne
  gustOn: 1, gustOff: 0.5,
};

/**
 * Chory wiatr rzadzi sie zrecznosciowo: rzuca tak samo daleko i wysoko, ale skok da sie uratowac i ustac.
 * Czyta to tylko skok z wind.wild. Zwykly wiatr, konkurs i puchar nigdy tu nie zagladaja.
 */
export const WILD_TUNING = {
  kick: 2.4, room: 1.15, least: 0.9, // rzuca tak, ze bez kontry sie nie da, ale granice sa szersze
  follow: 0.92, followDown: 0.6, // narty szybciej ukladaja sie za pradem
  rescue: 0.8,             // upadek przychodzi dopiero po tylu sekundach za granica
  cushion: 1.8,            // m rownowaznego upadku, do ktorych puch zblizajaco splaszcza kazde uderzenie
  offBalance: 0.5, kickback: 0.6, grip: 1.3, // krzywe ladowanie kosztuje mniej, a po twardym slabiej rzuca
  slam: 20, slamCushion: 3.2, slamTelemark: 0.4, // m/s docisku: puch nie nadaza, telemark puszcza, dwie nogi jeszcze trzymaja
};

/**
 * Trudne sterowanie: te same zasady, ale dochodzi os na boki, granice sa ciasniejsze, wybicie ostrzejsze i ma kierunek.
 * Czyta to tylko skok z pro. Boki: + to prawo.
 */
export const PRO_TUNING = {
  sharp: 1.5,             // o tyle ostrzej liczy sie moment wybicia
  aimLift: 0.1, aimSpin: 0.16, aimOpen: 0.3, // ster w chwili wybicia: do tylu wyzej, do przodu szybciej na narty
  bodyLag: 0.07, room: 0.88, gust: 1.25, // zywsze cialo, ciasniejsze granice, mocniejsze podmuchy
  sidePull: 22, sideRange: 1.2, sideDamping: 7.4, sideDrift: 34, // boczny wiatr znosi, a ster go kontruje
  bank: 34 * RAD,         // przechyl calego skoczka przy krawedzi; tyle samo traci nosnosc
  offSide: 0.75, sideTelemark: 0.45, sideShake: 0.8,
};

/** Fizyka arcade: wyzej, dalej i bez upadkow w powietrzu. Za krawedzia rownowagi jest salto, a salto laduje podmuch. */
export const ARCADE_TUNING = {
  ...WILD_TUNING, kick: 0.8, room: 1, rescue: 0.12,
  push: 1.45, gravity: 0.96, lift: 1.03,
  trickTime: 0.95, trickLift: 0.62, trickDrag: 0.12, done: 0.86, // s na obrot, ulamek nosnosci w obrocie, od tylu obrotu da sie wyladowac
  gusts: 3, great: 0.93,  // najwiecej podmuchow naraz; wybicie od tej jakosci daje pierwszy
  gustTime: 0.9, gustUp: 14, gustOn: 3, // s, m/s2 w gore i do przodu w szczycie podmuchu
};
