// Ekrany HTML nad scena 3D: jeden ekran naraz, nakladka skoku i krotkie komunikaty.
import { $, createScreen, smak } from './dom.js';
import { hillShown, menuCovers, showMenu } from './menu.js';
import { showPause } from './pauza.js';
import { showSettings } from './settings.js';
import { showStart } from './start.js';
import { showWind } from './wind-editor.js';
import { showFilm, showFilmDone, showReplayBar, showResult } from './result.js';
import { showJumps } from './skoki.js';
import { showLesson } from './samouczek.js';
import { boards } from './plansze.js';
import { createHud } from './hud.js';
import { createTv } from './tv.js';
import { drawStanding, showCounting, showEntry, showInvite, showJoining, showLeave, showRecords, showRoom } from '../../online/ekrany.js';

export function createUi() {
  const screen = createScreen($('#screen')), toastEl = $('#toast');
  const live = document.createElement('aside'); live.className = 'naZywo zegar'; live.hidden = true; $('#tv').after(live);
  let toastT = 0;
  const toast = (t, time = 1.5) => { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), time * 1000); };
  return {
    hud: createHud($('#hud')), tv: createTv($('#tv'), (text) => toast(text, 6)),
    start: (on) => { smak(false); showStart(screen, on); }, smak,
    menu: (...a) => showMenu(screen, ...a),
    hillShown,
    settings: (...a) => showSettings(screen, ...a),
    wind: (...a) => showWind(screen, toast, ...a),
    pause: (...a) => showPause(screen, ...a),
    result: (...a) => showResult(screen, ...a),
    lesson: (...a) => showLesson(screen, ...a),
    /** Plansza konkursu albo pucharu, which: nazwa z plansze.js. */
    board: (which, ...a) => { toastEl.classList.remove('on'); boards[which](screen, ...a); }, // komunikat o ostatnim rywalu zaslanialby plansze
    replayBar: (...a) => showReplayBar(screen, ...a),
    filmBar: (on) => showFilm(screen, on),
    filmDone: (...a) => showFilmDone(screen, ...a),
    // multiplayer (src/online)
    entry: (...a) => { smak(false); showEntry(screen, ...a); }, invite: (...a) => showInvite(screen, ...a), joining: (on) => showJoining(screen, on), room: (...a) => showRoom(screen, ...a, toast), askLeave: (on) => showLeave(screen, on), counting: (offline) => showCounting(screen, offline),
    records: (...a) => showRecords(screen, ...a),
    /** Odpowiedz serwera o rekordzie na karcie wyniku, ktora juz stoi. */
    worldNote: (text) => { const p = screen.root.querySelector('.swiat'); if (p) { p.textContent = text; p.hidden = !text; } },
    /** Mala tabela pokoju przy cudzych skokach; null ja chowa. */
    standing: (info) => drawStanding(live, info),
    /** Zdanie pod tytulem planszy, gdy liczy sekundy. */
    boardNote: (text) => { const p = screen.root.querySelector('.tabela .sheet .dim'); if (p && p.textContent !== text) p.textContent = text; },
    jumps: (list, on) => showJumps(screen, list, on, toast),
    toast,
    /** Ekran zaslania cala scene, wiec nie trzeba jej rysowac. */
    get covers() { return !!screen.root.firstElementChild?.dataset.pelny || menuCovers(); },
    clear: () => screen.clear(),
  };
}
