// Rownowaga po ladowaniu, palcem i mysza. Gracz lapie znacznik na pasku i prowadzi go tak samo jak w locie: palec o centymetr, znacznik o centymetr. Do fizyki idzie z tego zwykly drazek.
// Wczesniej palec na sniegu byl samym drazkiem: pchal skoczka tak dlugo, az gracz przesunal go z powrotem, wiec znacznik uciekal w druga strone.
// Siedzi przed zapisem ruchow, a nie w core: skok w zapisie to dalej ten sam drazek, wiec stare skoki, serwer i rekordy niczego nie zauwaza.
import { TUNING } from '../core/tuning.js';
import { clamp } from '../core/hill.js';

const GRAB = 0.1;              // s od ladowania: tyle leci sam rzut po uderzeniu, potem mozna zlapac znacznik
const AHEAD = 0.12;            // s: rozpedzony znacznik lapie sie troche dalej, a nie w miejscu
const PULL = 10, CALM = 1.2;   // jak mocno znacznik idzie za palcem i jak gasi rozped
const FAR = 0.95, MOVED = 0.03; // najdalej da sie wskazac; tyle ruchu myszy to juz prowadzenie
const EVERY = 4, STEP = 0.05;  // drazek zmienia sie co 4 kroki (60 razy na sekunde) i co 1/20, zeby zapis skoku nie puchl

/** -> { read(s, now, at): ruchy na ten krok, reset() }. at: { y, x, held, direct }: miejsce palca albo myszy w wychyleniach skoczka, czy prowadzi i czy dotknal samego paska. */
export function createRunout() {
  let from = null, n = 0, y = 0, x = 0;
  const round = (v) => Math.round(v / STEP) * STEP || 0;
  /** Drazek, ktory doprowadza znacznik do miejsca to i tam go trzyma. */
  const lead = (s, now, spin, to) => { const pace = clamp(s.v / 25, 0.4, 1.3), hold = (-pace * TUNING.outrunPull * to * ((to / TUNING.basin) ** 2 - 1)) / TUNING.outrunControl; return clamp(hold - PULL * (now - to) - CALM * spin, -1, 1); };
  return {
    reset() { from = null; n = 0; y = x = 0; },
    read(s, now, at) {
      if (s.phase !== 'outrun' || s.safe || now.by === 'key') { if (from || y || x) this.reset(); return now; }
      if (!at.held || s.landedT < GRAB) from = null; else from ??= at.direct ? [0, 0] : [s.balance + AHEAD * s.spin - at.y, s.side + AHEAD * s.sideSpin - at.x]; // zlapany znacznik zostaje tam, gdzie byl, i rusza dopiero z palcem
      if (n++ % EVERY === 0) { y = from ? round(lead(s, s.balance, s.spin, clamp(from[0] + at.y, -FAR, FAR))) : 0; x = from && s.pro ? round(lead(s, s.side, s.sideSpin, clamp(from[1] + at.x, -FAR, FAR))) : 0; }
      return { ...now, y, x, spot: 0, aside: 0 };
    },
  };
}
/** Czy mysz juz prowadzi, czy tylko lezy na biurku. */
export const steers = (y, x) => Math.max(Math.abs(y), Math.abs(x)) > MOVED;
