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
  inrunFriction: 0.02, crouchArea: 0.2, standArea: 0.55,
  pushSpeed: 2.6,      // m/s prostopadle do progu przy pelnym wybiciu
  pushBase: 0.5,       // czesc, ktora zostaje bez wybicia: samo zejscie z progu
  pushTime: 0.3,       // s, tyle trwa prostowanie
  pushIdeal: 0.26,     // s przed progiem: ruch konczy sie rowno z progiem
  pushEarly: 0.13,     // jak szybko traci sie na zbyt wczesnym wybiciu
  // lot
  bestAttack: 31 * RAD, bestBody: 12 * RAD, takeoffBody: 62 * RAD,
  bodyRange: 11 * RAD, // o tyle gracz odchyla cialo od nart
  bodyLag: 0.1,       // s opoznienia miedzy sterem a cialem
  openTime: 0.75,      // s od progu do pelnego V
  liftArea: 1.0, dragBase: 0.28, dragGain: 0.4, dragBody: 0.7,
  // rownowaga w locie
  instability: 3.5, control: 2.6, damping: 2.6, follow: 0.8,
  gustKick: 0.45, kickMax: 1.4, powerMax: 1.3,
  followDown: 0.3,   // przy wietrze z gory narty nie nadazaja, wiec traca nosnosc
  frontLimit: 26 * RAD, backLimit: 32 * RAD, lookAhead: 0.25,
  // ladowanie: ile metrow rownowaznego upadku wytrzyma skoczek
  minPrep: 0.1, telemarkPrep: 0.36, telemarkHold: 2.4, parallelHold: 3.1, offBalance: 0.85,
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
  control: 1.8, damping: 1.25, kick: 0.6, // mocniejszy ster i slabsze szarpniecia
  follow: 0.92, followDown: 0.6, // narty szybciej ukladaja sie za pradem
  wall: 26, rescue: 0.55,  // za granica rownowagi cialo sprezynuje, a upadek przychodzi dopiero po tylu sekundach
  cushion: 1.8,            // m rownowaznego upadku, do ktorych puch zblizajaco splaszcza kazde uderzenie
  offBalance: 0.5, kickback: 0.6, grip: 1.3, // krzywe ladowanie kosztuje mniej, a po twardym slabiej rzuca
  slam: 20, slamCushion: 3.2, slamTelemark: 0.4, // m/s docisku: puch nie nadaza, telemark puszcza, dwie nogi jeszcze trzymaja
};

/**
 * Trudne sterowanie: ten sam skok, ale rownowaga ma dwie osie od belki do linii upadku, ster jest zywszy, a wybicie na trzymanie.
 * Czyta to tylko skok z pro. Boki: + to prawo.
 */
export const PRO_TUNING = {
  // rozbieg: kropka ucieka, a kazde zejscie ze srodka hamuje narty o tor
  ridePull: 1.5, rideBumps: 1.5, rideWind: 0.7, rideCurve: 1.1, rideControl: 5.5, rideDamping: 2.6,
  rideClean: 0.96, rideScrape: 1.7, // mnoznik oporu w srodku i dodatek na samej krawedzi
  // wybicie: trzymanie laduje nogi, puszczenie odbija
  loadFull: 0.5, loadTired: 1, loadLimp: 2, limp: 0.45, weak: 0.1, // s do pelnej sily, s do zmeczenia, s do najslabszych nog
  sharp: 1.5,             // o tyle ostrzej liczy sie moment wybicia
  aimLift: 0.1, aimSpin: 0.16, aimOpen: 0.3, // ster w chwili wybicia: do tylu wyzej, do przodu szybciej na narty
  carry: 0.35,            // tyle zachwiania z rozbiegu wchodzi w lot
  // lot
  instability: 4.2, control: 3.6, damping: 2.4, bodyLag: 0.07,
  sidePull: 4.4, sideControl: 6.4, sideDamping: 2.3, sideKick: 0.5, sideMax: 1.5,
  bank: 38 * RAD,         // przechyl calego skoczka przy krawedzi; tyle samo traci nosnosc
  // ladowanie i odjazd
  offSide: 0.75, sideTelemark: 0.45, sideShake: 0.8,
};

/** Fizyka arcade: wyzej, dalej i bez upadkow w powietrzu. Za krawedzia rownowagi jest salto, a salto laduje podmuch. */
export const ARCADE_TUNING = {
  ...WILD_TUNING, wall: 0, rescue: 0,
  push: 1.45, gravity: 0.96, lift: 1.03,
  trickTime: 0.95, trickLift: 0.62, trickDrag: 0.12, done: 0.86, // s na obrot, ulamek nosnosci w obrocie, od tylu obrotu da sie wyladowac
  gusts: 3, great: 0.93,  // najwiecej podmuchow naraz; wybicie od tej jakosci daje pierwszy
  gustTime: 0.9, gustUp: 14, gustOn: 3, // s, m/s2 w gore i do przodu w szczycie podmuchu
};
