// Menu glowne i pauza. Skocznia stoi na calym ekranie: strzalki w bok zmieniaja ja, w gore i w dol wybieraja tryb.
import { HILLS } from '../../core/hills.js';
import { $, key, num } from './dom.js';
import { hillProfile } from './tv.js';

let last = 'train'; // co bylo zaznaczone, gdy gracz wyszedl z menu
const SETTLE = 260; // ms bez kolejnej strzalki, zanim zbudujemy nowa skocznie

/** Sciaga klawiszy: w ustawieniach i w pauzie. */
export const CONTROLS = `<dl class="sciaga"><dt>${key('Spacja')}</dt><dd>start, wybicie, telemark</dd><dt>${key('X')}</dt><dd>lądowanie na dwie nogi</dd><dt><span class="para">${key('↑')}${key('↓')}</span></dt><dd>balans w locie i na odjeździe</dd><dt><span class="para">${key('←')}${key('→')}</span></dt><dd>belka przed startem</dd><dt>${key('C')}</dt><dd>kamera, także ${key('1')}-${key('6')}</dd><dt><span class="para">${key('+')}${key('−')}</span></dt><dd>zoom, ${key('0')} zwykły kadr</dd><dt>${key('R')}</dt><dd>od nowa</dd><dt>${key('M')}</dt><dd>dźwięk</dd></dl><p class="dim">Mysz: klik to start, wybicie i telemark, ruch góra i dół to balans, prawy klik to dwie nogi, kółko to zoom.</p>`;

export const showMenu = (screen, save, hill, on) => {
  let at = HILLS.indexOf(hill), timer = 0;
  const flush = () => { clearTimeout(timer); timer = 0; if (HILLS[at] !== hill) { hill = HILLS[at]; on.hill(hill.id); } };
  const go = (what) => () => { last = what; flush(); on[what](); };
  function name() {
    const h = HILLS[at], best = save.best[h.id];
    $('#m-hill').innerHTML = `<p class="gdzie">${h.place}${h.giant ? ', gigant' : ''}</p><h2>${h.name}</h2><p class="dane num"><b>K ${h.K}</b><b>HS ${h.HS}</b><span>${best ? `Twój rekord ${num(best)} m` : 'Jeszcze bez rekordu'}</span></p>`;
    $('#m-which').textContent = `${at + 1} / ${HILLS.length}`;
    $('#m-line').setAttribute('d', hillProfile(h).line);
  }
  const turn = (by) => { at = (at + +by + HILLS.length) % HILLS.length; name(); clearTimeout(timer); timer = setTimeout(flush, SETTLE); };
  const mode = (what, label, more = '') => `<button data-do="${what}" ${what === last ? 'autofocus' : ''}><span>${label}</span>${more ? `<small>${more}</small>` : ''}</button>`;
  screen.show(`<nav class="menu gra"><h1>Halny</h1><section class="skocznia"><div id="m-hill"></div><div class="wybor"><button data-quiet tabindex="-1" data-do="turn" data-v="-1" aria-label="Poprzednia skocznia">${key('←')}</button><svg viewBox="-3 -3 106 68" aria-hidden="true"><path id="m-line"/></svg><button data-quiet tabindex="-1" data-do="turn" data-v="1" aria-label="Następna skocznia">${key('→')}</button><span id="m-which" class="num"></span></div></section>
    <div class="tryby">${mode('train', 'Trening')}${mode('comp', 'Konkurs', '24 zawodników')}${mode('cup', 'Puchar', save.cup ? `konkurs ${save.cup.round + 1} z 5` : '5 skoczni')}${mode('wind', 'Edytor wiatru', save.wind.on ? 'włączony' : '')}${mode('settings', 'Ustawienia')}</div></nav>`,
  { train: go('train'), comp: go('comp'), cup: go('cup'), wind: go('wind'), settings: go('settings'), turn }, null, () => clearTimeout(timer),
  { ArrowLeft: () => turn(-1), ArrowRight: () => turn(1) });
  name();
};

/** costs: skok w pucharze trwa, wiec wyjscie zapisze za niego 0 punktow */
export const showPause = (screen, on, canRestart, costs = false) => {
  screen.show(`<section class="sheet gra pauza"><h2>Pauza</h2><div class="stos"><button class="primary" data-do="resume" autofocus>Wróć do skoku</button>${canRestart ? '<button data-do="restart">Skacz od nowa</button><button data-do="wind">Edytor wiatru</button>' : ''}<button data-do="menu">${costs ? 'Oddaj skok i wróć do menu' : 'Zakończ i wróć do menu'}</button></div>${costs ? '<p class="dim">Skok już trwa. Jeśli wyjdziesz, dostaniesz za niego 0 punktów.</p>' : ''}<details><summary>Sterowanie</summary>${CONTROLS}</details></section>`, on, on.resume);
};
