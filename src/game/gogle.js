// Modele gogli jako dane, tak jak narty i kaski. Szyba to kilka liczb dla cloth.js, a pasek, ramka i klamry rysuja sie w teksturze kasku, w miejscu otworu na twarz.
import { brand } from './pismo.js';

/**
 * frame: ramka, strap: pasek (jedna barwa albo piec pasm od dolu do gory), ink: napis na pasku, clip: przesuwki i klamra pod broda, brand: producent z marki.js.
 * shape: ksztalt z glowa.py (bez niego zwykle, w grubej ramce): 'sfera' bez ramki, 'cylinder' z plaska szyba, 'sport' mniejsze. Te z ksztaltem maja lustrzana szybe z nadrukiem, mark: jego jasnosc. big: duzy napis na pasku.
 * lens: powloka [na wprost, na krawedzi], third: trzecia barwa przy samym brzegu, rainbow: 0..1 teczowe pasma, dark: ile swiatla gubi szyba bez lustra, clear: 0..1 jak bardzo widac oczy.
 */
export const GOGLE = [
  { id: 'zar', name: 'Żar', brand: 'glacivo', frame: '#17191d', strap: '#1d1f24', ink: '#f1f3f5', clip: '#c8232b', lens: [[0.66, 0.27, 0.06], [0.42, 0.08, 0.2]] },
  { id: 'zloto', name: 'Złoto', brand: 'glacivo', frame: '#eef0f1', strap: '#17191d', ink: '#f1f3f5', clip: '#d9a514', lens: [[0.78, 0.5, 0.05], [0.72, 0.2, 0.03]], third: [0.5, 0.06, 0.03] },
  { id: 'fiord', name: 'Lodowiec', brand: 'glacivo', frame: '#eef0f1', strap: ['#eef0f1', '#1b57b0', '#1b57b0', '#1b57b0', '#eef0f1'], ink: '#ffffff', clip: '#1b57b0', lens: [[0.03, 0.2, 0.62], [0.04, 0.42, 0.66]], third: [0.2, 0.08, 0.5] },
  { id: 'bor', name: 'Bór', brand: 'skavlo', frame: '#17191d', strap: ['#17191d', '#17191d', '#17191d', '#17191d', '#5fae2e'], ink: '#8fe04a', clip: '#5fae2e', lens: [[0.13, 0.42, 0.1], [0.42, 0.42, 0.05]], third: [0.05, 0.25, 0.3] },
  { id: 'rubin', name: 'Rubin', brand: 'aurvex', frame: '#eef0f1', strap: '#b3161b', ink: '#ffffff', clip: '#17191d', lens: [[0.62, 0.04, 0.04], [0.62, 0.22, 0.05]], third: [0.4, 0.03, 0.2] },
  { id: 'tecza', name: 'Tęcza', brand: 'glacivo', frame: '#17191d', strap: ['#17191d', '#d0387f', '#6a3fb0', '#1f86c9', '#17191d'], ink: '#ffffff', clip: '#d0387f', lens: [[0.6, 0.2, 0.4], [0.2, 0.32, 0.62]], third: [0.2, 0.5, 0.3], rainbow: 1 },
  { id: 'dym', name: 'Dym', brand: 'aurvex', frame: '#17191d', strap: ['#17191d', '#3b4048', '#17191d', '#3b4048', '#17191d'], ink: '#c9ced4', clip: '#3b4048', lens: [[0.075, 0.08, 0.09], [0.14, 0.15, 0.17]], third: [0.1, 0.11, 0.14] },
  { id: 'noc', name: 'Nocne', brand: 'glacivo', frame: '#eef0f1', strap: '#eef0f1', ink: '#17191d', clip: '#c8232b', lens: [[0.2, 0.2, 0.17], [0.4, 0.42, 0.4]], third: [0.5, 0.52, 0.55], clear: 1 },
  { id: 'srebro', name: 'Srebro', brand: 'skavlo', frame: '#1c2f4f', strap: ['#c9ced4', '#1c2f4f', '#1c2f4f', '#1c2f4f', '#c9ced4'], ink: '#ffffff', clip: '#c9ced4', lens: [[0.42, 0.45, 0.5], [0.22, 0.26, 0.36]], third: [0.12, 0.15, 0.24] },
  { id: 'fiolet', name: 'Wrzos', brand: 'aurvex', frame: '#eef0f1', strap: '#54307c', ink: '#f1e6ff', clip: '#17191d', lens: [[0.32, 0.08, 0.5], [0.12, 0.16, 0.56]], third: [0.05, 0.36, 0.5] },
  // ksztalty i powloki jak w goglach z prawdziwych zawodow
  { id: 'vista', name: 'Vista Ogień', brand: 'glacivo', shape: 'sfera', big: true, frame: '#141518', strap: ['#141518', '#141518', '#141518', '#141518', '#141518', '#e2491b', '#141518'], ink: '#f4f5f6', clip: '#2a2d33', lens: [[0.72, 0.2, 0.03], [0.66, 0.42, 0.04]], third: [0.36, 0.5, 0.08] },
  { id: 'vista-lod', name: 'Vista Lód', brand: 'glacivo', shape: 'sfera', big: true, frame: '#e9ecee', strap: ['#eef0f1', '#eef0f1', '#1669b8', '#eef0f1', '#eef0f1'], ink: '#0e2f57', clip: '#1669b8', lens: [[0.05, 0.32, 0.66], [0.1, 0.55, 0.62]], third: [0.36, 0.22, 0.62] },
  { id: 'orbita', name: 'Orbita', brand: 'aurvex', shape: 'sfera', big: true, frame: '#141518', strap: ['#141518', '#c6f21a', '#141518', '#141518', '#141518', '#141518', '#141518'], ink: '#c6f21a', clip: '#c6f21a', lens: [[0.42, 0.09, 0.42], [0.14, 0.2, 0.62]], third: [0.06, 0.5, 0.42] },
  { id: 'panorama', name: 'Panorama', brand: 'skavlo', shape: 'cylinder', big: true, frame: '#17191d', strap: ['#2b2f36', '#4a5059', '#4a5059', '#4a5059', '#2b2f36'], ink: '#f4f5f6', clip: '#17191d', lens: [[0.04, 0.36, 0.2], [0.24, 0.46, 0.08]], third: [0.5, 0.42, 0.06] },
  { id: 'panorama-roz', name: 'Panorama Róż', brand: 'skavlo', shape: 'cylinder', big: true, frame: '#eceef0', strap: ['#ff5fa2', '#f4f5f6', '#f4f5f6', '#f4f5f6', '#f4f5f6', '#f4f5f6', '#ff5fa2'], ink: '#d63a80', clip: '#ff5fa2', lens: [[0.74, 0.22, 0.32], [0.74, 0.42, 0.28]], third: [0.44, 0.24, 0.6] },
  { id: 'panorama-chrom', name: 'Panorama Chrom', brand: 'aurvex', shape: 'cylinder', big: true, frame: '#17191d', strap: ['#d8ff1f'], ink: '#101417', clip: '#17191d', lens: [[0.4, 0.42, 0.45], [0.26, 0.31, 0.4]], third: [0.16, 0.22, 0.36] },
  { id: 'slalom', name: 'Slalom', brand: 'glacivo', shape: 'sport', big: true, frame: '#c4161c', strap: ['#c4161c', '#f4f5f6', '#c4161c', '#c4161c', '#c4161c', '#f4f5f6', '#c4161c'], ink: '#ffffff', clip: '#17191d', lens: [[0.58, 0.38, 0.05], [0.66, 0.24, 0.04]], third: [0.5, 0.08, 0.05] },
  { id: 'slalom-granat', name: 'Slalom Granat', brand: 'skavlo', shape: 'sport', big: true, frame: '#14284a', strap: ['#14284a', '#14284a', '#14284a', '#14284a', '#ffb400'], ink: '#ffffff', clip: '#ffb400', lens: [[0.06, 0.2, 0.52], [0.04, 0.4, 0.6]], third: [0.2, 0.52, 0.5] },
  { id: 'slalom-mgla', name: 'Slalom na mgłę', brand: 'aurvex', shape: 'sport', big: true, frame: '#eceef0', strap: ['#17191d', '#eceef0', '#eceef0', '#eceef0', '#17191d'], ink: '#17191d', clip: '#17191d', lens: [[0.62, 0.36, 0.05], [0.7, 0.44, 0.08]], third: [0.6, 0.5, 0.2], clear: 0.5 },
];
export const gogleOf = (id) => GOGLE.find((m) => m.id === id) ?? GOGLE[0];
/** Rywale maja rozne gogle, a sasiad na liscie zawsze inne. n: numer z id zawodnika. */
export const gogleRywala = (n) => GOGLE[(n * 7 + 1) % GOGLE.length];

/** Pola w teksturze kasku, ulamki szerokosci i wysokosci: te same liczby co LABEL..FOAM w glowa.py, wysokosc liczona od gory obrazka. */
export const POLA = { napis: [0.42, 0.58, 0.84, 0.94], pasek: [0.41, 0.59, 0.74, 0.82], klamra: [0.41, 0.4725, 0.655, 0.725], ramka: [0.4725, 0.5275, 0.655, 0.725], gabka: [0.5275, 0.59, 0.655, 0.725] };
export function drawGogle(g, w, h, { frame, strap, ink, clip, brand: id, big = false }) {
  const box = ([a, b, c, d], fill, grow = 0) => { g.fillStyle = fill; g.fillRect(a * w - grow, c * h - grow, (b - a) * w + 2 * grow, (d - c) * h + 2 * grow); }, bands = Array.isArray(strap) ? strap : [strap], wide = 0.14 / bands.length;
  box(POLA.ramka, frame); box(POLA.klamra, clip); box(POLA.gabka, '#121417');
  box(POLA.pasek, bands[0]); bands.forEach((c, i) => box([0.43 + i * wide, i === bands.length - 1 ? POLA.pasek[1] : 0.43 + (i + 1) * wide, POLA.pasek[2], POLA.pasek[3]], c));
  // napis lezy na pasku, wiec pod nim sa te same pasma, tylko wzdluz: latka w glowa.py ma 33 z 46 mm szerokosci paska
  const [a, b, c, d] = POLA.napis, tall = (d - c) * h; box(POLA.napis, bands[0], 6);
  bands.forEach((color, i) => { const n = bands.length, lo = (0.5 - i / n) * 46 / 33 + 0.5, hi = (0.5 - (i + 1) / n) * 46 / 33 + 0.5; g.fillStyle = color; g.fillRect(a * w - 6, c * h + Math.max(-6 / tall, hi) * tall, (b - a) * w + 12, (Math.min(1 + 6 / tall, lo) - Math.max(-6 / tall, hi)) * tall); });
  brand(g, id, (w * (a + b)) / 2, (h * (c + d)) / 2, big ? 150 : 124, big ? 34 : 28, { ink });
}
/** Szyba: czerwien to odleglosc od brzegu (0 przy ramce, 1 od 9 mm w glab), zielen to maly nadruk producenta w dolnym rogu. Szyba ma ok. 190 na 80 mm. */
export function drawSzyba(g, w, h, { brand: id }) {
  const px = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.min(Math.min(x + 0.5, w - x - 0.5) * (190 / w), Math.min(y + 0.5, h - y - 0.5) * (80 / h)) / 9, at = (y * w + x) * 4; px.data[at] = 255 * Math.min(1, d); px.data[at + 3] = 255; }
  g.putImageData(px, 0, 0); g.globalCompositeOperation = 'lighter'; brand(g, id, w * 0.735, h * 0.82, w * 0.16, h * 0.085, { ink: '#00ff00', squeeze: 1.2 }); g.globalCompositeOperation = 'source-over';
}
