// Ustawienia gracza w trzech zakladkach: skok, skoczek, obraz. Kazda zmiana dziala od razu, nie ma czego zatwierdzac. ← i → zmieniaja wartosc zaznaczonego pasa albo zakladke.
import { CHOICES } from '../quality.js';
import { GOGLE } from '../gogle.js';
import { KASKI } from '../kaski.js';
import { KOLORY } from '../kolory.js';
import { NARTY } from '../narty.js';
import { $, esc, field, option, palette, redraw, slide, slider, strip } from './dom.js';
import { modeOf } from '../store.js';
import { sheet } from './menu.js';
import { CONTROL, PHYSICS } from './opcje.js';
import { RIVALS } from './rivals.js';
import { ruinTag } from './ruin-menu.js';

const SHARP = 'Przy braku klatek zmienia się tylko ostrość', MORE = { auto: 'Gra sama dobiera wygląd do karty graficznej', ultra: 'Każdy piksel ekranu i cienie pod wszystkim, co stoi na śniegu. Na mocną kartę' };
const levels = CHOICES.filter(([v]) => v !== 'ultra' || !globalThis.matchMedia?.('(pointer: coarse)').matches);
const maker = (id) => id[0].toUpperCase() + id.slice(1);
/** Sprzet: zmienia tylko to, co widac na skoczku. [napis pasa, modele, nazwa modelu] */
const pick = (label, list, name = (m) => m.name) => [label, list.map((m, i) => [m.id, name(m), `${i + 1} z ${list.length}. Zmienia się tylko wygląd`])];
const OPTIONS = {
  physics: PHYSICS, control: CONTROL, rivals: RIVALS,
  quality: ['Jakość obrazu', levels.map(([v, label]) => [v, label, MORE[v] ?? SHARP])],
  streams: ['Linie wiatru', [[false, 'Wyłączone', 'Zostaje sama strzałka i rękawy'], [true, 'Włączone', 'Zielone pod narty, czerwone w plecy']]],
  hints: ['Wskazówki', [[true, 'Włączone', 'Klawisze i pasek wybicia na ekranie'], [false, 'Wyłączone', 'Sam skok i zegary']]],
  helmetArt: pick('Wzór kasku', KASKI), goggles: pick('Gogle', GOGLE), skis: pick('Narty', NARTY, (m) => `${maker(m.brand)} ${m.name}`),
};
const COLORS = { suit: 'Kombinezon', helmet: 'Kask', trim: 'Tył kasku' };
const HEAD = { helmet: 'glowa', trim: 'glowa', helmetArt: 'glowa', goggles: 'gogle' }; // przy tych pasach kamera podchodzi do kasku
/** [id, nazwa, pasy]. W zakladce skoczka kamera pokazuje strój z bliska. */
const TABS = [['skok', 'Skok', ['physics', 'control', 'assist', 'rivals', 'ruin']], ['skoczek', 'Skoczek', ['name', 'suit', 'helmet', 'trim', 'helmetArt', 'goggles', 'skis']], ['obraz', 'Obraz', ['quality', 'streams', 'hints', 'measure']]];
let tab = 'skok', last = null; // zakladka i pas, na ktorych gracz skonczyl: wraca na nie ze zniszczen

/** picture: { changed(), measure(), ruin() }: zmiana jakosci obrazu, pomiar plynnosci i ekran zniszczen. fitting(on): widac skoczka zamiast skoczni, a 'glowa' i 'gogle': sam kask. */
export const showSettings = (screen, save, change, back, picture, fitting = () => {}) => {
  const paint = (id) => palette(id, COLORS[id], KOLORY, save[id]);
  const draw = (id) => (id in COLORS ? paint(id)
    : id === 'assist' ? field('Asysta balansu', slider('assist', { lo: 0, hi: 1, by: 0.05, value: save.assist }), 'Im więcej, tym słabiej rzuca wiatr')
      : id === 'name' ? field('Imię na tablicy', `<input type="text" id="name" maxlength="22" value="${esc(save.name)}">`)
        : id === 'ruin' ? strip('ruin', 'Zniszczenia', { value: ruinTag(save), more: 'Dziury w śniegu, narty, bandy i drzewa' })
          : id === 'measure' ? strip('measure', 'Zmierz płynność', { value: 'do 2 minut', more: 'Klatki na każdej jakości. Wynik da się skopiować' })
            : option(id, ...OPTIONS[id], save[id], HEAD[id] || id === 'skis' ? 'data-barwa' : ''));
  /** Nastepna albo poprzednia wartosc. */
  function turn(id, way = 1) {
    if (!+way) return; // klik w to, co juz wybrane
    const values = OPTIONS[id][1].map(([v]) => v); save[id] = values[(values.indexOf(save[id]) + +way + values.length) % values.length];
    redraw($(`[data-do=${id}]`, screen.root), draw(id)); keysheet(); change(); if (id === 'quality') picture.changed();
  }
  /** to: barwa z kliknietego pola; bez niej nastepna albo poprzednia z palety. Safari nie zaznacza dotknietego przycisku, wiec robimy to sami. */
  function dye(id, to, way) {
    screen.pick($(`[data-do=${id}]`, screen.root)); if (!to && !way) return;
    const at = KOLORY.findIndex(([c]) => c === save[id]); save[id] = to ?? KOLORY[at < 0 ? (way > 0 ? 0 : KOLORY.length - 1) : (at + way + KOLORY.length) % KOLORY.length][0];
    redraw($(`[data-do=${id}]`, screen.root), paint(id)); change();
  }
  const keysheet = () => { $('#klawisze', screen.root).innerHTML = tab === 'skok' ? sheet(modeOf(save)) : ''; };
  /** Zmienia zakladke. Zaznaczenie zostaje na niej, wiec strzalkami mozna przejrzec wszystkie. */
  function open(id, focus = `[data-do=karta][data-v=${id}]`) {
    tab = id; const main = $('main', screen.root), [, , list] = TABS.find(([v]) => v === id);
    main.querySelectorAll('[data-do=karta]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === id)); main.classList.toggle('przymiarka', id === 'skoczek');
    const box = $('#pasy'); box.innerHTML = list.map(draw).join(''); keysheet();
    // z pierwszego pasa w gore idzie sie na wlaczona zakladke, a nie na te, ktora akurat lezy nad nim
    const line = [...box.querySelectorAll('button,input')]; line[0].dataset.gora = `[data-do=karta][data-v=${id}]`; main.querySelectorAll('[data-do=karta]').forEach((b) => { b.dataset.dol = `#pasy ${line[0].id ? `#${line[0].id}` : `[data-do=${line[0].dataset.do}]`}`; });
    const tell = () => { if ($('#assist')) slide($('#assist'), `${Math.round(save.assist * 100)}%`); }; tell();
    for (const what of ['name', 'assist']) $(`#${what}`)?.addEventListener('input', (e) => { save[what] = what === 'assist' ? +e.target.value : e.target.value || 'Ty'; tell(); change(); });
    screen.pick($(focus, screen.root) ?? line[0]); look();
  }
  const look = () => { const now = document.activeElement?.dataset?.do; fitting(tab === 'skoczek' && (HEAD[now] ?? true)); };
  const side = (way) => (el) => {
    if (el?.dataset.do === 'karta') { const at = TABS.findIndex(([v]) => v === tab); return open(TABS[(at + way + TABS.length) % TABS.length][0]); }
    return el?.dataset.opt === undefined ? false : el.dataset.do in COLORS ? dye(el.dataset.do, null, way) : turn(el.dataset.do, way);
  };
  const was = last; last = null;
  screen.show(`<main class="strona gra ustawienia"><section class="pasy"><h2 class="tytul spon">Ustawienia</h2><nav class="karty" aria-label="Zakładki">${TABS.map(([id, name]) => `<button data-do="karta" data-v="${id}">${name}</button>`).join('')}</nav><div id="pasy"></div><hr>${strip('back', 'Gotowe')}</section><aside class="obok" id="klawisze"></aside></main>`,
    { back: () => { tab = 'skok'; back(); }, measure: picture.measure, ruin: () => { last = '[data-do=ruin]'; picture.ruin(); }, karta: (id) => open(id), ...Object.fromEntries(Object.keys(OPTIONS).map((id) => [id, (value, el, way) => turn(id, way)])), ...Object.fromEntries(Object.keys(COLORS).map((id) => [id, (value, el, to) => dye(id, to)])) },
    () => { tab = 'skok'; back(); }, () => { screen.root.removeEventListener('focusin', look); fitting(false); }, { ArrowLeft: side(-1), ArrowRight: side(1) });
  open(tab, was ?? `#pasy > *`); screen.root.addEventListener('focusin', look);
};
