// Liczby na planszy wyniku, ktore po dotknieciu mowia jednym zdaniem, skad sie wziely.
import { num } from './dom.js';

/** what: wiatr, noty albo belka; r: wynik skoku z core/scoring.js. */
export const why = (what, r) => ({
  wiatr: () => (r.windPts < 0 ? `Wiatr pod narty niósł dalej, więc odchodzi ${num(-r.windPts)} pkt` : r.windPts > 0 ? `Wiatr w plecy skracał skok, więc dochodzi ${num(r.windPts)} pkt` : 'Wiatr w tym skoku ani nie pomógł, ani nie przeszkodził'),
  noty: () => `Sędzia daje do 20 pkt za lot i lądowanie. Skrajne noty odpadają, trzy pozostałe to ${num(r.style)} pkt`,
  belka: () => (r.gatePts > 0 ? `Niższa belka to wolniejszy rozbieg, więc dochodzi ${num(r.gatePts)} pkt` : r.gatePts < 0 ? `Wyższa belka to szybszy rozbieg, więc odchodzi ${num(-r.gatePts)} pkt` : 'Niższa belka dodaje punkty, wyższa odejmuje, a z tej nie zmienia się nic'),
})[what]?.();
