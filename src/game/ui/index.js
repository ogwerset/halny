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
  const hush = () => { clearTimeout(toastT); toastEl.classList.remove('on'); why = null; };
  const toast = (t, time = 1.5) => { hush(); toastEl.textContent = t; toastEl.classList.add('on'); toastT = setTimeout(hush, time * 1000); };
  // skad liczba na planszy: schodzi po chwili, po kazdym nastepnym dotknieciu albo klawiszu i razem z plansza, a druga proba na tej samej liczbie tylko ja chowa
  let why = null, shut = null; const explain = (text) => { if (text === shut) return; toast(text, 4); why = text; };
  for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, () => { shut = why; if (why !== null) hush(); }, true);
  return {
    hud: createHud($('#hud')), tv: createTv($('#tv'), explain),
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
    /** Przycisk „Gotowe” na karcie wyniku: po kliknieciu mowi, ilu jest gotowych. */
    resultNext: (text, done) => { const b = screen.root.querySelector('.dalej [data-do=next]'); if (!b) return; if (b.textContent !== text) b.textContent = text; b.classList.toggle('zrobione', done); },
    worldNote: (text) => { const p = screen.root.querySelector('.swiat'); if (p) { p.textContent = text; p.hidden = !text; } },
    /** Mala tabela pokoju przy cudzych skokach; null ja chowa. */
    standing: (info) => drawStanding(live, info),
    /** Zdanie pod tytulem planszy, gdy liczy sekundy. */
    boardNote: (text, names = {}) => { for (const [act, name] of Object.entries(names)) { const b = screen.root.querySelector(`.tabela [data-do=${act}]`); if (b && b.textContent !== name) b.textContent = name; } const p = screen.root.querySelector('.tabela .sheet .dim'); if (p && p.textContent !== text) p.textContent = text; },
    jumps: (list, on) => showJumps(screen, list, on, toast),
    toast,
    /** Ekran zaslania cala scene, wiec nie trzeba jej rysowac. */
    get covers() { return !!screen.root.firstElementChild?.dataset.pelny || menuCovers(); },
    clear: () => { if (why !== null) hush(); screen.clear(); },
  };
}
