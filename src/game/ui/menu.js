// Menu glowne i pauza. Skocznia stoi na calym ekranie: strzalki w bok zmieniaja ja, w gore i w dol wybieraja tryb.
import { HILLS } from '../../core/hills.js';
import { $, key, num } from './dom.js';
import { header, liveHeader, mosaic, PAGES } from './telegazeta.js';
import { modeOf, recordKey } from '../store.js';

let last = 'train'; // co bylo zaznaczone, gdy gracz wyszedl z menu
const SETTLE = 260; // ms bez kolejnej strzalki, zanim zbudujemy nowa skocznie

const row = (keys, what) => `<dt>${keys}</dt><dd>${what}</dd>`, pair = (a, b) => `<span class="para">${key(a)}${key(b)}</span>`;
/** Sciaga klawiszy w ustawieniach i w pauzie, zawsze dla wybranego sterowania i fizyki. */
export const controls = ({ pro, arcade }) => `<dl class="sciaga">${[
  row(key('Spacja'), 'trzymaj od belki, puść na progu: wybicie. Możesz też stuknąć, a na progu wcisnąć'), row(key('↑'), 'w locie: na narty, dalej'), row(key('↓'), 'w locie: do pionu, ratuje przed przewrotką'), row('Bez steru', 'skoczek traci równowagę i spada'), pro ? row(pair('←', '→'), 'w locie i na odjeździe: boki') : '',
  row(key('Spacja'), 'przed ziemią: telemark'), row(key('X'), 'przed ziemią: dwie nogi'), row(pair('↑', '↓'), 'po lądowaniu: równowaga'),
  arcade ? row(key('↓'), 'do oporu w locie: salto w tył') : '', arcade ? row(pair('↑', '↑'), 'szybko dwa razy: salto w przód') : '', arcade ? row(pair('←', '→'), pro ? 'do oporu w locie: beczka' : 'w locie: beczka') : '', arcade ? row(key('Spacja'), 'w locie: podmuch pod narty') : '',
  row(key('←'), 'belka w górę, więcej prędkości'), row(key('→'), 'belka w dół'), row(key('C'), `kamera, także ${key('1')}-${key('6')}`), row(pair('+', '−'), `zoom, ${key('0')} zwykły kadr`), row(key('R'), 'od nowa'), row(key('M'), 'dźwięk')].join('')}</dl>
  <p class="dim">Mysz: trzymaj przycisk od belki i puść na progu, ruch ${pro ? 'w każdą stronę' : 'góra i dół'} to pochylenie, klik to telemark, prawy klik to dwie nogi, kółko to zoom.</p>`;

export const showMenu = (screen, save, hill, on) => {
  let at = HILLS.indexOf(hill), timer = 0, top = null, page = PAGES.menu;
  const flush = () => { clearTimeout(timer); timer = 0; if (HILLS[at] !== hill) { hill = HILLS[at]; on.hill(hill.id); } };
  const go = (what) => () => { last = what; flush(); on[what](); };
  function name() {
    const h = HILLS[at], best = save.best[recordKey(h.id, save.wind.on, modeOf(save))];
    const pic = mosaic(h);
    $('#m-hill').innerHTML = `<p class="n">${h.place}${h.giant ? ', gigant' : ''}</p><h2>${h.name}</h2><p>K ${h.K}  HS ${h.HS}</p><p>${save.wind.on ? 'Własny wiatr: ' : ''}${best ? `${save.wind.on ? 'rekord' : 'Twój rekord'} ${num(best)} m` : `${save.wind.on ? 'jeszcze' : 'Jeszcze'} bez rekordu`}</p>`;
    $('#m-which').textContent = PAGES.sub(at);
    $('#m-mass').setAttribute('d', pic.mass); $('#m-edge').setAttribute('d', pic.edge);
  }
  const turn = (by) => { at = (at + +by + HILLS.length) % HILLS.length; name(); top?.seek(); clearTimeout(timer); timer = setTimeout(flush, SETTLE); };
  /** Dwa przelaczniki na miejscu: jak steruje i w ktorym trybie skacze. Rekord obok zmienia sie razem z nimi. */
  const SWITCH = { control: { simple: 'proste', hard: 'trudne' }, physics: { normal: 'Symulacja', arcade: 'Arcade' } };
  const flip = (what) => () => { const names = Object.keys(SWITCH[what]); on.set(what, save[what] = names[save[what] === names[0] ? 1 : 0]); $(`[data-do=${what}] small`).textContent = SWITCH[what][save[what]]; name(); };
  const mode = (what, label, more = '') => `<button data-do="${what}" ${what === last ? 'autofocus' : ''}><i>${++page}</i><span>${label}</span><u></u>${more ? `<small>${more}</small>` : ''}</button>`;
  screen.show(`<nav class="tele gra menu">${header(PAGES.menu, '<h1>HALNY</h1>')}
    <section class="skocznia"><div id="m-hill"></div><span id="m-which"></span><svg viewBox="0 0 ${mosaic(hill).size.join(' ')}" preserveAspectRatio="none" aria-hidden="true"><path id="m-mass"/><path id="m-edge"/></svg></section>
    <div class="tryby">${mode('train', 'Trening')}${mode('comp', 'Konkurs', '24 zawodników')}${mode('cup', 'Puchar', save.cup ? `konkurs ${save.cup.round + 1} z 5` : '5 skoczni')}${mode('wind', 'Własny wiatr', save.wind.on ? 'włączony' : 'wyłączony')}${mode('control', 'Sterowanie', SWITCH.control[save.control])}${mode('physics', 'Tryb', SWITCH.physics[save.physics])}${mode('settings', 'Ustawienia')}</div>
    <div class="kolory"><button data-quiet tabindex="-1" data-do="train">Skocz</button><button data-quiet tabindex="-1" data-do="turn" data-v="-1" aria-label="Poprzednia skocznia">Skocznia ${key('←')}</button><button data-quiet tabindex="-1" data-do="turn" data-v="1" aria-label="Następna skocznia">Skocznia ${key('→')}</button><button data-quiet tabindex="-1" data-do="mute">Dźwięk</button></div></nav>`,
  { train: go('train'), comp: go('comp'), cup: go('cup'), wind: go('wind'), settings: go('settings'), control: flip('control'), physics: flip('physics'), turn, mute: () => on.mute() }, null, () => { clearTimeout(timer); top.stop(); },
  { ArrowLeft: () => turn(-1), ArrowRight: () => turn(1) });
  name(); top = liveHeader(screen.root);
};

/** costs: skok w pucharze trwa, wiec wyjscie zapisze za niego 0 punktow */
export const showPause = (screen, save, on, canRestart, costs = false) => {
  let top = null;
  screen.show(`<section class="tele gra pauza">${header(PAGES.pause)}<div class="tytul"><h2>Pauza</h2></div><div class="tryby"><button class="primary" data-do="resume" autofocus>Wróć do skoku</button>${canRestart ? '<button data-do="restart">Skacz od nowa</button><button data-do="wind">Własny wiatr</button>' : ''}<button data-do="menu">${costs ? 'Oddaj skok i wróć do menu' : 'Zakończ i wróć do menu'}</button></div>${costs ? '<p class="uwaga">Skok już trwa. Jeśli wyjdziesz, dostaniesz za niego 0 punktów.</p>' : ''}<details><summary>Sterowanie</summary>${controls(modeOf(save))}</details></section>`, on, on.resume, () => top.stop());
  top = liveHeader(screen.root);
};
