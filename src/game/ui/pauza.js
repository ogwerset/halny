// Pauza: jedna droga z powrotem do skoku, pod nia reszta, a obok sciaga sterowania.
import { modeOf } from '../store.js';
import { $, option, redraw, strip, sure } from './dom.js';
import { sheet } from './klawisze.js';
import { windTag } from './menu.js';
import { RUINS, ruinOn, setRuin } from './opcje.js';
import { RIVALS } from './rivals.js';

/** costs: skok w pucharze trwa, wiec wyjscie zapisze za niego 0 punktow. cup: to konkurs pucharu */
export const showPause = (screen, save, on, canRestart, costs = false, cup = false) => {
  const DRAW = { rivals: () => option('rivals', ...RIVALS, save.rivals), ruin: () => option('ruin', ...RUINS, ruinOn(save)) };
  /** Zmiany w pauzie dzialaja od nastepnego skoku. */
  function turn(id, way = 1) {
    if (id === 'ruin') setRuin(save, !ruinOn(save)); else { const names = RIVALS[1].map(([v]) => v); save.rivals = names[(names.indexOf(save.rivals) + +way + names.length) % names.length]; }
    redraw($(`[data-do=${id}]`, screen.root), DRAW[id]()); on.change();
  }
  const side = (way) => (el) => (el?.dataset.opt === undefined ? false : turn(el.dataset.do, way));
  const rows = canRestart ? [strip('restart', 'Skacz od nowa'), strip('wind', 'Wiatr', { value: windTag(save) }), DRAW.ruin()] : [DRAW.rivals(), strip('again', 'Konkurs od nowa', { more: 'Kasuje skoki z tego konkursu i wraca do listy startowej' }), cup ? strip('fresh', 'Puchar od nowa', { more: 'Te same skocznie, punkty od zera' }) : ''];
  screen.show(`<main class="plakat panel pauza strona gra"><section class="lewa"><h2 class="nazwa">Pauza</h2><button class="skacz" data-do="resume" autofocus><span>Wróć do skoku</span><kbd>Enter</kbd></button><div class="lista">${rows.join('')}${strip('menu', costs ? 'Oddaj skok i wyjdź' : 'Wyjdź do menu', { more: costs ? 'Skok już trwa. Jeśli wyjdziesz, dostaniesz za niego 0 punktów' : '' })}</div><p class="podpis"></p></section><aside class="prawa"><h3>Sterowanie</h3>${sheet(modeOf(save))}</aside></main>`,
    { ...on, again: sure(on.again), fresh: sure(on.fresh), rivals: (value, el, way) => turn('rivals', way), ruin: () => turn('ruin') }, on.resume, null, { ArrowLeft: side(-1), ArrowRight: side(1) });
};
