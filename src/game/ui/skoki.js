// Moje skoki: lista zapisanych skokow. Enter odtwarza, Delete albo krzyzyk usuwa po drugim nacisnieciu.
import { MOST, hillOf, stale, termsOf } from '../skoki.js';
import { esc, key, num, termsSay } from './dom.js';
import { NAPIS } from './znak.js';

const day = (at) => new Date(at).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
const row = (it) => {
  const old = stale(it); return `<div class="skok"><button class="wiersz" data-do="graj" data-v="${it.id}" ${old ? 'aria-disabled="true"' : ''}><span><b>${esc(hillOf(it).name)}</b><small>${esc(it.name)}, ${it.kind.toLowerCase()}, ${day(it.at)}</small><small class="war">${termsSay(termsOf(it))}</small></span><em>${old ? 'starsza wersja gry' : `<b>${num(it.distance)} m</b><i>${it.fall ? 'upadek' : `${num(it.total)} pkt`}</i>`}</em></button><button class="usun" data-do="usun" data-v="${it.id}" aria-label="Usuń ten skok"><span>×</span></button></div>`;
};
/** on: { play(skok), back() } */
export const showJumps = (screen, jumps, on, toast) => {
  let last = null; const { root } = screen;
  function draw(at = 0) {
    const list = jumps.list; root.querySelector('.lista').innerHTML = list.length ? list.map(row).join('') : '<p class="pusto">Nic tu jeszcze nie ma. Po skoku wciśnij Zapisz, a skok trafi na tę listę.</p>';
    root.querySelector('.ile').textContent = list.length ? `${list.length} z ${MOST}` : ''; screen.pick(root.querySelectorAll('.lista .wiersz')[Math.min(at, list.length - 1)] ?? root.querySelector('.wroc'));
  }
  const find = (id) => jumps.list.find((it) => it.id === id);
  function drop(id, el) {
    if (last === id) { last = null; const at = jumps.list.findIndex((it) => it.id === id); jumps.remove(id); return draw(at); }
    last = id; const b = root.querySelector(`.usun[data-v="${id}"]`); b.classList.add('pyta'); b.firstChild.textContent = 'Usunąć?'; el.addEventListener('focusout', () => { if (last !== id) return; setTimeout(() => { if (last === id && !root.contains(document.activeElement?.closest(`[data-v="${id}"]`))) { last = null; b.classList.remove('pyta'); b.firstChild.textContent = '×'; } }); }, { once: true });
  }
  const strike = (el) => (el?.dataset.v ? drop(el.dataset.v, el) : false);
  screen.show(`<main class="plakat panel skoki strona gra"><header class="szczyt"><h1 class="logo spon">${NAPIS}</h1></header><section class="lewa"><h2 class="nazwa">Moje skoki<small class="ile"></small></h2><div class="lista"></div><button class="cichy wroc" data-do="back"><i>‹</i>${key('Esc')}<span>Wróć</span></button></section></main>`,
    { graj: (id) => { const it = find(id); if (stale(it)) toast('Ten skok powstał w starszej wersji gry'); else on.play(it); }, usun: drop, back: on.back }, on.back, null, { Delete: strike, Backspace: strike });
  draw(on.at ? Math.max(0, jumps.list.findIndex((it) => it.id === on.at)) : 0);
};
