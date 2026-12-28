// Pismo w scenie: ten sam kroj co w oprawie (ui/pismo.css) i logo gry ze sciezki. Kroj doczytuje sie po starcie, wiec kazdy nadruk rysuje sie jeszcze raz, gdy juz jest.
import { HASLA } from './hasla.js';
import { MARKI } from './marki.js';
import { HALNY } from './ui/znak.js';

export const FONT = "'Halny Pismo', 'Arial Narrow', Arial, sans-serif", fonts = globalThis.document?.fonts;
let here = false;
const ready = fonts ? Promise.all(['', 'Ąń'].map((s) => fonts.load(`800 condensed 40px ${FONT}`, `A${s}`))).then(() => { here = true; }, () => {}) : Promise.resolve();
/** Wola redraw, gdy kroj sie wczyta; jezeli juz jest, nie robi nic, bo pierwszy rysunek byl dobry. */
export const whenLoaded = (redraw) => { if (!here) ready.then(() => { if (here) redraw(); }); };

/** Napis na srodku (x, y), wysokosc size; most: najwieksza szerokosc. */
export function text(g, s, x, y, size, color, { weight = 800, most, track = 0 } = {}) {
  g.font = `${weight} condensed ${size}px ${FONT}`; if ('letterSpacing' in g) g.letterSpacing = `${track}px`;
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText(s, x + track / 2, y + size * 0.357, most); // srodek wielkich liter, a nie srodek kroju
}
let path = null;
/** Logo HALNY na srodku (x, y), szerokosc w, w kolorze color; squeeze: ile razy wyzsze niz w znaku. */
export function logo(g, x, y, w, color, squeeze = 1) {
  const [x0, y0, W, H] = HALNY.box, k = w / W; path ??= new Path2D(HALNY.path);
  g.save(); g.translate(x - w / 2, y - (H * k * squeeze) / 2); g.scale(k, k * squeeze); g.translate(-x0, -y0); g.fillStyle = color; g.fill(path); g.restore();
}
const drawn = {};
/** Logo sponsora na srodku (x, y), wpisane w pole w na h. ink: jeden kolor na calosc, gdy nadruk jest jednobarwny. accent: inna barwa malego znaku przy napisie, gdy zwykla zginelaby na tym tle. sign: sam sygnet, bez napisu. */
export function brand(g, id, x, y, w, h, { ink, accent, squeeze = 1, sign = false } = {}) {
  const m = MARKI[id], [x0, y0, W, H] = sign ? m.icon.box : m.box, k = Math.min(w / W, h / H / squeeze); drawn[id] ??= [new Path2D(m.path), m.sign && new Path2D(m.sign), m.icon && new Path2D(m.icon.path)];
  g.save(); g.translate(x, y); g.scale(k, k * squeeze); g.translate(-x0 - W / 2, -y0 - H / 2); if (!sign) { g.fillStyle = ink ?? m.ink; g.fill(drawn[id][0], 'evenodd'); }
  if (sign || m.sign) { g.fillStyle = accent ?? ink ?? m.accent; g.fill(drawn[id][sign ? 2 : 1], 'evenodd'); } g.restore();
}
/** Haslo reklamowe z hasla.js na srodku (x, y), wpisane w w na h. ink: glowna barwa, accent: druga. */
export function haslo(g, id, x, y, w, h, ink, accent = ink) {
  const { box: [x0, y0, W, H], paths } = HASLA[id], k = Math.min(w / W, h / H); drawn[`haslo-${id}`] ??= paths.map((p) => new Path2D(p));
  g.save(); g.translate(x, y); g.scale(k, k); g.translate(-x0 - W / 2, -y0 - H / 2); drawn[`haslo-${id}`].forEach((p, i) => { g.fillStyle = i ? accent : ink; g.fill(p); }); g.restore();
}
