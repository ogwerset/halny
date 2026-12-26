// Start gry: wybor jednego z dwoch osobnych trybow. Menu jednego gracza jest w menu.js, multiplayer dojdzie w etapie 2.
import { digits, key } from './dom.js';
import { NAPIS } from './znak.js';

const mode = (act, nr, name, more, { soon = false, attr = '' } = {}) => `<button class="tryb" data-do="${act}" ${attr}><span class="nazwa">${key(nr)}${name}${soon ? '<em>wkrótce</em>' : ''}</span><i>${more}</i></button>`;
let last = 'one';

export const showStart = (screen, toast, on) => {
  const focus = (what) => (what === last ? 'autofocus' : ''), go = (what) => () => { last = what; on[what](); };
  const acts = { one: go('one'), settings: go('settings'), many: () => toast('Multiplayer będzie wkrótce') };
  screen.show(`<main class="start gra"><h1 class="logo spon">${NAPIS}</h1><nav class="tryby">${mode('one', 1, 'Jeden gracz', 'Trening, konkurs i puchar', { attr: focus('one') })}${mode('many', 2, 'Multiplayer', 'Konkurs na żywo ze znajomymi', { soon: true })}</nav><button class="drobny" data-do="settings" ${focus('settings')}><span>${key(3)}Ustawienia</span></button></main>`,
    acts, null, null, digits([acts.one, acts.many, acts.settings]));
};
