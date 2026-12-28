// Wzory kaskow jako dane, tak jak narty. Barwy bierze gracz: A to barwa kasku, B to jego tyl. Nowy wzor to jeden wpis tutaj: ustawienia i stawka rywali biora go same.
import { drawFlag } from './flagi.js';
import { MARKI } from './marki.js';
import { brand, logo } from './pismo.js';

/**
 * ground: barwa calej skorupy albo [dol, gora], finish: lakier, mat, metal albo karbon, ink: barwa znaku na czole (gdy nie czerwony), layers: warstwy od spodu, kazda [ksztalt z DRAW, ...dane].
 * Barwy: A, B od gracza, a, b jasniejsze, D, E ciemniejsze, W biala, K czarna, G tlo, ktore zawsze odcina sie od A.
 * Kask sponsora ma own: true, front (deska na czole), barwy: wlasna palete dopisana do tej wyzej, boki: duze logo na obu bokach { deg, v, wide, tall, tilt } i czubek: logo na wierzchu, czytane z przodu, { x: ile m przed czubkiem, wide: m, sign: sam znak }. ink: barwa calego logo, bez niej jak w marki.js.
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
  { id: 'pigsqueal', name: 'Pig Squeal', ground: 'W', front: 'pigsqueal', own: true, barwy: { las: '#00573a', mech: '#003d29', roz: '#d9386a' }, boki: { deg: 94, v: 0.76, wide: 280, tall: 60 }, czubek: { sign: true, wide: 0.092, x: 0.074 }, layers: [['side', 'roz', [[0, 0], [30, 0], [74, 0.3], [180, 0.47], [180, 0]]], ['side', 'W', [[0, 0], [36, 0], [78, 0.265], [180, 0.435], [180, 0]]], ['side', 'las', [[0, 0], [41, 0], [81, 0.235], [180, 0.405], [180, 0]]], ['side', 'mech', [[0, 0], [70, 0], [104, 0.12], [180, 0.21], [180, 0]]]] },
  { id: 'dzokerek', name: 'Dżokerek', ground: 'maszyna', front: 'dzokerek', own: true, barwy: { maszyna: '#ffb800', smar: '#141414' }, boki: { deg: 94, v: 0.76, tall: 64 }, czubek: { sign: true, wide: 0.084, x: 0.072, ink: '#141414' }, layers: [['side', 'smar', [[0, 0], [34, 0], [76, 0.2], [180, 0.32], [180, 0]]], ['hazard', 'smar', 'maszyna']] },
  { id: 'lakukaracza', name: 'Lakukaracza', ground: ['laguna', 'glebia'], front: 'lakukaracza', own: true, barwy: { laguna: '#009398', glebia: '#00555b', krem: '#fff3d6', zloto: '#ffc233' }, boki: { deg: 94, v: 0.76 }, czubek: { sign: true, wide: 0.105, x: 0.06 }, layers: [['swash', 'zloto', 0.04], ['swash', 'krem', 0]] },
  { id: 'paczkora', name: 'Paczkora', ground: 'K', finish: 'mat', front: 'paczkora', own: true, barwy: { pomarancz: '#ff6a13' }, boki: { deg: 94, v: 0.76 }, czubek: { wide: 0.14 }, layers: [['side', 'pomarancz', [[0, 0], [16, 0], [64, 0.5], [180, 0.58], [180, 0]]]] },
  { id: 'granvolt', name: 'Granvolt', ground: 'K', front: 'granvolt', own: true, barwy: { prad: '#e4002b' }, boki: { deg: 94, v: 0.76 }, czubek: { wide: 0.13 }, layers: [['side', 'W', [[0, 0], [28, 0], [66, 0.22], [180, 0.34], [180, 0]]], ['side', 'prad', [[24, 0.02], [98, 0.44], [92, 0.27], [180, 0.52], [180, 0.36], [106, 0.12], [112, 0.27]]]] },
  { id: 'kafetora', name: 'Kafetora', ground: 'palona', finish: 'metal', front: 'kafetora', own: true, barwy: { palona: '#3b1d12', pianka: '#f6e9d8', karmel: '#d79a4a' }, boki: { deg: 94, v: 0.76 }, czubek: { wide: 0.13 }, layers: [['swash', 'karmel', 0.05], ['swash', 'pianka', 0.012]] },
  { id: 'telvika', name: 'Telvika', ground: ['fiolet', 'purpura'], front: 'telvika', own: true, barwy: { fiolet: '#7a2fd0', purpura: '#3f1180', bursztyn: '#ffb000' }, boki: { deg: 94, v: 0.76 }, czubek: { wide: 0.13 }, layers: [['side', 'bursztyn', [[112, 0], [122, 0], [146, 0.56], [180, 0.62], [180, 0.55], [152, 0.5]]], ['side', 'W', [[128, 0], [180, 0], [180, 0.49], [157, 0.45]]]] },
  { id: 'kvikla', name: 'Kvikla', ground: 'W', front: 'kvikla', own: true, barwy: { szafir: '#0a63b8', noc: '#073f78', slonce: '#ffe04a' }, boki: { deg: 94, v: 0.76, ink: '#0a63b8' }, czubek: { wide: 0.12, ink: '#0a63b8' }, layers: [['side', 'szafir', [[0, 0], [24, 0], [60, 0.4], [180, 0.52], [180, 0]]], ['side', 'noc', [[52, 0], [180, 0], [180, 0.3], [84, 0.2]]], ['side', 'slonce', [[60, 0.4], [180, 0.52], [180, 0.56], [60, 0.43]]]] },
  { id: 'enelvo', name: 'Enelvo', ground: 'W', finish: 'mat', front: 'enelvo', own: true, barwy: { lisc: '#3fa535', bor: '#1b3a2c' }, boki: { deg: 94, v: 0.76 }, czubek: { wide: 0.13 }, layers: [['swash', 'lisc', 0.06], ['swash', 'bor', 0]] },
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
  /** Pas ostrzegawczy jak na maszynach budowlanych: ukosne pola nad ciemnym tylem. */
  hazard({ c, side }, dark, bright) {
    const low = (deg) => (deg < 76 ? 0.2 * Math.max(0, deg - 34) / 42 : 0.2 + (0.12 * (deg - 76)) / 104), strip = (a, b, color) => side([[a, low(a)], [b, low(b)], [b + 7, low(b + 7) + 0.105], [a + 7, low(a + 7) + 0.105]], c[color]);
    for (let d = 40, i = 0; d < 186; d += 9.5, i++) strip(d, d + 9.5, i % 2 ? dark : bright);
    side([[40, 0.03], [47, 0.17], [76, 0.32], [180, 0.44], [180, 0.425], [76, 0.305]], c[dark]);
  },
  /** Fala od skroni do karku, up: o ile wyzej. */
  swash({ g, w, h, c, at, both }, color, up) {
    both(() => { g.fillStyle = c[color]; g.beginPath(); g.moveTo(...at(24 - 60 * up, -0.02)); g.bezierCurveTo(...at(58 - 60 * up, 0.02 + up * 0.5), ...at(74, 0.42 + up), ...at(118, 0.31 + up)); g.bezierCurveTo(...at(146, 0.24 + up), ...at(160, 0.42 + up), ...at(186, 0.47 + up)); g.lineTo(w * 0.52, -0.02 * h); g.fill(); });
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
  if (art.boki) { /* kask sponsora: zamiast deski na czole duzy nadruk na wierzchu */ }
  else if (front) { g.fillStyle = MARKI[front].back; g.beginPath(); g.roundRect(w / 2 - 98, y - 25, 196, 50, 8); g.fill(); brand(g, front, w / 2, y, 172, 34, { squeeze: 1.2 }); }
  else { if (art.plate) { g.fillStyle = c[art.plate]; g.beginPath(); g.roundRect(w / 2 - 100, y - 24, 200, 48, 10); g.fill(); } logo(g, w / 2, y, 168, art.ink ? c[art.ink] : '#c8102e'); }
  if (art.czubek) crown(g, w, h, art.front, art.czubek);
  if (art.boki) { const { deg, v, wide = 262, tall = 62, tilt = 0, ink } = art.boki; for (const s of [-1, 1]) { g.save(); g.translate(w / 2 + (s * deg * w) / 360, h * (1 - v)); g.rotate(-s * tilt); brand(g, art.front, 0, 0, wide, tall, { ink, squeeze: 1.1 }); g.restore(); } } else if (mark) for (const s of [-1, 1]) { const m = MARKI[mark]; g.fillStyle = m.back; g.beginPath(); g.roundRect(w / 2 + s * w * 0.235 - 62, h * 0.335 - 17, 124, 34, 6); g.fill(); brand(g, mark, w / 2 + s * w * 0.235, h * 0.335, 108, 22, { squeeze: 1.15 }); }
}
