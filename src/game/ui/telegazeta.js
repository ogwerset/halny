// Strona telegazety: wyglad menu glownego, ustawien, pauzy i edytora wiatru. To, co lezy nad skokiem, ma oprawe TV (style.css, tv.css).
// Wszystko stoi na siatce znakow: szerokosc strony to kolumny, wysokosc to wiersze.
import { HILLS } from '../../core/hills.js';
import { hillPoints } from './tv.js';

const DAYS = ['ND', 'PN', 'WT', 'ŚR', 'CZ', 'PT', 'SO'], MONTHS = ['STY', 'LUT', 'MAR', 'KWI', 'MAJ', 'CZE', 'LIP', 'SIE', 'WRZ', 'PAŹ', 'LIS', 'GRU'];
const two = (v) => String(v).padStart(2, '0');
const date = (d) => `${DAYS[d.getDay()]} ${two(d.getDate())} ${MONTHS[d.getMonth()]}`, time = (d) => `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;

/** Pierwszy wiersz strony. title to tresc naglowka, np. h1 w menu. */
export const header = (page, title = 'HALNY') => { const d = new Date(); return `<header class="naglowek"><span>P${page}</span><span class="z">${title}</span><span class="nr z">${page}</span><span class="data">${date(d)}</span><time>${time(d)}</time></header>`; };

/** Zegar w naglowku chodzi, a po zmianie strony numer przez chwile szuka, jak w telewizorze. Zwraca sprzatanie i seek(). */
export function liveHeader(root) {
  const clock = root.querySelector('.naglowek time'), nr = root.querySelector('.naglowek .nr'), page = +nr.textContent;
  const tick = setInterval(() => { clock.textContent = time(new Date()); }, 1000);
  let hunt = 0;
  const seek = () => {
    clearInterval(hunt); let n = page - 7;
    hunt = setInterval(() => { nr.textContent = ++n; if (n >= page) clearInterval(hunt); }, 45);
  };
  return { seek, stop: () => { clearInterval(tick); clearInterval(hunt); } };
}

const COLS = 28, ROWS = 21; // pol znaku w poziomie, jedna trzecia w pionie: tak telegazeta rysuje obrazki
/** Profil skoczni z klockow: gorna krawedz i wszystko pod nia, jako dwie sciezki w siatce COLS x ROWS. */
export function mosaic(hill) {
  const line = hillPoints(hill), tops = Array.from({ length: COLS }, (_, i) => {
    const x = ((i + 0.5) / COLS) * 100, k = Math.max(1, line.findIndex((p) => p[0] >= x)), [a, b] = [line[k - 1], line[k]];
    return Math.min(ROWS - 1, Math.round(((a[1] + (b[1] - a[1]) * (x - a[0]) / Math.max(1e-6, b[0] - a[0])) / 62) * (ROWS - 1)));
  });
  return { size: [COLS, ROWS], edge: tops.map((y, i) => `M${i} ${y}h1v${Math.max(1, (tops[i + 1] ?? y) - y + 1)}h-1z`).join(''), mass: tops.map((y, i) => `M${i} ${y}h1V${ROWS}h-1z`).join('') };
}
/** Numery stron: menu 230, tryby po kolei, skocznie jako podstrony. */
export const PAGES = { menu: 230, wind: 234, settings: 237, pause: 239, sub: (at) => `${at + 1} / ${HILLS.length}` };
