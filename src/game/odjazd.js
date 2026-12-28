// Rownowaga po ladowaniu, palcem i mysza. Gracz lapie znacznik na pasku i prowadzi go tak samo jak w locie: palec o centymetr, znacznik o centymetr. Do fizyki idzie z tego zwykly drazek.
// Wczesniej palec na sniegu byl samym drazkiem: pchal skoczka tak dlugo, az gracz przesunal go z powrotem, wiec znacznik uciekal w druga strone.
// Siedzi przed zapisem ruchow, a nie w core: skok w zapisie to dalej ten sam drazek, wiec stare skoki, serwer i rekordy niczego nie zauwaza.
import { DT, TUNING } from '../core/tuning.js';
import { clamp } from '../core/hill.js';
import { groundIn } from '../core/physics.js';

const GRAB = 0.1;              // s od ladowania: tyle leci sam rzut po uderzeniu, potem mozna zlapac znacznik
const AHEAD = 0.12;            // s: rozpedzony znacznik lapie sie troche dalej, a nie w miejscu
const PULL = 10, CALM = 1.2;   // jak mocno znacznik idzie za palcem i jak gasi rozped
const FAR = 0.95, MOVED = 0.03; // najdalej da sie wskazac; tyle ruchu myszy to juz prowadzenie
// Na telefonie skoczek nie ucieka sam i sam nie wraca do srodka: stoi przy palcu, a nierownosci lekko nim chwieja i zawsze wraca pod palec. Lezy ten, kto pusci albo wyjedzie palcem za daleko. Komputer ma po staremu
export const SWAY = { start: 0.4, ramp: 0.8, gust: 0.15, push: 5, throw: 2, pull: 12, calm: 3, quick: 0.04 }; // od kiedy i jak plynnie wchodzi (s), o ile najwyzej odchylaja go od palca nierownosci, jak pcha i rzuca, gdy nikt nie trzyma palca, jak mocno idzie za palcem, jak trzyma sie jego predkosci i z jakim wygladzeniem (s)
// W locie tak samo, tylko slabiej: chwieje powietrze, w ulamkach drogi do krawedzi, a tuz przed ziemia sie uspokaja, bo wtedy patrzy sie na przyciski
export const DRIFT = { start: 0.8, ramp: 0.7, gust: 0.14, giant: 0.5, calm: [0.7, 1.1] };
const HOLD = 8; // co tyle krokow przesuwa sie miejsce palca w zapisie lotu
const EVERY = 4, STEP = 0.05;  // drazek zmienia sie co 4 kroki (60 razy na sekunde) i co 1/20, zeby zapis skoku nie puchl

/** -> { read(s, now, at): ruchy na ten krok, reset() }. at: { y, x, held, direct }: miejsce palca albo myszy w wychyleniach skoczka, czy prowadzi i czy dotknal samego paska. */
export function createRunout() {
  let from = null, n = 0, y = 0, x = 0, air = 0, was = 0, v = 0;
  /** Nierownosci zeskoku: inne w kazdym skoku, bo zaleza od miejsca ladowania. */
  const rough = (s, t = s.landedT, p = s.distance * 7.3) => 0.62 * Math.sin(t * 2.3 + p) + 0.38 * Math.sin(t * 4.1 + p * 1.7);
  const wild = (s) => { const k = clamp((s.landedT - SWAY.start) / SWAY.ramp, 0, 1); return k * k * (3 - 2 * k) * clamp(s.v / 22, 0.45, 1.1); };
  const round = (v) => Math.round(v / STEP) * STEP || 0;
  /** Drazek, ktory doprowadza znacznik do miejsca to i tam go trzyma. */
  const lead = (s, now, spin, to) => { const pace = clamp(s.v / 25, 0.4, 1.3), hold = (-pace * TUNING.outrunPull * to * ((to / TUNING.basin) ** 2 - 1)) / TUNING.outrunControl; return clamp(hold - PULL * (now - to) - CALM * spin, -1, 1); };
  /** Na telefonie: v to predkosc wskazanego miejsca, wiec znacznik rusza razem z palcem, a nerwowe poprawki go nie rozbujaja. */
  const chase = (s, to) => { const b = s.balance, snow = (-clamp(s.v / 25, 0.4, 1.3) * TUNING.outrunPull * b * ((b / TUNING.basin) ** 2 - 1)) / TUNING.outrunControl; return clamp(snow - SWAY.pull * (b - clamp(to, -1.2, 1.2)) - SWAY.calm * (s.spin - v), -1, 1); };
  /** Bez palca: fizyka sama stawia go do srodka, wiec to znosimy i pchamy dalej w te strone, w ktora juz leci. */
  const loose = (s, off) => { const b = s.balance, back = Math.max(0, 1 - (b / TUNING.basin) ** 2) * TUNING.outrunPull * b * clamp(s.v / 25, 0.4, 1.3); return clamp((off * (back + SWAY.push * b + SWAY.throw * rough(s))) / TUNING.outrunControl, -1, 1); };
  /** Lot palcem: do zapisu idzie miejsce palca przesuniete o tyle, o ile zachwialo skoczkiem powietrze. */
  const fly = (s, now) => {
    if (!air && (s.arcade || !now.down)) return now; if (s.arcade || !now.down || s.landing || s.trick) return { ...now, spot: now.spot + air };
    const D = DRIFT, edge = now.spot < 0 ? s.front : s.back, k = clamp((s.airTime - D.start) / D.ramp, 0, 1) * clamp((groundIn(s) - D.calm[0]) / (D.calm[1] - D.calm[0]), 0, 1) * (s.hill.giant ? D.giant : 1);
    if (n++ % HOLD === 0) air = k * edge * D.gust * rough(s, s.airTime, s.takeoffSpeed * 9);
    return { ...now, spot: now.spot + air };
  };
  return {
    reset() { from = null; n = 0; y = x = air = v = 0; },
    read(s, now, at) {
      if (s.phase === 'flight' && now.by === 'touch') return fly(s, now); if (air) this.reset();
      if (s.phase !== 'outrun' || s.safe || now.by === 'key') { if (from || y || x) this.reset(); return now; }
      const touch = now.by === 'touch', off = touch ? wild(s) : 0, fresh = !from; if (!at.held || s.landedT < GRAB) from = null; else from ??= at.direct ? [0, 0] : [s.balance + AHEAD * s.spin - at.y, s.side + AHEAD * s.sideSpin - at.x]; // zlapany znacznik zostaje tam, gdzie byl, i rusza dopiero z palcem
      if (from && touch) { const to = from[0] + at.y + off * SWAY.gust * rough(s); if (fresh) { was = to; v = 0; } v += (to - was - v * DT) / SWAY.quick; was = to; }
      if (n++ % EVERY === 0) { y = from ? round(touch ? chase(s, was) : lead(s, s.balance, s.spin, clamp(from[0] + at.y, -FAR, FAR))) : off ? round(loose(s, off)) : 0; x = from && s.pro ? round(lead(s, s.side, s.sideSpin, clamp(from[1] + at.x, -FAR, FAR))) : 0; }
      return { ...now, y, x, spot: 0, aside: 0 };
    },
  };
}
/** Czy mysz juz prowadzi, czy tylko lezy na biurku. */
export const steers = (y, x) => Math.max(Math.abs(y), Math.abs(x)) > MOVED;
