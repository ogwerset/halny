// Ekrany HTML nad scena 3D: jeden ekran naraz, nakladka skoku i krotkie komunikaty.
import { $, createScreen } from './dom.js';
import { hillShown, showMenu, showPause } from './menu.js';
import { showSettings } from './settings.js';
import { showStart } from './start.js';
import { showRuin } from './ruin-menu.js';
import { showCup } from './cup-menu.js';
import { showWind } from './wind-editor.js';
import { showReplayBar, showResult } from './result.js';
import { boards } from './plansze.js';
import { createHud } from './hud.js';
import { createTv } from './tv.js';

export function createUi() {
  const screen = createScreen($('#screen')), toastEl = $('#toast');
  const asked = new URLSearchParams(location.search); for (const what of ['start', 'pasek']) document.documentElement.dataset[what] = /^[1-3]$/.test(asked.get(what)) ? asked.get(what) : 1; // wersje wygladu do wyboru, start.css i pasek.css
  let toastT = 0;
  const toast = (t, time = 1.5) => { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), time * 1000); };
  return {
    hud: createHud($('#hud')), tv: createTv($('#tv')),
    start: (on) => showStart(screen, toast, on),
    menu: (...a) => showMenu(screen, ...a),
    hillShown,
    settings: (...a) => showSettings(screen, ...a),
    wind: (...a) => showWind(screen, toast, ...a),
    ruin: (...a) => showRuin(screen, ...a),
    cup: (...a) => showCup(screen, ...a),
    pause: (...a) => showPause(screen, ...a),
    result: (...a) => showResult(screen, ...a),
    /** Plansza konkursu albo pucharu, which: nazwa z plansze.js. */
    board: (which, ...a) => { toastEl.classList.remove('on'); boards[which](screen, ...a); }, // komunikat o ostatnim rywalu zaslanialby plansze
    replayBar: (...a) => showReplayBar(screen, ...a),
    toast,
    /** Ekran zaslania cala scene, wiec nie trzeba jej rysowac. */
    get covers() { return !!screen.root.firstElementChild?.dataset.pelny; },
    clear: () => screen.clear(),
  };
}
