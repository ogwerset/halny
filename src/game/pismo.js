// Pismo w scenie: ten sam kroj co w oprawie (ui/pismo.css) i logo gry ze sciezki. Kroj doczytuje sie po starcie, wiec kazdy nadruk rysuje sie jeszcze raz, gdy juz jest.
import { HALNY } from './ui/znak.js';

const FONT = "'Halny Pismo', 'Arial Narrow', Arial, sans-serif", fonts = globalThis.document?.fonts;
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
