// Ustawienia gracza. Kazda zmiana dziala od razu, nie ma czego zatwierdzac. ← i → zmieniaja wartosc zaznaczonego pasa.
import { CHOICES } from '../quality.js';
import { $, esc, field, option, redraw, strip } from './dom.js';
import { modeOf } from '../store.js';
import { sheet } from './menu.js';
import { RIVALS } from './rivals.js';

const SHARP = 'Przy braku klatek zmienia się tylko ostrość', MORE = { auto: 'Gra sama dobiera wygląd do karty graficznej', ultra: 'Każdy piksel ekranu i cienie pod wszystkim, co stoi na śniegu. Na mocną kartę' };
const levels = CHOICES.filter(([v]) => v !== 'ultra' || !globalThis.matchMedia?.('(pointer: coarse)').matches);
const OPTIONS = {
  quality: ['Jakość obrazu', levels.map(([v, label]) => [v, label, MORE[v] ?? SHARP])],
  physics: ['Tryb', [['normal', 'Symulacja', 'Jak na prawdziwej skoczni'], ['arcade', 'Arcade', 'Wyżej, salta zamiast upadków w locie i podmuch na spację']]],
  control: ['Sterowanie', [['simple', 'Proste', 'Wybicie i pochylenie'], ['hard', 'Trudne', 'Dochodzą boki, wybicie bez paska, a na krawędzi nic Cię nie cofnie']]],
  streams: ['Linie wiatru', [[true, 'Włączone', 'Zielone pod narty, czerwone w plecy. Im mocniej wieje, tym dłuższe'], [false, 'Wyłączone', 'Zostaje sama strzałka i rękawy']]],
  rivals: RIVALS,
  hints: ['Wskazówki', [[true, 'Włączone', 'Klawisze i pasek wybicia na ekranie'], [false, 'Wyłączone', 'Sam skok i zegary']]],
};

/** picture: { changed(), measure() }: zmiana jakosci obrazu i pomiar plynnosci. */
export const showSettings = (screen, save, change, back, picture) => {
  const draw = (id) => option(id, ...OPTIONS[id], save[id]);
  /** Nastepna albo poprzednia wartosc. */
  function turn(id, way = 1) {
    const values = OPTIONS[id][1].map(([v]) => v); save[id] = values[(values.indexOf(save[id]) + +way + values.length) % values.length];
    redraw($(`[data-do=${id}]`, screen.root), draw(id)); $('#klawisze', screen.root).innerHTML = sheet(modeOf(save)); change(); if (id === 'quality') picture.changed();
  }
  const side = (way) => (el) => (el?.dataset.opt === undefined ? false : turn(el.dataset.do, way));
  screen.show(`<main class="strona gra ustawienia"><section class="pasy"><h2 class="tytul spon">Ustawienia</h2>${Object.keys(OPTIONS).map(draw).join('')}
    ${field('Asysta balansu', `<input type="range" id="assist" min="0" max="1" step="0.05" value="${save.assist}"><output for="assist"></output>`, 'Im więcej, tym słabiej rzuca wiatr')}
    ${field('Imię na tablicy', `<input type="text" id="name" maxlength="22" value="${esc(save.name)}">`)}${field('Kombinezon', `<input type="color" id="suit" value="${save.suit}">`)}${field('Kask i dodatki', `<input type="color" id="trim" value="${save.trim}">`)}
    ${strip('measure', 'Zmierz płynność', { value: 'około minuty', more: 'Zmierzy klatki na każdej jakości. Wynik da się skopiować' })}${strip('back', 'Gotowe')}</section><aside class="obok" id="klawisze">${sheet(modeOf(save))}</aside></main>`,
  { back, measure: picture.measure, ...Object.fromEntries(Object.keys(OPTIONS).map((id) => [id, (value, el, way) => turn(id, way)])) }, back, null, { ArrowLeft: side(-1), ArrowRight: side(1) });
  const out = () => { $('output', screen.root).textContent = `${Math.round(save.assist * 100)}%`; };
  out();
  for (const id of ['name', 'suit', 'trim', 'assist']) $(`#${id}`).addEventListener('input', (e) => { save[id] = id === 'assist' ? +e.target.value : e.target.value || 'Ty'; out(); change(); });
};
