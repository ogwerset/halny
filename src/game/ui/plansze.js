// Plansze konkursu i pucharu w kolejnosci z transmisji: czolowka, lista startowa, przerwa po 1. serii, podium, wyniki, klasyfikacja, koniec pucharu.
// Kazda jest jednym ekranem, ktory Enter posuwa dalej. Wiersze sa w <table>, zeby czytnik ekranu i narzedzia widzialy miejsce i punkty.
import { $, esc, key, num } from './dom.js';
import { nation } from './tv.js';
import { powiewa } from '../flagi.js';

const cell = (html, type = '') => `<td${type && ` class="${type}"`}>${html}</td>`;
/** Skok w tabeli: odleglosc i drobniej miejsce w tej serii, jak w wynikach z 2001 roku. */
const leap = (j) => (j ? cell(j.quit ? 'brak' : `${num(j.distance)}<small>${j.place}</small>`, 'r skok') : cell('', 'skok'));
const place = (e) => cell(`<span class="${e.yellow ? 'lider' : ''}">${e.place}</span>`, 'r');
const who = (e) => cell(esc(e.name), 'imie') + cell(nation(e.country), 'kto');
const moved = (by) => cell(by ? `<svg viewBox="0 0 10 10" role="img" aria-label="${by > 0 ? 'w górę' : 'w dół'} o ${Math.abs(by)}"><path d="${by > 0 ? 'M5 1.5L9.4 8.5H.6Z' : 'M5 8.5L9.4 1.5H.6Z'}"/></svg><small>${Math.abs(by)}</small>` : '', `ruch ${by > 0 ? 'wyzej' : by < 0 ? 'nizej' : ''}`);
const row = (e, cells, type = '') => `<tr class="${e.player ? 'me' : ''} ${type}">${cells}</tr>`;
/** heads: napisy nad kolumnami [napis, na ile kolumn, klasa]. */
const table = (rows, line, heads, type = '') => `<table class="${type}"><thead><tr>${heads.map(([t, span = 1, right]) => `<th colspan="${span}"${right ? ' class="r"' : ''}>${t}</th>`).join('')}</tr></thead><tbody>${rows.map(line).join('')}</tbody></table>`;
const halves = (rows, line, heads, at = Math.ceil(rows.length / 2)) => table(rows.slice(0, at), line, heads) + table(rows.slice(at), line, heads);
const FULL = 30, PAGE = 25; // tylu zawodnikow miesci sie na jednej stronie, a gdy jest ich wiecej, tylu na kazdej
/** Strony listy: na kazdej dwie kolumny, czytane po kolei z gory na dol. Na telefonie z tego samego robi sie jedna dluga lista. */
const pages = (rows, line, heads, type = '') => { const by = rows.length > FULL ? PAGE : rows.length, out = []; for (let i = 0; i < rows.length; i += by) out.push(rows.slice(i, i + by)); return out.map((part) => `<div class="kartka ${type}" data-od="${part[0].place}" data-do-miejsca="${part.at(-1).place}">${halves(part, line, heads)}</div>`).join(''); };

/** Wspolna rama. info: { hill, state, title, sub }, buttons: [[akcja, napis]]; pierwszy jest pod Enterem. */
function board(screen, kind, { hill, state, title, sub }, body, buttons, on) {
  screen.show(`<section class="tabela zegar ${kind}"><div class="naglowek"><header class="gora"><span class="nazwisko">${esc(hill)}</span><span class="stan">${esc(state)}</span></header><nav class="karty" aria-label="Strony listy"></nav></div><div class="wiersze">${body}</div>
    <footer class="sheet"><h2>${esc(title)}</h2><p class="dim">${esc(sub)}</p></footer>${choices(buttons, body.split('class="kartka').length > 2)}</section>`, { ...on, karta: (n) => turn(+n) }, on.menu, null, { ArrowUp: () => scroll(-1), ArrowDown: () => scroll(1) });
  const list = $('.wiersze', screen.root); list.style.setProperty('--ciasno', Math.min(1, 12 / Math.max(...[...list.querySelectorAll('tbody')].map((b) => b.rows.length + (b.closest('.kalendarz') ? 1.6 : 0))))); // 12 pelnych wierszy miesci sie w kolumnie, wiecej robi sie nizszych; kalendarz ma nad soba jeszcze tytul
  const long = () => list.scrollHeight > list.clientHeight + 2, sheets = [...list.querySelectorAll('.kartka')], paged = () => sheets.length > 1 && getComputedStyle(list).scrollSnapType !== 'none';
  /** Na szerokim ekranie lista przeskakuje o cala strone, na telefonie jedzie plynnie. */
  const turn = (n) => list.scrollTo({ top: sheets[Math.max(0, Math.min(sheets.length - 1, n))].offsetTop - sheets[0].offsetTop }), at = () => sheets.findLastIndex((k) => k.offsetTop - sheets[0].offsetTop <= list.scrollTop + list.clientHeight * 0.4);
  const scroll = (by) => (!long() ? false : paged() ? turn(at() + by) : list.scrollBy({ top: by * list.clientHeight * 0.5 }));
  const tabs = $('.karty', screen.root), mark = () => { const now = at(); [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', i === now)); };
  if (sheets.length > 1) { tabs.innerHTML = sheets.map((k, i) => `<button data-quiet tabindex="-1" data-do="karta" data-v="${i}">${k.dataset.od}-${k.dataset.doMiejsca}</button>`).join(''); list.addEventListener('scroll', mark, { passive: true }); }
  const me = $('tr.me', list); if (me && !kind.includes('dekoracja') && long()) { if (paged()) turn(sheets.indexOf(me.closest('.kartka'))); else list.scrollTop += me.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientHeight / 2; }
  mark();
}
const choices = (buttons, long = false) => `<div class="dalsze gra">${buttons.map(([act, name], i) => `<button data-do="${act}" ${i ? '' : 'class="primary" autofocus'}>${name}</button>`).join('')}<p class="keys">${key('Enter')} dalej${long ? ` <span class="para">${key('↑')}${key('↓')}</span> lista` : ''}</p></div>`;

const LONG = 7; // od tylu konkursow kalendarz idzie w dwoch kolumnach, bo inaczej wchodzi pod pas z nazwa skoczni
/** Konkursy pucharu: kto wygral, ktory byl gracz i co jeszcze zostalo. days: [{ name, size, now, first, mine }] */
const calendar = (days, long = days.length >= LONG) => { return `<div class="kalendarz ${long ? 'dlugi' : ''}"><h3>Kalendarz pucharu</h3><div class="konkursy">${(long ? halves : table)(days.map((d, i) => ({ ...d, i })), (d) => `<tr class="${d.now ? 'teraz' : ''} ${d.first || d.now ? '' : 'potem'}">${cell(d.i + 1, 'r')}${cell(`${esc(d.name)}<small>${d.size}</small>`, 'imie')}${d.first ? cell(esc(d.first.name), 'kto1') + cell(nation(d.first.country), 'kto') : cell(d.now ? 'teraz' : '', 'kto1') + cell('')}${cell(d.mine ? `${d.mine}.` : '', 'r')}</tr>`, [[''], ['Skocznia'], ['Zwycięzca', 2], ['Ty', 1, 1]])}</div></div>`; };
const podium = (rows, rest) => `<table class="podium"><tbody>${rows.map((e, i) => row(e, `${cell(e.place, 'stopien')}${cell(`<span class="kraj"><b>${e.country}</b>${powiewa(e.country)}</span>`, 'drzewce')}${cell(esc(e.name), 'imie')}${cell(e.detail, 'skoki')}${cell(e.score, 'suma')}`, `m${i + 1}`)).join('')}</tbody></table>${rest ? `<table class="dalszy"><tbody>${row(rest, place(rest) + who(rest) + cell(rest.detail, 'r skoki') + cell(rest.score, 'r suma'))}</tbody></table>` : ''}`;

export const boards = {
  /** Czolowka: skocznia z daleka, pas z nazwa i pogoda, a w pucharze kalendarz (days). */
  opening(screen, { label, hill, facts, weather, days }, on) {
    screen.show(`<section class="czolo zegar">${days ? calendar(days) : ''}<div class="pasek"><span class="spon">${esc(label)}</span><div class="gora"><h2>${esc(hill.name)}</h2><p>${esc(hill.place)}</p></div><div class="dol">${facts.map((f) => `<span>${f}</span>`).join('')}<em>${weather.map((f) => `<span>${f}</span>`).join('')}</em></div></div>
      ${choices([['next', 'Lista startowa'], ['jumps', 'Od razu skoki'], ['menu', 'Menu']])}</section>`, on, on.menu);
  },
  /** rows: { place: numer, name, country, yellow, player, standing?: miejsce w pucharze, points? } */
  start(screen, info, rows, on) {
    const cup = rows.some((e) => e.points !== undefined);
    board(screen, 'startowa', info, pages(rows, (e) => row(e, place(e) + who(e) + (cup ? cell(e.standing ? `${e.standing}.` : '', 'r cichy') + cell(e.points, 'r') : '')), [['Nr'], ['Zawodnik', 2], ...(cup ? [['Puchar', 2, 1]] : [])]), [['next', 'Zaczynamy'], ['menu', 'Menu']], on);
  },
  /** Przerwa: najpierw strona tych, ktorzy skacza dalej, potem tych, dla ktorych to koniec. through: ilu przechodzi. */
  half(screen, info, rows, through, buttons, on) {
    const line = (e) => row(e, place(e) + who(e) + leap(e.jumps[0]) + cell(num(e.total), 'r suma')), heads = (t) => [['', 1], [t, 2], ['1. skok', 1, 1], ['Nota', 1, 1]];
    board(screen, 'przerwa', info, pages(rows.slice(0, through), line, heads('Do drugiej serii'), 'awans') + pages(rows.slice(through), line, heads('Bez awansu'), 'odpadli'), buttons, on);
  },
  results(screen, info, rows, buttons, on) {
    board(screen, 'wyniki', info, pages(rows, (e) => row(e, place(e) + who(e) + leap(e.jumps[0]) + leap(e.jumps[1]) + cell(num(e.total), 'r suma')), [['', 1], ['Zawodnik', 2], ['1. skok', 1, 1], ['2. skok', 1, 1], ['Nota', 1, 1]]), buttons, on);
  },
  /** Podium: trzy stopnie i flagi wciagane na maszty. rest: wiersz gracza, gdy stoi nizej, days: na koniec pucharu zwyciezcy wszystkich konkursow. */
  podium(screen, info, rows, rest, buttons, on, days) { board(screen, `dekoracja ${days ? 'sezon' : ''}`, info, podium(rows, rest) + (days ? calendar(days, false) : ''), buttons, on); },
  /** Klasyfikacja: strzalka mowi, o ile miejsc zawodnik sie przesunal, plus to punkty z tego konkursu. */
  standings(screen, info, rows, buttons, on) {
    board(screen, 'klasyfikacja', info, pages(rows, (e) => row(e, place(e) + moved(e.moved) + who(e) + cell(e.won ? `+${e.won}` : '', 'r plus') + cell(e.points, 'r suma')), [['', 2], ['Zawodnik', 2], ['Dziś', 1, 1], ['Punkty', 1, 1]]), buttons, on);
  },
};
