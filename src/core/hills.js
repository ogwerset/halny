// Fikcyjne obiekty. Nowa skocznia = nowy wpis w tej tablicy.
import { buildHill } from './hill.js';

const DEFS = [
  { id: 'mglawy-zleb', name: 'Mgławy Żleb', place: 'Dolina Świerkowa', K: 65, HS: 72, tableAngle: 9.5, inrunAngle: 33, inrunRadius: 58, tableLength: 5.2, tableHeight: 1.7, knollAngle: 7, landingAngle: 33, hn: 0.52, runoutRadius: 68, outrun: 75, baseInrun: 50, gateStep: 0.5, gates: 40, windBase: 0.2, gust: 0.5, theme: 'mist' },
  { id: 'sorholm', name: 'Sørholm', place: 'Zatoka Lodowa', K: 92, HS: 102, tableAngle: 10.5, inrunAngle: 35, inrunRadius: 80, tableLength: 6.1, tableHeight: 2.3, knollAngle: 7.5, landingAngle: 34, hn: 0.54, runoutRadius: 92, outrun: 85, baseInrun: 65, gateStep: 0.5, gates: 46, windBase: -0.3, gust: 0.7, theme: 'aurora' },
  { id: 'krucza-gran', name: 'Krucza Grań', place: 'Kotlina Halna', K: 122, HS: 137, tableAngle: 11, inrunAngle: 35, inrunRadius: 98, tableLength: 6.7, tableHeight: 3, knollAngle: 8, landingAngle: 34.5, hn: 0.56, runoutRadius: 115, outrun: 95, baseInrun: 78, gateStep: 0.55, gates: 50, windBase: 0.5, gust: 0.95, theme: 'evening' },
  { id: 'monte-ceniza', name: 'Monte Ceniza', place: 'Kaldera Południa', K: 130, HS: 147, tableAngle: 11.2, inrunAngle: 36, inrunRadius: 104, tableLength: 6.9, tableHeight: 3.2, knollAngle: 8, landingAngle: 35, hn: 0.565, runoutRadius: 124, outrun: 100, baseInrun: 82, gateStep: 0.55, gates: 50, windBase: -0.2, gust: 0.8, theme: 'ember' },
  { id: 'wielki-orlik', name: 'Wielki Orlik', place: 'Lodowa Tarcza', K: 200, HS: 234, tableAngle: 11.3, inrunAngle: 36, inrunRadius: 124, tableLength: 7.8, tableHeight: 3.9, knollAngle: 8.5, landingAngle: 35, hn: 0.585, runoutRadius: 195, outrun: 125, baseInrun: 109, gateStep: 0.65, gates: 56, windBase: 0.3, gust: 0.8, theme: 'day' },
  // Giganty: strome w srodku, lagodniejsze w strefie ladowania, dzieki czemu odleglosc wynika z lotu, a nie z przypadku
  { id: 'przepasc', name: 'Przepaść', place: 'Urwisko Północne', giant: true, K: 320, HS: 370, tableAngle: 11, inrunAngle: 37, inrunRadius: 150, tableLength: 8.5, tableHeight: 4.5, knollAngle: 10, landingAngle: 32, hn: 0.62, steepAngle: 37, easeFrom: 0.3, knollLength: 100, runoutRadius: 300, outrun: 170, baseInrun: 115, gateStep: 1, gates: 70, windBase: 0.2, gust: 0.7, theme: 'dusk' },
  { id: 'lodospad', name: 'Lodospad', place: 'Ściana Zorzy', giant: true, K: 560, HS: 640, tableAngle: 11, inrunAngle: 38, inrunRadius: 170, tableLength: 9, tableHeight: 5, knollAngle: 11, landingAngle: 32.5, hn: 0.62, steepAngle: 35, easeFrom: 0.15, knollLength: 100, runoutRadius: 420, outrun: 200, baseInrun: 120, gateStep: 1.2, gates: 80, windBase: 0, gust: 0.6, theme: 'aurora' },
  { id: 'koniec-swiata', name: 'Koniec Świata', place: 'Ponad chmurami', giant: true, K: 1000, HS: 1120, tableAngle: 11, inrunAngle: 38, inrunRadius: 190, tableLength: 10, tableHeight: 6, knollAngle: 12, landingAngle: 32.5, hn: 0.62, steepAngle: 36, easeFrom: 0.3, knollLength: 140, runoutRadius: 600, outrun: 230, baseInrun: 105, gateStep: 1.5, gates: 90, windBase: 0, gust: 0.5, theme: 'day' },
];

export const HILLS = DEFS.map(buildHill);
export const CUP_HILLS = HILLS.filter((h) => !h.giant);
export const hillById = (id) => HILLS.find((h) => h.id === id) ?? HILLS[0];
