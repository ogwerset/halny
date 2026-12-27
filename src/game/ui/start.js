// Start gry: wybor jednego z dwoch osobnych trybow. Menu jednego gracza jest w menu.js, a multiplayer w src/online.
import { digits, key } from './dom.js';
import { NAPIS } from './znak.js';

const mode = (act, nr, name, more, attr = '') => `<button class="tryb" data-do="${act}" ${attr}><span class="nazwa">${key(nr)}${name}</span><i>${more}</i></button>`;
let last = 'one';

export const showStart = (screen, on) => {
  const focus = (what) => (what === last ? 'autofocus' : ''), go = (what) => () => { last = what; on[what](); };
  const acts = { one: go('one'), settings: go('settings'), many: go('many') };
  screen.show(`<main class="start gra"><h1 class="logo spon">${NAPIS}</h1><nav class="tryby">${mode('one', 1, 'Jeden gracz', 'Trening, konkurs i puchar', focus('one'))}${mode('many', 2, 'Multiplayer', 'Konkurs na żywo ze znajomymi', focus('many'))}</nav><button class="drobny" data-do="settings" ${focus('settings')}><span>${key(3)}Ustawienia</span></button><small class="wersja">v${__WERSJA__}</small></main>`,
    acts, null, null, digits([acts.one, acts.many, acts.settings]));
};
