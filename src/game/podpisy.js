// Podpisy na filmie z powtorki: ten sam dolny pas co zegary w grze (ui/tv.css), narysowany na plotnie. Nazwisko i kraj przez caly film, po progu predkosc, po ladowaniu odleglosc, na koncu punkty.
import { drawFlag } from './flagi.js';
import { FONT, logo } from './pismo.js';
import { num } from './ui/dom.js';

const NAVY = 'rgba(23,17,124,.94)', BLUE = 'rgba(56,132,212,.94)', SPEED_TIME = 2.5; // s, tyle po progu stoi predkosc

/** Co jest w drugim wierszu (lip: m/s na progu): [z lewej, z prawej]. */
export function second(it, hill, f, lip = 0) {
  const down = f.phase === 'outrun' || (f.phase === 'crash' && it.distance > 0); if (down) return [`${num(it.distance)} m`, it.fall ? 'Upadek' : hill.name];
  return f.phase === 'flight' && f.air < SPEED_TIME && lip ? [`Próg ${num(lip * 3.6)} km/h`, hill.name] : [hill.name, it.kind];
}
export function captions(g, w, h, it, hill, f, { last = false, lip = 0 } = {}) {
  const tall = h > w, z = tall ? w * 0.0385 : Math.min(w * 0.0175, h * 0.031), side = tall ? w * 0.044 : w * 0.026, high = z * 1.95, low = z * 1.6, top = h - h * (tall ? 0.07 : 0.05) - high - low, end = tall ? w : Math.min(w, z * 40), cut = end - z * (tall ? 7.2 : 8.4), r = z * 0.4;
  const write = (s, x, y, size, { right = false, weight = 700, most, color = '#fff' } = {}) => { g.font = `${weight} condensed ${size}px ${FONT}`; g.textAlign = right ? 'right' : 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = color; g.fillText(s, x, y + size * 0.357, most); return Math.min(most ?? Infinity, g.measureText(s).width); };
  const box = (x, y, W, H, color, corners) => { g.fillStyle = color; g.beginPath(); if (g.roundRect) g.roundRect(x, y, W, H, corners); else g.rect(x, y, W, H); g.fill(); };
  g.save();
  const tab = z * 1.12, mark = tab * 0.55 * 5.365; box(0, top - tab, side + mark + z * 0.9, tab, '#f4f6fa', [0, r, 0, 0]); logo(g, side + mark / 2, top - tab / 2, mark, '#cf1229');
  box(0, top, end, high, NAVY, [0, tall ? 0 : r, 0, 0]); box(0, top + high, end, low, BLUE, [0, 0, tall ? 0 : r, 0]); g.fillStyle = 'rgba(222,231,255,.6)'; g.fillRect(0, top, end, Math.max(1, z * 0.06));
  const mid = top + high / 2, under = top + high + low / 2; let x = side;
  if (it.bib) x += write(String(it.bib), x, mid, z * 1.18, { weight: 600, color: it.yellow ? '#f6e81c' : '#dfe6ff' }) + z * 0.7;
  const flag = z * 1.5, right = last ? cut : end - (tall ? side : z), code = it.look.country; drawFlag(g, code, right - z * 0.6 - flag, mid - flag / 3, flag, flag / 1.5);
  g.font = `650 condensed ${z * 0.86}px ${FONT}`; const short = g.measureText(code).width; write(code, right - z * 0.95 - flag, mid, z * 0.86, { right: true, weight: 650 });
  write(it.name, x, mid, z * 1.18, { most: right - z * 1.6 - flag - short - x });
  if (last) { g.fillStyle = 'rgba(222,231,255,.75)'; g.fillRect(cut, top, Math.max(1, z * 0.08), high); if (it.place) write(String(it.place), cut + z * 0.55, mid, z * 1.3, { weight: 800 }); write(it.fall && !it.total ? '0,0' : num(it.total), end - (tall ? side : z * 0.9), mid, z * 1.18, { right: true }); }
  const [left, more] = second(it, hill, f, lip); write(left, side, under, z * 1.12, { weight: 650 }); write(more, end - (tall ? side : z), under, z, { right: true, weight: 600 });
  g.restore();
}
