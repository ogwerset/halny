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
  { id: 'lodospad', name: 'Lodospad', place: 'Ściana Zorzy', giant: true, updraft: 1.06, K: 560, HS: 640, tableAngle: 11, inrunAngle: 38, inrunRadius: 170, tableLength: 9, tableHeight: 5, knollAngle: 9, landingAngle: 27, hn: 0.62, steepAngle: 39, easeFrom: 0, knollLength: 110, runoutRadius: 420, outrun: 200, baseInrun: 138, gateStep: 1.2, gates: 80, windBase: 0, gust: 0.6 },
  { id: 'koniec-swiata', name: 'Koniec Świata', place: 'Ponad chmurami', giant: true, updraft: 1.03, K: 1000, HS: 1120, tableAngle: 11, inrunAngle: 38, inrunRadius: 190, tableLength: 10, tableHeight: 6, knollAngle: 12, landingAngle: 27, hn: 0.62, steepAngle: 40, easeFrom: 0, knollLength: 70, runoutRadius: 600, outrun: 230, baseInrun: 140, gateStep: 1.2, gates: 90, windBase: 0, gust: 0.5 },
];

export const HILLS = DEFS.map(buildHill);
export const CUP_HILLS = HILLS.filter((h) => !h.giant);
export const hillById = (id) => HILLS.find((h) => h.id === id) ?? HILLS[0];
