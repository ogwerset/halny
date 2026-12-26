// Ustawienia gracza. Kazda zmiana dziala od razu, nie ma czego zatwierdzac. ← i → zmieniaja wartosc zaznaczonego pasa.
import { CHOICES } from '../quality.js';
import { GOGLE } from '../gogle.js';
import { KASKI } from '../kaski.js';
import { KOLORY } from '../kolory.js';
import { NARTY } from '../narty.js';
import { $, esc, field, option, palette, redraw, strip } from './dom.js';
import { modeOf } from '../store.js';
import { sheet } from './menu.js';
import { CONTROL, PHYSICS } from './opcje.js';
import { RIVALS } from './rivals.js';

const SHARP = 'Przy braku klatek zmienia się tylko ostrość', MORE = { auto: 'Gra sama dobiera wygląd do karty graficznej', ultra: 'Każdy piksel ekranu i cienie pod wszystkim, co stoi na śniegu. Na mocną kartę' };
const levels = CHOICES.filter(([v]) => v !== 'ultra' || !globalThis.matchMedia?.('(pointer: coarse)').matches);
const OPTIONS = {
  quality: ['Jakość obrazu', levels.map(([v, label]) => [v, label, MORE[v] ?? SHARP])],
  physics: PHYSICS, control: CONTROL,
  streams: ['Linie wiatru', [[true, 'Włączone', 'Zielone pod narty, czerwone w plecy. Im mocniej wieje, tym dłuższe'], [false, 'Wyłączone', 'Zostaje sama strzałka i rękawy']]],
  rivals: RIVALS,
  hints: ['Wskazówki', [[true, 'Włączone', 'Klawisze i pasek wybicia na ekranie'], [false, 'Wyłączone', 'Sam skok i zegary']]],
};

const COLORS = { suit: 'Kombinezon', helmet: 'Kask', trim: 'Tył kasku' };
const maker = (id) => id[0].toUpperCase() + id.slice(1);
/** Sprzet stoi przy barwach: tez zmienia tylko to, co widac na skoczku. [napis pasa, modele, nazwa modelu] */
const pick = (label, list, name = (m) => m.name) => [label, list.map((m, i) => [m.id, name(m), `${i + 1} z ${list.length}. Zmienia się tylko wygląd`])];
const GEAR = { helmetArt: pick('Wzór kasku', KASKI), goggles: pick('Gogle', GOGLE), skis: pick('Narty', NARTY, (m) => `${maker(m.brand)} ${m.name}`) };
const HEAD = { helmet: 'glowa', trim: 'glowa', helmetArt: 'glowa', goggles: 'gogle' }; // przy tych pasach kamera podchodzi do kasku

/** picture: { changed(), measure() }: zmiana jakosci obrazu i pomiar plynnosci. fitting(on): zaznaczony jest pas z barwa albo sprzetem, wiec kamera pokazuje skoczka, a 'glowa' i 'gogle': sam kask. */
export const showSettings = (screen, save, change, back, picture, fitting = () => {}) => {
  const all = { ...OPTIONS, ...GEAR }, draw = (id) => option(id, ...all[id], save[id], id in GEAR ? 'data-barwa' : '');
  /** Nastepna albo poprzednia wartosc. */
  function turn(id, way = 1) {
    const values = all[id][1].map(([v]) => v); save[id] = values[(values.indexOf(save[id]) + +way + values.length) % values.length];
    redraw($(`[data-do=${id}]`, screen.root), draw(id)); $('#klawisze', screen.root).innerHTML = sheet(modeOf(save)); change(); if (id === 'quality') picture.changed();
  }
  const paint = (id) => palette(id, COLORS[id], KOLORY, save[id]);
  /** to: barwa z kliknietego pola; bez niej nastepna albo poprzednia z palety. Safari nie zaznacza dotknietego przycisku, wiec robimy to sami. */
  function dye(id, to, way) {
    screen.pick($(`[data-do=${id}]`, screen.root)); if (!to && !way) return;
    const at = KOLORY.findIndex(([c]) => c === save[id]); save[id] = to ?? KOLORY[at < 0 ? (way > 0 ? 0 : KOLORY.length - 1) : (at + way + KOLORY.length) % KOLORY.length][0];
    redraw($(`[data-do=${id}]`, screen.root), paint(id)); change();
  }
  const side = (way) => (el) => (el?.dataset.opt === undefined ? false : el.dataset.do in COLORS ? dye(el.dataset.do, null, way) : turn(el.dataset.do, way));
  /** Na telefonie w przymiarce widac same palety, a dotkniecie obok wraca do calej listy. */
  const leave = (e) => { const main = $('main', screen.root); if (e.target.closest('.pas') || !main.matches('.przymiarka')) return; main.classList.remove('przymiarka'); screen.pick($('[data-do=quality]', screen.root)); };
  const watch = (e) => { const on = e.target.dataset?.barwa !== undefined; $('main', screen.root).classList.toggle('przymiarka', on); fitting(on && (HEAD[e.target.dataset.do] ?? on)); };
  screen.show(`<main class="strona gra ustawienia"><section class="pasy"><h2 class="tytul spon">Ustawienia</h2>${Object.keys(OPTIONS).map(draw).join('')}
    ${field('Asysta balansu', `<input type="range" id="assist" min="0" max="1" step="0.05" value="${save.assist}"><output for="assist"></output>`, 'Im więcej, tym słabiej rzuca wiatr')}
    ${field('Imię na tablicy', `<input type="text" id="name" maxlength="22" value="${esc(save.name)}">`)}${Object.keys(COLORS).map(paint).join('')}${Object.keys(GEAR).map(draw).join('')}
    ${strip('measure', 'Zmierz płynność', { value: 'około minuty', more: 'Zmierzy klatki na każdej jakości. Wynik da się skopiować' })}${strip('back', 'Gotowe')}</section><aside class="obok" id="klawisze">${sheet(modeOf(save))}</aside></main>`,
  { back, measure: picture.measure, ...Object.fromEntries(Object.keys(all).map((id) => [id, (value, el, way) => turn(id, way)])), ...Object.fromEntries(Object.keys(COLORS).map((id) => [id, (value, el, to) => dye(id, to)])) }, back, () => { screen.root.removeEventListener('focusin', watch); fitting(false); }, { ArrowLeft: side(-1), ArrowRight: side(1) });
  screen.root.addEventListener('focusin', watch); $('main', screen.root).addEventListener('pointerdown', leave);
  const out = () => { const part = `${Math.round(save.assist * 100)}%`; $('output', screen.root).textContent = part; $('#assist').style.setProperty('--do', part); };
  out();
  for (const id of ['name', 'assist']) $(`#${id}`).addEventListener('input', (e) => { save[id] = id === 'assist' ? +e.target.value : e.target.value || 'Ty'; out(); change(); });
};
