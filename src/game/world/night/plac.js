// Rzeczy z placu budowy w dolinie Budowy Dzokerek: surowe bloki, dzwigi, wezel betoniarski, baraki, haldy i palety. Pojazdy sa w maszyny.js. P: sterta bryl z budynki.js.
import { zuraw } from './budowa.js';

const POMARANCZ = '#ff6a00', CZARNY = '#1a1b1d', CZERWONY = '#d3201f', BETON = '#a9a7a1', CIEN = '#6f6e6b', RDZA = '#7d5a48', STAL = '#8f979c', DARK = '#23272b', SNOW = '#e9eef4', CEGLA = '#a05a42', BIEL = '#eceeed';
const OKNA = 2 + 16, CALE = 7 + 16; // rodzaje szyb z budynki.js

/** Znak firmy na scianie zwroconej wzdluz z: zaokraglona tarcza z karo. dark: czarna tarcza na pomaranczowej maszynie, zwykle odwrotnie. */
function karo(P, x, y, z, r, dark = false) {
  const [field, mark] = dark ? [CZARNY, POMARANCZ] : [POMARANCZ, CZARNY];
  const f = Math.sign(z) || 1, n = 20, at = (a) => { const c = Math.cos(a), s = Math.sin(a), q = r / (Math.abs(c) ** 2.7 + Math.abs(s) ** 2.7) ** (1 / 2.7); return [x + f * c * q, y + s * q * 0.96, z]; };
  for (let i = 0; i < n; i++) P.quad(at((i / n) * 6.2832), at(((i + 1) / n) * 6.2832), [x, y, z], [x, y, z], field);
  const d = z + f * 0.05; P.quad([x - f * r * 0.4, y, d], [x, y - r * 0.53, d], [x + f * r * 0.4, y, d], [x, y + r * 0.53, d], mark);
}
/** Dzwig w dolinie z tych samych czesci co ten przy skoczni. part: 'maszt' albo 'ramie' */
const dzwig = (P, { high = 40, part }) => { let hex = POMARANCZ; return zuraw({ ink: (v) => { hex = v; }, rod: (a, b, r) => P.rod(a, b, r * 1.35, hex), box: ([x, y, z], [sx, sy, sz]) => P.box(x, y - sy / 2, z, sx, sy, sz, hex) }, { x: 0, z: 0, foot: -0.4, top: high, reach: 42, back: 13, trolley: 0.6, drop: 10, wide: 1.9, step: 3.2, part }); };
export const PLAC = {
  /** Blok w stanie surowym: slupy i stropy, trzon windy, zbrojenie na dachu, dolne pietra juz zamurowane, bariery przy krawedziach. */
  zelbet(P, { l = 34, w = 16, floors = 6, done = 2, seed = 0, plan = true }, { night }) {
    const H = 3.3, nx = Math.round(l / 5.6), nz = Math.max(2, Math.round(w / 5.4)), sx = (i) => -l / 2 + 0.7 + (i * (l - 1.4)) / nx, sz = (j) => -w / 2 + 0.7 + (j * (w - 1.4)) / nz;
    P.box(0, -3, 0, l + 0.6, 3.1, w + 0.6, CIEN);
    for (let f = 1; f <= floors; f++) { P.box(0, f * H - 0.34, 0, l + 0.5, 0.34, w + 0.5, BETON, { top: f === floors ? SNOW : BETON }); P.quad([-l / 2, f * H - 0.35, -w / 2], [l / 2, f * H - 0.35, -w / 2], [l / 2, f * H - 0.35, w / 2], [-l / 2, f * H - 0.35, w / 2], CIEN); }
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) P.box(sx(i), 0, sz(j), 0.52, (floors + (i < nx * 0.6 ? 0.85 : 0)) * H, 0.52, BETON, { lid: true });
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const y = (floors + (i < nx * 0.6 ? 0.85 : 0)) * H; for (const [a, b] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) P.rod([sx(i) + a, y - 0.1, sz(j) + b], [sx(i) + a * 1.3, y + 1.35, sz(j) + b * 1.3], 0.035, RDZA); }
    P.box(sx(Math.floor(nx / 2)) + 2.8, 0, 0, 4.6, (floors + 1.25) * H, 5, '#9d9b95', { top: SNOW });
    for (let f = 0; f < done; f++) { const y = f * H, hex = f === done - 1 ? CEGLA : '#cfc9bd', b = Math.floor((l - 1.2) / 3.3); for (const e of [-1, 1]) { const z = e * (w / 2 + 0.02), c = [[-e * l / 2, y, z], [e * l / 2, y, z], [e * l / 2, y + H - 0.34, z], [-e * l / 2, y + H - 0.34, z]]; P.quad(...c, hex, [-0.15, 0.02, b + 0.15, 0.95, seed + f * 0.3 + b * 64, OKNA]); const X = e * (l / 2 + 0.02); P.quad([X, y, e * w / 2], [X, y, -e * w / 2], [X, y + H - 0.34, -e * w / 2], [X, y + H - 0.34, e * w / 2], hex); } }
    for (let f = done; f <= floors; f++) for (const up of [0.55, 1.1]) for (const e of [-1, 1]) { const y = f * H + up; P.rod([-l / 2, y, e * (w / 2 + 0.1)], [l / 2, y, e * (w / 2 + 0.1)], 0.045, up > 1 ? POMARANCZ : BIEL); P.rod([e * (l / 2 + 0.1), y, -w / 2], [e * (l / 2 + 0.1), y, w / 2], 0.045, up > 1 ? POMARANCZ : BIEL); }
    // podpory pod ostatnim stropem i palety na pietrach
    for (let i = 0; i < nx * 2; i++) for (const z of [-w * 0.26, w * 0.26]) P.rod([sx(0) + 1.4 + i * (l - 3.6) / (nx * 2 - 1), (floors - 1) * H, z], [sx(0) + 1.4 + i * (l - 3.6) / (nx * 2 - 1), floors * H - 0.36, z], 0.05, POMARANCZ);
    for (let f = done; f < floors; f += 2) P.box(-l * 0.3 + ((f * 7.3 + seed * 20) % (l * 0.5)), f * H, w * 0.3, 1.3, 1.1, 1, CEGLA);
    if (night) for (let f = done; f < floors; f++) P.glow(0.9).box(sx(1) + ((f * 11.7) % (l * 0.7)), f * H + 2.5, 0, 1.3, 0.12, 0.2, '#ffe2b0').glow(0);
    if (plan) { P.box(-l / 2 + 6.4, H * done + 0.4, w / 2 + 0.36, 9.6, 5.2, 0.1, POMARANCZ); karo(P, -l / 2 + 6.4, H * done + 3, w / 2 + 0.46, 2.05, true); }
  },
  /** Maszt dzwigu; ramie obraca sie osobno, w RUCH. */
  zuraw(P, { high = 40 }) { dzwig(P, { high, part: 'maszt' }); },
  /** Wezel betoniarski: silosy na cement na nogach, mieszalnia na slupach, tasmociag i zasieki z kruszywem. */
  wezel(P, o, { night }) {
    for (let i = 0; i < 4; i++) { const x = -10 + i * 4.3; P.turn(x, 0, [[5.4, 0.35], [8, 1.75], [21, 1.75], [21.7, 1.2], [21.9, 0.2]], 16, BIEL, { inks: ['#c9cdd0', i % 2 ? POMARANCZ : BIEL, '#c9cdd0', SNOW] }).turn(x, 0, [[13.2, 1.79], [15.4, 1.79]], 16, i % 2 ? CZARNY : POMARANCZ); for (const a of [0.785, 2.356, 3.927, 5.498]) P.rod([x + Math.cos(a) * 1.7, -1, Math.sin(a) * 1.7], [x + Math.cos(a) * 1.7, 8.4, Math.sin(a) * 1.7], 0.15, STAL); P.box(x, 21.8, 0, 1, 1.3, 1, STAL); }
    for (const [a, b] of [[-0.9, -1.9], [0.9, -1.9]]) P.rod([-10, 22.9, b], [2.9, 22.9, b], 0.05, POMARANCZ);
    for (const a of [7.5, 13.5]) for (const b of [-2.6, 2.6]) P.box(a, -1, b, 0.45, 6.4, 0.45, STAL); P.box(10.5, 5, 0, 7.4, 5.4, 6.4, POMARANCZ, { top: SNOW }).box(10.5, 10.4, 0, 4.4, 2.8, 4.4, CZARNY, { top: SNOW }); for (let x = 7.1; x < 14.2; x += 0.6) for (const s of [-1, 1]) P.box(x, 5.1, s * 3.22, 0.16, 5.2, 0.08, '#d95a00'); karo(P, 10.5, 7.8, 3.32, 1.9, true); karo(P, 10.5, 7.8, -3.32, 1.9, true);
    P.quad([12.9, 11.4, 0.9], [34, 1.4, 0.9], [34, 1.4, -0.9], [12.9, 11.4, -0.9], '#3a4046'); for (const s of [-0.9, 0.9]) P.quad([12.9, 10.4, s], [34, 0.4, s], [34, 1.7, s], [12.9, 11.7, s], POMARANCZ); for (const [x, y] of [[19, 7.8], [26, 4.4]]) for (const s of [-1.4, 1.4]) P.rod([x, -1, s], [x, y, s * 0.6], 0.13, STAL);
    for (let i = 0; i < 4; i++) { P.box(23 + i * 6, -1, -6.4, 0.5, 4.2, 8, BETON, { top: SNOW }); if (i < 3) P.box(26 + i * 6, -0.4, -7.4, 5.4, 3, 5.6, ['#8d8579', '#b39a72', '#74706b'][i], { tx: 0.25, top: SNOW }); } P.box(32, -1, -10.4, 18.5, 4.4, 0.5, BETON, { top: SNOW }); if (night) P.glow(0.9).box(10.5, 4.86, 0, 3, 0.12, 1, '#ffe2b0').glow(0);
  },
/** Sypka halda: stok pod katem naturalnego zsypu, nierowny, rozlany u dolu, ze sniegiem na wierzchu i w zaglebieniach. */
  halda(P, { r = 5, hex = '#8a7a68', x = 0 }) {
    const n = 44, m = 12, wave = (a, k) => Math.sin(a * 3 + x) * 0.5 + Math.sin(a * 7 + x * 1.7 + k * 3) * 0.3 + Math.sin(a * 11 + k * 5 + x * 0.6) * 0.16;
    const at = (i, k) => { const a = ((i % n) / n) * 6.2832, f = k / m, w = wave(a, f), R = r * 1.2 * (1 - f) ** 0.92 * (1 + 0.1 * w), y = r * 0.6 * f ** 1.12 * (1 + 0.09 * w * (1 - f)) - (k ? 0 : 0.8); return [Math.cos(a) * R, y, Math.sin(a) * R]; };
    const base = [1, 3, 5].map((c) => parseInt(hex.slice(c, c + 2), 16)), white = [226, 232, 238], hue = (i, k) => { const a = ((i % n) / n) * 6.2832, f = k / m, v = 0.5 + 0.5 * Math.sin(a * 13 + k * 0.7 + x) * Math.sin(k * 0.9 - a * 5), t = Math.min(1, Math.max(0, (f + 0.2 * wave(a, f) + 0.16 * (v - 0.5) - 0.52) / 0.2)); return `#${base.map((c, q) => Math.round(c * (0.74 + 0.2 * v) * (1 - t) + white[q] * t).toString(16).padStart(2, '0')).join('')}`; };
    for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) P.quad(at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), [hue(i, k), hue(i, k + 1), hue(i + 1, k + 1), hue(i + 1, k)]);
  },
  /** Palety: pustaki, cegly i plyty pod folia, w rzedzie. */
  palety(P, { many = 5, seed = 0 }) { for (let i = 0; i < many; i++) for (let j = 0; j < 2; j++) { const v = Math.abs(Math.sin((i * 3.7 + j * 9.1 + seed * 31) * 12.9)), h = v < 0.3 ? 0.8 : 1.35; P.box(i * 1.7 - many * 0.85, 0, j * 1.6, 1.24, 0.14, 1.04, '#8a6d48').box(i * 1.7 - many * 0.85, 0.14, j * 1.6, 1.2, h, 1, [CEGLA, '#b9b6ae', '#d9d4c8', CEGLA][Math.floor(v * 4) % 4], { top: SNOW }); if (v > 0.55) P.box(i * 1.7 - many * 0.85, 0.14 + h, j * 1.6, 1.2, h, 1, '#b9b6ae', { top: SNOW }); } },
  /** Prefabrykaty: plyty w kozlach, rury i zbrojenie w wiazkach. */
  sklad(P) { for (let i = 0; i < 6; i++) P.quad([-5, 0, -1 + i * 0.36], [1.6, 0, -1 + i * 0.36], [1.6, 2.7, -1.5 + i * 0.36], [-5, 2.7, -1.5 + i * 0.36], i % 2 ? BETON : '#b9b6ae'); for (const x of [-5.3, 1.9]) P.rod([x, 0, -2.2], [x, 3, -1.2], 0.1, POMARANCZ).rod([x, 0, 1.6], [x, 3, 0.4], 0.1, POMARANCZ); for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) { const z = -1.4 + i * 1.02 + j * 0.51, y = 0.5 + j * 0.88, n = 9; for (let q = 0; q < n; q++) { const p = (e, x, r) => [x, y + Math.sin((e / n) * 6.2832) * r, z + Math.cos((e / n) * 6.2832) * r]; P.quad(p(q, 4, 0.5), p(q, 9.5, 0.5), p(q + 1, 9.5, 0.5), p(q + 1, 4, 0.5), '#b3b1ab'); for (const x of [4, 9.5]) P.quad(p(q, x, 0.5), p(q + 1, x, 0.5), p(q + 1, x, 0.38), p(q, x, 0.38), '#8f8d88'); } } for (let i = 0; i < 9; i++) P.rod([4, 0.1 + (i % 3) * 0.12, 3 + i * 0.13], [11.5, 0.1 + (i % 3) * 0.12, 3 + i * 0.13], 0.05, RDZA); },
  /** Zaplecze: kontenery w pietrach z galeria i schodami. */
  baraki(P, { many = 4, floors = 2, seed = 0 }, { night }) {
    for (let f = 0; f < floors; f++) for (let i = 0; i < many; i++) { const x = (i - (many - 1) / 2) * 6.16, y = f * 2.75, hex = (i + f * 2 + Math.round(seed * 9)) % 3 === 0 ? BIEL : POMARANCZ; P.box(x, y, 0, 6.05, 2.7, 2.5, hex, { top: SNOW }); for (const e of [-1, 1]) { const z = e * 1.27, c = [[-e * 1.9, 0.95], [e * 0.5, 0.95], [e * 0.5, 2.1], [-e * 1.9, 2.1]].map(([a, b]) => [x + a, y + b, z]); P.quad(...c, '#6d767c', [0, 0, 2, 1, seed + i * 0.21 + f * 0.37 + 128, CALE]).box(x, y, e * 1.25, 6.1, 0.16, 0.08, CZARNY).box(x, y + 2.56, e * 1.25, 6.1, 0.16, 0.08, CZARNY); for (const a of [-3, 3]) P.box(x + a, y, e * 1.25, 0.16, 2.7, 0.08, CZARNY); } P.box(x + 2, y, 1.27, 0.95, 2.1, 0.06, '#8d9499'); }
    const l = many * 6.16; for (let f = 1; f < floors; f++) { P.box(0, f * 2.75 - 0.08, 2, l, 0.1, 1.4, STAL).rod([-l / 2, f * 2.75 + 1.05, 2.68], [l / 2, f * 2.75 + 1.05, 2.68], 0.05, POMARANCZ); for (let x = -l / 2; x <= l / 2 + 0.1; x += l / many / 2) P.rod([x, -0.5, 2.68], [x, f * 2.75 + 1.05, 2.68], 0.05, STAL); for (let i = 0; i < 9; i++) P.box(l / 2 + 2.9 - i * 0.33, 0.2 + i * 0.3, 2, 0.3, 0.06, 1.2, STAL); } if (night) P.glow(0.9).box(-l / 2 + 0.5, floors * 2.75 + 0.3, 1.3, 0.8, 0.4, 0.3, '#ffe2b0').glow(0);
  },
  toaleta(P, { many = 3 }) { for (let i = 0; i < many; i++) P.box(i * 1.35, 0, 0, 1.15, 2.2, 1.15, i % 2 ? '#d8dcdd' : POMARANCZ, { top: SNOW }).box(i * 1.35, 0.1, 0.59, 0.8, 1.85, 0.03, '#4a5157'); },
  /** Pelny plot z blachy: pomaranczowe pola, co kilka czarne ze znakiem. */
  parkan(P, { long = 40 }) { const n = Math.round(long / 2.4), w = long / n; for (let i = 0; i < n; i++) { const x = -long / 2 + (i + 0.5) * w, mark = i % 6 === 3; P.box(x, -0.8, 0, w, 3, 0.07, mark ? CZARNY : i % 2 ? '#f06000' : POMARANCZ); P.box(x - w / 2, -0.8, 0, 0.12, 3.15, 0.14, STAL); if (mark) for (const s of [-1, 1]) karo(P, x, 1.05, s * 0.06, 0.78); } },
};

/** Dzwig obraca ramie o ok. 30 stopni w kazda strone i staje na koncach, zeby cos podniesc. -> rad */
export const obrot = (t, seed = 0) => { const s = Math.sin((t / 95 + seed) * 6.2832); return 0.52 * s * (1.5 - 0.5 * s * s); };
const WYSOKO = 40;
/**
 * Ruchome czesci maszyn, po jednej siatce na czesc. build: bryla wokol wlasnej osi, pose(opis z okolice.js, czas): [x, y, z, obrot wokol y, z i x] wzgledem maszyny.
 */
export const RUCH = {
  zuraw: [{
    build(P) { const c = dzwig(P, { high: WYSOKO, part: 'ramie' }); P.glow(1).box(0, WYSOKO + c.peak, 0, 0.35, 0.35, 0.35, '#ff2a18').box(42, WYSOKO + c.y + 0.9, 0, 0.3, 0.3, 0.3, '#ff2a18').glow(0); },
    pose: ({ high = 40, x }, t) => [0, high - WYSOKO, 0, obrot(t, x * 0.137), 0, 0],
  }],
};
