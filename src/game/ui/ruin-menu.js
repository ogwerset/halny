// Zniszczenia: co wolno zniszczyc w skoku. Otwiera sie z menu i z pauzy w treningu, kazda zmiana dziala od nastepnego skoku.
import { $, option, redraw, strip } from './dom.js';

const ON = (what) => [true, 'Tak', what], OFF = (what) => [false, 'Nie', what];
const SWITCHES = {
  holes: ['Dziury w śniegu', [ON('Ciało wybija lej, gdy spada z bardzo wysoka'), OFF('Śnieg zostaje cały')]],
  breaks: ['Łamanie nart', [ON('Narty pękają przy uderzeniu, którego nie mają prawa wytrzymać'), OFF('Narty najwyżej wypną się z wiązań')]],
  damage: ['Uszkodzenia', [ON('Wyrwy w bandach, przewrócone drzewa, porwany strój, pęknięte gogle, bezwładne ciało'), OFF('Bandy i drzewa zatrzymują ciało i zostają całe')]],
};

/** Skrot do pasa w menu: ile z trzech zniszczen jest wlaczonych. */
export function ruinTag(save) {
  const n = Object.keys(SWITCHES).filter((id) => save[id]).length;
  return n === 3 ? 'włączone' : n ? `${n} z 3` : 'wyłączone';
}

export const showRuin = (screen, save, { change, back }) => {
  const ids = Object.keys(SWITCHES), draw = (id) => option(id, ...SWITCHES[id], save[id]);
  function turn(id, way = 1) {
    if (!+way) return; // klik w to, co juz wybrane
    save[id] = !save[id]; redraw($(`[data-do=${id}]`, screen.root), draw(id)); change();
  }
  const side = (way) => (el) => (el?.dataset.opt === undefined ? false : turn(el.dataset.do, way));
  screen.show(`<main class="strona gra"><section class="pasy"><h2 class="tytul spon">Zniszczenia</h2>${ids.map(draw).join('')}<hr>${strip('back', 'Gotowe')}</section></main>`,
    { back, ...Object.fromEntries(ids.map((id) => [id, (value, el, way) => turn(id, way)])) }, back, null, { ArrowLeft: side(-1), ArrowRight: side(1) });
};
