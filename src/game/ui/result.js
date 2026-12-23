// Interfejs po skoku: co wyszlo, co poprawic i co dalej. Wynik pokazuja zegary (tv.js).
import { TUNING } from '../../core/physics.js';
import { esc, key, num } from './dom.js';

const ms = (s) => `${Math.round(s * 1000)} ms`;
const takeoff = (r) => {
  if (r.tau === null) return 'brak';
  if (r.takeoff > 0.93) return 'idealne';
  const off = r.tau - TUNING.pushIdeal;
  return `${ms(Math.abs(off))} za ${off > 0 ? 'wcześnie' : 'późno'}`;
};
/** Co sie stalo i co zrobic inaczej nastepnym razem. */
const FALLS = {
  tumble: (r) => ['Przewrót przez dzioby', r.airTime < 1.3 && r.tau !== null && r.takeoff < 0.7 ? 'Spóźnione wybicie rzuciło Cię do przodu już za progiem. Wybij się wcześniej, w zielonym polu.' : 'Za mocno w przód. Gdy wskaźnik schodzi w dół, krótko odchyl się do tyłu (↓).'],
  stall: () => ['Zerwanie na plecy', 'Dzioby poszły za wysoko. Gdy wskaźnik idzie w górę, od razu dociskaj w przód (↑).'],
  unprepared: () => ['Lądowanie bez przygotowania', 'Wciśnij spację albo X około pół sekundy przed ziemią.'],
  impact: (r) => ['Nieustane lądowanie', r.landT < 0.3 ? `Przygotowanie zaczęte ${ms(r.landT)} przed ziemią to za późno. Celuj w pół sekundy.` : `Uderzenie jak przy zeskoku z ${num(r.impact)} m. Przy dalekim skoku ląduj na dwie nogi (X) albo obniż belkę.`],
  balance: () => ['Upadek na odjeździe', 'Po lądowaniu balansujesz dalej. Kontruj ↑ i ↓ małymi ruchami aż za linię na dole.'],
  blown: () => ['Zdmuchnięcie za próg', 'Wiatr wygrał jeszcze przed bulą. Zejdź z siłą w edytorze, jeśli chcesz dolecieć niżej.'],
};
const flight = (shaky) => (shaky < 0.8 ? 'spokojny' : shaky < 2 ? 'lekko chwiejny' : 'chwiejny'); // punkty stylu stracone w locie

export const showResult = (screen, r, info, on) => {
  const [head, why] = r.fall ? FALLS[r.fall](r) : ['', ''];
  const rows = [['Wybicie', takeoff(r)], ...(r.fall ? [] : [['Lot', flight(info.shaky)], ['Lądowanie', `${r.landing === 'telemark' ? 'telemark' : 'na dwie nogi'}, ${info.hard ? 'twardo' : 'miękko'}`]]), ...(info.wild ? [['Najwyżej', `${num(r.height, 0)} m nad zeskokiem`]] : [])];
  screen.show(`<section class="card gra ${r.fall ? 'upadek' : ''}">${info.note || info.wild ? `<p class="stan">${info.wild ? '<em class="wild">Chory wiatr</em> ' : ''}${esc(info.note ?? '')}</p>` : ''}${head ? `<h2>${head}</h2><p>${why}</p>` : ''}<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></section>
    <div class="dalej gra"><button class="primary" data-do="next" autofocus>${info.next}</button><button data-do="replay">Powtórka</button><button data-do="menu">Menu</button></div>`, on, on.menu);
};

export const showReplayBar = (screen) => {
  screen.show(`<div class="replaybar gra"><b>Powtórka</b><span>${key('C')} kamera</span><span><span class="para">${key('+')}${key('−')}</span> zoom</span><span>${key('Spacja')} tempo</span><span>${key('Esc')} koniec</span></div>`);
  document.activeElement?.blur();
};
