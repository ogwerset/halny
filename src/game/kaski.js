// Wzory kaskow jako dane, tak jak narty. Barwy bierze gracz: A to barwa kasku, B to jego tyl. Nowy wzor to jeden wpis tutaj: ustawienia i stawka rywali biora go same.
import { drawFlag } from './flagi.js';
import { MARKI } from './marki.js';
import { brand, logo } from './pismo.js';

/**
 * ground: barwa calej skorupy albo [dol, gora], finish: lakier, mat, metal albo karbon, ink: barwa znaku na czole (gdy nie czerwony), layers: warstwy od spodu, kazda [ksztalt z DRAW, ...dane].
 * Barwy: A, B od gracza, a, b jasniejsze, D, E ciemniejsze, W biala, K czarna, G tlo, ktore zawsze odcina sie od A.
 * Kask sponsora ma own: true, front (deska na czole), barwy: wlasna palete dopisana do tej wyzej, boki: duze logo na obu bokach { deg, v, wide, tall, tilt } i czubek: logo na wierzchu, czytane z przodu, { x: ile m przed czubkiem, wide: m }. ink: barwa calego logo, bez niej jak w marki.js.
 * Miejsca: gora [w przod, w bok], czubek to 0,0, rownik kasku to 1; bok [stopnie od przodu, wysokosc od karku 0 do czubka 1]. Kazda warstwa rysuje sie na obu bokach.
 */
export const KASKI = [
  { id: 'fala', name: 'Fala', ground: 'W', layers: [['wave']] },
  { id: 'pasy', name: 'Pasy', ground: 'G', layers: [['side', 'B', [[0, 0], [30, 0], [70, 0.3], [180, 0.42], [180, 0]]], ['strip', 'A', 0, 0.2], ['strip', 'B', 0.26, 0.35], ['side', 'A', [[72, 0.24], [180, 0.36], [180, 0.42], [70, 0.3]]]] },
  { id: 'skos', name: 'Skos', ground: 'A', finish: 'metal', ink: 'W', layers: [['side', 'W', [[52, 1], [12, 0.62], [40, 0.62], [78, 1]]], ['side', 'B', [[78, 1], [40, 0.62], [58, 0], [104, 0], [118, 0.55], [140, 1]]], ['side', 'W', [[104, 0], [111, 0], [126, 0.55], [150, 1], [140, 1], [118, 0.55]]]] },
  { id: 'plomien', name: 'Płomień', ground: 'K', ink: 'W', layers: [['flame', 'A', 1], ['flame', 'a', 0.62], ['flame', 'W', 0.24]] },
  { id: 'szron', name: 'Szron', ground: 'W', layers: [['torn', 'K', 84, 15], ['torn', 'A', 93, 13], ['scales', 'D', 'a', 100]] },
  { id: 'plaster', name: 'Plaster', ground: 'K', ink: 'W', layers: [['hexes', ['A', 'A', 'A', 'a', 'B', 'W']], ['strip', 'A', 0, 0.1]] },
  { id: 'moro', name: 'Moro', ground: 'a', finish: 'mat', ink: 'W', plate: 'K', layers: [['camo', ['A', 'D', 'K', 'W']]] },
  { id: 'szachownica', name: 'Szachownica', ground: 'A', ink: 'W', layers: [['checks', 'W', 'K'], ['strip', 'B', 0.4, 0.46], ['side', 'B', [[0, 0], [30, 0], [80, 0.2], [180, 0.26], [180, 0]]]] },
  { id: 'gran', name: 'Grań', ground: ['a', 'A'], ink: 'W', layers: [['ridge', 'b', 0.72, 0.17, 3, 'W'], ['ridge', 'B', 0.54, 0.12, 8], ['ridge', 'E', 0.25, 0.1, 5]] },
  { id: 'podhale', name: 'Podhale', ground: 'W', layers: [['folk', 'A', 'B']] },
  { id: 'kraj', name: 'Barwy kraju', ground: 'W', layers: [['flag']] },
  { id: 'karbon', name: 'Karbon', ground: 'K', finish: 'karbon', ink: 'W', layers: [['side', 'A', [[0, 0], [30, 0], [84, 0.33], [180, 0.4], [180, 0.36], [88, 0.27], [44, 0]]], ['strip', 'A', 0.3, 0.34]] },
  { id: 'lod', name: 'Lód', ground: ['A', 'W'], layers: [['shards', ['a', 'W', 'A', 'G']]] },
  { id: 'raster', name: 'Raster', ground: 'A', ink: 'W', layers: [['side', 'B', [[0, 0], [180, 0], [180, 0.3], [0, 0.3]]], ['dots', 'B']] },
  // kaski sponsorow: wlasne barwy zamiast barw gracza. Rywal nosi taki, gdy to jego glowny sponsor
  { id: 'serowina', name: 'Serowina', ground: 'ser', front: 'serowina', mark: 'serowina', own: true, layers: [['holes'], ['wax']] },
  { id: 'naplett', name: 'Naplett', ground: 'woda', front: 'naplett', own: true, barwy: { woda: '#0f4757', gleb: '#0a3340', ostrze: '#ff8a4c' }, boki: { deg: 98, v: 0.76 }, czubek: {}, layers: [['side', 'gleb', [[0, 0], [180, 0], [180, 0.62], [60, 0.4], [0, 0.4]]], ['foam', 'W', 0.3, 0.2], ['shave', 'naplett', 'gleb']] },
  { id: 'zgonster', name: 'Zgonster', ground: 'noc', finish: 'mat', front: 'zgonster', own: true, barwy: { noc: '#140c1c', jad: '#d6ff2e', fiolet: '#5a2a86' }, boki: { deg: 92, v: 0.77 }, czubek: { sign: true, wide: 0.075, x: 0.055 }, layers: [['torn', 'fiolet', 112, 17], ['torn', 'jad', 124, 15], ['torn', 'noc', 137, 17], ['splash', 'jad']] },
  { id: 'wiesiekmann', name: 'Wiesiekmann', ground: 'piec', finish: 'metal', front: 'wiesiekmann', own: true, barwy: { piec: '#2f353b', zar: '#e2491b', ogien: '#ffa928', jasny: '#ffe08a' }, boki: { deg: 100, v: 0.79 }, czubek: { sign: true, wide: 0.08, x: 0.055 }, layers: [['blaze', ['zar', 'ogien', 'jasny']]] },
  { id: 'rosolino', name: 'Rosolino', ground: 'garnek', front: 'rosolino', own: true, barwy: { garnek: '#c8102e', rosol: '#eda91c', oko: '#ffd766', brzeg: '#fff6d8', marchew: '#ee6a12', natka: '#3f8a2a' }, boki: { deg: 96, v: 0.77 }, czubek: {}, layers: [['broth']] },
  { id: 'drzemalux', name: 'Drzemalux', ground: ['noc', 'sen'], finish: 'mat', front: 'drzemalux', own: true, barwy: { noc: '#4b3f9e', sen: '#1c1846', gwiazda: '#ffd76a' }, boki: { deg: 98, v: 0.76 }, czubek: { sign: true, wide: 0.085, x: 0.05 }, layers: [['stars', 'gwiazda']] },
  { id: 'krispaldo', name: 'Krispaldo', ground: 'paczka', front: 'krispaldo', own: true, barwy: { paczka: '#e8321e', fala: '#c21f10', chips: '#ffd21f', spiek: '#d98f0c' }, boki: { deg: 97, v: 0.77 }, czubek: {}, layers: [['crisps']] },
  { id: 'pierogallo', name: 'Pierogallo', ground: 'laka', front: 'pierogallo', own: true, barwy: { laka: '#1f7a4d', ciasto: '#fbeccd', cien: '#d9bd8b' }, boki: { deg: 97, v: 0.8, ink: '#1f7a4d' }, czubek: { ink: '#1f7a4d' }, layers: [['dumpling']] },
  { id: 'kabanorro', name: 'Kabanorro', ground: 'bordo', front: 'kabanorro', own: true, barwy: { bordo: '#8c1713', len: '#fff3df', krata: '#b3231c', kabanos: '#9c3a17', blask: '#d8703a' }, boki: { deg: 97, v: 0.79, ink: '#fff3df' }, czubek: { ink: '#fff3df' }, layers: [['gingham'], ['sausages']] },
  { id: 'paczkora', name: 'Paczkora', ground: 'karton', finish: 'mat', front: 'paczkora', own: true, barwy: { karton: '#c0905a', fala: '#ab7c48', tasma: '#ff6a13', druk: '#2a1408' }, boki: { deg: 97, v: 0.77, ink: '#2a1408' }, layers: [['parcel']] },
  { id: 'granvolt', name: 'Granvolt', ground: 'K', front: 'granvolt', own: true, barwy: { prad: '#e4002b' }, boki: { deg: 97, v: 0.79 }, czubek: {}, layers: [['side', 'W', [[0, 0], [28, 0], [66, 0.22], [180, 0.34], [180, 0]]], ['side', 'prad', [[24, 0.02], [98, 0.44], [92, 0.27], [180, 0.52], [180, 0.36], [106, 0.12], [112, 0.27]]]] },
];
export const kaskOf = (id) => KASKI.find((m) => m.id === id) ?? KASKI[0];
/** Rywale maja rozne wzory, a sasiad na liscie zawsze inny. n: numer z id zawodnika. */
const RYWALE = KASKI.filter((m) => !m.own), SPONSORA = Object.fromEntries(KASKI.filter((m) => m.own).map((m) => [m.front, m]));
/** sponsor: glowny sponsor zawodnika; jezeli ma swoj kask, zawodnik jedzie w nim. */
export const kaskRywala = (n, sponsor) => SPONSORA[sponsor] ?? RYWALE[(n * 5 + 3) % RYWALE.length];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), hexOf = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return hexOf(p.map((v, i) => v + (q[i] - v) * k)); }, light = (c) => { const [r, g, b] = rgb(c); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
const far = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot(...p.map((v, i) => v - q[i])); };
/** Paleta wzoru. Gdy obie barwy gracza sa prawie takie same, druga robi sie jasniejsza albo ciemniejsza, zeby wzor bylo widac. */
export function paleta(top, trim) {
  const W = '#edf0f2', K = '#16191e', A = top, B = far(top, trim) > 60 ? trim : light(top) > 0.45 ? mix(top, K, 0.62) : mix(top, W, 0.62);
  return { W, K, A, B, a: mix(A, W, 0.42), b: mix(B, W, 0.42), D: mix(A, K, 0.55), E: mix(B, K, 0.5), G: far(A, W) > 90 ? W : B, ser: '#efae28', wosk: '#a3281a' };
}

// los zawsze taki sam, zeby ten sam wzor wygladal identycznie w kazdym skoku
const rand = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const DRAW = {
  /** Domyslny kask Halnego: barwa z czubka schodzi fala do potylicy, tyl przy szyi w drugiej. */
  wave({ g, w, h, c, both }) {
    both(() => {
      g.fillStyle = c.B; g.beginPath(); g.moveTo(w * 0.09, 0); g.lineTo(w * 0.5, 0); g.lineTo(w * 0.5, h * 0.5); g.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.09, 0); g.fill();
      g.fillStyle = '#17304c'; g.beginPath(); g.moveTo(w * 0.5, h * 0.54); g.quadraticCurveTo(w * 0.28, h * 0.45, w * 0.06, 0); g.lineTo(w * 0.075, 0); g.quadraticCurveTo(w * 0.29, h * 0.42, w * 0.5, h * 0.5); g.fill();
      const crown = (low) => { g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * (0.93 - low)); g.bezierCurveTo(w * 0.12, h * (0.92 - low), w * 0.2, h * (0.66 - low), w * 0.5, h * (0.6 - low)); g.lineTo(w * 0.5, h); g.fill(); };
      crown(0.022); g.fillStyle = c.W; crown(0.01); g.fillStyle = c.A; crown(0);
    });
  },
  side({ c, side }, color, points) { side(points, c[color]); },
  top({ c, top }, color, points, curved) { top(points, c[color], curved); },
  /** Pas od czola do karku. from, to: ile od srodka w bok */
  strip({ c, top }, color, from, to) { top([[1.4, from], [0, from], [-1.7, from], [-1.7, to], [0, to], [1.4, to]], c[color]); },
  /** Plomienie od skroni do tylu. */
  flame({ c, side }, color, long) {
    const p = [[0, 0.62 + 0.3 * long], [20, 0.62 + 0.27 * long]], tongues = [[118, 0.9], [150, 0.7], [108, 0.55], [158, 0.42], [120, 0.26], [146, 0.1]]; let low = 0.62 + 0.26 * long;
    for (const [deg, v] of tongues) { const tip = 34 + (deg - 34) * long, root = 30 + 34 * long * (0.5 + 0.5 * rand(deg)); p.push([(tip + root) * 0.52, low - 0.01], [tip * 0.93, v + 0.05 * long], [tip, v], [tip * 0.86, v - 0.012], [root, v - 0.075]); low = v - 0.07; }
    side([...p, [30, 0], [0, 0]], c[color], true);
  },
  /** Poszarpana krawedz jak zdarta farba: za nia tyl kasku w innej barwie. */
  torn({ c, side }, color, deg, wild) {
    const p = []; for (let i = 0; i <= 74; i++) { const v = i / 74, bend = deg + 46 * (v - 0.45) ** 2 + 26 * v; p.push([bend + (i % 2 ? 1 : -1) * wild * (0.18 + 0.5 * rand(i + deg)), v]); }
    side([...p, [180, 1], [180, 0]], c[color]);
  },
  /** Piora: zachodzace na siebie luski z jasnym brzegiem na tylnej czesci. */
  scales({ g, c, at, both }, dark, edge, from) {
    both(() => { for (let r = 14; r >= 0; r--) for (let i = 0; i < 13; i++) { const deg = from + 10 + (i + (r % 2) * 0.5) * 6.6 + 24 * (r / 14) ** 2, v = 0.02 + r * 0.063, n = rand(r * 13 + i); if (deg > 186 || n < 0.3) continue; const [x, y] = at(deg, v); g.globalAlpha = 0.25 + 0.5 * n; g.fillStyle = c[dark]; g.beginPath(); g.moveTo(x - 10, y + 6); g.quadraticCurveTo(x - 8, y - 12, x + 3, y - 15); g.quadraticCurveTo(x + 11, y - 6, x + 10, y + 6); g.fill(); g.strokeStyle = c[edge]; g.lineWidth = 1.4; g.stroke(); } g.globalAlpha = 1; });
  },
  /** Plaster miodu na bokach i z tylu, ku gorze rzednie. */
  hexes({ g, c, at, both }, colors) {
    both(() => { const s = 17; for (let r = 0; r < 24; r++) for (let q = 0; q < 34; q++) {
      const x = (q + (r % 2) * 0.5) * s * 1.732, y = r * s * 1.5, [x0] = at(48, 0), v = y / 512, n = rand(r * 41 + q * 7); if (x < x0 - 30 || n < (v - 0.5) * 2.2 || (x - x0) * 0.004 + 0.75 - v < 0.12 * n) continue;
      g.fillStyle = c[colors[Math.floor(rand(r * 3 + q * 17 + 5) * colors.length)]]; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + Math.sin((k * Math.PI) / 3) * (s - 1.8), y + Math.cos((k * Math.PI) / 3) * (s - 1.8)); g.fill();
    } });
  },
  /** Kanciaste plamy: na bokach w ukladzie teksturowym, a czubek osobno, z gory, zeby nie zbiegaly sie tam w kliny. */
  camo({ c, top, side }, colors) {
    const blob = (n, x, y, wide, tall) => Array.from({ length: 9 }, (_, e) => { const t = (e / 9) * 2 * Math.PI, r = 0.5 + 0.75 * rand(n * 9 + e); return [x + Math.cos(t + n) * r * wide, y + Math.sin(t + n) * r * tall]; });
    for (let i = 0; i < 52; i++) { const n = i * 7 + 3; side(blob(n, 20 + 160 * rand(n), 0.84 * rand(n + 0.3), 15 + 9 * rand(n + 0.7), 0.075 + 0.05 * rand(n + 0.7)).map(([d, v]) => [Math.min(181, d), v]), c[colors[i % colors.length]]); }
    for (let i = 0; i < 14; i++) { const n = i * 5 + 211, a = rand(n) * Math.PI, r = 0.62 * Math.sqrt(rand(n + 0.3)); top(blob(n, Math.cos(a) * r, Math.sin(a) * r, 0.24, 0.2).map(([x, y]) => [x, Math.max(0, y)]), c[colors[i % colors.length]]); }
  },
  /** Pas szachownicy przez srodek. */
  checks({ c, top }, one, two) { const s = 0.128; for (let i = 0; i < 22; i++) for (let j = 0; j < 3; j++) top([[1.24 - i * s, j * s], [1.24 - (i + 1) * s, j * s], [1.24 - (i + 1) * s, (j + 1) * s], [1.24 - i * s, (j + 1) * s]], c[(i + j) % 2 ? one : two]); },
  /** Gorska gran dookola kasku: kilka szczytow, a miedzy nimi drobne zalamania. snow: barwa sniegu na stokach od slonca. */
  ridge({ c, side }, color, high, wild, seed, snow) {
    const peaks = []; for (let deg = -10, i = 0; deg < 200; i++) { const up = i % 2 === 0; peaks.push([deg, high + (up ? 1 : -1) * wild * (0.3 + 0.7 * rand(i * 3 + seed))]); deg += 7 + 11 * rand(i + seed * 5); }
    const p = peaks.flatMap(([d, v], i) => { const next = peaks[i + 1]; if (!next) return [[d, v]]; return [[d, v], ...[0.3, 0.6, 0.82].map((k, j) => [d + (next[0] - d) * k, v + (next[1] - v) * (k + (rand(i * 7 + j + seed) - 0.5) * 0.24)])]; });
    side([...p, [200, -0.1], [-10, -0.1]], c[color]);
    if (snow) for (let i = 0; i < peaks.length - 1; i += 2) { const [d, v] = peaks[i], [d1, v1] = peaks[i + 1], at = (k) => [d + (d1 - d) * k, v + (v1 - v) * k], drop = v - v1; side([[d, v], at(0.3), at(0.55), at(0.86), [d + (d1 - d) * 0.52, v - drop * 0.74], [d + (d1 - d) * 0.42, v - drop * 0.98], [d + (d1 - d) * 0.24, v - drop * 0.6], [d + (d1 - d) * 0.12, v - drop * 0.72], [d - 1.2, v - drop * 0.34]], c[snow]); }
  },
  /** Haft: pasy zygzakow, rombow i kropek nad karkiem i nad czolem, na boku rozeta. */
  folk({ g, c, at, both, side }, one, two) {
    const row = (v, tall, step, color, kind) => { for (let d = 0; d < 180; d += step) {
      if (kind === 'zab') side([[d, v], [d + step / 2, v + tall], [d + step, v]], c[color]); else if (kind === 'romb') side([[d, v + tall / 2], [d + step / 2, v + tall], [d + step, v + tall / 2], [d + step / 2, v]], c[color]);
      else both(() => { const [x, y] = at(d + step / 2, v + tall / 2); g.fillStyle = c[color]; g.beginPath(); g.arc(x, y, tall * 256, 0, 7); g.fill(); }); } };
    const line = (v, tall, color) => side([[0, v], [180, v], [180, v + tall], [0, v + tall]], c[color]);
    line(0, 0.07, one); row(0.07, 0.035, 6, one, 'zab'); row(0.125, 0.07, 12, two, 'romb'); row(0.147, 0.026, 12, 'W', 'kropka'); row(0.205, 0.022, 6, one, 'kropka'); line(0.245, 0.013, two);
    line(0.775, 0.012, two); row(0.79, 0.03, 9, one, 'zab');
    both(() => { const [x, y] = at(104, 0.66); for (const [r, n, color, wide] of [[27, 6, one, 0.5], [15, 6, two, 0.42]]) for (let i = 0; i < n; i++) { g.save(); g.translate(x, y); g.rotate((i / n) * 2 * Math.PI + (n === 6 && r < 20 ? 0.52 : 0)); g.fillStyle = c[color]; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * wide, r * 0.55, 0, r); g.quadraticCurveTo(-r * wide, r * 0.55, 0, 0); g.fill(); g.restore(); } g.fillStyle = c.W; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); });
  },
  /** Flaga kraju na calych bokach, z falujacym brzegiem. */
  flag({ g, w, h, country, side }) {
    g.save(); const edge = side([[64, -0.1], [70, 0.2], [58, 0.42], [72, 0.62], [86, 0.88], [180, 0.88], [240, 0.88], [240, -0.1], [180, -0.1]], null, true); g.clip(edge);
    for (const x of [0.5 - 180 / 360, 0.5 + 56 / 360]) { g.save(); g.translate(0, h); g.scale(1, -1); drawFlag(g, country, x * w, h * 0.14, (124 / 360) * w, h * 0.9); g.restore(); } g.restore();
  },
  /** Odlamki lodu: trojkaty roznej jasnosci od czola do tylu. */
  shards({ g, c, top }, colors) {
    for (let i = 0; i < 74; i++) { const a = rand(i) * Math.PI, r = Math.sqrt(rand(i + 0.4)) * 1.6, x = Math.cos(a) * r, y = Math.sin(a) * r, s = 0.16 + 0.3 * rand(i + 0.8), t = rand(i + 0.2) * 6; g.globalAlpha = 0.16 + 0.34 * rand(i + 0.6); top([0, 2.3, 3.6].map((k) => [x + Math.cos(t + k) * s, Math.max(0, y + Math.sin(t + k) * s)]), c[colors[i % colors.length]]); }
    g.globalAlpha = 1;
  },
  /** Dziury w serze: ciemniejszy srodek, cien pod gorna krawedzia i jasny brzeg u dolu. */
  holes({ g, at, both }) {
    both(() => { for (const [deg, v, r] of [[28, 0.12, 15], [50, 0.3, 24], [78, 0.13, 30], [96, 0.42, 21], [118, 0.24, 36], [142, 0.46, 20], [150, 0.09, 22], [172, 0.3, 30], [62, 0.52, 13], [104, 0.03, 14], [134, 0.34, 9], [82, 0.31, 9], [160, 0.52, 11], [40, 0.05, 11]]) {
      const [x, y] = at(deg, v), k = g.createRadialGradient(x, y - r * 0.24, r * 0.2, x, y, r); k.addColorStop(0, '#d18d1c'); k.addColorStop(0.7, '#b8730f'); k.addColorStop(1, '#8a5209'); g.fillStyle = '#ffd670'; g.beginPath(); g.ellipse(x, y - 2.5, r * 0.94, r + 1.5, 0, 0, 7); g.fill(); g.fillStyle = k; g.beginPath(); g.ellipse(x, y, r * 0.92, r, 0, 0, 7); g.fill();
    } });
  },
  /** Czerwony wosk splywa z czubka jezorami, ku karkowi coraz nizej. */
  wax({ g, w, h, c, both }) {
    const edge = (off) => { const p = new Path2D(); p.moveTo(0, h); p.lineTo(0, h * 0.86 + off); let x = 0; for (const [wide, low] of [[0.05, 0.02], [0.035, 0.12], [0.05, 0.03], [0.04, 0.2], [0.055, 0.05], [0.035, 0.14], [0.05, 0.04], [0.045, 0.24], [0.05, 0.06], [0.04, 0.17], [0.05, 0.05]]) { const base = 0.86 - 0.14 * (x / 0.5), a = x * w, b = (x + wide) * w, y = (base - low) * h + off, up = (base - 0.015) * h + off; p.bezierCurveTo(a + (b - a) * 0.12, up, a + (b - a) * 0.08, y, (a + b) / 2, y); p.bezierCurveTo(b - (b - a) * 0.08, y, b - (b - a) * 0.12, up, b, up); x += wide; } p.lineTo(w * 0.51, h); p.closePath(); return p; };
    both(() => { g.fillStyle = 'rgba(90,48,4,.55)'; g.fill(edge(-5)); g.fillStyle = c.wosk; g.fill(edge(0)); });
  },
  /** Piana do golenia: zachodzace na siebie klaczki od karku do wysokosci v, ku tylowi wyzej o up. */
  foam({ g, c, at, both, side }, color, v, up) {
    const top = (deg) => v + up * Math.max(0, (deg - 60) / 120); side([[0, -0.1], [0, v - 0.04], ...[0, 30, 60, 90, 120, 150, 184].map((d) => [d, top(d) - 0.05]), [184, -0.1]], c[color]);
    both(() => { for (const [fill, drop, n] of [['#b9ccd6', -3, 1], [c[color], 2, 1], ['rgba(170,192,204,.5)', 26, 2], [c[color], 31, 2], ['rgba(170,192,204,.4)', 62, 3], [c[color], 67, 3]]) for (let i = 0; i < 30; i++) { const deg = i * 6.4 + 3 * rand(i + n * 40), r = 11 + 11 * rand(i * 3 + n * 40), [x, y] = at(deg, top(deg)); g.fillStyle = fill; g.beginPath(); g.arc(x, y - drop - 10 + 7 * rand(i * 5 + n), r, 0, 7); g.fill(); } });
  },
  /** Ogolony pas w pianie, a na jego koncu maszynka. */
  shave({ g, c, at, both, side }, id, color) {
    side([[134, -0.1], [131, 0.44], [163, 0.5], [166, -0.1]], c[color]);
    both((s) => { const [x, y] = at(147, 0.42); g.save(); g.translate(x, y); g.scale(s, -1); g.rotate(-0.05 * s); brand(g, id, 0, 20, 92, 118, { sign: true }); g.restore(); });
  },
  /** Rozbryzg: krople rozne co do wielkosci, od tylu ku przodowi coraz drobniejsze. */
  splash({ g, c, at, both }, color) {
    both(() => { g.fillStyle = c[color]; for (let i = 0; i < 70; i++) { const k = rand(i), deg = 128 - 74 * k * k, r = (1 - 0.8 * k) * (1.2 + 5.5 * rand(i + 0.5)), [x, y] = at(deg, 0.02 + 0.52 * rand(i + 0.9)); g.beginPath(); g.ellipse(x, y, r * 1.7, r, 0.5 * rand(i + 3), 0, 7); g.fill(); } });
  },
  /** Ogien z paleniska: jezyki od karku ku gorze, trzy barwy jedna w drugiej. */
  blaze({ g, c, at, both }, colors) {
    both(() => colors.forEach((color, n) => {
      const k = 1 - n * 0.3, tongues = 9, wide = 190 / tongues; g.fillStyle = c[color]; g.beginPath(); g.moveTo(...at(-4, -0.1)); g.lineTo(...at(-4, 0.16 * k));
      for (let i = 0; i < tongues; i++) { const d = i * wide - 4, rise = (0.24 + 0.05 * i * (i < 7 ? 1 : 0.86) + 0.13 * (rand(i * 3 + 2) - 0.5)) * k, low = (0.1 + 0.018 * i) * k, lean = d + wide * 1.02; g.bezierCurveTo(...at(d + wide * 0.02, rise * 0.62), ...at(d + wide * 0.62, rise * 0.7), ...at(lean, rise)); g.bezierCurveTo(...at(d + wide * 0.62, rise * 0.55), ...at(d + wide * 0.72, low), ...at(d + wide, low)); }
      g.lineTo(...at(188, -0.1)); g.fill();
    }));
  },
  /** Rosol: zlota zupa z okami, marchewka, natka i nitkami makaronu, nad nia jasny brzeg talerza. */
  broth({ g, c, at, both, side }) {
    const edge = (off) => [[0, -0.1], ...Array.from({ length: 20 }, (_, i) => [i * 10, 0.3 + 0.17 * Math.min(1, i / 16) + off]), [190, -0.1]]; side(edge(0.035), c.brzeg); side(edge(0), c.rosol);
    both(() => { g.save(); g.beginPath(); edge(-0.006).forEach((p, i) => (i ? g.lineTo(...at(...p)) : g.moveTo(...at(...p)))); g.clip(); g.lineCap = 'round';
      for (let i = 0; i < 11; i++) { const [x, y] = at(20 + 16 * i, 0.06 + 0.3 * rand(i + 60)); g.strokeStyle = '#fff0b8'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(x - 30, y); g.bezierCurveTo(x - 12, y + 34 * (rand(i) - 0.3), x + 8, y - 34 * rand(i + 9), x + 34, y + 16 * (rand(i + 4) - 0.5)); g.stroke(); }
      for (let i = 0; i < 46; i++) { const [x, y] = at(190 * rand(i + 0.1), 0.46 * rand(i + 0.6)), r = 3 + 12 * rand(i + 0.3) ** 2; g.fillStyle = 'rgba(255,215,102,.55)'; g.strokeStyle = '#ffe9a3'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(x, y, r * 1.1, r, 0, 0, 7); g.fill(); g.stroke(); }
      for (const [deg, v, r] of [[58, 0.12, 13], [96, 0.28, 15], [128, 0.1, 14], [160, 0.33, 16], [176, 0.08, 12]]) { const [x, y] = at(deg, v); g.fillStyle = c.marchew; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#ffa04a'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.047) * r * 0.5, y + Math.sin(k * 1.047) * r * 0.5, r * 0.15, 0, 7); g.fill(); } }
      g.fillStyle = c.natka; for (let i = 0; i < 26; i++) { const [x, y] = at(30 + 155 * rand(i + 0.45), 0.42 * rand(i + 0.77)); for (const t of [0, 2.1, 4.2]) { g.beginPath(); g.ellipse(x + Math.cos(t + i) * 3.6, y + Math.sin(t + i) * 3.6, 4, 2.2, t + i, 0, 7); g.fill(); } } g.restore(); });
  },
  /** Gwiazdy: drobne wszedzie, kilka duzych pieciokatnych. */
  stars({ g, c, at, both }, color) {
    both(() => { g.fillStyle = c[color]; for (let i = 0; i < 90; i++) { const [x, y] = at(184 * rand(i + 0.2), 0.94 * rand(i + 0.7)); g.globalAlpha = 0.35 + 0.6 * rand(i); g.beginPath(); g.arc(x, y, 0.8 + 1.5 * rand(i + 0.9), 0, 7); g.fill(); } g.globalAlpha = 1;
      for (const [deg, v, r] of [[60, 0.13, 11], [84, 0.3, 8], [102, 0.1, 15], [126, 0.32, 12], [140, 0.12, 9], [160, 0.28, 17], [176, 0.08, 11]]) { const [x, y] = at(deg, v); g.beginPath(); for (let k = 0; k < 10; k++) { const q = k % 2 ? r * 0.45 : r, t = 0.3 + deg + (k * Math.PI) / 5; g.lineTo(x + Math.sin(t) * q, y + Math.cos(t) * q); } g.fill(); } });
  },
  /** Karbowane chipsy sypia sie ku tylowi, pod nimi ciemniejsze fale jak na paczce. */
  crisps({ g, c, at, both }) {
    both(() => { g.strokeStyle = c.fala; g.lineWidth = 9; for (let r = 0; r < 8; r++) { g.beginPath(); for (let d = -4; d <= 188; d += 2) { const [x, y] = at(d, r * 0.075 - 0.02 + 0.022 * Math.sin(d * 0.21 + r)); if (d < -3) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
      for (const [deg, v, r, t] of [[40, 0.05, 13, 0.3], [62, 0.17, 17, 1.2], [84, 0.05, 20, 2.2], [96, 0.27, 19, 0.6], [116, 0.12, 25, 1.7], [134, 0.34, 23, 2.6], [150, 0.13, 27, 0.4], [168, 0.36, 26, 1.1], [180, 0.12, 24, 2.4]]) {
        const [x, y] = at(deg, v); g.save(); g.translate(x, y); g.rotate(t); const chip = new Path2D(); chip.ellipse(0, 0, r * 1.25, r * 0.92, 0, 0, 7); g.fillStyle = 'rgba(70,8,0,.35)'; g.save(); g.translate(2.5, -3); g.fill(chip); g.restore(); g.fillStyle = c.chips; g.fill(chip); g.clip(chip); g.strokeStyle = c.spiek; g.globalAlpha = 0.6; g.lineWidth = 2; for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(k * r * 0.23, -r); g.quadraticCurveTo(k * r * 0.23 + 4, 0, k * r * 0.23, r); g.stroke(); } g.globalAlpha = 0.9; g.lineWidth = 3; g.stroke(chip); g.restore(); } });
  },
  /** Pierog: jasne ciasto na gorze, na brzegu falbanka z odcisnietymi zakladkami. */
  dumpling({ g, w, h, c, at, both }) {
    const n = 21, low = (d) => 0.5 + 0.05 * Math.min(1, d / 150), edge = (off) => { const p = new Path2D(); p.moveTo(0, h * 1.02); p.lineTo(...at(-4.5, low(0) + off)); for (let i = 0; i < n; i++) { const a = -4.5 + i * 9.2, b = a + 9.2, [x, y] = at((a + b) / 2, low(a) + off - 0.085); p.quadraticCurveTo(x, y, ...at(b, low(b) + off)); } p.lineTo(w * 0.53, h * 1.02); p.closePath(); return p; };
    both(() => { g.fillStyle = 'rgba(6,38,22,.45)'; g.fill(edge(-0.014)); g.fillStyle = c.ciasto; g.fill(edge(0)); g.strokeStyle = c.cien; g.lineCap = 'round'; for (let i = 0; i <= n; i++) { const d = -4.5 + i * 9.2; g.lineWidth = 3.4; g.beginPath(); g.moveTo(...at(d, low(d) + 0.004)); g.quadraticCurveTo(...at(d + 1.4, low(d) + 0.04), ...at(d + 3.4, low(d) + 0.072)); g.stroke(); } g.lineWidth = 1.6; g.globalAlpha = 0.7; g.beginPath(); for (let d = -4; d <= 188; d += 4) { const [x, y] = at(d, low(d) + 0.092); if (d < 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); g.globalAlpha = 1; });
  },
  /** Krata jak na obrusie: jasny len, a na nim pasy w obie strony, na skrzyzowaniach ciemniejsze. */
  gingham({ g, c, at, both, side }) {
    side([[0, -0.1], [0, 0.4], [180, 0.52], [190, 0.52], [190, -0.1]], c.len);
    both(() => { const [x1] = at(188, 0), s = 23, line = (deg) => at(deg, 0.4 + (0.12 * Math.min(180, deg)) / 180); g.save(); g.beginPath(); g.moveTo(...at(-1, -0.1)); g.lineTo(...line(-1)); g.lineTo(...line(188)); g.lineTo(...at(188, -0.1)); g.clip(); g.fillStyle = c.krata; g.globalAlpha = 0.55; for (let x = 0; x < x1; x += 2 * s) g.fillRect(x, -30, s, 400); for (let y = -10; y < 320; y += 2 * s) g.fillRect(-10, y, x1 + 20, s); g.restore(); });
  },
  /** Peto kabanosow dookola, na granicy kraty. */
  sausages({ g, c, at, both }) {
    both(() => { g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i * 31.5 - 9, v = (d) => 0.4 + (0.12 * Math.max(0, Math.min(180, d))) / 180, p = [at(a, v(a)), at(a + 14, v(a + 14) - 0.035), at(a + 26.5, v(a + 26.5))]; for (const [color, wide, up] of [['rgba(50,8,4,.4)', 19, -3], [c.kabanos, 16, 0], [c.blask, 3.4, 4]]) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.moveTo(p[0][0], p[0][1] + up); g.quadraticCurveTo(p[1][0], p[1][1] + up, p[2][0], p[2][1] + up); g.stroke(); } } });
  },
  /** Paczka: falisty karton, tasma przez srodek, z tylu etykieta z kodem kreskowym i strzalki "ta strona do gory". */
  parcel({ g, w, c, at, both, top }) {
    both(() => { g.fillStyle = c.fala; g.globalAlpha = 0.35; for (let y = 0; y < 512; y += 9) g.fillRect(0, y, w / 2, 3); g.globalAlpha = 1; });
    top([[1.4, 0], [-1.7, 0], [-1.7, 0.2], [1.4, 0.2]], c.tasma); top([[1.4, 0.2], [-1.7, 0.2], [-1.7, 0.215], [1.4, 0.215]], '#ffb27d');
    both((s) => { const [x, y] = at(134, 0.2); g.fillStyle = '#f4f2ec'; g.fillRect(x - 62, y - 44, 124, 90); g.fillStyle = c.druk; for (let i = 0, p = x - 52; p < x + 50; i++) { const wide = 1.5 + 4 * rand(i + 5); g.fillRect(p, y - 34, wide, 42); p += wide + 2 + 2.5 * rand(i + 30); } g.fillRect(x - 52, y + 18, 60, 5); g.fillRect(x - 52, y + 29, 84, 5); g.fillStyle = c.tasma; g.fillRect(x + s * 40 - 9, y + 17, 18, 18);
      g.fillStyle = c.druk; for (const d of [86, 98]) { const [a, b] = at(d, 0.12); g.beginPath(); for (const [i, j] of [[0, 44], [13, 26], [5, 26], [5, 0], [-5, 0], [-5, 26], [-13, 26]]) g.lineTo(a + i, b + j); g.fill(); } const [a, b] = at(92, 0.09); g.fillRect(a - 36, b, 72, 6); });
  },
  /** Raster: kropki malejace od karku ku gorze. */
  dots({ g, c, at, both }, color) {
    both(() => { g.fillStyle = c[color]; for (let r = 0; r < 11; r++) for (let i = 0; i < 33; i++) { const [x, y] = at((i + (r % 2) * 0.5) * 5.6, 0.31 + r * 0.043); g.beginPath(); g.arc(x, y, 9.4 * (1 - r / 11.5), 0, 7); g.fill(); } });
  },
};

const R = [0.132, 0.113, 0.108], MID = 1.692, LOW = 1.55, TALL = 0.252; // skorupa z glowa.py: polosie, srodek, dol i wysokosc pola na teksturze
/** Miejsce widziane z gory -> [ulamek obwodu od przodu 0..0,5, wysokosc 0..1]. Za rownikiem (dalej niz 1) schodzi po boku w dol. */
export function zGory(x, y) {
  const k = Math.hypot(x, y), z = k <= 1 ? MID + R[2] * Math.sqrt(1 - k * k) : MID - (k - 1) * 0.14;
  return [Math.atan2(Math.max(y, 1e-4) * R[1], x * R[0]) / (2 * Math.PI), (z - LOW) / TALL];
}
/** Logo na wierzchu kasku, czytane z przodu. Tekstura zbiega sie tam w punkt, wiec kazdy jej punkt bierze barwe z miejsca, w ktorym lezy widziany z gory. x: srodek, tyle m przed czubkiem (na samym czubku tekstura jest za rzadka), wide: szerokosc w m. */
function crown(g, w, h, id, { x = 0.066, wide = 0.165, ink, sign = false }) {
  const flat = document.createElement('canvas'), scale = 5200, W = (flat.width = Math.ceil(wide * scale) + 8), H = (flat.height = sign ? W : Math.ceil(0.034 * scale)), f = flat.getContext('2d', { willReadFrequently: true }); brand(f, id, W / 2, H / 2, W - 8, H - 8, { ink, sign });
  const from = f.getImageData(0, 0, W, H).data, tall = Math.round(h * 0.32), out = g.createImageData(w, tall), last = (W * H - 1) * 4, half = 2;
  for (let j = 0; j < tall; j++) { const k = Math.sqrt(Math.max(0, 1 - ((LOW + TALL * (1 - (j + 0.5) / h) - MID) / R[2]) ** 2)); for (let i = 0; i < w; i++) {
    const a = ((i + 0.5) / w - 0.5) * 2 * Math.PI, q = Math.atan2(Math.sin(a) / R[1], Math.cos(a) / R[0]), u = Math.sin(q) * k * R[1] * scale + W / 2, v = (x - Math.cos(q) * k * R[0]) * -scale + H / 2; if (Math.cos(q) < 0 && x > 0.08) continue;
    if (u < half || v < half || u >= W - half || v >= H - half) continue; const s = [0, 0, 0, 0]; for (const du of [-half, 0, half]) for (const dv of [-half, 0, half]) { const at = Math.min(last, (Math.floor(v + dv) * W + Math.floor(u + du)) * 4), al = from[at + 3]; s[3] += al; for (let n = 0; n < 3; n++) s[n] += from[at + n] * al; }
    if (s[3]) { const at = (j * w + i) * 4; for (let n = 0; n < 3; n++) out.data[at + n] = s[n] / s[3]; out.data[at + 3] = s[3] / 9; }
  } }
  const warp = document.createElement('canvas'); warp.width = w; warp.height = tall; warp.getContext('2d').putImageData(out, 0, 0); g.drawImage(warp, 0, 0);
}
/** Skorupa kasku na calej teksturze: obwod na szerokosc, przod w srodku, czubek na dole (uklad glTF bez odwracania). front: sponsor na czole, null to znak gry; mark: sponsor nad paskiem gogli. */
export function drawKask(g, w, h, art, { top, trim, country = 'POL', front = null, mark = null }) {
  const c = { ...paleta(top, trim), ...art.barwy }, ground = art.ground; front ??= art.front ?? null; mark ??= art.mark ?? null;
  g.save(); g.translate(0, h); g.scale(1, -1);
  if (Array.isArray(ground)) { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0.1, c[ground[0]]); k.addColorStop(0.95, c[ground[1]]); g.fillStyle = k; } else g.fillStyle = c[ground];
  g.fillRect(0, 0, w, h);
  const both = (draw) => { for (const s of [-1, 1]) { g.save(); g.translate(w / 2, 0); g.scale(s, 1); draw(s); g.restore(); } }, at = (deg, v) => [(deg / 360) * w, v * h];
  const outline = (points, curved) => {
    const path = new Path2D(); if (!curved) { points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath(); return path; }
    const n = points.length, mid = (i) => { const p = points[i % n], q = points[(i + 1) % n]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }; path.moveTo(...mid(0)); for (let i = 1; i <= n; i++) path.quadraticCurveTo(...points[i % n], ...mid(i)); return path;
  };
  /** Wielokat na boku, na obu stronach naraz. Bez barwy oddaje sam obrys do przyciecia. */
  const side = (points, color, curved) => {
    const one = outline(points.map(([deg, v]) => at(deg, v)), curved); if (color) { both(() => { g.fillStyle = color; g.fill(one); }); return null; }
    const all = new Path2D(); for (const s of [-1, 1]) all.addPath(one, new DOMMatrix([s, 0, 0, 1, w / 2, 0])); return all;
  };
  /** Wielokat widziany z gory: krawedzie dzielone gesto, bo na teksturze sa krzywe. */
  const overhead = (points, color, curved) => {
    const fine = [], n = points.length, p = curved ? points.flatMap((a, i) => { const b = points[(i + 1) % n], z = points[(i + n - 1) % n]; return i === 0 || i === n - 1 ? [a] : [[a[0] * 0.75 + z[0] * 0.25, a[1] * 0.75 + z[1] * 0.25], [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]]; }) : points;
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.035)); for (let k = 0; k < steps; k++) { const [u, v] = zGory(a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps); fine.push([u * w, v * h]); } });
    const path = outline(fine); both(() => { g.fillStyle = color; g.fill(path); });
  };
  const kit = { g, w, h, c, country, both, at, side, top: overhead };
  for (const [shape, ...data] of art.layers) DRAW[shape](kit, ...data);
  g.restore();
  // znaki: czolo i boki nad paskiem gogli
  const y = h * 0.245;
  if (front) { g.fillStyle = MARKI[front].back; g.beginPath(); g.roundRect(w / 2 - 98, y - 25, 196, 50, 8); g.fill(); brand(g, front, w / 2, y, 172, 34, { squeeze: 1.2 }); }
  else { if (art.plate) { g.fillStyle = c[art.plate]; g.beginPath(); g.roundRect(w / 2 - 100, y - 24, 200, 48, 10); g.fill(); } logo(g, w / 2, y, 168, art.ink ? c[art.ink] : '#c8102e'); }
  if (art.czubek) crown(g, w, h, art.front, art.czubek);
  if (art.boki) { const { deg, v, wide = 200, tall = 44, tilt = 0, ink } = art.boki; for (const s of [-1, 1]) { g.save(); g.translate(w / 2 + (s * deg * w) / 360, h * (1 - v)); g.rotate(-s * tilt); brand(g, art.front, 0, 0, wide, tall, { ink, squeeze: 1.1 }); g.restore(); } } else if (mark) for (const s of [-1, 1]) { const m = MARKI[mark]; g.fillStyle = m.back; g.beginPath(); g.roundRect(w / 2 + s * w * 0.235 - 62, h * 0.335 - 17, 124, 34, 6); g.fill(); brand(g, mark, w / 2 + s * w * 0.235, h * 0.335, 108, 22, { squeeze: 1.15 }); }
}
