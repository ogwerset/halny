// Ekrany HTML nad scena 3D: jeden ekran naraz, nakladka skoku i krotkie komunikaty.
import { $, createScreen } from './dom.js';
import { hillShown, showMenu } from './menu.js';
import { showPause } from './pauza.js';
import { showSettings } from './settings.js';
import { showStart } from './start.js';
import { showWind } from './wind-editor.js';
import { showFilm, showFilmDone, showReplayBar, showResult } from './result.js';
import { showJumps } from './skoki.js';
import { boards } from './plansze.js';
import { createHud } from './hud.js';
import { createTv } from './tv.js';

export function createUi() {
  const screen = createScreen($('#screen')), toastEl = $('#toast');
  let toastT = 0;
  const toast = (t, time = 1.5) => { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), time * 1000); };
  return {
    hud: createHud($('#hud')), tv: createTv($('#tv')),
    start: (on) => showStart(screen, toast, on),
    menu: (...a) => showMenu(screen, ...a),
    hillShown,
    settings: (...a) => showSettings(screen, ...a),
    wind: (...a) => showWind(screen, toast, ...a),
    pause: (...a) => showPause(screen, ...a),
    result: (...a) => showResult(screen, ...a),
    /** Plansza konkursu albo pucharu, which: nazwa z plansze.js. */
    board: (which, ...a) => { toastEl.classList.remove('on'); boards[which](screen, ...a); }, // komunikat o ostatnim rywalu zaslanialby plansze
    replayBar: (...a) => showReplayBar(screen, ...a),
    filmBar: (on) => showFilm(screen, on),
    filmDone: (...a) => showFilmDone(screen, ...a),
    jumps: (list, on) => showJumps(screen, list, on, toast),
    toast,
    /** Ekran zaslania cala scene, wiec nie trzeba jej rysowac. */
    get covers() { return !!screen.root.firstElementChild?.dataset.pelny; },
    clear: () => screen.clear(),
  };
}
