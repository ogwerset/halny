// Tabela wynikow konkursu i pucharu.
import { $, esc } from './dom.js';

/** labels: { next, watch? } napisy przyciskow; cut: ilu pierwszych przechodzi dalej */
export const showStandings = (screen, title, sub, rows, labels, on, cut) => {
  screen.show(`<section class="sheet"><div><h2>${esc(title)}</h2><p class="dim">${sub}</p></div><div class="scroll"><table><thead><tr><th class="r">#</th><th>Zawodnik</th><th>Klub</th><th class="r">Skoki</th><th class="r">Punkty</th></tr></thead><tbody>${rows.map((e, i) => `<tr class="${e.player ? 'me' : ''} ${cut === i + 1 ? 'cut' : ''}"><td class="r">${e.place}</td><td>${esc(e.name)}</td><td>${e.club}</td><td class="r">${e.detail}</td><td class="r"><b>${e.points}</b></td></tr>`).join('')}</tbody></table></div>
    <div class="row"><button class="primary" data-do="next" autofocus>${labels.next}</button>${labels.watch ? `<button data-do="watch">${labels.watch}</button>` : ''}<button data-do="menu">Menu</button></div></section>`, on, on.menu);
  $('tr.me', screen.root)?.scrollIntoView({ block: 'center' });
};
