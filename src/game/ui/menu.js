// Menu glowne i pauza. Skocznia stoi na calym ekranie: strzalki w bok zmieniaja ja, w gore i w dol wybieraja tryb. Pasy sa te same co w zegarach (tv.js).
import { BY_SIZE as HILLS, cupHills } from '../../core/hills.js';
import { $, key, num, option, redraw, strip, sure } from './dom.js';
import { modeOf, recordKey } from '../store.js';
import { NAPIS } from './znak.js';
import { CONTROL, PHYSICS } from './opcje.js';
import { RIVALS } from './rivals.js';
import { ruinTag } from './ruin-menu.js';
import { cupTag } from './cup-menu.js';
import { strengthOf, windName } from '../../core/wind.js';

/** Skrot do pasa wlasnego wiatru: gotowy zestaw albo sila. Zwykly jest zolty, mocny i ultra pomaranczowe. */
const windTag = ({ wind }) => (wind.on ? `<span class="wlasny${strengthOf(wind) === 'zwykly' ? '' : ' ostry'}">${windName(wind)}</span>` : 'wyłączony');
let last = 'train'; // co bylo zaznaczone, gdy gracz wyszedl z menu
const SETTLE = 120; // ms bez kolejnej strzalki, zanim zaczniemy budowac nowa skocznie. Powstaje w tle, wiec wystarczy odsiac przytrzymana strzalke
let arrived = null; // otwarte menu slucha, ktora skocznia stoi juz na ekranie
/** Scena skoczni jest gotowa i widac ja w tle menu. */
export const hillShown = (hill) => arrived?.(hill);

const row = (keys, what) => `<dt>${keys}</dt><dd>${what}</dd>`, pair = (a, b) => `<span class="para">${key(a)}${key(b)}</span>`;
/** Sciaga klawiszy w ustawieniach i w pauzie, zawsze dla wybranego sterowania i fizyki. */
export const controls = ({ pro, arcade }) => `<dl class="sciaga">${[
  row(key('Spacja'), 'trzymaj od belki, puść na progu: wybicie. Możesz też stuknąć, a na progu wcisnąć'), row(key('↑'), 'w locie: na narty, dalej'), row(key('↓'), 'w locie: do pionu, ratuje przed przewrotką'), row('Bez steru', 'skoczek traci równowagę i spada'), pro ? row(pair('←', '→'), 'w locie i na odjeździe: boki') : '',
  row(key('Spacja'), 'przed ziemią: telemark'), row(key('X'), 'przed ziemią: dwie nogi'), row(pair('↑', '↓'), 'po lądowaniu: równowaga'),
  arcade ? row(key('↓'), 'do oporu w locie: salto w tył') : '', arcade ? row(pair('↑', '↑'), 'szybko dwa razy: salto w przód') : '', arcade ? row(pair('←', '→'), pro ? 'do oporu w locie: beczka' : 'w locie: beczka') : '', arcade ? row(pair('Q', 'E'), 'w locie: helikopter') : '', arcade ? row(key('F'), 'w locie: poza, za każdym razem inna') : '', arcade ? row('Strzałka w figurze', 'łączy: podwójne salto, korek, rodeo, kombo') : '', arcade ? row(key('Spacja'), 'w figurze: chwyt za narty') : '', arcade ? row(key('Spacja'), 'w locie: podmuch pod narty') : '',
  row(key('←'), 'belka w górę, więcej prędkości'), row(key('→'), 'belka w dół'), row(key('C'), `kamera, także ${key('1')}-${key('6')}`), row(pair('+', '−'), `zoom, ${key('0')} zwykły kadr`), row(key('R'), 'od nowa'), row(key('M'), 'dźwięk')].join('')}</dl>
  <p class="dim">Mysz: trzymaj przycisk od belki i puść na progu, ruch ${pro ? 'w każdą stronę' : 'góra i dół'} to pochylenie, klik to telemark, prawy klik to dwie nogi, kółko to zoom.</p>`;

/** To samo dla palca: na telefonie klawiszy nie ma. */
const touch = ({ pro, arcade }) => `<dl class="sciaga">${[row('Przytrzymaj', 'start i przysiad, puść na progu: wybicie. Możesz też stuknąć, a na progu stuknąć drugi raz'), row('Palec w górę', 'w locie: na narty, dalej'), row('Palec w dół', 'w locie: do pionu, ratuje przed przewrotką'), pro ? row('Palec w bok', 'w locie i na odjeździe: boki') : '', row('Telemark', 'przycisk przed ziemią'), row('Dwie nogi', 'przycisk przed ziemią, przy dalekim skoku'), row('Góra i dół', 'po lądowaniu: równowaga'), arcade ? row('Do oporu w dół', 'w locie: salto') : '', arcade ? row('Przyciski figur', 'beczka, helikopter i poza') : '', arcade ? row('Ruch w figurze', 'łączy ją z następną, stuknięcie to chwyt') : '', arcade ? row('Stuknięcie', 'w locie: podmuch pod narty') : '', row('+ i −', 'zoom kamery')].join('')}</dl>`;
export const sheet = (mode) => `<h2>Sterowanie</h2><div class="tresc"><div class="klawiatura">${controls(mode)}</div><div class="dotyk">${touch(mode)}</div></div>`;

export const showMenu = (screen, save, hill, on) => {
  const days = cupHills(save.cup).length;
  let at = HILLS.indexOf(hill), timer = 0, stage = hill; // stage: skocznia, ktora naprawde stoi w tle
  const flush = () => { clearTimeout(timer); timer = 0; if (HILLS[at] !== hill) { hill = HILLS[at]; on.hill(hill.id); } };
  const go = (what) => () => { last = what; flush(); on[what](); };
  function name() {
    const h = HILLS[at], best = save.best[recordKey(h.id, save.wind.on, modeOf(save))];
    $('.skocznia', screen.root).ariaBusy = h !== stage; $('#m-hill').textContent = h.name; $('#m-size').innerHTML = `<span>K ${h.K}</span><span>HS ${h.HS}</span><span>${best ? `${save.wind.on ? 'Własny wiatr' : 'Rekord'} ${num(best)} m` : 'Bez rekordu'}</span>`;
  }
  const turn = (by) => { at = (at + +by + HILLS.length) % HILLS.length; name(); clearTimeout(timer); timer = setTimeout(flush, SETTLE); };
  /** Dwa wybory na miejscu: w ktorym trybie skacze i jak steruje. Rekord obok zmienia sie razem z nimi. */
  const SWITCH = { physics: PHYSICS, control: CONTROL }, choice = (what) => option(what, ...SWITCH[what], save[what]);
  const flip = (what) => (value, el, way = 1) => { if (!+way) return; const [a, b] = SWITCH[what][1]; on.set(what, save[what] = save[what] === a[0] ? b[0] : a[0]); redraw($(`[data-do=${what}]`, screen.root), choice(what)); name(); };
  /** ← i → na pasie z wyborem zmieniaja wybor, wszedzie indziej skocznie. */
  const side = (by) => (el) => (el?.dataset.opt === undefined ? turn(by) : flip(el.dataset.do)());
  const item = (what, label, value, more) => strip(what, label, { value, more, attr: `${what === last ? 'autofocus' : ''}` });
  screen.show(`<main class="menu gra">${Object.keys(save.best).length ? '' : `<p class="keys"><span class="para">${key('↑')}${key('↓')}</span> wybór <span class="para">${key('←')}${key('→')}</span> <span class="sk">skocznia</span><span class="zm">zmiana</span> <span class="sk">${key('Enter')} start</span></p>`}
    <nav class="pasy"><h1 class="tytul logo spon">${NAPIS}</h1>${item('train', 'Trening', '', 'Skaczesz sam, ile chcesz')}${item('comp', 'Konkurs', '24 zawodników', 'Dwie serie na tej skoczni')}${item('cup', 'Puchar', save.cup ? (save.cup.round < days ? `konkurs ${save.cup.round + 1} z ${days}` : 'podium') : cupTag(save.cupHills), save.cup ? 'Wracasz tam, gdzie skończyłeś' : 'Wybierasz skocznie, wszystkie liczą się razem')}${save.cup ? item('fresh', 'Nowy puchar', '', 'Wybierasz skocznie i zaczynasz od zera') : ''}
      <hr>${choice('physics')}${choice('control')}${item('wind', 'Własny wiatr', windTag(save), 'Kierunek, siła aż do ultra, kominy i dociski')}${item('ruin', 'Zniszczenia', ruinTag(save), 'Dziury w śniegu, pęknięte narty, bandy, drzewa')}<hr>${item('settings', 'Ustawienia', '', 'Obraz, sterowanie, imię i strój')}${strip('back', 'Wróć', { value: 'do wyboru trybu' })}</nav>
    <section class="skocznia"><div class="biala"><button data-quiet tabindex="-1" data-do="turn" data-v="-1" aria-label="Poprzednia skocznia">‹</button><h2 id="m-hill"></h2><button data-quiet tabindex="-1" data-do="turn" data-v="1" aria-label="Następna skocznia">›</button></div><p class="a" id="m-size"></p></section></main>`,
  { train: go('train'), comp: go('comp'), cup: go('cup'), fresh: go('fresh'), wind: go('wind'), ruin: go('ruin'), settings: go('settings'), physics: flip('physics'), control: flip('control'), turn, mute: () => on.mute(), back: () => { flush(); on.back(); } }, () => { flush(); on.back(); }, () => { clearTimeout(timer); arrived = null; },
  { ArrowLeft: side(-1), ArrowRight: side(1) });
  arrived = (h) => { stage = h; name(); }; name();
};

/** costs: skok w pucharze trwa, wiec wyjscie zapisze za niego 0 punktow. cup: to konkurs pucharu */
export const showPause = (screen, save, on, canRestart, costs = false, cup = false) => {
  const rivals = () => option('rivals', ...RIVALS, save.rivals);
  /** W konkursie tu tez wybiera sie, ile rywali widac. */
  function turn(way = 1) {
    const names = RIVALS[1].map(([v]) => v); save.rivals = names[(names.indexOf(save.rivals) + +way + names.length) % names.length];
    redraw($('[data-do=rivals]', screen.root), rivals()); on.rivals();
  }
  const side = (way) => (el) => (el?.dataset.do === 'rivals' ? turn(way) : false);
  screen.show(`<main class="strona gra"><nav class="pasy"><h2 class="tytul spon">Pauza</h2>${strip('resume', 'Wróć do skoku', { attr: 'autofocus' })}${canRestart ? strip('restart', 'Skacz od nowa') + strip('wind', 'Własny wiatr', { value: windTag(save) }) + strip('ruin', 'Zniszczenia', { value: ruinTag(save) }) : rivals() + strip('again', 'Konkurs od nowa', { more: 'Kasuje skoki z tego konkursu i wraca do listy startowej' }) + (cup ? strip('fresh', 'Puchar od nowa', { more: 'Te same skocznie, punkty od zera' }) : '')}${strip('menu', costs ? 'Oddaj skok' : 'Zakończ', { value: 'do menu', more: costs ? 'Skok już trwa. Jeśli wyjdziesz, dostaniesz za niego 0 punktów.' : '' })}</nav><aside class="obok">${sheet(modeOf(save))}</aside></main>`, { ...on, again: sure(on.again), fresh: sure(on.fresh), rivals: (value, el, way) => turn(way) }, on.resume, null, { ArrowLeft: side(-1), ArrowRight: side(1) });
};
