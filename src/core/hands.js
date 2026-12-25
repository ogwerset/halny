// Klawisz zamienia sie w polozenie ciala. Mysz i palec sa plynne, wiec ida prosto do fizyki; klawisz ma tylko dwa stany, dlatego puszczony zostawia skoczka
// tam, gdzie cialo rownowazy prad, a wcisniety kladzie go mocniej albo stawia. Miesnie trzymaja pozycje tylko chwile: kto nie prowadzi, temu odchylenie zaczyna rosnac, az lezy.
import { idealAttack, leanFor, needOf } from './flight.js';
import { DT } from './tuning.js';
import { clamp, lerp } from './hill.js';

export const HANDS = {
  press: 0.45, raise: 0.35, // o ile wychylenia zmienia wcisniety ↑ i ↓
  feel: 2.5, gone: -3.2,   // na radian: jak mocno prowadzony skoczek sam trzyma kat i jak go gubi, gdy nikt go nie prowadzi
  lay: 1,                  // tak kladzie sie bez klawisza zaraz za progiem
  own: 0.9, reflex: 3,     // s za progiem, przez ktore przejscie do pozycji jest odruchem, i o ile mocniej skoczek pilnuje wtedy sam, zeby prad go nie postawil
  calm: 1.6,               // s: do tej chwili skoczek, ktory juz raz dostal klawisz, uklada sie w locie i puszczenie jeszcze niczego nie kosztuje
  alone: 0.7, lose: 1,     // s: tyle po puszczeniu trzyma sie sam i tak szybko traci czucie
  heavy: 0.36,              // glowa ciagnie do przodu, wiec bez steru nikt nie stoi idealnie na srodku
  giant: { rest: 0.1, press: 0.2, raise: 1, alone: 2.5, lose: 4 }, // na gigancie lot trwa kilkadziesiat sekund: klawisz przesuwa kat, do ktorego skoczek dazy, w ulamkach drogi do krawedzi
};

/** Mysz i palec: drazek idzie prosto do fizyki, ale kto dociaga go do konca, ten prosi o to samo co klawisz ↑. */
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
