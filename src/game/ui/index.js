// Ekrany HTML nad scena 3D: jeden ekran naraz, nakladka skoku i krotkie komunikaty.
import { $, createScreen } from './dom.js';
import { showMenu, showPause } from './menu.js';
import { showSettings } from './settings.js';
import { showRuin } from './ruin-menu.js';
import { showWind } from './wind-editor.js';
import { showReplayBar, showResult } from './result.js';
import { showStandings } from './standings.js';
import { createHud } from './hud.js';
import { createTv } from './tv.js';

export function createUi() {
  const screen = createScreen($('#screen')), toastEl = $('#toast');
  let toastT = 0;
  const toast = (t, time = 1.5) => { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), time * 1000); };
  return {
    hud: createHud($('#hud')), tv: createTv($('#tv')),
    menu: (...a) => showMenu(screen, ...a),
    settings: (...a) => showSettings(screen, ...a),
    wind: (...a) => showWind(screen, toast, ...a),
    ruin: (...a) => showRuin(screen, ...a),
    pause: (...a) => showPause(screen, ...a),
    result: (...a) => showResult(screen, ...a),
    standings: (...a) => { toastEl.classList.remove('on'); showStandings(screen, ...a); }, // komunikat o ostatnim rywalu zaslanialby tabele
    replayBar: (...a) => showReplayBar(screen, ...a),
    toast,
    /** Ekran zaslania cala scene, wiec nie trzeba jej rysowac. */
    get covers() { return !!screen.root.firstElementChild?.dataset.pelny; },
    clear: () => screen.clear(),
  };
}
