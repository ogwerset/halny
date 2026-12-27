// Ruch maskotki policzony z gory: z kluczy powstaje cel, a sprezyny, stawiane kroki i rozbujana gabka robia z niego ruch z masa. Czyste liczenie, bez rysowania i bez losowania.
// Uklad: srodek to skoczek po zatrzymaniu, a osie sa jego: przod, gora, w lewo. Maskotka przychodzi z jego lewej strony. Rysuje ja world/night/maskotka.js, a skoczek (jumper/moods.js) bierze stad, gdzie sa jej dlonie.
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const STOI = 3.35, KONIEC = 13, RATE = 60; // s na zegarze spotkania: skoczek staje, ruch sie konczy; klatek na s
/** Gdzie czeka: m przed skoczkiem (w jego przod) i na lewo, liczone od typowego miejsca, w ktorym staje. */
export const DOM = [-3.55, 6.3];

/**
 * Kazdy numer: at: dokad biegnie [przod, lewo], run: [start, koniec] biegu, turn: jak obraca sie potem ([s, kat]: 0 patrzy na skoczka, dodatnie w strone kamer),
 * step: przesuniecia po przybiegnieciu [[s, przod, lewo]], keys: przebiegi [[s, wartosc]], L i R: dlonie w ukladzie maskotki [[s, [przod, gora, bok]]], hold: jak mocno dlon trzyma sie skoczka [[s, L, R, co]].
 */
const OPEN = [0.34, 1.42, 0.6], SIDE = [0.1, 0.92, 0.5], UP = [0.12, 1.98, 0.42], BELLY = [0.36, 0.98, 0.14];
/** Machanie do trybun: n ruchow od chwili a, na koncu ruch sie nie urywa, tylko przechodzi w spoczynek (zyje dalej w pozaMaskotki). */
const macha = (a, n) => Array.from({ length: n }, (_, i) => [a + i * 0.36, i % 2 ? [0.12, 1.98, 0.3] : [0.12, 1.92, 0.62]]);
export const NUMERY = {
  // uscisk, kolysanie i poklepywanie po plecach, a potem reka skoczka w gore jak po wygranej walce
  uscisk: {
    at: [-0.06, 0.64], run: [0.95, 3.72], turn: [[3.7, 0], [6.55, 0], [7.15, 1.15]], step: [[6.5, -0.06, 0.64], [7.2, 0, 0.84]],
    keys: {
      lean: [[0, 0.05], [0.72, 0.05], [0.9, -0.16], [1.2, -0.24], [3.1, -0.16], [3.5, 0.06], [3.78, -0.2], [4.1, -0.1], [6.5, -0.1], [6.8, 0.05], [7.6, 0.06], [12.5, 0.04]],
      roll: [[3.9, 0], [4.35, 0.085], [4.95, -0.085], [5.55, 0.085], [6.15, -0.07], [6.6, 0], [7.4, -0.05], [8.2, 0.05], [9, -0.05], [9.6, 0]],
      squash: [[0.6, 0], [0.86, -0.13], [1.02, 0.05], [1.3, 0], [3.68, 0], [3.86, -0.07], [4.2, 0], [6.6, 0], [7.2, -0.08], [7.42, 0.06], [7.7, 0], [9.5, 0], [9.66, -0.09], [9.82, 0.06], [10.3, -0.09], [10.46, 0.06], [10.95, -0.09], [11.1, 0.06], [11.6, 0]],
      hop: [[9.68, 0], [9.9, 0.2], [10.14, 0], [10.34, 0], [10.55, 0.2], [10.79, 0], [10.99, 0], [11.2, 0.2], [11.44, 0]],
    },
    L: [[0, SIDE], [0.35, UP], [0.8, UP], [0.98, SIDE], [2.9, SIDE], [3.3, OPEN], [3.66, OPEN], [3.95, [0.62, 1.32, 0.02]], [6.5, [0.62, 1.32, 0.02]], [6.8, [0.3, 1.1, 0.5]], [7.5, [0.12, 1.9, 0.5]], [9.5, [0.12, 1.98, 0.44]], [11.3, UP], ...macha(11.6, 4)],
    R: [[0, SIDE], [0.42, UP], [0.8, UP], [0.98, SIDE], [2.9, SIDE], [3.3, OPEN], [3.66, OPEN], [3.95, [0.62, 1.28, -0.02]], [6.5, [0.62, 1.28, -0.02]], [6.85, [0.25, 1.15, 0.42]], [7.4, UP], [11.3, UP], [11.9, [0.12, 0.98, 0.5]]],
    hold: [[3.62, 0, 0], [3.92, 1, 1], [6.42, 1, 1], [6.7, 0, 0], [6.85, 0, 0, 'reka'], [7.1, 0, 1, 'reka'], [9.4, 0, 1, 'reka'], [9.62, 0, 0, 'reka']],
  },
  // piatka z rozbiegu, taniec biodrami i zdjecie z reka na ramieniu
  piatka: {
    at: [0.12, 1.12], run: [0.95, 3.7], turn: [[4.55, 0], [5.2, 0.95], [8.4, 0.95], [9.4, 1.2]], step: [[4.5, 0.12, 1.12], [5.1, 0.05, 1.3], [8.4, 0.05, 1.3], [9.75, 0, 0.78]],
    keys: {
      lean: [[0, 0.05], [0.72, 0.05], [0.9, -0.16], [1.2, -0.24], [3.1, -0.14], [3.6, -0.03], [4.02, 0.08], [4.3, 0], [4.8, 0.02], [9.3, 0.02]],
      roll: [[4.9, 0], ...Array.from({ length: 9 }, (_, i) => [5.2 + i * 0.4, i % 2 ? -0.16 : 0.16]), [9, 0], [9.6, 0.09], [12, 0.07]],
      twist: [[3.6, 0], [3.95, -0.3], [4.14, 0.34], [4.5, 0], [5.0, 0], ...Array.from({ length: 9 }, (_, i) => [5.2 + i * 0.4, i % 2 ? 0.2 : -0.2]), [9, 0]],
      squash: [[0.6, 0], [0.86, -0.13], [1.02, 0.05], [1.3, 0], [3.7, 0], [3.92, -0.09], [4.1, 0.07], [4.4, -0.05], [4.7, 0], ...Array.from({ length: 18 }, (_, i) => [5.2 + i * 0.2, i % 2 ? 0.045 : -0.065]), [9, 0]],
      hop: [[3.94, 0], [4.12, 0.12], [4.32, 0]],
    },
    L: [[0, SIDE], [0.35, UP], [0.8, UP], [0.98, SIDE], [3.3, SIDE], [3.9, [0.3, 1.2, 0.5]], [4.4, SIDE], [4.95, [0.3, 1.25, 0.3]], ...Array.from({ length: 9 }, (_, i) => [5.2 + i * 0.4, i % 2 ? [0.34, 1.02, 0.34] : [0.3, 1.52, 0.42]]), [8.9, SIDE], [9.5, UP], ...macha(9.8, 9)],
    R: [[0, SIDE], [0.42, UP], [0.8, UP], [0.98, SIDE], [3.2, SIDE], [3.7, [-0.1, 1.86, 0.42]], [3.98, [-0.12, 1.9, 0.42]], [4.14, [0.52, 1.72, 0.12]], [4.36, [0.4, 1.5, 0.2]], [4.7, SIDE], [4.95, [0.3, 1.25, 0.3]], ...Array.from({ length: 9 }, (_, i) => [5.2 + i * 0.4, i % 2 ? [0.3, 1.52, 0.42] : [0.34, 1.02, 0.34]]), [9.2, SIDE], [9.8, [0.05, 1.35, 0.6]], [13, [0.05, 1.35, 0.6]]],
    hold: [[4.0, 0, 0, 'piatka'], [4.12, 0, 1, 'piatka'], [4.2, 0, 1, 'piatka'], [4.32, 0, 0, 'piatka'], [9.4, 0, 0, 'ramie'], [9.95, 0, 1, 'ramie'], [12.6, 0, 1, 'ramie']],
  },
  // na ostatnich metrach nogi uciekaja jej do przodu: siada, jedzie na pupie pod same narty, wstaje i dopiero wtedy przytula
  poslizg: {
    at: [-0.06, 0.64], run: [0.95, 4.0], slip: [2.75, 5.25], turn: [[4, 0], [8.35, 0], [9.0, 1.15]], step: [[4.0, 0.06, 1.25], [5.2, 0.06, 1.25], [5.75, -0.06, 0.64], [8.3, -0.06, 0.64], [9.2, 0, 0.92]], stop: [0.06, 1.25],
    keys: {
      lean: [[0, 0.05], [0.72, 0.05], [0.9, -0.16], [1.2, -0.24], [2.7, -0.2], [2.95, 0.5], [3.2, 0.42], [3.7, 0.34], [4.1, 0.1], [4.45, 0.16], [4.7, -0.34], [5.1, -0.12], [5.6, -0.04], [5.8, -0.18], [6.1, -0.1], [8.2, -0.1], [8.6, 0.04], [12, 0.04]],
      roll: [[2.8, 0], [3.1, 0.14], [3.5, -0.1], [3.9, 0], [4.1, 0], [4.24, 0.13], [4.38, -0.13], [4.52, 0.1], [4.66, 0], [5.9, 0], [6.4, 0.085], [7, -0.085], [7.6, 0.085], [8.2, 0], [9.2, -0.05], [10, 0.05], [10.8, 0]],
      sit: [[2.8, 0], [3.1, 0.46], [3.24, 0.4], [3.36, 0.45], [4.55, 0.45], [5.05, 0]],
      squash: [[0.6, 0], [0.86, -0.13], [1.02, 0.05], [1.3, 0], [3.05, 0], [3.14, -0.16], [3.34, 0.05], [3.6, 0], [4.5, -0.05], [5, 0.04], [5.3, 0], [9.5, 0], [9.66, -0.09], [9.82, 0.06], [10.3, -0.09], [10.46, 0.06], [10.95, 0]],
      hop: [[9.68, 0], [9.9, 0.18], [10.14, 0], [10.34, 0], [10.55, 0.18], [10.79, 0]],
    },
    L: [[0, SIDE], [0.35, UP], [0.8, UP], [0.98, SIDE], [2.75, SIDE], [2.98, [0.25, 1.95, 0.6]], [3.3, [0.2, 1.5, 0.75]], [3.8, [0.3, 1.3, 0.62]], [4.1, [0.2, 1.5, 0.22]], [4.5, [-0.05, 0.62, 0.52]], [4.95, [0.15, 0.7, 0.5]], [5.35, OPEN], [5.65, OPEN], [5.95, [0.62, 1.32, 0.02]], [8.1, [0.62, 1.32, 0.02]], [8.5, [0.3, 1.1, 0.5]], [9.1, [0.12, 1.9, 0.5]], ...macha(9.4, 5)],
    R: [[0, SIDE], [0.42, UP], [0.8, UP], [0.98, SIDE], [2.75, SIDE], [2.95, [0.1, 1.98, 0.6]], [3.3, [-0.1, 1.4, 0.78]], [3.8, [0.2, 1.35, 0.66]], [4.1, [0.2, 1.52, 0.2]], [4.5, [-0.05, 0.62, 0.52]], [4.95, [0.15, 0.7, 0.5]], [5.35, OPEN], [5.65, OPEN], [5.95, [0.62, 1.28, -0.02]], [8.1, [0.62, 1.28, -0.02]], [8.5, [0.25, 1.15, 0.42]], [9.2, UP], [10.9, UP], [11.5, [0.12, 0.98, 0.5]]],
    hold: [[5.62, 0, 0], [5.95, 1, 1], [8.05, 1, 1], [8.35, 0, 0]],
  },
  // wiadro: zamach oburacz zza biodra, chlust, zagladanie do pustego i smiech z trzymaniem sie za brzuch
  oblewa: {
    at: [0.05, 1.86], run: [0.95, 3.5], turn: [[6.2, 0], [6.8, 0.5], [9.6, 0.5], [10.1, 1.1]], step: [[4.55, 0.05, 1.86], [4.95, 0.06, 2.08], [13, 0.06, 2.08]],
    keys: {
      lean: [[0, 0.05], [0.9, -0.1], [1.2, -0.2], [3.2, -0.1], [3.55, 0.02], [4.02, 0.2], [4.3, -0.3], [4.62, -0.12], [5.0, 0.06], [5.35, -0.26], [6.0, -0.26], [6.3, 0.16], ...Array.from({ length: 12 }, (_, i) => [6.5 + i * 0.22, i % 2 ? 0.18 : 0.05]), [9.3, 0.04]],
      twist: [[3.5, 0], [4.0, 0.62], [4.32, -0.3], [4.8, 0], [9, 0]],
      roll: [[6.2, 0], [6.6, 0.07], [7.4, -0.07], [8.2, 0.07], [9, 0]],
      squash: [[0.6, 0], [0.86, -0.1], [1.02, 0.04], [1.3, 0], [3.7, 0], [4.02, -0.1], [4.3, 0.07], [4.7, 0], ...Array.from({ length: 14 }, (_, i) => [6.4 + i * 0.22, i % 2 ? 0.05 : -0.05]), [9.7, 0], [9.9, -0.09], [10.06, 0.06], [10.5, 0]],
      hop: [[9.92, 0], [10.12, 0.18], [10.36, 0]],
      pail: [[3.6, 0], [4.02, -0.55], [4.2, 0.4], [4.34, 1.75], [4.75, 1.9], [5.15, 1.1], [5.4, 0.95], [6.0, 0.95], [6.3, 0], [13, 0]],
    },
    L: [[0, SIDE], [0.35, [0.3, 1.5, 0.4]], [0.9, SIDE], [3.4, SIDE], [3.75, [0.3, 0.8, -0.08]], [4.02, [0.08, 0.74, -0.24]], [4.3, [0.66, 1.2, -0.02]], [4.6, [0.6, 1.4, 0.2]], [5.1, [0.4, 1.2, 0.3]], [5.4, [0.5, 1.0, 0.14]], [6.0, [0.5, 1.0, 0.14]], [6.3, BELLY], ...Array.from({ length: 6 }, (_, i) => [6.6 + i * 0.44, i % 2 ? [0.36, 1.02, 0.12] : [0.36, 0.94, 0.14]]), [9.3, BELLY], [9.8, UP], ...macha(10.1, 8)],
    R: [[0, SIDE], [0.3, [0.2, 0.8, 0.5]], [3.4, [0.14, 0.78, 0.5]], [3.75, [0.12, 0.92, 0.42]], [4.02, [-0.3, 0.98, 0.5]], [4.18, [0.3, 1.0, 0.36]], [4.32, [0.68, 1.42, 0.12]], [4.6, [0.62, 1.52, 0.12]], [5.1, [0.42, 1.2, 0.2]], [5.4, [0.46, 1.3, 0.1]], [6.0, [0.46, 1.3, 0.1]], [6.3, [0.1, 0.8, 0.5]], [13, [0.08, 0.78, 0.52]]],
    hold: [],
  },
};
export const CHLUST = 4.24, TRAFIA = 4.46; // s: ser opuszcza wiadro i dolatuje do skoczka
/** Chwila, w ktorej zaczyna sie dotyk albo klasniecie, do dzwiekow i do ruchu skoczka. */
export const DOTYK = { uscisk: [3.82, 6.55], piatka: [4.14, 4.3], poslizg: [5.85, 8.2], oblewa: [TRAFIA, 9] };

const NAMES = ['x', 'z', 'yaw', 'y', 'lean', 'roll', 'twist', 'squash', 'bendX', 'bendZ', 'pail', 'free', 'holdL', 'holdR', 'sit',
  ...['L', 'R'].flatMap((s) => ['x', 'y', 'z'].map((a) => `hand${s}${a}`)), ...['L', 'R'].flatMap((s) => ['x', 'y', 'z', 'yaw', 'tip', 'free'].map((a) => `foot${s}${a}`))];
export const KANALY = Object.fromEntries(NAMES.map((n, i) => [n, i])), ILE = NAMES.length;

/** Wartosc przebiegu w chwili t: miedzy kluczami miekko, przed pierwszym i po ostatnim stoi. */
export function key(list, t) {
  if (t <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (t < list[i][0]) { const [a, p] = list[i - 1], [b, q] = list[i], k = smooth((t - a) / (b - a)); return Array.isArray(p) ? p.map((v, n) => mix(v, q[n], k)) : mix(p, q, k); }
  return list.at(-1)[1];
}
/** Sprezyna z tlumieniem z, jeden krok. s: [polozenie, predkosc] */
const pull = (s, to, w, z, dt) => { s[1] += (w * w * (to - s[0]) - 2 * z * w * s[1]) * dt; s[0] += s[1] * dt; return s[0]; };
const near = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d; };

/** Droga biegu: krzywa od domu, na koncu prosto na skoczka. k: jaka czesc drogi (0-1). -> [przod, lewo] */
function road(to, k) { const mid = [to[0], to[1] + 2.6], a = (1 - k) ** 2, b = 2 * k * (1 - k), c = k * k; return [a * DOM[0] + b * mid[0] + c * to[0], a * DOM[1] + b * mid[1] + c * to[1]]; }
/** Predkosc biegu: rozped, rowno, hamowanie. Zwraca przebyta czesc drogi. */
const pace = (k) => { const a = 0.2, b = 0.16, top = 1 / (1 - a / 2 - b / 2); k = clamp(k, 0, 1); return k < a ? (top * k * k) / (2 * a) : k < 1 - b ? top * (k - a / 2) : 1 - (top * (1 - k) ** 2) / (2 * b); };

/** Liczy caly numer klatka po klatce. -> Float32Array [klatka][kanal] */
export function policz(name) {
  const N = NUMERY[name], many = Math.ceil(KONIEC * RATE) + 1, out = new Float32Array(many * ILE), SUB = 4, dt = 1 / RATE / SUB, end = N.stop ?? N.at, K = N.keys, zero = [[0, 0]];
  const go = (t) => (t < N.run[1] ? road(end, pace((t - N.run[0]) / (N.run[1] - N.run[0]))) : key(N.step?.map(([s, a, b]) => [s, [a, b]]) ?? [[0, end]], t));
  // uklad: przod skoczka to +x, lewo to +z w tej tablicy; yaw: kat, o ktory trzeba obrocic os x maskotki
  const face = (t) => { const turn = N.turn ? key(N.turn, t) : 0; return Math.PI + Math.PI / 2 + turn; }; // 3/2 pi: patrzy w -z, czyli prosto na skoczka
  const spring = {}, S = (n, to, w, z) => pull((spring[n] ??= [to, 0]), to, w, z, dt), [x0, z0] = go(0); let was = [x0, z0], vel = [0, 0], yaw = [Math.atan2(0 - z0, 0 - x0), 0], phase = 0, turnV = 0, lastLean = 0, leanV = 0; const homeYaw = yaw[0];
  const feet = [-1, 1].map((s) => ({ s, at: [x0 + Math.sin(yaw[0]) * 0.19 * s, z0 - Math.cos(yaw[0]) * 0.19 * s], from: null, p: 1, yaw: yaw[0], yaw0: yaw[0], y: 0, tip: 0, T: 0.3 })); let last = 1;
  for (let i = 0; i < many; i++) {
    for (let u = 0; u < SUB; u++) {
      const t = (i + u / SUB) / RATE, p = go(t), v = [(p[0] - was[0]) / dt, (p[1] - was[1]) / dt], fast = Math.hypot(...v), acc = [(v[0] - vel[0]) / dt, (v[1] - vel[1]) / dt]; was = p; vel = v;
      const slip = N.slip && t > N.slip[0] && t < N.slip[1], running = t < N.run[1] && fast > 0.5, run = clamp(fast / 2.6, 0, 1) * (t < N.run[1] && !slip ? 1 : 0);
      const want = t < N.run[0] - 0.15 ? homeYaw : running && !slip && t < N.run[1] - 0.5 ? Math.atan2(v[1], v[0]) : face(t); pull(yaw, near(yaw[0], want), 11, 0.85, dt);
      const c = Math.cos(yaw[0]), s = Math.sin(yaw[0]), ahead = acc[0] * c + acc[1] * s, aside = acc[0] * s - acc[1] * c;
      // kroki: stopa stoi, dopoki cialo nie odejdzie za daleko, potem przenosi sie przed nie
      for (const f of feet) {
        const T = mix(0.3, 0.19, run), rest = [p[0] + s * 0.19 * f.s, p[1] - c * 0.19 * f.s], lead = [rest[0] + v[0] * T * 0.72, rest[1] + v[1] * T * 0.72], other = feet[f.s < 0 ? 1 : 0];
        if (slip) { f.at = rest; f.p = 1; f.y = 0; f.yaw = yaw[0]; } else if (f.p < 1) {
          f.p = Math.min(1, f.p + dt / f.T); const k = smooth(f.p), left = f.T * (1 - f.p), to = [rest[0] + v[0] * (left + f.T * 0.6), rest[1] + v[1] * (left + f.T * 0.6)];
          f.at = [mix(f.from[0], to[0], k), mix(f.from[1], to[1], k)]; f.yaw = f.yaw0 + (near(f.yaw0, yaw[0]) - f.yaw0) * k; const high = Math.sin(Math.PI * f.p); f.y = high * mix(0.07, 0.17, run); f.tip = run * (0.5 * Math.sin(Math.PI * clamp(1.4 - f.p * 1.6, 0, 1)) - 0.28 * smooth((f.p - 0.6) / 0.4)); phase = Math.floor(phase) + f.p;
        } else {
          const off = Math.hypot(lead[0] - f.at[0], lead[1] - f.at[1]) + 0.14 * Math.abs(near(f.yaw, yaw[0]) - f.yaw); f.y = 0; f.tip *= 0.9;
          if (!slip && off > 0.075 && last !== f.s && (other.p >= 1 || (run > 0.5 && other.p > 0.72))) { f.p = 0; f.from = [...f.at]; f.yaw0 = f.yaw; f.T = T; last = f.s; phase = Math.floor(phase) + 1; }
          else if (!slip && off > 0.075 && last === f.s && other.p >= 1 && Math.hypot(other.at[0] - p[0] - s * 0.19 * other.s, other.at[1] - p[1] + c * 0.19 * other.s) < 0.06) last = -f.s;
        }
      }
      const beat = Math.sin(Math.PI * phase) * (last > 0 ? 1 : -1), hop = key(K.hop ?? zero, t), sit = key(K.sit ?? zero, t);
      S('y', hop * 1.0 + 0.055 * run * Math.abs(Math.sin(Math.PI * phase)) - 0.03 * run, 55, 1); S('sit', sit, 26, 0.8);
      S('lean', key(K.lean ?? zero, t), 15, 0.6); S('roll', key(K.roll ?? zero, t) + 0.085 * run * beat, 14, 0.6); S('twist', key(K.twist ?? zero, t) + 0.16 * run * beat, 15, 0.6); S('squash', key(K.squash ?? zero, t) - 0.03 * run * Math.cos(2 * Math.PI * phase), 30, 0.55);
      leanV = (spring.lean[1] - lastLean) / dt; lastLean = spring.lean[1];
      // gabka: czubek zostaje z tylu przy kazdej zmianie predkosci i dlugo sie dobuja
      S('bendX', clamp(-0.011 * ahead + 0.006 * leanV, -0.35, 0.35), 13, 0.2); S('bendZ', clamp(-0.011 * aside - 0.004 * (spring.roll[1] - turnV) / dt * 0.2, -0.3, 0.3), 12, 0.2); turnV = spring.roll[1];
      S('pail', key(K.pail ?? zero, t), 30, 0.75);
      for (const [n, sgn] of [['L', -1], ['R', 1]]) {
        const h = key(N[n], t), swing = run * beat * sgn, busy = name === 'oblewa' && n === 'R' ? 0.25 : 1; const to = [h[0] + swing * 0.3 * busy, h[1] + run * (0.12 + 0.1 * Math.max(0, swing)) * busy, h[2] - run * 0.05 * busy]; ['x', 'y', 'z'].forEach((a, q) => S(`hand${n}${a}`, to[q], q === 1 ? 19 : 21, 0.62));
      }
    }
    const o = i * ILE, t = i / RATE, w = 1 - pace((t - N.run[0]) / (N.run[1] - N.run[0])), set = (n, v) => { out[o + KANALY[n]] = v; };
    set('x', was[0]); set('z', was[1]); set('yaw', yaw[0]); set('free', w); const hold = N.hold.length ? key(N.hold.map(([a, l, r]) => [a, [l, r]]), t) : [0, 0]; set('holdL', hold[0]); set('holdR', hold[1]);
    for (const n of ['y', 'sit', 'lean', 'roll', 'twist', 'squash', 'bendX', 'bendZ', 'pail', 'handLx', 'handLy', 'handLz', 'handRx', 'handRy', 'handRz']) set(n, spring[n][0]);
    for (const f of feet) {
      const n = f.s < 0 ? 'L' : 'R'; let [fx, fz] = f.at, y = f.y, tip = f.tip;
      if (N.slip) { const k = smooth((t - N.slip[0]) / 0.22) * (1 - smooth((t - N.slip[1] + 0.5) / 0.4)), c = Math.cos(yaw[0]), s = Math.sin(yaw[0]), kick = smooth((t - N.slip[0]) / 0.2) * (1 - smooth((t - N.slip[0] - 0.3) / 0.35)), up = 0.05 + kick * 0.5; // nogi uciekaja w gore i do przodu, potem leza przed siedzaca maskotka
        fx = mix(fx, was[0] + c * 0.56 + s * 0.24 * f.s, k); fz = mix(fz, was[1] + s * 0.56 - c * 0.24 * f.s, k); y = mix(y, up, k); tip = mix(tip, -0.85, k); }
      set(`foot${n}x`, fx); set(`foot${n}z`, fz); set(`foot${n}y`, y + Math.max(0, key(K.hop ?? zero, t)) * 0.92); set(`foot${n}yaw`, f.yaw); set(`foot${n}tip`, tip); set(`foot${n}free`, w);
    }
  }
  return out;
}
const gotowe = {};
/** Poza w chwili t (s na zegarze spotkania), miedzy klatkami plynnie. Oddycha przez caly czas, a gdy numer sie skonczy, dalej macha i przechyla sie, zamiast zastygnac. out: Float32Array(ILE) */
export function pozaMaskotki(name, t, out) {
  const all = (gotowe[name] ??= policz(name)), at = clamp(t * RATE, 0, all.length / ILE - 1.001), i = Math.floor(at), k = at - i; for (let n = 0; n < ILE; n++) out[n] = mix(all[i * ILE + n], all[(i + 1) * ILE + n], k);
  const calm = smooth((t - 4) / 2) * (1 - 0.6 * Math.max(out[KANALY.holdL], out[KANALY.holdR])), after = smooth((t - 12.4) / 0.8), wave = (hz, p = 0) => Math.sin(6.283 * hz * t + p), add = (n, v) => { out[KANALY[n]] += v; };
  add('squash', 0.012 * calm * wave(0.36)); add('roll', (0.015 * calm + 0.035 * after) * wave(0.21)); add('handLz', 0.15 * after * wave(1.3) * (1 - out[KANALY.holdL])); add('handLy', 0.03 * after * wave(2.6)); add('twist', 0.05 * after * wave(0.17)); return out;
}
/** Gdzie jest punkt maskotki [przod, gora, w prawo od niej] w ukladzie skoczka [przod, gora, w prawo]: tego uzywaja jego dlonie. */
export function punkt(P, [a, y, b]) {
  const K = KANALY, h = y - 0.56, k = 0.62 * (h > 0 ? h : 0), x = a - Math.sin(P[K.lean]) * k + P[K.bendX] * h * h * 0.6, z = b + Math.sin(P[K.roll]) * k, c = Math.cos(P[K.yaw]), s = Math.sin(P[K.yaw]);
  return [P[K.x] + c * x + s * z, y + P[K.y] - P[K.sit], -(P[K.z] + s * x - c * z)];
}
/** Gdzie spotykaja sie dlonie obojga, w ukladzie skoczka: przybicie piatki i reka uniesiona w gore. */
export const RAZEM = { piatka: [0.02, 1.72, -0.64], reka: [0.1, 1.95, -0.46] };
/** Czego teraz trzyma sie dlon maskotki: 'cialo', 'reka', 'piatka' albo 'ramie'. */
export function trzyma(name, t) { let what = 'cialo'; for (const h of NUMERY[name].hold) { if (h[0] > t) break; what = h[3] ?? 'cialo'; } return what; }
