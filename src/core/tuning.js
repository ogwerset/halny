// Wszystkie stale fizyki w jednym miejscu. Jednostki SI, katy w radianach.
// Zrodla i to, co jest decyzja projektowa, opisuje docs/ZRODLA.md.
export const RAD = Math.PI / 180;
export const DT = 1 / 240;
/** Numer fizyki. Kazda zmiana, po ktorej ten sam ruch daje inny skok, musi go podniesc: stare zapisy ruchow i rekordy online przestaja wtedy pasowac. Pilnuje tego tests/tape.test.js. */
export const PHYSICS = 3;
export const G = 9.81;
export const RHO = 1.2;
export const MASS = 64;
export const BASE_ASSIST = 0.12;

export const TUNING = {
  // rozbieg i wybicie
  inrunFriction: 0.02, crouchArea: 0.2, highArea: 0.27, standArea: 0.55, // m2: przysiad, bez przysiadu, wyprostowany
  pushSpeed: 2.6,      // m/s prostopadle do progu przy pelnym wybiciu
  pushTime: 0.3,       // s, tyle trwa prostowanie
  pushIdeal: 0.26,     // s przed progiem: ruch konczy sie rowno z progiem
  bothIn: 0.3,         // s od pierwszego przycisku myszy, w ktorych drugi zmienia telemark na dwie nogi
  pushAfter: 0.4,      // s za progiem, przez ktore spoznione wybicie jeszcze cos robi: nie niesie, tylko obraca na glowe
  tooEarly: 0.3, trip: -1.6, // s przed dobrym momentem: od tylu skoczek traci rownowage i spada z progu; rad/s, z jaka leci przez dzioby
  aimLift: 0.1, aimSpin: 0.22, // ster w chwili wybicia: do tylu wyzej, do przodu szybciej na narty
  late: 4.9, early: 0.35, spare: 0.008, // kara za prog, decyzja projektowa (docs/raporty/42.md). late: jaka czesc predkosci odbicia zabiera kazda s spoznienia: nogi pchaja z rowna sila, a stol konczy sie w pol ruchu. early: o tyle wiecej, niz wynika z samego opadania, traci ten, kto wybil sie za wczesnie. spare: s w obie strony, ktore nic nie kosztuja, bo sama klatka obrazu trwa 16 ms
  goodSpin: 0.28, earlySpin: 1.5, earlyMost: 0.6, lateSpin: 0.3, lateDive: 9, noSpin: -0.35, // rad/s: obrot z progu: dobre wybicie lekko na narty, za wczesnie na plecy, za pozno na glowe
  // powietrze: pomiary w tunelu (Schmolzer i Mueller), docs/ZRODLA.md. Kat natarcia w stopniach, wynik w m2
  liftPolar: [-0.439, 0.0607, -7.19e-4], dragPolar: [-0.032, 0.01232, 2.283e-4], liftScale: 1.09, dragScale: 0.84,
  dragBody: 0.32, flat: 0.65, bodyShut: 0.5, liftBody: 0.4, dragFlat: 0.12, dragMove: 0.035, // opor (m2), ktory dochodzi, gdy cialo stoi do pradu; jaka jego czesc oddaje cialo polozone nizej niz wzorcowo; jaka liczy sie, dopoki V jest zlozone; ile nosnosci zabiera stojace cialo; opor dochodzacy przy zlozonym V (m2); koszt ruchu ciala (m2 na rad/s)
  // cialo: kat miedzy nogami a nartami, ktory ustawia gracz
  takeoffBody: 62 * RAD, bestBody: 16 * RAD, midBody: 22 * RAD, bodyFront: 14 * RAD, bodyBack: 24 * RAD, // na progu, wzorcowo, ster w srodku, ile w przod i ile w tyl
  yields: 0.2, // przy wyzszym kacie natarcia prad podnosi tulow i otwiera biodra, przy nizszym skoczek kladzie sie plasko: ulamek odchylenia od wzorcowego kata
  // za gleboko: kto dalej ciagnie do przodu, choc lezy juz najnizej, sklada tulow miedzy narty, az glowa schodzi pod nie. Mniejszy opor i troche wiecej nosnosci, ale do przewrotki jest blizej, a z tak nisko dluzej sie wstaje
  deep: 15 * RAD, deepFrom: 0.8, deepOver: 0.2, deepAfter: 0.35, deepHold: 1.3, deepIn: 2.4, deepOut: 2.8, deepFold: 0.15, deepEase: 0.3, deepGap: 0.1, deepLift: 0.02, // rad, od jakiego steru, o ile mocniej niz trzeba i po ilu s, ile s da sie tak docisnac bez odpuszczania, 1/s w dol i z powrotem, o ile unosza sie wtedy narty, o ile slabiej ciagnie wtedy cialo do przodu (tyle samo da sie juz tylko trzymac), o ile blizej jest krawedz i ile nosnosci daje tulow, ktory nie zaslania juz nart
  // V: polowa kata rozwarcia, kazda narta osobno. Rozpycha je napor powietrza i wiatr pod narty, wiatr w plecy je zbiera, wysoko podniesione narty prad rozchyla bardziej, a slabe wybicie otwiera wolniej, wezej i krzywo
  vee: { after: 0.06, over: 0.42, rest: 16 * RAD, flow: 4 * RAD, wind: 0.8 * RAD, up: 0.2 * RAD, push: 0.34, deep: 3.6 * RAD, stand: 3.5 * RAD, hz: 1.5, damping: 0.42, gust: 1.1 * RAD, cross: 1.5 * RAD, skew: 5.5 * RAD, calm: 0.7 * RAD, least: 13 * RAD, most: 22 * RAD, lift: 0.02 },
  // reka gracza ponad pomiar z tunelu, decyzja projektowa: m2 na rad. lift i time: ile i jak dlugo niesie szybkie podniesienie nart, sink: jaka czesc tego zabiera pchniecie w dol, up: opor za stanie wyzej, down: ile oporu znika, gdy skoczek lezy nizej
  hand: { lift: 1.5, time: 0.4, sink: 0.5, up: 2.4, down: 0, from: 0.8, jerk: 0.12, most: 0.6, full: 125, long: 225, least: 0.25, slack: 0.12 },
  touch: { drag: 0.025, from: 140, to: 200 }, // m2: staly opor skoku prowadzonego palcem, rosnie miedzy tymi punktami K, zeby palec na lotach nie mial latwiej niz klawiatura
  bodyHz: 2.2, bodyDamping: 0.85, layRate: 0.34, layPress: 0.16, layHard: 0.25, dragLay: 0.16, layFree: 2.6, // jak szybko cialo idzie za reka; rad/s, z jaka da sie klasc zaraz za progiem, i ile s to trwa
  // uklad skoczek-narty jako jedno cialo w pradzie. Rownowaga jest chwiejna jak na linie: kazde odchylenie od wzorcowego kata samo rosnie, a zatrzymuje je tylko cialo.
  // Do tylu jest hamulec: skoczek staje w powietrzu jak spadochron i laduje blisko. Do przodu nie ma nic, za krawedzia prad lapie narty z gory
  idealStart: 0.24, idealFrom: 0.315, idealPath: 0.64, // wzorcowy kat natarcia: na progu, po rozlozeniu V i ile rosnie na kazdy radian opadania toru
  unstable: 3.07, grip: 5, damping: 5, stands: 0.08, pull: 0.3, // rad/s2 na radian odchylenia i na jednostke wychylenia ciala, 1/s, ile najwyzej wazy stojace cialo i ile dodaje sam ster do siebie
  needFrom: -0.46, needPath: 2.05, needLow: 0.14, needMost: 0.74, // ile trzeba lezec na nartach, zeby kat stal w miejscu: zaraz po wybiciu, ile dochodzi na radian opadania toru ile najmniej, gdy prad niesie poziomo, i ile najwiecej
  frontGap: 12 * RAD, frontStart: 20 * RAD, backGap: 27 * RAD, soft: 5 * RAD, // od wzorcowego kata do przewrotki i do przeciagniecia
  settle: 12, settleOver: 0.1, settleFor: [1.2, 2], // rad/s2 na radian ponad tyle odchylenia: zanim skoczek ulozy sie w locie, sam wciska dzioby kostkami, wiec prad go nie stawia; miedzy tymi sekundami lotu przejmuje to gracz
  press: 60, pressOver: 0.14, // to samo przez caly lot i w kazdym trybie, gdy gracz trzyma ↑ albo dociaga drazek do konca: im wyzej dzioby, tym mocniej je wciska
  brakeFrom: 15 * RAD, brake: 16, runaway: 4.2, // odkad i jak mocno powietrze trzyma stojacego skoczka, rad/s2 na radian; za krawedzia rad/s2
  edgeTime: 0.35, lead: 0.12, // s: tyle za krawedzia do upadku i o tyle naprzod widac rownowage
  gustKick: 0.5, kickMax: 3, powerMax: 1.3,
  follow: 0.8, turnRate: 5, // jaka czesc pionowego pradu narty przejmuja obrotem i jak szybko, 1/s
  openTime: 0.75,      // s od progu do pelnego V
  // narty wisza na kostkach: podmuch i szybki ruch ciala podrywa najpierw je
  flapHz: 1.5, flapDamping: 0.3, flapGust: 1.4 * RAD, flapRise: 1 * RAD, flapMax: 7 * RAD, flapBody: 0.03,
  // nad dolem zeskoku stok jest najbardziej stromy, a skoczek leci najnizej, wiec podmuch pod narty (ponad sredni wiatr tego skoku) niesie go tam mocniej: ulamek nosnosci na kazdy m/s, od jakiej czesci drogi do K narasta i gdzie jest pelny, i przy jakim wietrze przestaje rosnac
  low: { lift: 0.035, from: 0.55, full: 0.85, most: 5 },
  // przed ziemia skoczek staje na nartach i wiesza sie na powietrzu: narty w gore, wiecej nosnosci i oporu
  flare: 7 * RAD, flareUp: 1.7, flareLift: 0.3, // rad, o ile rosnie wzorcowy kat, i sama sila, ktora podnosi narty
  // ladowanie: ile metrow rownowaznego upadku wytrzyma skoczek; na gigantach lezy gleboki puch
  minPrep: 0.1, telemarkPrep: 0.36, telemarkHold: 2.8, parallelHold: 3.6, giantHold: 1.6, offBalance: 0.85,
  telemarkFlat: 0.3, telemarkSlope: [9, 21], parallelFlat: 0.65, parallelSlope: [3, 14], // ile z tego zostaje na plaskim i miedzy jakimi nachyleniami (stopnie) ucieka
  squatHold: 5.6, squatFlat: 0.85, squatFrom: 0.75, squatDip: 0.2, squatGive: 0.4, squatRise: 0.8, squatCalm: 0.45, // za daleko na zwykle dwie nogi: kto zdazyl sie przygotowac i leci rowno, ten siada prawie na narty. m rownowaznego upadku na stoku i ile z tego na plaskim, od jakiej czesci zwyklej granicy zaczyna siadac, o ile m glebiej schodza biodra, o ile miekciej ida w dol, o ile wolniej wstaje i o ile slabiej nim rzuca, bo siedzi nisko
  legsHz: 1.55, legsDamping: 0.5, legsMax: 0.5, // nogi po dotknieciu sniegu: sprezyna z tlumieniem, m
  legsFrom: 4, legsGive: 0.17, legsRise: 5, // sila nog ma granice, wiec mocniejsze uderzenie hamuja dluzej i glebiej: od tylu m/s sa miekkie i o tyle na kazdy nastepny m/s, a przez nastepne legsRise m/s wstawanie zwalnia do spokojnego
  // odjazd: |tilt| ponizej `basin` prostuje sie samo, powyzej trzeba ratowac
  glide: 0.3, skid: 0.55, stopAt: 9.5, stopTurn: 1.2, stopRate: 3.6, // hamowanie na wybiegu: tarcie na wprost i bokiem, predkosc (m/s), od ktorej skoczek obraca narty w poprzek, o ile radianow i jak szybko (1/s)
  outrunPull: 6, basin: 0.34, outrunControl: 7, outrunDamping: 2.2, landingKick: 2.5, shake: 2.4,
  // zdarzenie 'gust': m/s odchylki od sredniej i gotowosc na nastepne
  gustOn: 1, gustOff: 0.5,
};

/**
 * Chory wiatr rzadzi sie zrecznosciowo: rzuca tak samo daleko i wysoko, ale skok da sie uratowac i ustac, jezeli skonczy sie na stoku. Na plaskim nie ustoi nikt.
 * Czyta to tylko skok z wind.wild. Zwykly wiatr, konkurs i puchar nigdy tu nie zagladaja.
 */
export const WILD_TUNING = {
  kick: 1.2, room: 1.5, stands: 0.26, runaway: 0.8, // rzuca tak, ze bez kontry sie nie da, ale granice sa szersze, a kto sie postawi, ten wraca zza krawedzi
  sail: 0.42, // o tyle mocniej niesie prad z dolu: cialo i narty lapia go cala plaszczyzna
  follow: 1, turnRate: 12, // narty szybciej ukladaja sie za pradem
  rescue: 0.8,             // upadek przychodzi dopiero po tylu sekundach za granica
  cushion: 1.8, most: 6, over: 0.6, slope: [12, 25], // m rownowaznego upadku, do ktorych puch na stoku splaszcza uderzenie; od `most` nie nadaza i przepuszcza te czesc reszty; na nachyleniu miedzy `slope` (stopnie) dopiero zaczyna dzialac
  offBalance: 0.5, kickback: 0.6, grip: 1.3, // krzywe ladowanie kosztuje mniej, a po twardym slabiej rzuca
  slam: 20, slamCushion: 3.2, slamTelemark: 0.34, // m/s docisku: puch nie nadaza, telemark puszcza, dwie nogi jeszcze trzymaja
};

/**
 * Trudne sterowanie: te same zasady, ale dochodzi os na boki, granice sa ciasniejsze, wybicie ostrzejsze i ma kierunek.
 * Czyta to tylko skok z pro. Boki: + to prawo.
 */
export const PRO_TUNING = {
  sharp: 1.5,             // o tyle ostrzej liczy sie moment wybicia
  room: 0.95, gust: 1.1, // ciasniejsze granice, mocniejsze podmuchy
  sidePull: 22, sideRange: 1.2, sideDamping: 7.4, sideDrift: 34, // boczny wiatr znosi, a ster go kontruje
  bank: 34 * RAD,         // przechyl calego skoczka przy krawedzi; tyle samo traci nosnosc
  offSide: 0.75, sideTelemark: 0.45, sideShake: 0.8,
};

/** Fizyka arcade: wyzej, dalej i bez upadkow w powietrzu. Za krawedzia rownowagi jest salto, a salto laduje podmuch. */
export const ARCADE_TUNING = {
  ...WILD_TUNING, kick: 0.8, room: 1.4, rescue: 0.2,
  push: 1.45, gravity: 0.96, lift: 1.03,
  trickTime: 0.95, trickLift: 0.85, poseLift: 0.94, trickDrag: 0.05, done: 0.86, // s na obrot, ulamek nosnosci w obrocie, od tylu obrotu da sie wyladowac
  joinBy: 0.6, link: 0.4, grabTime: 0.14, grabWorth: 6, step: 0.25, most: 2, // do tej czesci figury da sie dolozyc druga, s po figurze na polaczenie z nastepna, s i punkty za chwyt, mnoznik kombo: krok i najwyzszy
  gusts: 3, great: 0.93,  // najwiecej podmuchow naraz; wybicie od tej jakosci daje pierwszy
  gustTime: 0.9, gustUp: 14, gustOn: 3, // s, m/s2 w gore i do przodu w szczycie podmuchu
};
