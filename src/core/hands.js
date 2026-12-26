// Klawisz zamienia sie w polozenie ciala. Mysz jest plynna, wiec idzie prosto do fizyki; klawisz ma tylko dwa stany, dlatego puszczony zostawia skoczka
// tam, gdzie cialo rownowazy prad, a wcisniety kladzie go mocniej albo stawia. Miesnie trzymaja pozycje tylko chwile: kto nie prowadzi, temu odchylenie zaczyna rosnac, az lezy.
// Palec wskazuje miejsce na wskazniku, a skoczek sam do niego dochodzi. Ma to te same miesnie, zasady po puszczeniu i granice co klawisz.
import { idealAttack, leanFor, needOf } from './flight.js';
import { DT, PRO_TUNING, TUNING } from './tuning.js';
import { clamp, lerp } from './hill.js';

const HANDS = {
  press: 0.45, raise: 0.35, // o ile wychylenia zmienia wcisniety ↑ i ↓
  feel: 2.5, gone: -3.2,   // na radian: jak mocno prowadzony skoczek sam trzyma kat i jak go gubi, gdy nikt go nie prowadzi
  lay: 1,                  // tak kladzie sie bez klawisza zaraz za progiem
  own: 0.9, reflex: 3,     // s za progiem, przez ktore przejscie do pozycji jest odruchem, i o ile mocniej skoczek pilnuje wtedy sam, zeby prad go nie postawil
  calm: 1.6,               // s: do tej chwili skoczek, ktory juz raz dostal klawisz, uklada sie w locie i puszczenie jeszcze niczego nie kosztuje
  alone: 0.7, lose: 1,     // s: tyle po puszczeniu trzyma sie sam i tak szybko traci czucie
  heavy: 0.36,              // glowa ciagnie do przodu, wiec bez steru nikt nie stoi idealnie na srodku
  giant: { rest: 0.1, press: 0.2, raise: 1, alone: 2.5, lose: 4 }, // na gigancie lot trwa kilkadziesiat sekund: klawisz przesuwa kat, do ktorego skoczek dazy, w ulamkach drogi do krawedzi
  finger: { feel: 3, calm: 0.3, kick: 0.2, reach: 1.5, quick: 0.04, still: 0.03, sway: [0.03, 0.1], wide: [125, 185], beat: 4.4, ask: [0.05, 0.1], over: 0.12, side: 0.35 }, // palec: jak mocno skoczek wraca do wskazanego miejsca, jak gasi rozped i jak wyrywa za palcem, ile rad na sekunde miejsce moze sie przesunac i z jakim wygladzeniem (s), od jakiego ruchu miejsca (rad/s) palec prowadzi, a nie stoi, o ile rad i w jakim rytmie (rad/s) skoczek stale balansuje na skoczni do K125 i od K185, od jakiego braku do przodu i na jakim odcinku prosi o to samo co ↑, o ile rad za krawedz wolno wskazac, boki jak przy klawiszu
};

/** Mysz, a na sniegu takze palec: drazek idzie prosto do fizyki, ale kto dociaga go do konca, ten prosi o to samo co klawisz ↑. */
export function grab(s, stick) { s.press = clamp((-stick - 0.75) / 0.25, 0, 1); return stick; }

/** Wolane raz na krok lotu. key: -1 (↑) .. 1 (↓), 0 to puszczone klawisze. -> polozenie ciala dla step() */
export function hold(s, key) {
  const H = HANDS, ideal = idealAttack(s), off = s.attack - s.flap - ideal, rest = Math.max(needOf(s), H.lay * (1 - s.open));
  s.press = clamp(-key, 0, 1); // ↑ to prosba: poloz mnie na narty
  s.led ||= Math.abs(key) > 0.05; s.idle = Math.abs(key) > 0.05 || s.landing || s.trick || (s.led && s.airTime < H.calm) ? 0 : s.idle + DT;
  const { alone, lose } = s.hill.giant ? H.giant : H, lost = clamp((s.idle - alone) / lose, 0, 1), moved = (key < 0 ? H.press : H.raise) * key;
  const own = clamp((H.own - s.airTime) / 0.4, 0, 1), gone = off > 0 ? lerp(H.gone, H.feel + H.reflex, own) : H.gone; // zanim skoczek ulozy sie w locie, prad go nie postawi, choc nikt nic nie wciska
  const kept = s.hill.giant && !s.arcade ? leanFor(s, ideal - s.front * (H.giant.rest - key * (key < 0 ? H.giant.press : H.giant.raise))) : moved - rest - (H.feel + H.reflex * own * (off > 0)) * off;
  return clamp(lerp(kept, -rest - gone * off - H.heavy, lost), -1, 1);
}

/** Trudne sterowanie, boki: skoczek sam kontruje czesc bocznego wiatru, reszta nalezy do gracza. steer: -1 .. 1. W arcade ster do oporu to beczka. */
export const holdSide = (s, steer) => (s.arcade && Math.abs(steer) > 0.9 ? steer : clamp(steer - 0.35 * s.side - 0.12 * s.sideSpin, -1, 1));

/**
 * Palec w locie. at: wskazane miejsce w rad od wzorcowego kata, ujemne do przodu, czyli to samo, co pokazuje wskaznik (balance razy droga do krawedzi). down: czy palec lezy na ekranie.
 * Nieruchomy palec trzyma miejsce. Podniesiony dziala jak puszczony klawisz, a kto w locie nie dotknal ekranu ani razu, ten nie prowadzi wcale.
 * Skoczek nie jest posagiem: caly czas balansuje o wlos wokol wskazanego miejsca. Bez tego palec niosl na mamucie do 6% dalej niz najlepsza klawiatura (tools/palec.mjs).
 */
export function follow(s, at, down) {
  if (!down && !s.led) return hold(s, 0);
  const H = HANDS, F = H.finger, T = TUNING, ideal = idealAttack(s), off = s.attack - s.flap - ideal, rest = Math.max(needOf(s), H.lay * (1 - s.open)), spot = clamp(at, ...spotRange(s));
  if (!s.led) { s.led = true; s.spot = spot; s.spotV = 0; }
  const move = clamp(spot - s.spot, -F.reach * DT, F.reach * DT); s.spot += move; s.spotV += (move - s.spotV * DT) / F.quick;
  s.free = down || s.landing || s.trick || s.airTime < H.calm ? 0 : s.free + DT;
  s.idle = Math.abs(s.spotV) > F.still ? 0 : s.idle + DT; // samo stanie w miejscu nie niesie: liczy sie tylko ruch palca
  const { alone, lose } = s.hill.giant ? H.giant : H, lost = clamp((s.free - alone) / lose, 0, 1), own = clamp((H.own - s.airTime) / 0.4, 0, 1);
  const to = s.spot + lerp(...F.sway, clamp((s.hill.K - F.wide[0]) / (F.wide[1] - F.wide[0]), 0, 1)) * Math.sin(F.beat * s.airTime), miss = off - to, turn = (T.idealPath - 1) * s.sinking; // turn: tor opada, wiec narty musza stale isc za nim w dol
  if (s.arcade && down && (at > s.back || at < -s.front)) { s.press = +(at < 0); return Math.sign(at); } // palec za krawedzia to polecenie: salto
  s.press = clamp((off - s.spot - F.ask[0]) / F.ask[1], 0, 1) * (1 - lost);
  const kept = s.hill.giant && !s.arcade ? leanFor(s, ideal + to) : -rest + (T.damping * turn - T.unstable * to) / T.grip - (F.feel + H.reflex * own * (miss > 0)) * miss - F.calm * (s.spin - turn - s.spotV) + F.kick * s.spotV;
  return clamp(lerp(kept, -rest - H.gone * off - H.heavy, lost), -1, 1);
}
/** Jak daleko da sie wskazac: [do przodu, do tylu] w rad, kawalek za krawedzia. */
export const spotRange = (s) => [-s.front - HANDS.finger.over, s.back + HANDS.finger.over];
/** Trudne sterowanie, boki palcem. at: wskazane miejsce, -1 lewa krawedz .. 1 prawa. */
export function followSide(s, at) {
  if (s.arcade && Math.abs(at) > 0.95) return Math.sign(at);
  return clamp(at / (PRO_TUNING.sideRange * (1 - 0.4 * s.assist)) + HANDS.finger.side * (at - s.side) - 0.12 * s.sideSpin, -1, 1);
}
