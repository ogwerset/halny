// Znak gry i sklad sedziow.
import { MARKI } from '../marki.js';

/** Napis HALNY jako sciezka (z kroju Alfa Slab One, OFL, pochylony o 8 stopni): wysokosc liter 100, y w dol. */
export const HALNY = { box: [2.6, 0.0, 536.5, 100.0], path: 'M116.5 21.1H110.1L101.9 78.9H108.4L105.4 100H56.8L59.8 78.9H65.9L68.9 57.7H50.9L47.9 78.9H54.1L51.2 100H2.6L5.5 78.9H12L20.1 21.1H13.7L16.6 0H65.2L62.2 21.1H56.1L53.3 40.6H71.3L74.1 21.1H67.9L70.9 0H119.5ZM210.4 78.9H215.6L212.6 100H162.2L165.2 78.9H172.9L172.3 68.6H154.8L151.3 78.9H159L156 100H112.1L115 78.9H120.2L153 0H199.8ZM159.5 55H171.4L169.7 29.4H168.4ZM219.3 100 222.2 78.9H228.7L236.8 21.1H230.4L233.3 0H287.6L284.6 21.1H272.8L264.7 78.9H276.2L277.9 67.1H303.5L298.8 100ZM393.9 0H436L433.1 21.1H426.6L415.6 100H379.4L349.9 42L344.7 78.9H350.9L347.9 100H305.8L308.7 78.9H315.2L323.3 21.1H316.9L319.8 0H366.2L392.8 51.5L397.1 21.1H390.9ZM499.7 0H539.1L536.2 21.1H531L500 65.6L498.1 78.9H504.5L501.5 100H452.7L455.7 78.9H462.1L464 65.6L444.6 21.1H439.5L442.5 0H492.2L489.2 21.1H484.7L489.5 41H490.8L501.2 21.1H496.7Z' };
/** Na skoczni sponsora ma go takze logo gry. Widac to tylko w treningu na tej skoczni (ser.css, pig.css, dzo.css). */
const moc = (id, name, on) => { const { box, path, sign } = MARKI[id]; return `<small class="moc moc-${on}">powered by <svg viewBox="${box.join(' ')}" role="img" aria-label="${name}"><path d="${path}"/><path d="${sign}"/></svg></small>`; };
export const NAPIS = `<svg class="halny" viewBox="${HALNY.box.join(' ')}" role="img" aria-label="Halny"><path d="${HALNY.path}"/></svg>${moc('serowina', 'Serowina', 'ser')}${moc('pigsqueal', 'Pig Squeal', 'pig')}${moc('dzokerek', 'Dżokerek', 'dzo')}`;
/** Czerwony napis na bialej tabliczce, jak reklama nad predkoscia. */
export const LOGO = `<span class="spon">${NAPIS}</span>`;

const SEDZIOWIE = ['POL', 'GER', 'AUT', 'NOR', 'FIN', 'SWE', 'SLO', 'JPN', 'SUI', 'CZE', 'ITA', 'FRA'];
/** Pieciu sedziow z pieciu krajow, na kazdej skoczni swoj sklad, zawsze ten sam. */
export function judgesOf(hill) {
  let seed = [...hill.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7); const left = [...SEDZIOWIE];
  return Array.from({ length: 5 }, () => { seed = (seed * 1103515245 + 12345) >>> 0; return left.splice((seed >>> 8) % left.length, 1)[0]; });
}
