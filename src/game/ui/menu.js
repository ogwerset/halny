// Menu jednego gracza: skocznia na calym ekranie i dwa wybory, co (zakladki) i gdzie (pasek zdjec). Jeden zielony przycisk rusza, a Enter robi to samo co on.
import { BY_SIZE as HILLS, CUP_CLASSIC } from '../../core/hills.js';
import { FIELD } from '../../core/competition.js';
import { strengthOf, windName } from '../../core/wind.js';
import { modeOf, recordKey } from '../store.js';
import { T } from '../../online/teksty.js';
import { $, digits, goButton, key, num, smak, sure, windClass } from './dom.js';
import { styleTag } from './opcje.js';
import { SETS, board, enough, howMany, moved, running, setOf } from './puchar.js';
import { createPreview } from './podglad.js';
import { NAPIS } from './znak.js';

const TABS = [['train', 'Trening', 'Skacz', 'Sam na skoczni, ile chcesz'], ['comp', 'Konkurs', 'Zacznij konkurs', `${FIELD} zawodników, 2 serie`], ['cup', 'Puchar', 'Zacznij puchar', 'Od 2 do 16 konkursów']];
export const ICON = { jumps: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4.5h14v11H3zM8.4 7.4v5.2l4.4-2.6z"/></svg>', wind: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 7h9.5a2.6 2.6 0 1 0-2.4-3.6M2 11h13.6a2.4 2.4 0 1 1-2.2 3.4M2 15h6.4"/></svg>', settings: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5.5h8M15 5.5h2M3 14.5h2M9 14.5h8"/><circle cx="13" cy="5.5" r="2"/><circle cx="7" cy="14.5" r="2"/></svg>' };
const TAB = '.zakladki [aria-pressed=true]'; // wybrana zakladka
const SETTLE = 120; // ms bez kolejnej strzalki, zanim zaczniemy budowac nowa skocznie. Powstaje w tle, wiec wystarczy odsiac przytrzymana strzalke
const photo = (id) => new URL(`./skocznie/${id}.jpg`, import.meta.url).href; // robi je tools/miniatury.mjs

/** Nazwa wiatru: gotowy zestaw albo sila, na etykiecie w barwie sily. */
export const windTag = ({ wind }) => (wind.on ? `<span class="${windClass(strengthOf(wind))}">${windName(wind)}</span>` : 'pogoda skoczni');
let tab = 'train', last = 'go'; // zakladka i miejsce, na ktorych gracz skonczyl
let preview = null, arrived = null; // preview: zdjecie wybranej skoczni, zanim stanie prawdziwa; arrived: otwarte menu slucha, ktora skocznia stoi juz na ekranie
/** Scena skoczni jest gotowa i widac ja w tle menu. */
export const hillShown = (hill) => arrived?.(hill);
export const menuCovers = () => !!preview?.covers;

/** on: { hill(id), train(), comp(), cup(fresh), wind(), settings(), change(), back() }. cup: fresh to nowy puchar, inaczej wraca do trwajacego. */
export const showMenu = (screen, save, hill, on) => {
  let at = HILLS.indexOf(hill), timer = 0, stage = hill, fresh = false, held = null, shown = ''; // held: skocznia zlapana w pucharze, shown: co stoi na dolnym pasku; stage: skocznia, ktora naprawde stoi w tle; fresh: puchar trwa, ale gracz uklada nowy
  const el = (s) => $(s, screen.root), all = (s) => screen.root.querySelectorAll(s);
  const goes = () => tab === 'cup' && !!save.cup && !fresh, picks = () => tab === 'cup' && !goes(); // puchar trwa albo wybiera sie jego skocznie
  const flush = () => { clearTimeout(timer); timer = 0; if (HILLS[at] !== hill) { hill = HILLS[at]; on.hill(hill.id); } };
  /** Zostawiamy za soba puchar, ktory da sie zaczac. */
  const tidy = () => { if (!enough(save.cupHills)) { save.cupHills = [...CUP_CLASSIC]; on.change(); } };
  const leave = (what, spot = 'go') => (...a) => { last = spot; flush(); tidy(); on[what](...a); };

  function draw() {
    const h = HILLS[at], [, , start, about] = TABS.find(([id]) => id === tab), best = save.best[recordKey(h.id, save.wind.on, modeOf(save))], cup = goes() ? running(save.cup) : null, list = cup ? cup.hills.map((x) => x.id) : picks() ? save.cupHills : null;
    const size = (x) => `<b>K ${x.K}</b><b>HS ${x.HS}</b>`; smak(tab === 'train', h);
    all('[data-do=tryb]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === tab)); el('main').classList.toggle('puchar', tab === 'cup');
    el('#m-hill').textContent = cup ? (cup.next ? `Konkurs ${cup.round + 1} z ${cup.hills.length}` : 'Podium') : list ? howMany(list) : h.name; el('#m-hill').classList.toggle('dluga', el('#m-hill').textContent.length > 14); // na waskim telefonie dluga nazwa jest mniejsza, zeby sie zmiescila
    el('#m-size').innerHTML = cup ? (cup.next ? `<span>${cup.next.name}</span>${size(cup.next)}` : '<span>Wszystkie konkursy za Tobą</span>') : `${size(h)}<span class="gdzie">${h.place}</span><span>${best ? `${save.wind.on ? 'Rekord z własnym wiatrem' : 'Twój rekord'} <b>${num(best)} m</b>` : 'Jeszcze bez rekordu'}</span>`;
    el('.zestawy').hidden = !picks(); el('.dane').hidden = picks(); el('[data-do=records]').hidden = !!cup; all('[data-do=zestaw]').forEach((b) => b.setAttribute('aria-pressed', setOf(save.cupHills) === b.dataset.v));
    const go = el('[data-do=go]'), ready = !picks() || enough(save.cupHills); el('[data-do=nowy]').hidden = !goes();
    $('span', go).textContent = !ready ? 'Wybierz co najmniej 2' : cup ? (cup.next ? 'Wróć do pucharu' : 'Zobacz podium') : start; go.setAttribute('aria-disabled', !ready); delete go.dataset.pewny;
    el('#m-co').textContent = cup ? (cup.next ? 'Punkty z poprzednich konkursów czekają' : '') : picks() && save.cup ? 'Skasuje punkty z trwającego pucharu' : about;
    row(list, cup);
    if (!list) all('.sk').forEach((b) => { const on = b.dataset.v === h.id; b.setAttribute('aria-pressed', on); b.ariaBusy = on && h !== stage; });
    preview?.set(!list && h !== stage ? h.id : null);
    all('.zestawy button').forEach((b) => { b.dataset.dol = '.skocznie .sk'; });
    go.dataset.gora = goes() ? '[data-do=nowy]' : TAB; go.dataset.dol = list ? '.skocznie .sk' : '.sk[aria-pressed=true]';
  }
  /** Dolny pasek: siedemnascie zdjec do wyboru albo uklad pucharu. */
  function row(list, cup) {
    const nav = el('.skocznie'), was = document.activeElement?.closest?.('.skocznie') ? document.activeElement.dataset : null, back = was && { act: was.do, v: was.v }, slid = [...nav.querySelectorAll('.rzad')].map((x) => x.scrollLeft);
    const next = list ? board({ list, held, cup, photo, touch }) : HILLS.map((h) => `<button class="sk" data-do="sk" data-v="${h.id}" data-gora="[data-do=go]" aria-label="${h.name}, K ${h.K}"><span class="zdjecie" style="background-image:url(${photo(h.id)})"></span><i>K ${h.K}</i></button>`).join('');
    if (next === shown) return; shown = next; nav.innerHTML = next; nav.classList.toggle('uklad', !!list); nav.querySelectorAll('.rzad').forEach((x, i) => { x.scrollLeft = slid[i] ?? 0; });
    if (back) screen.pick(el(`.skocznie [data-do=${back.act}]:not(:disabled)${back.v ? `[data-v="${back.v}"]` : ''}`) ?? el('.skocznie [aria-pressed=true]') ?? el('.skocznie .sk'));
  }
  const put = (list) => { save.cupHills = list; on.change(); draw(); };
  /** Zlapana skocznia idzie o jedno miejsce, a zaznaczenie idzie za nia. */
  function carry(way) { const from = save.cupHills.indexOf(held), to = from + way; if (from < 0 || to < 0 || to >= save.cupHills.length) return; put(moved(save.cupHills, held, to)); el('.trasa [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  /** Zdjeta z pucharu: zaznaczenie zostaje na nastepnej, zeby dalo sie zdjac kilka z rzedu. */
  function off(id) { const i = save.cupHills.indexOf(id), here = document.activeElement?.closest('.trasa'); held = null; put(save.cupHills.filter((x) => x !== id)); if (here) screen.pick(all('.trasa .sk')[Math.min(i, save.cupHills.length - 1)] ?? el('.dodaj .sk')); }
  function add(id) { const i = [...all('.dodaj .sk')].findIndex((b) => b.dataset.v === id); held = null; put([...save.cupHills, id]); const left = all('.dodaj .sk'); screen.pick(left[Math.min(i, left.length - 1)] ?? el('[data-do=go]')); all('.trasa .kon')[save.cupHills.length - 1]?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  /** Mysz przeciaga skocznie w trasie: sasiednie rozsuwaja sie od razu. Palec przewija rzad, wiec ma przyciski. */
  function drag(e) {
    const card = e.target.closest('.trasa .sk[data-do=kon]'); if (!card || e.pointerType !== 'mouse' || e.button || e.target.closest('.zdejmij')) return;
    const id = card.dataset.v, x0 = e.clientX; let going = false;
    const move = (ev) => {
      if (!going && Math.abs(ev.clientX - x0) < 8) return; if (!going) { going = true; held = id; document.body.classList.add('jedzie'); draw(); }
      const spots = [...all('.trasa .kon')].map((k) => { const b = k.getBoundingClientRect(); return b.left + b.width / 2; }), near = spots.reduce((best, x, i) => (Math.abs(x - ev.clientX) < Math.abs(spots[best] - ev.clientX) ? i : best), 0);
      if (near !== save.cupHills.indexOf(id)) put(moved(save.cupHills, id, near));
    };
    const end = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); document.body.classList.remove('jedzie'); if (going) { held = null; dropped = performance.now(); draw(); } };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  let dropped = 0; // puszczenie przeciaganej skoczni to nie klikniecie
  const center = (smooth = true) => { const b = tab !== 'cup' && el('.sk[aria-pressed=true]'), row = el('.skocznie'); if (b) row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'instant' }); };
  function show(i) { at = (i + HILLS.length) % HILLS.length; draw(); center(); clearTimeout(timer); timer = setTimeout(flush, SETTLE); }
  function open(id) { tab = id; fresh = false; held = null; tidy(); draw(); center(); }
  const start = (v, b) => {
    if (tab !== 'cup') return leave(tab)(); if (goes()) return leave('cup')(false); if (!enough(save.cupHills)) return;
    if (save.cup) sure(() => leave('cup')(true))(v, b); else leave('cup')(true);
  };
  const side = (way) => (b) => {
    if (b?.closest('.szczyt')) return false;
    if (b?.closest('.zakladki')) { open(TABS[(TABS.findIndex(([id]) => id === tab) + way + TABS.length) % TABS.length][0]); screen.pick(el(TAB)); return; }
    if (held && b?.matches('.trasa .sk')) return carry(way);
    if (tab === 'cup') return way < 0 && picks() && b?.matches('.skacz') ? screen.pick(el('.zestawy [aria-pressed=true]') ?? el('.zestawy button')) : false;
    show((b?.matches('.sk') ? HILLS.findIndex((h) => h.id === b.dataset.v) : at) + way); if (b?.matches('.sk')) screen.pick(el('.sk[aria-pressed=true]'));
  };
  /** Enter na tym, co juz wybrane, rusza tak samo jak zielony przycisk. */
  const enter = (b) => (b?.matches('.zakladki [aria-pressed=true]') || (tab !== 'cup' && b?.matches('.sk[aria-pressed=true]')) ? start('', el('[data-do=go]')) : false);

  const strike = (b) => (b?.matches('.trasa .sk') && picks() ? off(b.dataset.v) : false), touch = matchMedia('(pointer: coarse)').matches;

  const focus = (what) => (what === last ? 'autofocus' : ''), style = styleTag(save);
  screen.show(`<main class="plakat menu gra"><div class="podglad"></div>
    <header class="szczyt"><h1 class="logo spon">${NAPIS}</h1><button class="cichy" data-do="back"><i>‹</i>Jeden gracz</button><button class="cichy rog" data-do="jumps" aria-label="Moje skoki" ${focus('jumps')}>${ICON.jumps}<span class="slowo">Moje skoki</span></button><button class="cichy" data-do="wind" aria-label="Wiatr" ${focus('wind')}>${ICON.wind}<span class="slowo">Wiatr:</span><span class="co">${windTag(save)}</span></button><button class="cichy" data-do="settings" aria-label="Ustawienia" ${focus('settings')}>${ICON.settings}<span class="slowo">Ustawienia${style && ':'}</span>${style && `<span class="co">${style}</span>`}</button></header>
    <section class="wybor"><nav class="zakladki" aria-label="Tryb">${TABS.map(([id, name], i) => `<button data-do="tryb" data-v="${id}" data-dol="[data-do=records],[data-do=go]">${key(i + 1)}${name}</button>`).join('')}</nav><h2 class="nazwa" id="m-hill"></h2><div class="dane"><span id="m-size"></span><button class="cichy tabele" data-do="records" ${focus('records')} data-gora="${TAB}" data-dol="[data-do=go]">${T.recordsOpen}<i>›</i></button></div><nav class="zestawy" aria-label="Gotowe zestawy">${SETS.map(([id, name]) => `<button data-do="zestaw" data-v="${id}">${name}</button>`).join('')}</nav></section>
    <section class="akcja"><p id="m-co"></p><button class="cichy" data-do="nowy" data-gora="${TAB}">Nowy puchar</button>${goButton('go', '', focus('go'))}</section>
    <nav class="skocznie" aria-label="Skocznie"></nav></main>`,
  {
    tryb: open, go: start, wind: leave('wind', 'wind'), settings: leave('settings', 'settings'), jumps: leave('jumps', 'jumps'), records: leave('records', 'records'), back: leave('back'),
    sk: (id) => show(HILLS.findIndex((h) => h.id === id)),
    kon: (id) => { if (performance.now() - dropped < 80) return; held = held === id ? null : id; draw(); }, dodaj: add, zdejmij: off, wczesniej: () => carry(-1), pozniej: () => carry(1),
    zestaw: (id) => { held = null; put([...SETS.find(([v]) => v === id)[2]]); },
    nowy: () => { fresh = true; draw(); screen.pick(el('[data-do=go]')); },
  }, leave('back'), () => { clearTimeout(timer); arrived = preview = null; }, { ArrowLeft: side(-1), ArrowRight: side(1), ...digits(TABS.map(([id]) => () => { open(id); screen.pick(el(TAB)); })), Enter: enter, NumpadEnter: enter, Delete: strike, Backspace: strike });
  el('.skocznie').addEventListener('pointerdown', drag);
  preview = createPreview(el('.podglad'), (id) => { const i = HILLS.findIndex((h) => h.id === id); return [1, -1].map((k) => HILLS[(i + k + HILLS.length) % HILLS.length].id); });
  arrived = (h) => { stage = h; draw(); }; draw(); center(false);
};
