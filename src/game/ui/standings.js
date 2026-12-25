// Tabela wynikow konkursu i pucharu: sama tabela to zegary, podsumowanie i przyciski to interfejs gry.
import { $, esc, key } from './dom.js';
import { nation } from './tv.js';

/** info: { hill, state (naglowek tabeli), title, sub, facts?: [[co, ile]] }; labels: { next, watch? } napisy przyciskow; cut: ilu pierwszych przechodzi dalej */
export const showStandings = (screen, info, rows, labels, on, cut) => {
  screen.show(`<section class="tabela zegar"><div class="gora"><span class="nazwisko">${esc(info.hill)}</span><span class="stan">${esc(info.state)}</span></div><div class="wiersze"><table><tbody>${rows.map((e, i) => `<tr class="${e.player ? 'me' : ''} ${cut === i + 1 ? 'cut' : ''}"><td class="r"><span class="${e.yellow ? 'lider' : ''}">${e.place}</span></td><td class="imie">${esc(e.name)}</td><td>${nation(e.country)}</td>${e.detail ? `<td class="r">${e.detail}</td>` : ''}<td class="r"><b>${e.points}</b></td></tr>`).join('')}</tbody></table></div></section>
    <section class="sheet gra bok"><h2>${esc(info.title)}</h2><div class="dim">${info.facts ? `<dl>${info.facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}${esc(info.sub)}</div><div class="stos"><button class="primary" data-do="next" autofocus>${labels.next}</button>${labels.watch ? `<button data-do="watch">${labels.watch}</button>` : ''}<button data-do="menu">Menu</button></div><p class="keys"><span class="para">${key('↑')}${key('↓')}</span> przyciski <span class="para">${key('←')}${key('→')}</span> tabela</p></section>`,
  on, on.menu, null, { ArrowLeft: () => scroll(-1), ArrowRight: () => scroll(1) });
  const list = $('.wiersze', screen.root), scroll = (by) => list.scrollBy({ top: by * list.clientHeight / 2 });
  // cale wiersze: nic nie jest uciete w polowie, a gracz stoi na srodku
  const me = $('tr.me', list), row = me.getBoundingClientRect().height, fits = Math.floor(list.clientHeight / row);
  list.style.maxHeight = `${fits * row}px`; list.scrollTop = Math.round(me.offsetTop / row - fits / 2) * row; // polowki pikseli zostaja, inaczej na dole wystawal pasek nastepnego wiersza
};
