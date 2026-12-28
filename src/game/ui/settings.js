// Ustawienia gracza w czterech zakladkach: skok, skoczek, obraz i sciaga klawiszy. Kazda zmiana dziala od razu, nie ma czego zatwierdzac. ← i → zmieniaja wartosc zaznaczonego wiersza albo zakladke.
import { CHOICES } from '../quality.js';
import { FLAGI, flaga } from '../flagi.js';
import { GOGLE } from '../gogle.js';
import { KASKI } from '../kaski.js';
import { KOLORY } from '../kolory.js';
import { STROJE } from '../kombinezony.js';
import { NARTY } from '../narty.js';
import { modeOf } from '../store.js';
import { $, esc, field, flagRow, key, option, palette, redraw, slide, slider, strip } from './dom.js';
import { sheet } from './klawisze.js';
import { CONTROL, PHYSICS, RUINS, ruinOn, setRuin } from './opcje.js';
import { RIVALS } from './rivals.js';
import { NAPIS } from './znak.js';

const touch = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
const SHARP = 'Gdy brakuje klatek, zmienia się tylko ostrość', MORE = { auto: 'Gra sama dobiera wygląd do karty graficznej', ultra: 'Pełna ostrość i cienie pod wszystkim. Na mocną kartę' };
const levels = CHOICES.filter(([v]) => v !== 'ultra' || !touch);
const maker = (id) => id[0].toUpperCase() + id.slice(1);
/** Sprzet: zmienia tylko to, co widac na skoczku. [nazwa wiersza, modele, nazwa modelu] */
const pick = (label, list, name = (m) => m.name) => [label, list.map((m, i) => [m.id, name(m), `${i + 1} z ${list.length}, zmienia się tylko wygląd`])];
const OPTIONS = {
  physics: PHYSICS, control: CONTROL, rivals: RIVALS, ruin: RUINS,
  quality: ['Jakość obrazu', levels.map(([v, label]) => [v, label, MORE[v] ?? SHARP])],
  streams: ['Linie wiatru', [[true, 'Tak', 'Zielone wieją pod narty, czerwone w plecy'], [false, 'Nie', 'Wiatr pokazuje sama strzałka i rękawy']]],
  hints: ['Podpowiedzi tekstowe', [[true, 'Tak', 'Krótkie napisy, co teraz zrobić'], [false, 'Nie', 'Bez napisów w trakcie skoku']]],
  bars: ['Wskazówki wybicia i lądowania', [[true, 'Tak', 'Zielone pola: wybicie, lot, lądowanie i równowaga'], [false, 'Nie', 'Bez zielonych pól. Podpowiedzi tekstowe mówią wtedy, kiedy puścić i lądować']]],
  suitArt: pick('Wzór kombinezonu', STROJE), helmetArt: pick('Wzór kasku', KASKI), goggles: pick('Gogle', GOGLE), skis: pick('Narty', NARTY, (m) => `${maker(m.brand)} ${m.name}`),
};
const COLORS = { suit: 'Kombinezon', helmet: 'Kask', trim: 'Drugi kolor' };
const FLAGS = Object.entries(FLAGI).map(([code, [name]]) => [code, name, flaga(code)]);
const HEAD = { helmet: 'glowa', helmetArt: 'glowa', goggles: 'gogle' }; // przy tych wierszach kamera podchodzi do kasku
/** [id, nazwa, wiersze]. W zakladce skoczka kamera pokazuje stroj z bliska. */
const TABS = [['skok', 'Skok', ['physics', 'control', 'assist', 'rivals', 'ruin', 'lesson']], ['skoczek', 'Skoczek', ['name', 'country', 'suit', 'trim', 'suitArt', 'helmet', 'helmetArt', 'goggles', 'skis']], ['obraz', 'Obraz', ['quality', 'streams', 'hints', 'bars', 'measure']], ['klawisze', touch ? 'Gesty' : 'Klawisze', []]];

/** Licencja CC BY kaze podpisac autorow przy grze. Pelny spis: public/assets/budowa/ZRODLA.json. */
const AUTORZY = '<p class="autorzy">Modele maszyn na Budowie Dżokerek, przerobione: sarvesh12, ElectroNick, RobbyHollister (Sketchfab, licencja CC BY 4.0)</p>';

/** picture: { changed(), measure() }: zmiana jakosci obrazu i pomiar plynnosci. fitting(on): widac skoczka zamiast skoczni, a 'glowa' i 'gogle': sam kask. */
export const showSettings = (screen, save, change, back, picture, fitting = () => {}, lesson = null) => {
  let tab = 'skok';
  const now = (id) => (id === 'ruin' ? ruinOn(save) : save[id]), set = (id, v) => { if (id === 'ruin') setRuin(save, v); else save[id] = v; };
  const paint = (id) => (id === 'country' ? flagRow(id, 'Kraj', FLAGS, save.country) : palette(id, COLORS[id], KOLORY, save[id])), painted = (id) => id === 'country' || id in COLORS;
  const draw = (id) => (painted(id) ? paint(id)
    : id === 'assist' ? field('Pomoc w równowadze', slider('assist', { lo: 0, hi: 1, by: 0.04, value: save.assist }), 'Im więcej, tym słabiej rzuca Tobą wiatr. Do tabeli graczy wchodzą skoki ze zwykłą, 12%')
      : id === 'name' ? field('Imię na tablicy', `<input type="text" id="name" maxlength="22" spellcheck="false" value="${esc(save.name)}">`)
        : id === 'lesson' ? strip('lesson', 'Samouczek', { value: '3 skoki', more: 'Wybicie, lot i lądowanie. Resztę robi komputer' })
        : id === 'measure' ? strip('measure', 'Zmierz płynność', { value: 'do 2 minut', more: 'Klatki na każdej jakości. Wynik da się skopiować' })
          : option(id, ...OPTIONS[id], now(id), HEAD[id] || id === 'skis' ? 'data-barwa' : ''));
  /** Nastepna albo poprzednia wartosc. */
  function turn(id, way = 1) {
    if (!+way) return; // klik w to, co juz wybrane
    const values = OPTIONS[id][1].map(([v]) => v); set(id, values[(values.indexOf(now(id)) + +way + values.length) % values.length]);
    redraw($(`[data-do=${id}]`, screen.root), draw(id)); change(); if (id === 'quality') picture.changed();
  }
  /** to: barwa albo kraj z kliknietego pola; bez tego nastepna albo poprzednia. Safari nie zaznacza dotknietego przycisku, wiec robimy to sami. */
  function dye(id, to, way) {
    screen.pick($(`[data-do=${id}]`, screen.root)); if (!to && !way) return;
    const all = id === 'country' ? FLAGS : KOLORY, at = all.findIndex(([c]) => c === save[id]); save[id] = to ?? all[at < 0 ? (way > 0 ? 0 : all.length - 1) : (at + way + all.length) % all.length][0];
    redraw($(`[data-do=${id}]`, screen.root), paint(id)); change();
  }
  /** Zmienia zakladke. Zaznaczenie zostaje na niej, wiec strzalkami mozna przejrzec wszystkie. */
  function open(id, first = false) {
    tab = id; const main = $('main', screen.root), [, , list] = TABS.find(([v]) => v === id), on = `[data-do=karta][data-v=${id}]`;
    main.querySelectorAll('[data-do=karta]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === id)); main.classList.toggle('przymiarka', id === 'skoczek'); main.classList.toggle('szeroka', id === 'klawisze');
    const box = $('.lista', main); box.innerHTML = list.length ? list.map(draw).join('') + (id === 'obraz' ? AUTORZY : '') : sheet(modeOf(save)); box.scrollTop = 0;
    // z pierwszego wiersza w gore idzie sie na wlaczona zakladke, a nie na te, ktora akurat lezy nad nim
    const lines = [...box.querySelectorAll('button,input')], top = lines[0]; if (top) top.dataset.gora = on;
    main.querySelectorAll('[data-do=karta]').forEach((b) => { b.dataset.dol = top ? `.lista ${top.id ? `#${top.id}` : `[data-do=${top.dataset.do}]`}` : '[data-do=back]'; }); $('[data-do=back]', main).dataset.gora = top ? '' : on;
    const tell = () => { if ($('#assist')) slide($('#assist'), `${Math.round(save.assist * 100)}%`); }; tell();
    for (const what of ['name', 'assist']) $(`#${what}`)?.addEventListener('input', (e) => { save[what] = what === 'assist' ? +e.target.value : e.target.value || 'Ty'; tell(); change(); });
    screen.pick(first ? top : $(on, main)); look();
  }
  const look = () => fitting(tab === 'skoczek' && (HEAD[document.activeElement?.dataset?.do] ?? true));
  const side = (way) => (el) => {
    if (el?.dataset.do === 'karta') return open(TABS[(TABS.findIndex(([v]) => v === tab) + way + TABS.length) % TABS.length][0]);
    return el?.dataset.opt === undefined ? false : painted(el.dataset.do) ? dye(el.dataset.do, null, way) : turn(el.dataset.do, way);
  };
  screen.show(`<main class="plakat panel ustawienia strona gra"><header class="szczyt"><h1 class="logo spon">${NAPIS}</h1></header><section class="lewa"><h2 class="nazwa">Ustawienia</h2><nav class="zakladki" aria-label="Zakładki">${TABS.map(([id, name]) => `<button data-do="karta" data-v="${id}">${name}</button>`).join('')}</nav><div class="lista"></div><p class="podpis"></p><button class="cichy wroc" data-do="back"><i>‹</i>${key('Esc')}<span>Wróć</span></button></section><p class="obroc">Złap i obróć</p></main>`,
    { back, lesson, measure: picture.measure, karta: (id) => open(id), ...Object.fromEntries(Object.keys(OPTIONS).map((id) => [id, (value, el, way) => turn(id, way)])), ...Object.fromEntries(['country', ...Object.keys(COLORS)].map((id) => [id, (value, el, to) => dye(id, to)])) },
    back, () => { screen.root.removeEventListener('focusin', look); fitting(false); }, { ArrowLeft: side(-1), ArrowRight: side(1) });
  open(tab, true); screen.root.addEventListener('focusin', look);
};
