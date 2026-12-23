// Karta po skoku i pasek powtorki.
import { TUNING } from '../../core/physics.js';
import { esc, num, signed } from './dom.js';

const ms = (s) => `${Math.round(s * 1000)} ms`;
const takeoff = (r) => {
  if (r.tau === null) return 'brak wybicia';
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

export const showResult = (screen, r, info, on) => {
  const [head, why] = r.fall ? FALLS[r.fall](r) : [r.landing === 'telemark' ? 'Telemark' : 'Na dwie nogi', ''];
  const record = info.record ? (info.wild ? '. Rekord chorego wiatru!' : '. Nowy rekord!') : '';
  screen.show(`<section class="card"><div><p>${esc(info.title)}${info.wild ? ' <em class="wild">Chory wiatr</em>' : ''}</p><div class="big num">${num(r.distance)} m</div><p class="how ${r.fall ? 'bad' : 'good'}">${head}${record}</p>${why ? `<p class="dim">${why}</p>` : ''}</div>
    <div class="notes">${r.notes.map((n, i) => `<span class="${r.dropped.includes(i) ? 'out' : ''}">${num(n)}</span>`).join('')}</div>
    <dl><dt>Wybicie</dt><dd>${takeoff(r)}</dd><dt>Prędkość na progu</dt><dd>${num(r.speed)} km/h</dd>${info.wild ? `<dt>Najwyżej nad zeskokiem</dt><dd>${num(r.height, 0)} m</dd>` : ''}<dt>Odległość</dt><dd>${num(r.distancePts)}</dd><dt>Wiatr (${signed(r.wind)} m/s)</dt><dd>${signed(r.windPts)}</dd>${r.gatePts ? `<dt>Belka</dt><dd>${signed(r.gatePts)}</dd>` : ''}<dt class="sum">Nota</dt><dd class="sum">${num(r.total)}</dd></dl>
    <div class="row"><button class="primary grow" data-do="next" autofocus>${info.next}</button><button data-do="replay">Powtórka</button><button data-do="menu">Menu</button></div></section>`, on, on.menu);
};

export const showReplayBar = (screen) => {
  screen.show(`<div class="card" style="width:auto"><p><b>Powtórka</b> <span class="dim"><kbd>C</kbd> kamera, <kbd>+</kbd> <kbd>−</kbd> zoom, <kbd>Spacja</kbd> tempo, <kbd>Esc</kbd> koniec</span></p></div>`);
  document.activeElement?.blur();
};
