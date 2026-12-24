// Rece gracza w locie. Skoczek czuje wiatr i sam poprawia pozycje, ale tylko dopoki gracz go prowadzi: bez steru po chwili leci na glowe albo na plecy.
// Ster kladzie go dalej na narty (↑) albo go stawia (↓), a puszczony wraca do pozycji. Fizyka dostaje z tego pochylenie, takie samo jak od rywali z pilot.js.
import { roomAhead, roomBehind } from './physics.js';
import { DT } from './tuning.js';
import { clamp } from './hill.js';

/**
 * rest, bold, brake: ile zapasu do granicy zajmuje skoczek bez klawisza, z ↑ i z ↓ do oporu; 1 to krawedz.
 * Chwianie to odchylenie od tej pozycji, w tych samych jednostkach. fall: jak szybko narasta (1/s), most: najwyzej tyle na sekunde, zeby dalo sie zareagowac, basin: do tylu wraca samo,
 * gust: ile dorzuca kazdy m/s podmuchu na sekunde, fix i more: jak szybko ster je zbija i jak szybko poglebia.
 */
export const HANDS = {
  simple: { rest: 0.42, bold: 0.8, brake: -0.45, fall: 1.7, most: 0.5, basin: 0.34, gust: 0.13, fix: 3.8, more: 0.06 },
  hard: { rest: 0.4, bold: 0.8, brake: -0.7, fall: 2, most: 0.6, basin: 0.32, gust: 0.16, fix: 3.8, more: 0.1 },
  arcade: { rest: 0.5, bold: 0.84, brake: -1.7, fall: 1.4, most: 0.3, basin: 0.4, gust: 0.1, fix: 3.4, more: 0 }, // za tylna krawedzia jest salto
  giant: { rest: 0.56, bold: 0.68 }, // na gigancie lot trwa kilkanascie sekund: dobra pozycja lezy blizej krawedzi, a do oporu nie wolno przeleciec zeskoku
  alone: 0.25, lose: 0.25, // s: tyle po puszczeniu steru skoczek trzyma sie sam, a potem tak szybko traci rownowage
  heavy: 0.14,  // glowa ciagnie do przodu, wiec bez steru nikt nie stoi idealnie na srodku
};
const handsOf = (s) => (s.arcade ? HANDS.arcade : s.pro ? HANDS.hard : HANDS.simple);

/** Wolane raz na krok lotu. stick: -1 (w przod) .. 1 (w tyl), 0 to puszczony ster. -> pochylenie dla step() */
export function hold(s, stick) {
  const H = handsOf(s), { rest, bold } = s.hill.giant && !s.arcade ? HANDS.giant : H, ahead = roomAhead(s), behind = roomBehind(s);
  s.idle = Math.abs(stick) > 0.05 || s.landing || s.trick ? 0 : s.idle + DT;
  if (s.trick) s.drift = 0;
  // chwianie: + w przod. Male zbiera skoczek sam, wieksze narasta
  const d = s.drift, basin = H.basin * Math.exp(-Math.max(0, s.idle - HANDS.alone) / HANDS.lose), calm = 1 - s.assist;
  const push = -stick, against = push * d < 0;
  s.drift = clamp(d + (calm * Math.sign(d) * Math.min(H.most, H.fall * Math.abs(d)) * clamp(Math.abs(d) / basin - 1, -1, 1) + calm * (HANDS.heavy - H.gust * clamp(s.windNow - s.wind.mean, -3, 3)) + push * (against ? H.fix : H.more)) * DT, -1.6, 1.6);
  // ster zbija chwianie do zera, ale go nie przerzuca na druga strone
  if (against && s.drift * d < 0) s.drift = 0;
  const lean = stick < 0 ? rest + (bold - rest) * -stick : rest + (H.brake - rest) * stick;
  // chory wiatr rzuca w obie strony, wiec skoczek szuka srodka miedzy granicami
  if (s.wind.wild && !s.arcade) return clamp((behind - ahead) / 2 + (stick * 0.8 - s.drift) * (ahead + behind) / 2, -1, 1);
  const to = lean + s.drift;
  return clamp(-to * (to > 0 ? ahead : behind), -1, 1);
}

/** Trudne sterowanie, boki: skoczek sam kontruje czesc bocznego wiatru, reszta nalezy do gracza. steer: -1 .. 1. W arcade ster do oporu to beczka. */
export const holdSide = (s, steer) => (s.arcade && Math.abs(steer) > 0.9 ? steer : clamp(steer - 0.35 * s.side - 0.12 * s.sideSpin, -1, 1));
