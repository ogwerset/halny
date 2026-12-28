// Fikcyjne obiekty. Nowa skocznia = nowy wpis w tej tablicy.
import { buildHill } from './hill.js';

// Profile roznia sie tak, jak roznia sie prawdziwe obiekty: rozbieg 29-37 stopni, prog 2-5,5 m nad bula, bula plaska albo od razu stroma.
const DEFS = [
  { id: 'mglawy-zleb', name: 'Mgławy Żleb', place: 'Dolina Świerkowa', K: 65, HS: 72, tableAngle: 10, inrunAngle: 30, inrunRadius: 62, tableLength: 5.2, tableHeight: 2.1, knollAngle: 5, landingAngle: 33, hn: 0.52, runoutRadius: 68, outrun: 75, baseInrun: 56, gateStep: 0.5, gates: 40, windBase: 0.2, gust: 0.5 },
  { id: 'sorholm', name: 'Sørholm', place: 'Zatoka Lodowa', K: 92, HS: 102, tableAngle: 11, inrunAngle: 37, inrunRadius: 74, tableLength: 6.1, tableHeight: 2.9, knollAngle: 7, landingAngle: 33.5, hn: 0.54, runoutRadius: 92, outrun: 85, baseInrun: 62, gateStep: 0.5, gates: 46, windBase: -0.3, gust: 0.7 },
  { id: 'krucza-gran', name: 'Krucza Grań', place: 'Kotlina Halna', K: 122, HS: 137, tableAngle: 11, inrunAngle: 35, inrunRadius: 98, tableLength: 6.7, tableHeight: 3, knollAngle: 8, landingAngle: 34.5, hn: 0.56, runoutRadius: 115, outrun: 95, baseInrun: 78, gateStep: 0.55, gates: 50, windBase: 0.5, gust: 0.95 },
  { id: 'monte-ceniza', name: 'Monte Ceniza', place: 'Kaldera Południa', K: 130, HS: 147, tableAngle: 11.5, inrunAngle: 29, inrunRadius: 118, tableLength: 6.9, tableHeight: 4.4, knollAngle: 8.5, landingAngle: 36, hn: 0.57, runoutRadius: 124, outrun: 100, baseInrun: 100, gateStep: 0.55, gates: 50, windBase: -0.2, gust: 0.8 },
  { id: 'wielki-orlik', name: 'Wielki Orlik', place: 'Lodowa Tarcza', K: 200, HS: 234, tableAngle: 11.3, inrunAngle: 36, inrunRadius: 124, tableLength: 7.8, tableHeight: 3.9, knollAngle: 8.5, landingAngle: 35, hn: 0.585, runoutRadius: 195, outrun: 125, baseInrun: 109, gateStep: 0.65, gates: 56, windBase: 0.3, gust: 0.8 },
  // Giganty: strome w srodku, lagodniejsze w strefie ladowania, dzieki czemu odleglosc wynika z lotu, a nie z przypadku
  { id: 'przepasc', name: 'Przepaść', place: 'Urwisko Północne', giant: true, updraft: 1.02, K: 320, HS: 370, tableAngle: 11, inrunAngle: 37, inrunRadius: 150, tableLength: 8.5, tableHeight: 5.5, knollAngle: 10, landingAngle: 26, hn: 0.62, steepAngle: 41, easeFrom: 0, knollLength: 36, runoutRadius: 300, outrun: 170, baseInrun: 100, gateStep: 1, gates: 70, windBase: 0.2, gust: 0.7 },
  // Nowsze skocznie maja zeskok z normy FIS (zone, patrz hill.js): inna bula i inna strefa ladowania, wiec leci sie na nich inaczej.
  // mala: krotki stromy rozbieg w zboczu, 2,8 s w powietrzu
  { id: 'zajecza-gorka', name: 'Zajęcza Górka', place: 'Osiedle pod Lasem', K: 55, HS: 60, tableAngle: 8.6, inrunAngle: 35.5, inrunRadius: 56, tableLength: 4, tableHeight: 2.4, knollAngle: 5.7, landingAngle: 32, hn: 0.535, zone: { steep: 34.2, before: 11, low: 29, after: 5.5 }, runoutRadius: 56, outrun: 65, baseInrun: 42, gateStep: 0.5, gates: 36, windBase: 0.1, gust: 0.35 },
  // stara: plaski, wysoki prog i garb zaraz za nim. Leci sie 5 m nad stokiem, a laduje prawie dwa razy twardziej niz gdzie indziej
  { id: 'hutniczy-garb', name: 'Hutniczy Garb', place: 'Dolina Starej Huty', K: 84, HS: 92, tableAngle: 8, inrunAngle: 32, inrunRadius: 70, tableLength: 5.4, tableHeight: 4.4, knollAngle: 5, landingAngle: 31.2, hn: 0.56, zone: { steep: 34.8, before: 30, low: 27, after: 8.5 }, runoutRadius: 72, outrun: 80, baseInrun: 60, gateStep: 0.5, gates: 46, windBase: 0.1, gust: 0.6 },
  // nowoczesna, lotna: niski prog i bula, ktora idzie za torem lotu, wiec skoczek wisi 2-3 m nad sniegiem, a wiatr pod narty niesie go daleko za HS
  { id: 'yukimine', name: 'Yukimine', place: 'Wzgórze nad Miastem', K: 115, HS: 128, tableAngle: 11.7, inrunAngle: 34, inrunRadius: 110, tableLength: 6.8, tableHeight: 2.1, knollAngle: 5, landingAngle: 33, hn: 0.545, zone: { steep: 34.5, before: 20, low: 30.5, after: 13 }, runoutRadius: 120, outrun: 95, baseInrun: 85, gateStep: 0.5, gates: 50, windBase: 0.4, gust: 0.6 },
  // klasyczny mamut z normy: dluga stroma strefa ladowania, w ktorej jeszcze za punktem K da sie bezpiecznie wyladowac
  { id: 'velika-senca', name: 'Velika Senca', place: 'Dolina Siedmiu Szczytów', K: 185, HS: 206, tableAngle: 11, inrunAngle: 35, inrunRadius: 125, tableLength: 7.6, tableHeight: 4.6, knollAngle: 8, landingAngle: 32.6, hn: 0.58, zone: { steep: 35.6, before: 42, low: 29.2, after: 21 }, runoutRadius: 175, outrun: 125, baseInrun: 100, gateStep: 0.65, gates: 56, windBase: 0.3, gust: 0.75 },
  // skocznia sponsora: miedzy duza a mamutem. Dlugi lot nad stroma bula, a podmuchy robia w powietrzu dziury jak w serze
  { id: 'hala-serowina', name: 'Hala Serowina', place: 'Owcza Dolina', K: 140, HS: 158, tableAngle: 11.4, inrunAngle: 35, inrunRadius: 108, tableLength: 6.9, tableHeight: 3.4, knollAngle: 7.2, landingAngle: 33.4, hn: 0.56, zone: { steep: 35.4, before: 33, low: 30, after: 18 }, runoutRadius: 130, outrun: 105, baseInrun: 88, gateStep: 0.55, gates: 50, windBase: 0.3, gust: 0.95, after: 7 }, // after: o tyle sekund dluzej stoja noty w pokoju, bo do skoczka podbiega maskotka
  // druga skocznia sponsora: rowny, mocny rozbieg po silosach i wiatr z pustych pol, ktory wieje prosto pod narty i prawie nie szarpie
  { id: 'pig-squeal', name: 'Pig Squeal Arena', place: 'Wielkie Chlewiska', K: 104, HS: 116, tableAngle: 10.6, inrunAngle: 33.5, inrunRadius: 90, tableLength: 6.4, tableHeight: 3.3, knollAngle: 6.2, landingAngle: 33, hn: 0.55, zone: { steep: 34.8, before: 24, low: 30, after: 12 }, runoutRadius: 100, outrun: 92, baseInrun: 76, gateStep: 0.5, gates: 48, windBase: 0.7, gust: 0.4 },
  // plac budowy sponsora: miedzy najwieksza duza a mamutem. Wysoki prog, dlugi rozbieg na rusztowaniu, a wiatr szarpie miedzy betonowymi szkieletami
  { id: 'budowa-dzokerek', name: 'Budowa Dżokerek', place: 'Nowe Rusztowice', K: 160, HS: 180, tableAngle: 11.2, inrunAngle: 35, inrunRadius: 116, tableLength: 7.2, tableHeight: 3.9, knollAngle: 7.6, landingAngle: 33, hn: 0.57, zone: { steep: 35.6, before: 37, low: 29.6, after: 20 }, runoutRadius: 150, outrun: 115, baseInrun: 94, gateStep: 0.6, gates: 52, windBase: 0.1, gust: 0.85 },
  // mamut z prawdziwego certyfikatu FIS (raport 43): prog tuz nad bula, wiec zaraz za nim leci sie dwa razy nizej niz na Wielkim Orliku, a potem dlugo nad stokiem, ktory ucieka na 38 stopni
  { id: 'stormvidda', name: 'Stormvidda', place: 'Jezioro Dwóch Wysp', K: 200, HS: 240, tableAngle: 11, inrunAngle: 36, inrunRadius: 118, tableLength: 8, tableHeight: 2.64, knollAngle: 6.33, landingAngle: 34, hn: 0.6, zone: { steep: 38, before: 35, low: 28, after: 40 }, runoutRadius: 109, outrun: 116.5, baseInrun: 94, gateStep: 0.85, gates: 42, windBase: 0.3, gust: 0.7 },
  // skocznia usypana ze sniegu na gorskim zboczu: poza stromizna i tym, co podaje raport 43, profil jest oszacowany
  { id: 'frostafell', name: 'Frostafell', place: 'Fiord Wielorybów', K: 240, HS: 300, tableAngle: 11, inrunAngle: 30, inrunRadius: 140, tableLength: 8.5, tableHeight: 2, knollAngle: 7, landingAngle: 34, hn: 0.62, zone: { steep: 36, before: 40, low: 28, after: 60 }, runoutRadius: 230, outrun: 170, baseInrun: 114, gateStep: 0.85, gates: 58, windBase: 0.4, gust: 0.5 },
  // mala i plaska: szybki najazd, niski prog, lot o jedna trzecia nizszy niz na Zajeczej Gorce
  { id: 'mossbury', name: 'Mossbury', place: 'Hrabstwo Mżawki', K: 50, HS: 55, tableAngle: 8, inrunAngle: 32, inrunRadius: 52, tableLength: 4, tableHeight: 1.7, knollAngle: 5, landingAngle: 31, hn: 0.51, zone: { steep: 33, before: 9, low: 24.5, after: 6.5 }, runoutRadius: 55, outrun: 60, baseInrun: 46, gateStep: 0.45, gates: 48, windBase: 0.1, gust: 0.4 },
  { id: 'lodospad', name: 'Lodospad', place: 'Ściana Zorzy', giant: true, updraft: 1.06, K: 560, HS: 640, tableAngle: 11, inrunAngle: 38, inrunRadius: 170, tableLength: 9, tableHeight: 5, knollAngle: 9, landingAngle: 27, hn: 0.62, steepAngle: 39, easeFrom: 0, knollLength: 110, runoutRadius: 420, outrun: 200, baseInrun: 138, gateStep: 1.2, gates: 80, windBase: 0, gust: 0.6 },
  { id: 'koniec-swiata', name: 'Koniec Świata', place: 'Ponad chmurami', giant: true, updraft: 1.03, K: 1000, HS: 1120, tableAngle: 11, inrunAngle: 38, inrunRadius: 190, tableLength: 10, tableHeight: 6, knollAngle: 12, landingAngle: 27, hn: 0.62, steepAngle: 40, easeFrom: 0, knollLength: 70, runoutRadius: 600, outrun: 230, baseInrun: 140, gateStep: 1.2, gates: 90, windBase: 0, gust: 0.5 },
];

export const HILLS = DEFS.map(buildHill);
/** Kolejnosc w menu: od najmniejszej. */
export const BY_SIZE = [...HILLS].sort((a, b) => a.K - b.K);
/** Puchar klasyczny. Gracz moze wybrac inne skocznie, a zapis sprzed tego wyboru (bez listy) gra dalej te piec. */
export const CUP_CLASSIC = ['mglawy-zleb', 'sorholm', 'krucza-gran', 'monte-ceniza', 'wielki-orlik'];
export const CUP_MIN = 2; // jeden konkurs to jeszcze nie puchar
/** Lista skoczni pucharu z zapisu: bez nieznanych i powtorzonych, a gdy zostaje za malo, klasyczna. */
export const cupIds = (ids) => { const out = Array.isArray(ids) ? [...new Set(ids)].filter((id) => HILLS.some((h) => h.id === id)) : []; return out.length >= CUP_MIN ? out : [...CUP_CLASSIC]; };
/** Kalendarz trwajacego pucharu: runda w zapisie to numer na tej liscie. */
export const cupHills = (cup) => cupIds(cup?.hills).map((id) => HILLS.find((h) => h.id === id));
export const hillById = (id) => HILLS.find((h) => h.id === id) ?? HILLS[0];
