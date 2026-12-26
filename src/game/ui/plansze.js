// Plansze konkursu i pucharu w kolejnosci z transmisji: czolowka, lista startowa, przerwa po 1. serii, podium, wyniki, klasyfikacja, koniec pucharu.
// Kazda jest jednym ekranem, ktory Enter posuwa dalej. Wiersze sa w <table>, zeby czytnik ekranu i narzedzia widzialy miejsce i punkty.
import { $, esc, key, num, VOID } from './dom.js';
import { nation } from './tv.js';

const cell = (html, type = '') => `<td${type && ` class="${type}"`}>${html}</td>`;
/** Skok w tabeli: odleglosc i drobniej miejsce w tej serii. */
const jump = (j) => (j.void ? VOID[j.void] : `${num(j.distance)}<small>${j.place}.</small>`);
const leap = (j) => cell(j ? jump(j) : '', `r odl ${j?.void ? 'bez' : ''}`);
const place = (e) => cell(`<span class="${e.yellow ? 'lider' : ''}">${e.place}</span>`, 'r miejsce');
/** Zawodnik jak w grafice FIS: flaga, imie i NAZWISKO. under: drugi wiersz na telefonie, gdzie nie ma miejsca na kolumny. */
const person = (name) => { const at = name.indexOf(' ') + 1; return at ? `<span class="imiona">${esc(name.slice(0, at))}</span><span class="inicjal">${esc(name[0])}. </span><b>${esc(name.slice(at))}</b>` : `<b>${esc(name)}</b>`; };
const who = (e, under = '') => cell(nation(e.country), 'kto') + cell(`${person(e.name)}${under && `<small class="pod">${under}</small>`}`, 'imie');
const both = (e) => e.jumps.map((j) => `<span>${j.void ? VOID[j.void] : `${num(j.distance)} m`}</span>`).join('');
/** Ile do pierwszego. Kto nie skakal w drugiej serii, tego nie ma z czym porownac. */
const behind = (e, first) => (e.jumps.length === first.jumps.length && e.total < first.total ? num(e.total - first.total) : '');
const total = (e, first) => cell(`${num(e.total)}${behind(e, first) && `<small class="pod">${behind(e, first)}</small>`}`, 'r suma') + cell(behind(e, first), 'r strata');
const moved = (by) => cell(by ? `<svg viewBox="0 0 10 10" role="img" aria-label="${by > 0 ? 'w górę' : 'w dół'} o ${Math.abs(by)}"><path d="${by > 0 ? 'M5 1.5L9.4 8.5H.6Z' : 'M5 8.5L9.4 1.5H.6Z'}"/></svg><small>${Math.abs(by)}</small>` : '', `ruch ${by > 0 ? 'wyzej' : by < 0 ? 'nizej' : ''}`);
const row = (e, cells, type = '') => `<tr class="${e.player ? 'me' : ''} ${type}">${cells}</tr>`;
/** heads: napisy nad kolumnami [napis, na ile kolumn, klasa]. */
const head = (heads) => `<thead><tr>${heads.map(([t, span = 1, right]) => `<th colspan="${span}"${right ? ` class="${right === 1 ? 'r' : right}"` : ''}>${t}</th>`).join('')}</tr></thead>`;
const table = (rows, line, heads, type = '') => `<table class="${type}">${head(heads)}<tbody>${rows.map(line).join('')}</tbody></table>`;
const halves = (rows, line, heads, at = Math.ceil(rows.length / 2)) => table(rows.slice(0, at), line, heads) + table(rows.slice(at), line, heads);
const PAGE = 10; // zawodnikow na jednej stronie, tyle co w transmisji
/** Lista po dziesieciu, jak w transmisji: na szerokim ekranie widac jedna strone, a gdy gracza na niej nie ma, jego wiersz stoi pod spodem. Na telefonie z tego samego robi sie jedna dluga lista. */
const pages = (rows, line, heads, type = '') => { const parts = []; for (let i = 0; i < rows.length; i += PAGE) parts.push(rows.slice(i, i + PAGE)); const me = rows.find((e) => e.player); return `<table class="lista ${type}">${head(heads)}${parts.map((part) => `<tbody class="kartka" data-od="${part[0].place}" data-do-miejsca="${part.at(-1).place}">${part.map(line).join('')}</tbody>`).join('')}${me ? `<tfoot>${line(me)}</tfoot>` : ''}</table>`; };
const PHONE = '(max-width:620px) and (orientation:portrait)';

/** Wspolna rama na srodku ekranu. info: { hill, state, title, sub }, buttons: [[akcja, napis]]; pierwszy jest pod Enterem. first: od ktorej strony zaczac, 'me' to strona gracza. */
function board(screen, kind, { hill, state, title, sub }, body, buttons, on, first = 0) {
  screen.show(`<div class="scena"><section class="tabela zegar ${kind}"><div class="naglowek"><header class="gora"><span class="nazwisko">${esc(hill)}</span><span class="stan">${esc(state)}</span></header><nav class="karty" aria-label="Strony listy"></nav></div><div class="wiersze">${body}</div>
    <footer class="sheet"><h2>${esc(title)}</h2><p class="dim">${esc(sub)}</p></footer>${choices(buttons, body.split('class="kartka').length > 2)}</section></div>`, { ...on, karta: (n) => turn(+n) }, on.menu, null, { ArrowUp: () => step(-1), ArrowDown: () => step(1), PageUp: () => step(-1), PageDown: () => step(1) });
  const list = $('.wiersze', screen.root), sheets = [...list.querySelectorAll('.kartka')], tabs = $('.karty', screen.root), me = $('.kartka tr.me', list), phone = matchMedia(PHONE); let now = 0;
  function turn(n) {
    now = Math.max(0, Math.min(sheets.length - 1, n)); sheets.forEach((k, i) => k.classList.toggle('teraz', i === now)); $('.lista', list).classList.toggle('bezemnie', !sheets[now].contains(me));
    [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', i === now));
  }
  const step = (by) => (phone.matches ? (list.scrollHeight > list.clientHeight + 2 ? list.scrollBy({ top: by * list.clientHeight * 0.7 }) : false) : sheets.length > 1 ? turn(now + by) : false);
  if (!sheets.length) return;
  if (sheets.length > 1) { tabs.innerHTML = sheets.map((k, i) => `<button data-quiet tabindex="-1" data-do="karta" data-v="${i}">${k.dataset.od}-${k.dataset.doMiejsca}</button>`).join(''); let last = 0; list.addEventListener('wheel', (e) => { if (phone.matches || performance.now() - last < 160 || Math.abs(e.deltaY) < 4) return; last = performance.now(); turn(now + Math.sign(e.deltaY)); }, { passive: true }); }
  turn(first === 'me' && me ? sheets.indexOf(me.parentElement) : first);
  if (me && phone.matches) list.scrollTop += me.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientHeight / 2;
}
const choices = (buttons, long = false) => `<div class="dalsze gra">${buttons.map(([act, name, quiet], i) => `<button data-do="${act}" ${quiet ? 'data-quiet' : i ? '' : 'class="primary" autofocus'}>${name}</button>`).join('')}<p class="keys">${buttons[0][2] ? '' : `${key('Enter')} dalej`}${long ? ` <span class="para">${key('↑')}${key('↓')}</span> strony` : ''}</p></div>`;

const LONG = 7; // od tylu konkursow kalendarz idzie w dwoch kolumnach, bo inaczej wchodzi pod pas z nazwa skoczni
/** Konkursy pucharu: kto wygral, ktory byl gracz i co jeszcze zostalo. days: [{ name, size, now, first, mine }] */
const calendar = (days, long = days.length >= LONG) => { return `<div class="kalendarz ${long ? 'dlugi' : ''}"><h3>Kalendarz pucharu</h3><div class="konkursy">${(long ? halves : table)(days.map((d, i) => ({ ...d, i })), (d) => `<tr class="${d.now ? 'teraz' : ''} ${d.first || d.now ? '' : 'potem'}">${cell(d.i + 1, 'r')}${cell(`${esc(d.name)}<small>${d.size}</small>`, 'imie')}${d.first ? cell(esc(d.first.name), 'kto1') + cell(nation(d.first.country), 'kto') : cell(d.now ? 'teraz' : '', 'kto1') + cell('')}${cell(d.mine ? `${d.mine}.` : '', 'r')}</tr>`, [[''], ['Skocznia'], ['Zwycięzca', 2], ['Ty', 1, 1]])}</div></div>`; };
const podium = (rows, rest) => `<table class="podium"><tbody>${rows.map((e, i) => row(e, `${cell(e.place, 'stopien')}${cell(nation(e.country), 'kto')}${cell(person(e.name), 'imie')}${cell(e.detail, 'skoki')}${cell(e.score, 'suma')}`, `m${i + 1}`)).join('')}</tbody></table>${rest ? `<table class="dalszy"><tbody>${row(rest, place(rest) + who(rest) + cell(rest.detail, 'r skoki') + cell(rest.score, 'r suma'))}</tbody></table>` : ''}`;

export const boards = {
  /** Czolowka: skocznia z daleka, pas z nazwa i pogoda, a w pucharze kalendarz (days). */
  opening(screen, { label, hill, facts, weather, days }, on) {
    screen.show(`<section class="czolo zegar">${days ? calendar(days) : ''}<div class="pasek"><span class="spon">${esc(label)}</span><div class="gora"><h2>${esc(hill.name)}</h2><p>${esc(hill.place)}</p></div><div class="dol">${facts.map((f) => `<span>${f}</span>`).join('')}<em>${weather.map((f) => `<span>${f}</span>`).join('')}</em></div></div>
      ${choices([['next', 'Lista startowa'], ['jumps', 'Od razu skoki'], ['menu', 'Menu']])}</section>`, on, on.menu);
  },
  /** rows: { place: numer, name, country, yellow, player, standing?: miejsce w pucharze, points? } */
  start(screen, info, rows, on) {
    const cup = rows.some((e) => e.points !== undefined);
    board(screen, 'startowa', info, pages(rows, (e) => row(e, place(e) + who(e) + (cup ? cell(e.standing ? `${e.standing}.` : '', 'r cichy') + cell(e.points, 'r suma') : '')), [['Nr', 1, 1], ['Zawodnik', 2], ...(cup ? [['Puchar', 2, 1]] : [])]), info.buttons ?? [['next', 'Zaczynamy'], ['menu', 'Menu']], on, 'me');
  },
  /** Przerwa: cala lista po 1. serii, a kto nie wchodzi do drugiej, jest przygaszony. through: ilu przechodzi. */
  half(screen, info, rows, through, buttons, on) {
    board(screen, 'przerwa', info, pages(rows.map((e, i) => ({ ...e, out: i >= through })), (e) => row(e, place(e) + who(e, both(e)) + leap(e.jumps[0]) + total(e, rows[0]), e.out ? 'odpada' : ''), [['', 1], ['Zawodnik', 2], ['1. skok', 1, 'r odl'], ['Nota', 1, 1], ['Strata', 1, 'r strata']]), buttons, on);
  },
  results(screen, info, rows, buttons, on) {
    board(screen, 'wyniki', info, pages(rows, (e) => row(e, place(e) + who(e, both(e)) + leap(e.jumps[0]) + leap(e.jumps[1]) + total(e, rows[0])), [['', 1], ['Zawodnik', 2], ['1. skok', 1, 'r odl'], ['2. skok', 1, 'r odl'], ['Nota', 1, 1], ['Strata', 1, 'r strata']]), buttons, on);
  },
  /** Podium: trzy stopnie z flaga nad nazwiskiem. rest: wiersz gracza, gdy stoi nizej, days: na koniec pucharu zwyciezcy wszystkich konkursow. */
  podium(screen, info, rows, rest, buttons, on, days) { board(screen, `dekoracja ${days ? 'sezon' : ''}`, info, podium(rows, rest) + (days ? calendar(days, false) : ''), buttons, on); },
  /** Klasyfikacja: strzalka mowi, o ile miejsc zawodnik sie przesunal, plus to punkty z tego konkursu. */
  standings(screen, info, rows, buttons, on) {
    const lost = (e) => (e.points < rows[0].points ? num(e.points - rows[0].points, 0) : '');
    board(screen, 'klasyfikacja', info, pages(rows, (e) => row(e, place(e) + moved(e.moved) + who(e) + cell(e.won ? `+${e.won}` : '', 'r plus') + cell(e.points, 'r suma') + cell(lost(e), 'r strata')), [['', 2], ['Zawodnik', 2], ['Dziś', 1, 1], ['Punkty', 1, 1], ['Strata', 1, 'r strata']]), buttons, on);
  },
};
