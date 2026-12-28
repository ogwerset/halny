// Wspolne drobiazgi ekranow: szukanie elementow, liczby po polsku, suwak, obsluga jednego ekranu naraz.
import { siteOf } from '../sites.js';
import { toward } from './toward.js';

/** Etykieta wiatru wedlug sily: wlasny zolty, mocny pomaranczowy, ultra czerwony, a pogoda skoczni bez koloru. force: null, 'zwykly', 'mocny' albo 'ultra' */
export const windClass = (force) => (force ? `wlasny${{ mocny: ' ostry', ultra: ' ultra' }[force] ?? ''}` : '');
/** Sila wiatru z edytora, ktory wieje w tym skoku; null: pogoda skoczni. */
export const forceOf = (wind) => (wind.custom ? (wind.mad ? 'ultra' : wind.wild ? 'mocny' : 'zwykly') : null);
/** Sredni wiatr skoku slowami: sila i strona, z ktorej wialo najmocniej. air: airOf() ze skoki.js */
export function airSay(air) {
  if (!air) return ''; const [along, up, side] = air, force = Math.hypot(...air), most = Math.max(...air.map(Math.abs)); if (force < 0.1) return 'cisza';
  return `${num(force)} m/s ${Math.abs(along) === most ? (along > 0 ? 'pod narty' : 'w plecy') : Math.abs(side) === most ? 'z boku' : up > 0 ? 'w górę' : 'w dół'}`;
}
/** Warunki skoku przy powtorce i na liscie. terms: termsOf() ze skoki.js */
export const termsSay = ({ air, force, ruin }) => `<span${force ? ` class="${windClass(force)}"` : ''}>${force ? { zwykly: 'własny wiatr', mocny: 'własny, mocny', ultra: 'własny, ultra' }[force] : 'pogoda skoczni'}</span>${air ? `<span>${airSay(air)}</span>` : ''}<span>zniszczenia: ${ruin ? 'tak' : 'nie'}</span>`;
/** Skok bez punktow (noJump w core/scoring.js): co stoi w tabeli zamiast odleglosci. */
export const VOID = { late: 'bez startu', early: 'spalony', quit: 'przerwany', gone: 'nieobecny', bad: 'nieuznany', slow: 'nieuznany' };
export const $ = (s, el = document) => el.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Interfejs w barwach sponsora: tylko w treningu na jego skoczni. Barwy sa w ser.css, pig.css i dzo.css. */
export const smak = (training, hill) => { const now = (training && siteOf(hill).ui) || null; for (const id of ['ser', 'pig', 'dzo']) document.documentElement.classList.toggle(id, id === now); };
export const num = (v, d = 1) => v.toFixed(d).replace(/^-(0(\.0+)?)$/, '$1').replace('.', ',').replace('-', '−');
export const signed = (v) => { const s = num(v); return v > 0 && /[1-9]/.test(s) ? `+${s}` : s; };
const ARROWS = { '←': 180, '→': 0, '↑': 270, '↓': 90 };
/** Klawisz narysowany jak klawisz. Strzalki rysujemy, bo kroj ich nie ma. */
export const key = (k) => `<kbd>${k in ARROWS ? `<svg viewBox="0 0 12 12" role="img" aria-label="${k}"><path transform="rotate(${ARROWS[k]} 6 6)" d="M1.5 6H10M6.5 2.5 10 6 6.5 9.5"/></svg>` : k}</kbd>`;

/** Klawisze 1, 2, 3... wybieraja kolejne rzeczy z ekranu, takze z klawiatury numerycznej. */
export const digits = (runs) => Object.fromEntries(runs.flatMap((run, i) => ['Digit', 'Numpad'].map((k) => [`${k}${i + 1}`, () => { run(); }])));
/** Zielony przycisk, ktory rusza: napis i klawisz. Zablokowany jest szary. */
export const goButton = (act, name = '', attr = '') => `<button class="skacz" data-do="${act}" ${attr}><span>${name}</span><kbd>Enter</kbd></button>`;
const about = (more) => (more ? `data-opis="${esc(more)}"` : '');
/** Wiersz listy: nazwa po lewej, wartosc po prawej. more: opis, ktory pokazuje sie pod lista, zawsze w tym samym miejscu, wiec nic sie nie rozsuwa. */
export const strip = (act, name, { value = '', more = '', attr = '' } = {}) => `<button class="wiersz" data-do="${act}" ${about(more)} ${attr}><span>${name}</span>${value && `<em>${value}</em>`}</button>`;
/** Wiersz z polem do wpisania albo suwakiem. */
export const field = (name, input, more = '') => `<label class="wiersz" ${about(more)}><span>${name}</span>${input}</label>`;
/** Wiersz z wyborem: ← i →, klik albo Enter zmieniaja wartosc na miejscu. options: [[wartosc, napis, opis], ...]. Tak albo nie to przelacznik, dwie rzeczy stoja obok siebie, a z wiekszej liczby widac jedna. */
export const option = (act, name, options, value, attr = '') => {
  const on = ([v]) => String(v) === String(value), [, label, more = ''] = options.find(on), flip = typeof options[0][0] === 'boolean';
  const shown = flip ? '<span class="pstryk"></span>' : options.length === 2 ? `<span class="dwa">${options.map((o) => `<span data-way="${on(o) ? 0 : 1}" aria-current="${on(o)}">${o[1]}</span>`).join('')}</span>` : `<span class="jedna"><b data-way="-1">‹</b><span data-v="${value}">${label}</span><b data-way="1">›</b></span>`;
  return strip(act, name, { value: shown, more, attr: `data-opt ${flip ? `role="switch" aria-checked="${value}"` : ''} ${attr}` }).replace(/<em>|<\/em>/g, '');
};
/** Suwak z wartoscia po prawej. os: zero jest w srodku, a tor zapelnia sie od niego; left: plus jest po lewej. */
export const slider = (id, { lo, hi, by, value, os = false, left = false }) => `<span class="suwak ${os ? 'os' : ''}"><input type="range" id="${id}" min="${lo}" max="${hi}" step="${by}" value="${value}" ${left ? 'dir="rtl"' : ''}><output for="${id}"></output></span>`;
/** Zapelnia tor do miejsca, w ktorym stoi uchwyt, i pisze obok text. */
export function slide(input, text, v = +input.value) { const at = (v - input.min) / (input.max - input.min); input.style.setProperty('--x', Math.max(0, Math.min(1, input.dir === 'rtl' ? 1 - at : at)).toFixed(4)); $('output', input.parentElement).textContent = text; }
/** Wiersz z paleta: ← i → ida po kolei, klik w pole bierze od razu. colors: [[barwa, nazwa], ...]; barwa spoza palety (ze starego zapisu) dochodzi na poczatku. */
export const palette = (act, name, colors, value) => {
  const all = colors.some(([c]) => c === value) ? colors : [[value, 'Własny'], ...colors];
  return strip(act, name, { value: `<span class="barwy">${all.map(([c, label]) => `<i data-way="${c}" style="background:${c}" title="${label}" aria-current="${c === value}"></i>`).join('')}</span>`, more: all.find(([c]) => c === value)[1], attr: 'data-opt data-barwa' }).replace(/<em>|<\/em>/g, '');
};
/** Wiersz z flagami: jak paleta, tylko pola to flagi, a nazwa wybranego kraju stoi obok. flags: [[kod, nazwa, rysunek], ...] */
export const flagRow = (act, name, flags, value) => strip(act, `${name}<small>${flags.find(([c]) => c === value)[1]}</small>`, { value: `<span class="barwy flagi">${flags.map(([c, label, svg]) => `<i data-way="${c}" title="${label}" aria-current="${c === value}">${svg}</i>`).join('')}</span>`, attr: 'data-opt data-barwa' }).replace(/<em>|<\/em>/g, '');
/** Akcja, ktorej nie da sie cofnac: pierwsze nacisniecie pyta na tym samym przycisku, drugie dziala. Odejscie z niego cofa pytanie. */
export const sure = (run) => (value, el) => {
  if (el.dataset.pewny) return run();
  const name = $('span', el), was = name.textContent;
  el.dataset.pewny = 1; name.textContent = 'Na pewno? Naciśnij jeszcze raz';
  // Safari po kliknieciu ani dotknieciu nie zaznacza przycisku, tylko zdejmuje z niego zaznaczenie. Dlatego pytanie cofa dopiero zaznaczenie albo dotkniecie czegos innego, a nie samo zgubienie zaznaczenia
  const left = (e) => { if (el.isConnected && el.contains(e.target)) return; removeEventListener('focusin', left); removeEventListener('pointerdown', left); name.textContent = was; delete el.dataset.pewny; };
  addEventListener('focusin', left); addEventListener('pointerdown', left);
};
/** Opis zaznaczonego wiersza w stalym miejscu pod lista. */
const tell = (el) => { const box = $('.podpis'); if (box) put(box, el?.closest?.('[data-opis]')?.dataset.opis ?? ''); };
/** Zapis w kazdej klatce: strona przelicza uklad przy kazdym przypisaniu, takze tym samym, wiec piszemy tylko nowe. */
export const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
/** To samo dla stylu; liczby w procentach z dokladnoscia do 0,1. */
export const lay = (el, prop, v) => { const next = typeof v === 'number' ? `${Math.round(v * 10) / 10}%` : v; if (el.style[prop] !== next) el.style[prop] = next; };
/** Ruch bez przeliczania ukladu: przesuniecie w % wlasnego rozmiaru i rozciagniecie w pionie. Element ma rozmiar toru, po ktorym jedzie. */
export const shift = (el, x, y, tall = 1) => { const r = (v) => Math.round(v * 10) / 10, next = `translate(${r(x)}%,${r(y)}%)${tall === 1 ? '' : ` scaleY(${Math.round(tall * 1000) / 1000})`}`; if (el.dataset.at !== next) el.style.transform = el.dataset.at = next; };
/** Nowa wartosc w tym samym wierszu: przycisk zostaje, wiec zaznaczenie tez. */
export function redraw(el, html) { const t = document.createElement('template'); t.innerHTML = html; const next = t.content.firstElementChild; el.innerHTML = next.innerHTML; for (const name of ['aria-checked', 'data-opis']) if (next.hasAttribute(name)) el.setAttribute(name, next.getAttribute(name)); if (el.contains(document.activeElement)) tell(el); }

const ITEM = 'button:not([data-quiet]),input,summary';

/**
 * Jeden ekran naraz. Zaznaczenie jest jedno, wspolne dla myszy i klawiatury, i nie da sie go zgubic:
 * najechanie mysza je przenosi, klik w tlo go nie zdejmuje, a przyciski data-quiet (np. zmiana skoczni) go nie zabieraja.
 */
export function createScreen(root) {
  let onBack = null, onClose = null, keys = {}, acts = {}, held = null, mouse = '', down = null;
  const items = () => [...root.querySelectorAll(ITEM)].filter((x) => x.offsetParent && !x.disabled);
  const pick = (el) => { el?.focus({ preventScroll: true }); el?.scrollIntoView({ block: 'nearest' }); };
  const chosen = () => (root.contains(document.activeElement) ? document.activeElement : null);
  const close = () => { onClose?.(); onClose = null; };
  /** Wraca do ostatniego zaznaczenia, a gdy juz go nie ma, do pierwszej rzeczy na ekranie. */
  const restore = () => pick(held?.isConnected && held.offsetParent ? held : $('[autofocus]', root) ?? items()[0]);

  root.addEventListener('focusin', (e) => { held = e.target; tell(e.target); });
  root.addEventListener('focusout', () => setTimeout(() => { if (items().length && document.hasFocus() && document.activeElement === document.body) restore(); }));
  // liczy sie to, na czym przycisk myszy (albo palec) zjechal w dol: zmiana zaznaczenia moze przesunac liste i samo klikniecie trafialoby juz obok
  root.addEventListener('pointerdown', (e) => { down = { el: e.target, x: e.clientX, y: e.clientY }; }, true); addEventListener('pointercancel', () => { down = null; });
  addEventListener('click', (e) => {
    const from = down; down = null; const still = from && e.detail && from.el.isConnected && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 12, el = still ? from.el : e.target;
    const b = root.contains(el) && el.closest('[data-do]'); if (b) acts[b.dataset.do]?.(b.dataset.v, b, el.closest('[data-way]')?.dataset.way);
  });
  root.addEventListener('pointermove', (e) => {
    const at = `${e.clientX} ${e.clientY}`, moved = at !== mouse; mouse = at; // przewiniecie listy pod mysza to nie ruch mysza
    if (!moved || e.pointerType !== 'mouse' || e.buttons) return;
    const el = e.target.closest(ITEM) ?? e.target.closest('label')?.control, now = document.activeElement;
    if (el && el !== now && el.type !== 'text' && now?.type !== 'text') el.focus({ preventScroll: true });
  });
  addEventListener('mousedown', (e) => { if (root.firstChild && !e.target.closest?.(`${ITEM},label,.perf`)) e.preventDefault(); });
  addEventListener('keydown', (e) => {
    if (!root.firstChild) return;
    if (e.repeat && ['Space', 'Enter', 'NumpadEnter'].includes(e.code) && e.target.closest?.('button')) { e.preventDefault(); return; } // spacja trzymana, zeby przewinac rywali, nie moze przeskoczyc planszy, ktora wlasnie weszla
    // to samo nacisniecie nie moze trafic do input.js, bo otworzyloby od razu pauze
    if (e.code === 'Escape' && onBack) { e.preventDefault(); e.stopImmediatePropagation(); onBack(); return; }
    if (!chosen() && items().length) restore();
    const el = chosen(), sideways = ['ArrowLeft', 'ArrowRight'].includes(e.code);
    if (keys[e.code] && keys[e.code](el) !== false) { e.preventDefault(); return; } // false: ten klawisz nie jest teraz dla ekranu
    if (!e.code.startsWith('Arrow') || !el || (sideways && ['range', 'text'].includes(el.type))) return;
    e.preventDefault();
    // data-gora i data-dol: droga ustalona recznie tam, gdzie polozenie na ekranie by zmylilo
    const by = { ArrowUp: el.dataset.gora, ArrowDown: el.dataset.dol }[e.code], set = by && root.querySelector(by);
    if (set) return pick(set);
    const all = items(), rects = all.map((x) => { const r = x.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; });
    pick(all[toward(rects[all.indexOf(el)], rects, e.code)]);
  });
  return {
    root, pick,
    /** handlers: akcje przyciskow data-do; back: co robi Esc; closed: sprzatanie przy zmianie ekranu; own: klawisze z wlasnym znaczeniem na tym ekranie */
    show(html, handlers = {}, back = null, closed = null, own = {}) {
      close();
      root.innerHTML = html;
      onBack = back; onClose = closed; keys = own; acts = handlers;
      pick($('[autofocus]', root) ?? items()[0]);
    },
    clear() { close(); root.innerHTML = ''; onBack = null; keys = {}; acts = {}; held = null; document.activeElement?.blur(); },
  };
}
