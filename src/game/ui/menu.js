// Menu glowne i pauza.
import { HILLS } from '../../core/hills.js';
import { num } from './dom.js';

export const showMenu = (screen, save, hill, on, focusHill) => {
  const item = (h) => `<button data-do="hill" data-v="${h.id}" aria-current="${h.id === hill.id}" ${focusHill && h.id === hill.id ? 'autofocus' : ''}><span>${h.name}</span><small class="num">K${h.K} / HS${h.HS}</small></button>`;
  const best = save.best[hill.id];
  screen.show(`<nav class="menu"><header><h1>Halny</h1><p>Skoki narciarskie. Reszta to wiatr.</p></header>
    <div class="row"><button class="primary grow" data-do="train" ${focusHill ? '' : 'autofocus'}>Trening</button><button class="grow" data-do="comp">Konkurs</button><button class="grow" data-do="cup">${save.cup ? `Puchar ${save.cup.round + 1}/5` : 'Puchar'}</button></div>
    <div class="hills"><h3>Skocznie</h3>${HILLS.filter((h) => !h.giant).map(item).join('')}<h3>Giganty</h3>${HILLS.filter((h) => h.giant).map(item).join('')}</div>
    <div class="row"><button class="grow" data-do="wind">Edytor wiatru${save.wind.on ? ': włączony' : ''}</button><button class="grow" data-do="settings">Ustawienia</button></div>
    <p class="keys"><kbd>Spacja</kbd> start, wybicie, telemark <br><kbd>↑</kbd> <kbd>↓</kbd> balans &nbsp; <kbd>X</kbd> dwie nogi <br><kbd>C</kbd> kamera &nbsp; <kbd>+</kbd> <kbd>−</kbd> zoom <br><kbd>←</kbd> <kbd>→</kbd> belka &nbsp; <kbd>R</kbd> od nowa <br>Mysz: klik, ruch góra i dół, prawy klik, kółko</p></nav>
    <section class="about"><h2>${hill.name}</h2><p>${hill.place}. ${best ? `Twój rekord: <b class="num">${num(best)} m</b>` : 'Jeszcze bez rekordu.'}</p></section>`, on);
};

/** costs: skok w pucharze trwa, wiec wyjscie zapisze za niego 0 punktow */
export const showPause = (screen, on, canRestart, costs = false) => {
  screen.show(`<section class="sheet" style="width:min(360px,calc(100% - 24px))"><h2>Pauza</h2><button class="primary" data-do="resume" autofocus>Wróć do skoku</button>${canRestart ? '<button data-do="restart">Skacz od nowa</button><button data-do="wind">Edytor wiatru</button>' : ''}${costs ? '<p class="dim">Skok już trwa. Jeśli wyjdziesz, dostaniesz za niego 0 punktów.</p>' : ''}<button data-do="menu">${costs ? 'Oddaj skok i wróć do menu' : 'Zakończ i wróć do menu'}</button></section>`, on, on.resume);
};
