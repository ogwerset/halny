// Puchar: powrot do trwajacego albo nowy, na ktorych skoczniach i w jakiej kolejnosci. Numer na bialej tabliczce to numer konkursu, wybrane pozniej ida na koniec.
import { BY_SIZE, CUP_CLASSIC, CUP_MIN, cupHills } from '../../core/hills.js';
import { $, option, redraw, strip, sure } from './dom.js';

const many = (n, few, lots) => `${n} ${n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? few : lots}`;
/** Skrot do pasa w menu. */
export const cupTag = ({ cup, cupHills: ids }) => { if (!cup) return many(ids.length, 'skocznie', 'skoczni'); const days = cupHills(cup).length; return cup.round < days ? `konkurs ${cup.round + 1} z ${days}` : 'podium'; };

const ids = (test) => BY_SIZE.filter(test).map((h) => h.id);
const SETS = [['klasyk', 'Klasyczny', CUP_CLASSIC], ['loty', 'Loty', ids((h) => h.K >= 180)], ['nowe', 'Bez klasycznych', ids((h) => !CUP_CLASSIC.includes(h.id))], ['wszystkie', 'Wszystkie', ids(() => true)]];
const OWN = ['wlasny', 'Własny'], setOf = (list) => SETS.find(([, , of]) => of.join() === list.join())?.[0] ?? OWN[0];

export const showCup = (screen, save, { change, start, resume, back }) => {
  const el = (id) => $(`[data-do="${id}"]`, screen.root), enough = () => save.cupHills.length >= CUP_MIN;
  const first = () => strip('start', !enough() ? 'Wybierz co najmniej dwie' : save.cup ? 'Zacznij nowy' : 'Zaczynaj', { value: enough() ? many(save.cupHills.length, 'konkursy', 'konkursów') : '', more: save.cup ? 'Kasuje punkty z trwającego pucharu' : '', attr: save.cup ? '' : 'autofocus' });
  const set = () => { const now = setOf(save.cupHills); return option('zestaw', 'Zestaw', [...SETS, ...(now === OWN[0] ? [OWN] : [])].map(([v, name]) => [v, name]), now); };
  const row = (h) => { const n = save.cupHills.indexOf(h.id); return strip(h.id, h.name, { value: `K ${h.K}</em><em class="ktory" aria-label="${n < 0 ? 'poza pucharem' : `${n + 1}. konkurs`}">${n < 0 ? '+' : n + 1}`, attr: `data-opt data-gra="${n >= 0}"` }); };
  function draw() { for (const h of BY_SIZE) { const b = el(h.id); redraw(b, row(h)); b.dataset.gra = save.cupHills.includes(h.id); } redraw(el('zestaw'), set()); redraw(el('start'), first()); change(); }
  function flip(id) { const list = save.cupHills; save.cupHills = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]; draw(); }
  function next(way) { const at = SETS.findIndex(([v]) => v === setOf(save.cupHills)), to = at < 0 ? (way > 0 ? 0 : SETS.length - 1) : (at + way + SETS.length) % SETS.length; save.cupHills = [...SETS[to][2]]; draw(); }
  const go = () => { if (enough()) start(); }, sideways = (way) => (b) => { if (b?.dataset.opt === undefined) return false; if (b.dataset.do === 'zestaw') next(way); else flip(b.dataset.do); };
  const leave = () => { if (!enough()) { save.cupHills = [...CUP_CLASSIC]; change(); } back(); };
  screen.show(`<main class="strona gra ustawienia puchar"><section class="pasy"><h2 class="tytul spon">Puchar</h2>${save.cup ? `${strip('resume', 'Wróć do pucharu', { value: cupTag(save), attr: 'autofocus' })}<hr>` : ''}${first()}${set()}<hr>${BY_SIZE.map(row).join('')}<hr>${strip('back', 'Wróć')}</section></main>`,
    { start: save.cup ? (v, b) => (enough() ? sure(go)(v, b) : null) : go, resume, back: leave, zestaw: (v, b, way) => next(+way || 1), ...Object.fromEntries(BY_SIZE.map((h) => [h.id, () => flip(h.id)])) }, leave, null, { ArrowLeft: sideways(-1), ArrowRight: sideways(1) });
};
