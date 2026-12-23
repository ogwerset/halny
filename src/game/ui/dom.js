// Wspolne drobiazgi ekranow: szukanie elementow, liczby po polsku, suwak, obsluga jednego ekranu naraz.
export const $ = (s, el = document) => el.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const num = (v, d = 1) => v.toFixed(d).replace(/^-(0(\.0+)?)$/, '$1').replace('.', ',').replace('-', '−');
export const signed = (v) => { const s = num(v); return v > 0 && /[1-9]/.test(s) ? `+${s}` : s; };
const ARROWS = { '←': 180, '→': 0, '↑': 270, '↓': 90 };
/** Klawisz narysowany jak klawisz. Strzalki rysujemy, bo kroj ich nie ma. */
export const key = (k) => `<kbd>${k in ARROWS ? `<svg viewBox="0 0 12 12" role="img" aria-label="${k}"><path transform="rotate(${ARROWS[k]} 6 6)" d="M1.5 6H10M6.5 2.5 10 6 6.5 9.5"/></svg>` : k}</kbd>`;
export const slider = (id, name, min, max, stepBy, value) =>
  `<label class="f"><span>${name}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${stepBy}" value="${value}"><output for="${id}"></output></label>`;

/** Jeden ekran naraz. Kazdy da sie obsluzyc strzalkami, Enterem i Esc. */
export function createScreen(root) {
  let onBack = null, onClose = null, keys = {}, among = '';
  const close = () => { onClose?.(); onClose = null; };
  addEventListener('keydown', (e) => {
    if (!root.firstChild) return;
    // to samo nacisniecie nie moze trafic do input.js, bo otworzyloby od razu pauze
    if (e.code === 'Escape' && onBack) { e.preventDefault(); e.stopImmediatePropagation(); onBack(); return; }
    const el = document.activeElement, range = el?.type === 'range', text = el?.type === 'text';
    if (keys[e.code]) { e.preventDefault(); keys[e.code](); return; }
    const d = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 }[e.code];
    if (!d || ((range || text) && ['ArrowLeft', 'ArrowRight'].includes(e.code))) return;
    const all = [...root.querySelectorAll(among || 'button,input,summary')].filter((x) => x.offsetParent);
    e.preventDefault();
    const next = all[(all.indexOf(el) + d + all.length) % all.length];
    next?.focus(); next?.scrollIntoView({ block: 'nearest' });
  });
  return {
    root,
    /** handlers: akcje przyciskow data-do; back: co robi Esc; closed: sprzatanie przy zmianie ekranu;
     *  own: klawisze z wlasnym znaczeniem na tym ekranie; focusable: po czym chodza strzalki */
    show(html, handlers = {}, back = null, closed = null, own = {}, focusable = '') {
      close();
      root.innerHTML = html;
      onBack = back; onClose = closed; keys = own; among = focusable;
      root.querySelectorAll('[data-do]').forEach((b) => b.addEventListener('click', () => handlers[b.dataset.do]?.(b.dataset.v, b)));
      ($('[autofocus]', root) ?? $('button', root))?.focus({ preventScroll: true });
      $('[aria-current=true][autofocus]', root)?.scrollIntoView({ block: 'nearest' });
    },
    clear() { close(); root.innerHTML = ''; onBack = null; keys = {}; among = ''; document.activeElement?.blur(); },
  };
}
