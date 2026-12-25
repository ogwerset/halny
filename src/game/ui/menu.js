// Menu glowne i pauza. Skocznia stoi na calym ekranie: strzalki w bok zmieniaja ja, w gore i w dol wybieraja tryb. Pasy sa te same co w zegarach (tv.js).
import { HILLS } from '../../core/hills.js';
import { $, key, num, option, redraw, strip } from './dom.js';
import { modeOf, recordKey } from '../store.js';
import { NAPIS } from './znak.js';
import { RIVALS } from './rivals.js';

const windTag = (save) => (save.wind.on ? '<span class="wlasny">włączony</span>' : 'wyłączony');

let last = 'train'; // co bylo zaznaczone, gdy gracz wyszedl z menu
const SETTLE = 260; // ms bez kolejnej strzalki, zanim zbudujemy nowa skocznie

const row = (keys, what) => `<dt>${keys}</dt><dd>${what}</dd>`, pair = (a, b) => `<span class="para">${key(a)}${key(b)}</span>`;
/** Sciaga klawiszy w ustawieniach i w pauzie, zawsze dla wybranego sterowania i fizyki. */
export const controls = ({ pro, arcade }) => `<dl class="sciaga">${[
  row(key('Spacja'), 'trzymaj od belki, puść na progu: wybicie. Możesz też stuknąć, a na progu wcisnąć'), row(key('↑'), 'w locie: na narty, dalej'), row(key('↓'), 'w locie: do pionu, ratuje przed przewrotką'), row('Bez steru', 'skoczek traci równowagę i spada'), pro ? row(pair('←', '→'), 'w locie i na odjeździe: boki') : '',
  row(key('Spacja'), 'przed ziemią: telemark'), row(key('X'), 'przed ziemią: dwie nogi'), row(pair('↑', '↓'), 'po lądowaniu: równowaga'),
  arcade ? row(key('↓'), 'do oporu w locie: salto w tył') : '', arcade ? row(pair('↑', '↑'), 'szybko dwa razy: salto w przód') : '', arcade ? row(pair('←', '→'), pro ? 'do oporu w locie: beczka' : 'w locie: beczka') : '', arcade ? row(key('Spacja'), 'w locie: podmuch pod narty') : '',
  row(key('←'), 'belka w górę, więcej prędkości'), row(key('→'), 'belka w dół'), row(key('C'), `kamera, także ${key('1')}-${key('6')}`), row(pair('+', '−'), `zoom, ${key('0')} zwykły kadr`), row(key('R'), 'od nowa'), row(key('M'), 'dźwięk')].join('')}</dl>
  <p class="dim">Mysz: trzymaj przycisk od belki i puść na progu, ruch ${pro ? 'w każdą stronę' : 'góra i dół'} to pochylenie, klik to telemark, prawy klik to dwie nogi, kółko to zoom.</p>`;

/** To samo dla palca: na telefonie klawiszy nie ma. */
const touch = ({ pro, arcade }) => `<dl class="sciaga">${[row('Przytrzymaj', 'start i przysiad, puść na progu: wybicie. Możesz też stuknąć, a na progu stuknąć drugi raz'), row('Palec w górę', 'w locie: na narty, dalej'), row('Palec w dół', 'w locie: do pionu, ratuje przed przewrotką'), pro ? row('Palec w bok', 'w locie i na odjeździe: boki') : '', row('Telemark', 'przycisk przed ziemią'), row('Dwie nogi', 'przycisk przed ziemią, przy dalekim skoku'), row('Góra i dół', 'po lądowaniu: równowaga'), arcade ? row('Do oporu w dół', 'w locie: salto') : '', arcade ? row('Stuknięcie', 'w locie: podmuch pod narty') : '', row('+ i −', 'zoom kamery')].join('')}</dl>`;
export const sheet = (mode) => `<h2>Sterowanie</h2><div class="tresc"><div class="klawiatura">${controls(mode)}</div><div class="dotyk">${touch(mode)}</div></div>`;

export const showMenu = (screen, save, hill, on) => {
  let at = HILLS.indexOf(hill), timer = 0;
  const flush = () => { clearTimeout(timer); timer = 0; if (HILLS[at] !== hill) { hill = HILLS[at]; on.hill(hill.id); } };
  const go = (what) => () => { last = what; flush(); on[what](); };
  function name() {
    const h = HILLS[at], best = save.best[recordKey(h.id, save.wind.on, modeOf(save))];
    $('#m-hill').textContent = h.name; $('#m-size').innerHTML = `<span>K ${h.K}</span><span>HS ${h.HS}</span><span>${h.place}</span>`;
    $('#m-best').innerHTML = `<span>${save.wind.on ? 'Własny wiatr' : `Skocznia ${at + 1} z ${HILLS.length}`}</span><span>${best ? `${save.wind.on ? 'Rekord' : 'Twój rekord'} ${num(best)} m` : 'Jeszcze bez rekordu'}</span>`;
  }
  const turn = (by) => { at = (at + +by + HILLS.length) % HILLS.length; name(); clearTimeout(timer); timer = setTimeout(flush, SETTLE); };
  /** Dwa przelaczniki na miejscu: w ktorym trybie skacze i jak steruje. Rekord obok zmienia sie razem z nimi. */
  const SWITCH = { physics: { normal: 'Symulacja', arcade: 'Arcade' }, control: { simple: 'Proste', hard: 'Trudne' } }, SAYS = { physics: 'Tryb', control: 'Sterowanie' };
  const LINK = { physics: 'data-dol="[data-do=control]"', control: 'data-gora="[data-do=physics]"' }; // stoja obok siebie, a strzalki w bok zmieniaja skocznie
  const halves = (what) => Object.entries(SWITCH[what]).map(([v, label]) => `<span aria-current="${v === save[what]}">${label}</span>`).join('');
  const flip = (what) => () => { const names = Object.keys(SWITCH[what]); on.set(what, save[what] = names[save[what] === names[0] ? 1 : 0]); $(`[data-do=${what}]`).innerHTML = halves(what); name(); };
  const item = (what, label, value, more) => strip(what, label, { value, more, attr: `${what === last ? 'autofocus' : ''} ${what === 'settings' ? 'data-dol="[data-do=physics]"' : ''}` });
  screen.show(`<main class="menu gra"><p class="keys"><span class="para">${key('↑')}${key('↓')}</span> wybór <span class="para">${key('←')}${key('→')}</span> skocznia ${key('Enter')} start</p>
    <nav class="pasy"><h1 class="tytul logo spon">${NAPIS}</h1>${item('train', 'Trening', '', 'Skaczesz sam, ile chcesz')}${item('comp', 'Konkurs', '24 zawodników', 'Dwie serie na tej skoczni')}${item('cup', 'Puchar', save.cup ? `konkurs ${save.cup.round + 1} z 5` : '5 skoczni', save.cup ? 'Wracasz tam, gdzie skończyłeś' : 'Pięć konkursów, jedna klasyfikacja')}${item('wind', 'Własny wiatr', windTag(save), 'Ustaw wiatr na każdym kawałku skoczni')}${item('settings', 'Ustawienia', '', 'Obraz, sterowanie, imię i strój')}
      <div class="para-pasow">${Object.keys(SWITCH).map((what) => `<button class="przel" data-do="${what}" ${LINK[what]} aria-label="${SAYS[what]}">${halves(what)}</button>`).join('')}</div></nav>
    <section class="skocznia"><div class="biala"><button data-quiet tabindex="-1" data-do="turn" data-v="-1" aria-label="Poprzednia skocznia">‹</button><h2 id="m-hill"></h2><button data-quiet tabindex="-1" data-do="turn" data-v="1" aria-label="Następna skocznia">›</button></div><p class="a" id="m-size"></p><p class="b" id="m-best"></p></section></main>`,
  { train: go('train'), comp: go('comp'), cup: go('cup'), wind: go('wind'), settings: go('settings'), control: flip('control'), physics: flip('physics'), turn, mute: () => on.mute() }, null, () => clearTimeout(timer),
  { ArrowLeft: () => turn(-1), ArrowRight: () => turn(1) });
  name();
};

/** costs: skok w pucharze trwa, wiec wyjscie zapisze za niego 0 punktow */
export const showPause = (screen, save, on, canRestart, costs = false) => {
  const rivals = () => option('rivals', ...RIVALS, save.rivals);
  /** W konkursie tu tez wybiera sie, ile rywali widac. */
  function turn(way = 1) {
    const names = RIVALS[1].map(([v]) => v); save.rivals = names[(names.indexOf(save.rivals) + +way + names.length) % names.length];
    redraw($('[data-do=rivals]', screen.root), rivals()); on.rivals();
  }
  const side = (way) => (el) => (el?.dataset.do === 'rivals' ? turn(way) : false);
  screen.show(`<main class="strona gra"><nav class="pasy"><h2 class="tytul spon">Pauza</h2>${strip('resume', 'Wróć do skoku', { attr: 'autofocus' })}${canRestart ? strip('restart', 'Skacz od nowa') + strip('wind', 'Własny wiatr', { value: windTag(save) }) : rivals()}${strip('menu', costs ? 'Oddaj skok' : 'Zakończ', { value: 'do menu', more: costs ? 'Skok już trwa. Jeśli wyjdziesz, dostaniesz za niego 0 punktów.' : '' })}</nav><aside class="obok">${sheet(modeOf(save))}</aside></main>`, { ...on, rivals: (value, el, way) => turn(way) }, on.resume, null, { ArrowLeft: side(-1), ArrowRight: side(1) });
};
