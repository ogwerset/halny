// Modele nart. Producenci zmysleni jak sponsorzy (marki.js). Nowy model to jeden wpis tutaj: ustawienia i stawka rywali biora go same.
import { MARKI } from './marki.js';
import { brand, text } from './pismo.js';

/**
 * back: barwa calej narty albo [barwa przy piecie, barwa przy czubie], bands: skosne pola [od, do, barwa] w ulamku dlugosci od piety, ink: napis z przodu, heel: napis z tylu,
 * mid: pole pod wiazaniem, tags: naklejki partnerow. top: czym wierzch rozni sie od slizgu.
 */
export const NARTY = [
  { id: 'r1', name: 'R1', brand: 'fluvik', back: '#f2d21f', mid: '#1b1f26', bands: [[0.62, 0.93, '#f4f6f7'], [0.93, 0.942, '#1d2530']], ink: '#1d2530', tags: ['nordrak'], top: { bands: [[0.52, 0.525, '#ffffff'], [0.605, 0.611, '#ffffff']] } },
  { id: 'r1-noc', name: 'R1 Noc', brand: 'fluvik', back: '#15181d', mid: '#2a2f37', bands: [[0.6, 0.612, '#f2d21f'], [0.93, 1.1, '#f2d21f']], ink: '#f2d21f', tags: ['lumirra'] },
  { id: 'aero', name: 'Aero', brand: 'skavlo', back: '#f6f4f5', mid: '#2b2f37', bands: [[-0.1, 0.3, '#474d57'], [0.6, 0.66, '#ff6fae'], [0.9, 1.1, '#ff6fae']], ink: '#23262d', heel: '#f6f4f5', tags: ['telvika', 'wodalia'] },
  { id: 'aero-bis', name: 'Aero Bis', brand: 'skavlo', back: ['#ff4f97', '#ff9ac6'], mid: '#f6f4f5', bands: [[0.93, 1.1, '#f6f4f5']], ink: '#ffffff', tags: ['kafetora'] },
  { id: 'volt', name: 'Volt', brand: 'aurvex', back: '#d4fb1c', mid: '#101417', bands: [[0.6, 0.606, '#d4fb1c'], [0.606, 0.63, '#101417']], ink: '#101417', tags: ['granvolt'] },
  { id: 'volt-x', name: 'Volt X', brand: 'aurvex', back: '#101417', mid: '#d4fb1c', bands: [[0.63, 0.92, '#d4fb1c'], [0.945, 0.957, '#d4fb1c']], ink: '#101417', heel: '#d4fb1c', tags: ['granvolt', 'paczkora'] },
  { id: 'fjord', name: 'Fjord', brand: 'hoppmar', back: '#a4e6d4', mid: '#12343a', bands: [[0.6, 0.62, '#ffffff'], [0.92, 1.1, '#12343a']], ink: '#12343a', tags: ['oknovar'] },
  { id: 'fjord-bis', name: 'Fjord Bis', brand: 'hoppmar', back: ['#1f6f8f', '#8fe0cf'], mid: '#f3f7f7', bands: [[0.6, 0.612, '#0d2a33']], ink: '#0d2a33', heel: '#ffffff', tags: ['wodalia', 'serowina'] },
  { id: 'sprint', name: 'Sprint', brand: 'tretlan', back: '#f04e1f', mid: '#14233c', bands: [[-0.1, 0.33, '#14233c'], [0.6, 0.612, '#ffffff'], [0.935, 0.95, '#ffffff']], ink: '#ffffff', tags: ['paczkora'] },
  { id: 'sprint-n', name: 'Sprint N', brand: 'tretlan', back: '#1c3f8f', mid: '#f3f5f7', bands: [[0.6, 0.613, '#f04e1f'], [0.62, 0.625, '#f04e1f'], [0.92, 1.1, '#f04e1f']], ink: '#f3f5f7', tags: ['bankvara'] },
  { id: 'linia', name: 'Linia', brand: 'linjar', back: '#f3f5f7', mid: '#23272d', bands: [[0.6, 0.63, '#c4161c'], [0.93, 1.1, '#c4161c']], ink: '#c4161c', tags: ['enelvo'] },
  { id: 'linia-c', name: 'Linia C', brand: 'linjar', back: ['#5d0c14', '#d8202a'], mid: '#17191e', bands: [[0.6, 0.606, '#f3f5f7'], [0.93, 0.936, '#f3f5f7']], ink: '#f3f5f7', tags: ['kvikla', 'telvika'] },
];
export const nartyOf = (id) => NARTY.find((m) => m.id === id) ?? NARTY[0];
/** Rywale jada na roznych nartach, a sasiad na liscie zawsze na innych. n: numer z id zawodnika. */
export const nartyRywala = (n) => NARTY[(n * 5 + 2) % NARTY.length];

const HEEL = 0.17, FRONT = 0.775; // srodki napisow, w ulamku dlugosci od piety
/** Slizg (top = false) albo wierzch narty. u = 0 to pieta. */
export function drawSki(g, w, h, { brand: id, back, mid, bands, ink, heel = ink, tags, top: over = {} }, top = false) {
  const own = top ? { bands, ...over } : { bands }, skew = 24;
  const slant = (from, to, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(w * from + skew, 0); g.lineTo(w * to + skew, 0); g.lineTo(w * to - skew, h); g.lineTo(w * from - skew, h); g.fill(); };
  if (Array.isArray(back)) { const k = g.createLinearGradient(w * 0.05, 0, w * 0.95, 0); k.addColorStop(0, back[0]); k.addColorStop(1, back[1]); g.fillStyle = k; } else g.fillStyle = back;
  g.fillRect(0, 0, w, h); for (const b of own.bands) slant(...b); slant(top ? 0.27 : 0.33, top ? 0.52 : 0.59, mid);
  brand(g, id, w * FRONT, h / 2, w * 0.25, h * 0.72, { ink });
  if (top) { g.save(); g.translate(w * 0.13, h / 2); g.scale(1.5, 1); text(g, '240', 0, 0, 74, heel, { weight: 700 }); g.restore(); } else brand(g, id, w * HEEL, h / 2, w * 0.17, h * 0.55, { ink: heel });
  // naklejki partnerow: na slizgu pod wiazaniem, na wierzchu tuz przed nim, gdzie nie zaslania ich but
  tags.forEach((tag, i) => { const x = w * (top ? 0.553 + i * 0.04 : 0.415 + i * 0.1), a = top ? 74 : 176, b = top ? 100 : 64; g.save(); g.translate(x, h / 2); g.fillStyle = MARKI[tag].back; g.beginPath(); g.roundRect(-a / 2, -b / 2, a, b, 7); g.fill(); if (top) g.rotate(-Math.PI / 2); brand(g, tag, 0, 0, (top ? b : a) * 0.86, (top ? a : b) * 0.6); g.restore(); });
}
