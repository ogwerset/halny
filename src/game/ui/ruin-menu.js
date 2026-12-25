// Zniszczenia i pod kreska ultra mocny wiatr: jedno nie zalezy od drugiego. Otwiera sie z menu i z pauzy w treningu, kazda zmiana dziala od nastepnego skoku.
import { MAD_PRESETS } from '../../core/wind.js';
import { madName, setMad } from '../store.js';
import { $, option, redraw, strip } from './dom.js';

const ON = (what) => [true, 'Tak', what], OFF = (what) => [false, 'Nie', what];
const SWITCHES = {
  holes: ['Dziury w śniegu', [ON('Ciało wybija lej, gdy spada z bardzo wysoka'), OFF('Śnieg zostaje cały')]],
  breaks: ['Łamanie nart', [ON('Narty pękają przy uderzeniu, którego nie mają prawa wytrzymać'), OFF('Narty najwyżej wypną się z wiązań')]],
  damage: ['Uszkodzenia', [ON('Wyrwy w bandach, przewrócone drzewa, porwany strój, pęknięte gogle, bezwładne ciało'), OFF('Bandy i drzewa zatrzymują ciało i zostają całe')]],
};
const ABOUT = { 'Rakieta i młot': 'Komin 70 m/s wyrzuca w niebo, a za nim docisk wbija w zeskok', 'Kafar': 'Docisk 70 m/s tuż za bulą', 'Taran z boku': '45 m/s z boku, prosto w bandy i las', 'Orkan w plecy': '60 m/s w plecy, w porywach jak na Kasprowym', 'Armagedon': 'Wszystko naraz: kominy, dociski i wiatr z boku' };
const WINDS = [['', 'Wyłączony', 'Wieje tak jak zwykle albo tak, jak ustawiłeś we własnym wietrze'], ...Object.keys(MAD_PRESETS).map((n) => [n, n, ABOUT[n]])], HAND = ['reczny', 'Ustawiony ręcznie', 'Twój ultra wiatr z edytora'];

/** Skrot do pasa wlasnego wiatru: nazwa ultra mocnego zestawu albo samo to, ze jest wlaczony. */
export function windTag(save) { const mad = madName(save); return save.wind.on ? `<span class="wlasny">${!mad ? 'włączony' : mad === HAND[0] ? 'ultra' : mad}</span>` : 'wyłączony'; }
/** Skrot do pasa w menu: ile z trzech zniszczen jest wlaczonych. O wietrze mowi pas wlasnego wiatru. */
export function ruinTag(save) {
  const n = Object.keys(SWITCHES).filter((id) => save[id]).length;
  return n === 3 ? 'włączone' : n ? `${n} z 3` : 'wyłączone';
}

export const showRuin = (screen, save, { change, back, wind }) => {
  const draw = (id) => (id === 'mad' ? option('mad', 'Ultra mocny wiatr', madName(save) === HAND[0] ? [...WINDS, HAND] : WINDS, madName(save)) : option(id, ...SWITCHES[id], save[id]));
  function turn(id, way = 1) {
    if (!+way) return; // klik w to, co juz wybrane
    if (id === 'mad') { const names = WINDS.map(([v]) => v), at = names.indexOf(madName(save)); setMad(save, names[at < 0 ? 0 : (at + +way + names.length) % names.length]); } else save[id] = !save[id];
    redraw($(`[data-do=${id}]`, screen.root), draw(id)); change();
  }
  const side = (way) => (el) => (el?.dataset.opt === undefined ? false : turn(el.dataset.do, way)), all = [...Object.keys(SWITCHES), 'mad'];
  screen.show(`<main class="strona gra"><section class="pasy"><h2 class="tytul spon">Zniszczenia</h2>${Object.keys(SWITCHES).map(draw).join('')}<hr>${draw('mad')}${strip('wind', 'Edytor wiatru', { more: 'Tu ustawisz własny, zwykły albo ultra' })}<hr>${strip('back', 'Gotowe')}</section></main>`,
  { back, wind, ...Object.fromEntries(all.map((id) => [id, (value, el, way) => turn(id, way)])) }, back, null, { ArrowLeft: side(-1), ArrowRight: side(1) });
};
