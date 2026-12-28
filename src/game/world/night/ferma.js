// Wszystko, co na Pig Squeal Arenie jest z fermy: rozbieg na rzedzie blaszanych silosow, a na gorze glowica elewatora z podnosnikami kubelkowymi.
import * as THREE from 'three';
import { POLE, wysokosc, znak } from './napisy.js';

const BLACHA = ['#c3cacd', '#b3bbbf'], ZEBRO = '#98a1a6', ZIELEN = '#00573a', BIEL = '#eef1ef', SNOW = '#eef2f6';
const SPLIT = 1.12; // m: wysokosc jednego pierscienia z falistej blachy

/** Silos z ocynkowanej blachy falistej: pierscienie na sruby, pionowe usztywnienia, stozkowy dach pod sniegiem. top: okap, band: bialy pas ze znakiem u gory. */
export function silos(k, { x, z, r, foot, top, band = 0, sides = 30, ribs = 16, ladder = null }) {
  const low = foot - 1.5, n = Math.max(3, Math.round((top - low) / SPLIT)), h = (top - low) / n, put = (points) => { const o = new THREE.Mesh(new THREE.LatheGeometry(points.map((p) => new THREE.Vector2(...p)), sides)); o.position.set(x, 0, z); return o; };
  for (let i = 0; i < n; i++) { const y = low + i * h, white = band && y + h / 2 > top - band - 0.9 && y + h / 2 < top - 0.9; k.paint.ink(white ? BIEL : BLACHA[(i * 7 + Math.round(x)) & 1]).put(put([[r, y], [r + 0.05, y + h * 0.25], [r, y + h * 0.5], [r + 0.05, y + h * 0.75], [r, y + h]])); }
  k.paint.ink(ZEBRO); for (let i = 0; i < ribs; i++) { const a = ((i + 0.5) / ribs) * 6.2832; k.paint.box([0.1, top - low - (band ? band + 0.9 : 0), 0.2], x + Math.cos(a) * (r + 0.09), (low + top - (band ? band + 0.9 : 0)) / 2, z + Math.sin(a) * (r + 0.09), 0, -a); }
  k.paint.put(put([[r + 0.22, top - 0.1], [r + 0.22, top + 0.06], [r - 0.2, top + 0.2]])).ink(SNOW).put(put([[r + 0.12, top + 0.04], [r * 0.96, top + 0.2], [r * 0.5, top + r * 0.29], [0.62, top + r * 0.5]])).ink(ZEBRO).drum(0.6, 0.7, 0.5, x, top + r * 0.5 + 0.12, z, 12);
  k.concrete.drum(r + 0.35, r + 0.35, 1.6, x, foot - 0.5, z, sides);
  if (ladder !== null) { const [c, s] = [Math.cos(ladder), Math.sin(ladder)], at = (d, w, y) => [x + c * (r + d) - s * w, y, z + s * (r + d) + c * w]; for (const w of [-0.24, 0.24]) k.paint.tube(at(0.26, w, foot + 0.4), at(0.26, w, top + 0.9), 0.035, 5); for (let y = foot + 2.8; y < top; y += 1.6) { const ring = [[0.26, -0.24], [0.62, -0.4], [0.98, 0], [0.62, 0.4], [0.26, 0.24]]; for (let i = 1; i < ring.length; i++) k.paint.tube(at(...ring[i - 1], y), at(...ring[i], y), 0.028, 4); } }
}

const R = 3.75, STEP = 8.35; // m: promien silosu pod torem i odstep srodkow
/** Rozbieg niesie rzad silosow, kazdy nastepny wyzszy, jak piszczalki. Za nimi, po lewej, stoi drugi rzad: same wielkie, rowne, z galeria na dachach. */
export function silosy(k, { hill, at, high, floor, W, max, steel, under }) {
  const crown = hill.inrunAt(max), uAt = (x) => { let u = max; while (u > 0 && hill.inrunAt(u).x < x) u -= 0.25; return u; }, eave = (x) => at(uAt(x + R), -1.3, 0)[1] - 0.25, first = crown.x + 3.2 + R;
  const row = []; for (let x = first; ; x += STEP) { const u = uAt(x); if (u < 8 || eave(x) - floor(u) < 4.5) break; row.push([x, u]); }
  row.forEach(([x, u], i) => {
    const foot = floor(u), top = eave(x), tall = top - foot, band = tall > 9 ? 4.6 : 0; silos(k, { x, z: 0, r: R, foot, top, band, ladder: i % 2 ? null : -0.7 });
    if (band) for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(R + 0.075, R + 0.075, 3.7, 20, 1, true, (s > 0 ? 0 : Math.PI) - 0.515, 1.03); const o = new THREE.Mesh(g); o.position.set(x, top - 0.9 - band / 2, 0); k.napisy.push([o, POLE.znak]); }
  });
  // stalowe ramy miedzy silosami: to one niosa tor, silosy stoja pod nim wolno
  k.paint.ink(steel); for (const z of [-W + 0.2, W - 0.2]) for (let u = 1; u < max - 1; u += 2) k.paint.box([2.06, 0.5, 0.2], ...at(u + 1, -0.98, z), -hill.inrunAt(u + 1).angle);
  const frames = [...row.map(([x]) => x - STEP / 2), row.length ? row.at(-1)[0] + STEP / 2 : first]; for (let x = frames.at(-1) + 7; uAt(x) > 5; x += 7) frames.push(x);
  for (const x of frames) { const u = uAt(x), foot = floor(u), y = at(u, -1.2, 0)[1]; if (high(u) < 0.9) continue; for (const s of [-1, 1]) k.paint.box([0.42, y - foot + 1.4, 0.42], x, (y + foot) / 2 - 0.7, s * (W - 0.1)); k.paint.box([0.36, 0.45, 2 * W + 0.4], x, y, 0); for (let h = foot + 5; h < y - 2; h += 6) k.paint.box([0.2, 0.24, 2 * W], x, h, 0); }
  // drugi rzad
  const big = 5.1, Z = -12.4, level = at(max * 0.8, -1.3, 0)[1], xs = [0, 1, 2, 3].map((i) => crown.x + 2 + i * (2 * big + 0.7)).filter((x) => level - under(x, Z) > 9);
  // bialy pas z nazwa od strony toru, a na pierwszym silosie takze od doliny: okragly znak i nazwa, bo ten widac z dolu i ze zdjecia w menu
  const print = (x, turn, w, h, y, field) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(big + 0.075, big + 0.075, h, 24, 1, true, turn - w / big / 2, w / big)); o.position.set(x, y, Z); k.napisy.push([o, field]); }, name = 8.4, tall = name * wysokosc('pigsqueal');
  for (const x of xs) {
    const front = x === xs.at(-1), foot = under(x, Z) - 0.4, band = front && level - foot > 14 ? 11 : 5; silos(k, { x, z: Z, r: big, foot, top: level, band, sides: 36, ribs: 22, ladder: x === xs[0] ? null : 2.7 });
    print(x, 0, name, tall, level - 3.4, POLE.lico); if (front) { print(x, Math.PI / 2, 6, 6, level - 4.6, POLE.znak); print(x, Math.PI / 2, name, tall, level - 9.2, POLE.lico); }
  }
  if (xs.length) { const a = xs[0] - 9, b = xs.at(-1) + 2.4, y = level + big * 0.5 + 1.5; k.paint.ink(BIEL).box([b - a, 2.1, 1.9], (a + b) / 2, y + 0.4, Z).ink(ZIELEN).box([b - a + 0.05, 0.34, 1.96], (a + b) / 2, y - 0.4, Z).ink(SNOW).box([b - a, 0.24, 2], (a + b) / 2, y + 1.55, Z).ink(ZEBRO); for (const x of xs) for (const s of [-1, 1]) k.paint.tube([x + s * 1.5, level + big * 0.33, Z], [x + s * 0.5, y - 0.6, Z], 0.1, 6); k.window.box([b - a - 2, 0.62, 1.94], (a + b) / 2, y + 0.55, Z); }
}

/** Glowica elewatora: bialy trzon z blachy trapezowej, przeszklona izba startera, nad nia maszynownia z nazwa, a na dachu podnosniki i okragly znak. */
export function elewator(k, { x, y, floor }) {
  const X = x - 1.4, L = 7.2, half = L / 2, trapez = (w, from, to, cx, sx) => { for (let i = 0; i <= Math.round(w / 0.55); i++) { const a = -w / 2 + (i * w) / Math.round(w / 0.55); for (const s of [-1, 1]) k.paint.box([0.2, to - from, 0.1], cx + (a * sx) / w, (from + to) / 2, s * (w / 2 + 0.03)).box([0.1, to - from, 0.2], cx + s * (sx / 2 + 0.03), (from + to) / 2, a); } };
  k.concrete.box([L + 0.6, 3.4, L + 0.6], X, floor + 0.9, 0); k.paint.ink('#e3e7e5').box([L, y - 0.4 - floor, L], X, (y - 0.4 + floor) / 2, 0).ink('#f4f6f5'); trapez(L, floor + 2.4, y - 0.4, X, L);
  k.paint.ink(ZIELEN); for (const a of [-half, half]) for (const b of [-half, half]) k.paint.box([0.42, y - floor - 1.6, 0.42], X + a, (y + floor) / 2 + 0.6, b);
  for (let f = y - 5; f > floor + 5; f -= 5.2) k.window.box([1.2, 2.3, L + 0.24], X, f, 0).box([L + 0.24, 2.3, 1.2], X, f, 0);
  // izba startera
  k.paint.ink(ZIELEN).box([9, 0.5, 8.6], X + 0.5, y - 0.2, 0); k.window.box([7.6, 2.6, 7.4], X + 0.4, y + 1.35, 0); k.paint.ink('#22282d'); for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) k.paint.box([0.1, 2.6, 0.1], X + 0.4 - 3.8 + i * 1.267, y + 1.35, s * 3.72).box([0.1, 2.6, 0.1], X + 0.4 + s * 3.82, y + 1.35, -3.7 + i * 1.233);
  // maszynownia
  const base = y + 2.7, top = base + 6.4, B = 9; k.paint.ink(ZIELEN).box([B + 0.3, 0.55, B + 0.3], X + 0.3, base + 0.2, 0).ink('#e6eae8').box([B, top - base, B], X + 0.3, (base + top) / 2, 0).ink('#f7f9f8'); trapez(B, base + 0.5, top, X + 0.3, B); k.paint.ink(BIEL);
  const wide = B - 0.7, tall = wide * wysokosc('pigsqueal'), face = B / 2 + 0.16; for (const s of [-1, 1]) k.paint.box([B - 0.2, 3, 0.1], X + 0.3, base + 3.9, s * (face - 0.05)); k.paint.box([0.1, 3, B - 0.2], X + 0.3 + face - 0.05, base + 3.9, 0);
  for (const [yaw, dx, dz] of [[0, 0, face + 0.02], [Math.PI, 0, -face - 0.02], [Math.PI / 2, face + 0.02, 0]]) for (const [w, h, up, field] of [[wide, tall, 4.6, POLE.lico], [wide, wide * 0.15625, 2.95, POLE.podpis]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(yaw)); o.position.set(X + 0.3 + dx, base + up, dz); k.napisy.push([o, field]); }
  k.window.box([B + 0.24, 0.8, 5.4], X + 0.3, base + 1.5, 0).box([5.4, 0.8, B + 0.24], X + 0.3, base + 1.5, 0);
  k.paint.ink(ZIELEN).box([B + 0.7, 0.3, B + 0.7], X + 0.3, top + 0.1, 0).ink(SNOW).box([B + 0.5, 0.35, B + 0.5], X + 0.3, top + 0.4, 0);
  // podnosniki kubelkowe z glowicami i rury zsypowe do silosow
  for (const z of [-2.6, -0.9]) { const cx = X - 2.6; k.paint.ink(ZEBRO).box([0.55, 6.4, 0.7], cx - 0.5, top + 3.2, z).box([0.55, 6.4, 0.7], cx + 0.5, top + 3.2, z).ink(ZIELEN).box([2.2, 1.1, 1], cx, top + 6.7, z).drum(0.5, 0.5, 1, cx, top + 7.2, z, 12); }
  k.paint.ink('#aab2b6').tube([X - 1.7, top + 6.4, -2.6], [X + 5, base - 1.2, -12], 0.3, 10).tube([X - 1.7, top + 6.4, -0.9], [X + 5.6, base + 0.6, -5.2], 0.24, 10).tube([X + 5.6, base + 0.6, -5.2], [X + 5.6, base - 9, -5.2], 0.24, 10);
  k.paint.ink(ZEBRO); for (const s of [-1, 1]) k.paint.tube([X - 3.6, top + 1.25, s * 4.4], [X + 4.6, top + 1.25, s * 4.4], 0.04, 5); k.paint.tube([X + 4.6, top + 1.25, -4.4], [X + 4.6, top + 1.25, 4.4], 0.04, 5); for (const [a, b] of [[-3.6, -4.4], [0.5, -4.4], [4.6, -4.4], [4.6, 0], [4.6, 4.4], [0.5, 4.4], [-3.6, 4.4]]) k.paint.tube([X + a, top + 0.4, b], [X + a, top + 1.25, b], 0.04, 5);
  const D = 5.6, cy = top + 1.3 + D / 2, turn = 0.72; znak(k, { x: X + 1.4, y: cy, z: 1.6, yaw: turn, d: D }); for (const s of [-1, 1]) { const dx = Math.cos(turn) * s * 1.5, dz = -Math.sin(turn) * s * 1.5; k.paint.ink('#5c6670').tube([X + 1.4 + dx, top + 0.3, 1.6 + dz], [X + 1.4 + dx, cy + 0.6, 1.6 + dz], 0.1, 6); }
}
