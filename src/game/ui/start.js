// Start gry: wybor jednego z dwoch osobnych trybow. Menu jednego gracza jest w menu.js, multiplayer dojdzie w etapie 2.
import { strip } from './dom.js';
import { NAPIS } from './znak.js';

const mode = (act, count, name, more, { soon = false, attr = '' } = {}) => `<button class="tryb" data-do="${act}" ${attr}><b class="ile">${count}</b><span class="nazwa">${name}</span><i>${more}</i>${soon ? '<em class="spon">wkrótce</em>' : ''}</button>`;
let last = 'one';

export const showStart = (screen, toast, on) => {
  const focus = (what) => (what === last ? 'autofocus' : ''), go = (what) => () => { last = what; on[what](); };
  screen.show(`<main class="start gra"><h1 class="logo spon">${NAPIS}</h1><nav class="tryby">${mode('one', '1', 'Jeden gracz', 'Trening, konkurs i puchar', { attr: focus('one') })}${mode('many', '2-8', 'Multiplayer', 'Konkurs na żywo ze znajomymi', { soon: true })}</nav>${strip('settings', 'Ustawienia', { attr: focus('settings') })}</main>`,
    { one: go('one'), settings: go('settings'), many: () => toast('Multiplayer będzie wkrótce') });
};
