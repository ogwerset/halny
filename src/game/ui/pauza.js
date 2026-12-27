// Pauza: jedna droga z powrotem do skoku, pod nia reszta, a obok sciaga sterowania.
import { strengthOf, windList } from '../../core/wind.js';
import { modeOf } from '../store.js';
import { $, esc, goButton, option, redraw, strip, sure, windClass } from './dom.js';
import { sheet } from './klawisze.js';
import { ICON } from './menu.js';
import { RUINS, ruinOn, setRuin } from './opcje.js';
import { RIVALS } from './rivals.js';

const icon = (act, name) => `<button data-do="${act}" aria-label="${name}" title="${name}">${ICON[act]}</button>`;
/** costs: skok w pucharze trwa, wiec wyjscie zapisze za niego 0 punktow. cup: to konkurs pucharu, taught: samouczek, w ktorym wiatr jest ustalony */
export const showPause = (screen, save, on, canRestart, costs = false, cup = false, taught = false) => {
  const winds = windList(save.wind, save.windSets); // lista stoi przez cala pauze, wiec wlasny wiatr nie znika po przelaczeniu na inny
  const DRAW = { rivals: () => option('rivals', ...RIVALS, save.rivals), ruin: () => option('ruin', ...RUINS, ruinOn(save)),
    air: () => option('air', 'Wiatr na kolejny skok', winds.map((w, i) => [i, `<span class="${w.wind ? windClass(strengthOf(w.wind)) : ''}">${esc(w.name)}</span>`, 'Ten skok zostaje przy swoim wietrze']), winds.findIndex((w) => w.now)) };
  /** Zmiany w pauzie dzialaja od nastepnego skoku. */
  function turn(id, way = 1) {
    if (id === 'ruin') setRuin(save, !ruinOn(save)); else if (id === 'air') {
      const at = winds.findIndex((w) => w.now), next = winds[(at + +way + winds.length) % winds.length]; for (const w of winds) w.now = w === next;
      Object.assign(save.wind, structuredClone(next.wind ?? {}), { on: !!next.wind });
    } else { const names = RIVALS[1].map(([v]) => v); save.rivals = names[(names.indexOf(save.rivals) + +way + names.length) % names.length]; }
    redraw($(`[data-do=${id}]`, screen.root), DRAW[id]()); on.change();
  }
  const side = (way) => (el) => (el?.dataset.opt === undefined ? false : turn(el.dataset.do, way));
  const rows = canRestart ? [strip('restart', 'Skacz od nowa'), ...(taught ? [] : [DRAW.air()]), DRAW.ruin()] : [DRAW.rivals(), strip('again', 'Konkurs od nowa', { more: 'Kasuje skoki z tego konkursu i wraca do listy startowej' }), cup ? strip('fresh', 'Puchar od nowa', { more: 'Te same skocznie, punkty od zera' }) : ''];
  screen.show(`<main class="plakat panel pauza strona gra"><section class="lewa"><header class="glowka"><h2 class="nazwa">Pauza</h2>${canRestart && !taught ? `<nav class="ikony">${icon('wind', 'Ustaw własny wiatr')}${icon('settings', 'Ustawienia')}</nav>` : ''}</header>${goButton('resume', 'Wróć do skoku', 'autofocus')}<div class="lista">${rows.join('')}${strip('menu', costs ? 'Oddaj skok i wyjdź' : 'Wyjdź do menu', { more: costs ? 'Skok już trwa. Jeśli wyjdziesz, dostaniesz za niego 0 punktów' : '' })}</div><p class="podpis"></p></section><aside class="prawa"><h3>Sterowanie</h3>${sheet(modeOf(save))}</aside></main>`,
    { ...on, again: sure(on.again), fresh: sure(on.fresh), rivals: (value, el, way) => turn('rivals', way), air: (value, el, way) => turn('air', way), ruin: () => turn('ruin') }, on.resume, null, { ArrowLeft: side(-1), ArrowRight: side(1) });
};
