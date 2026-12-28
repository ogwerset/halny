// Wszystko, co na Budowie Dzokerek jest z placu budowy: rozbieg na rusztowaniu, dzwig wiezowy z nazwa na wysiegniku i kontenery budowlane na gorze i u sedziow.
import * as THREE from 'three';
import { batch } from './build.js';
import { POLE, wysokosc, znak } from './napisy.js';
import { HAK } from './koparka.js';

export const POMARANCZ = '#ff6a00', CZARNY = '#1a1b1d', CZERWONY = '#d3201f';
const RURA = '#a9b0b5', DESKA = '#a88a5c', SNOW = '#eef2f6', BETON = '#a7a6a1', BIEL = '#eceeed';

/**
 * Dzwig wiezowy z kratownicy: krzyz z balastem, maszt, kabina, ramie z wozkiem i hakiem, przeciwwaga na odciagach.
 * part: sam 'maszt' albo samo 'ramie' (to, co sie obraca), rope: czy od razu z linami i hakiem.
 * to: { ink(hex), rod(a, b, r), box(srodek, rozmiar, yaw) }, zeby ten sam dzwig stanal przy skoczni i w dolinie. Zwraca funkcje spot(wzdluz ramienia, w gore, w bok) i wysokosc ramienia.
 */
export function zuraw(to, { x, z, foot, top, yaw = 0, reach = 46, back = 14, wide = 2, step = 2.6, trolley = 0.55, drop = 14, bases = true, r = 0.09, tint = POMARANCZ, part = null, rope = true }) {
  const c = Math.cos(yaw), s = Math.sin(yaw), spot = (a, up, side = 0) => [x + a * c + side * s, top + up, z - a * s + side * c], h = wide / 2, n = Math.max(3, Math.round((top - foot) / step)), high = (top - foot) / n;
  if (part !== 'ramie') {
  if (bases) { to.ink(CZARNY); for (const d of [0.785, -0.785]) to.box([x, foot + 0.6, z], [9, 0.7, 0.7], d); to.ink(BETON); for (const [a, b] of [[2.6, 2.6], [2.6, -2.6], [-2.6, 2.6], [-2.6, -2.6]]) for (let i = 0; i < 3; i++) to.box([x + a, foot + 1.45 + i * 1.02, z + b], [2, 0.96, 2], 0); }
  to.ink(tint);
  for (const a of [-h, h]) for (const b of [-h, h]) to.box([x + a, (foot + top) / 2, z + b], [0.2, top - foot, 0.2], 0);
  for (let i = 0; i < n; i++) { const y = foot + i * high, t = y + high, d = i % 2 ? -1 : 1; for (const e of [-h, h]) { to.rod([x - h, t, z + e], [x + h, t, z + e], r * 0.7); to.rod([x + e, t, z - h], [x + e, t, z + h], r * 0.7); to.rod([x - h * d, y, z + e], [x + h * d, t, z + e], r * 0.7); to.rod([x + e, y, z + h * d], [x + e, t, z - h * d], r * 0.7); } }
  }
  const peak = 7.2, y = 1.5, t = 1 + (reach - 1) * trolley, all = { spot, y, t, hook: y - drop - 1.4, peak }; if (part === 'maszt') return all;
  // obrotnica, wieza odciagow, kabina operatora pod ramieniem
  to.ink(CZARNY); to.box([x, top + 0.25, z], [wide + 0.9, 0.5, wide + 0.9], yaw); to.ink(tint); for (const b of [-0.8, 0.8]) { to.rod(spot(0.8, 0.5, b), spot(0, peak, b * 0.2), r * 1.1); to.rod(spot(-0.8, 0.5, b), spot(0, peak, b * 0.2), r * 1.1); }
  to.box(spot(1.7, -0.35, 1.85), [1.9, 2, 1.4], yaw); to.ink('#20262c'); to.box(spot(2.05, 0, 1.85), [1.4, 1.1, 1.44], yaw); to.ink(tint);
  // ramie: dwa pasy u dolu i jeden u gory, ku koncowi coraz nizsze
  const many = Math.round(reach / 2), up = (a) => y + 1.5 * (1 - 0.45 * (a / reach)); let last = 1;
  for (const b of [-0.72, 0.72]) to.rod(spot(1, y, b), spot(reach, y, b), r); to.rod(spot(1, up(1)), spot(reach - 1, up(reach)), r);
  for (let i = 1; i <= many; i++) { const a = 1 + ((reach - 1) * i) / many, m = (a + last) / 2; for (const b of [-0.72, 0.72]) { to.rod(spot(last, y, b), spot(m, up(m)), r * 0.55); to.rod(spot(m, up(m)), spot(a, y, b), r * 0.55); } to.rod(spot(last, y, -0.72), spot(a, y, 0.72), r * 0.5); last = a; }
  // przeciwramie z podestem, wciagarka i betonowa przeciwwaga
  for (const b of [-0.8, 0.8]) { to.rod(spot(-0.8, y - 0.3, b), spot(-back, y - 0.3, b), r * 1.2); to.rod(spot(-0.8, y + 0.75, b), spot(-back, y + 0.75, b), r * 0.45); for (let a = 2; a <= back; a += 2) to.rod(spot(-a, y - 0.3, b), spot(-a, y + 0.75, b), r * 0.45); }
  to.ink('#5c6670'); to.box(spot(-back / 2, y - 0.25), [back, 0.08, 1.5], yaw); to.ink(CZARNY); to.box(spot(-back * 0.55, y + 0.4), [2, 1, 1.2], yaw); to.ink(BETON); for (let i = 0; i < 3; i++) to.box(spot(-back + 0.7 + i * 1.02, y - 0.95), [0.92, 2.9, 1.5], yaw);
  to.ink('#3a4046'); for (const a of [reach * 0.36, reach * 0.74]) to.rod(spot(0, peak), spot(a, up(a)), 0.05); for (const b of [-0.6, 0.6]) to.rod(spot(0, peak), spot(-back + 1, y - 0.2, b), 0.05);
  // wozek, liny i hak
  to.ink(CZARNY); to.box(spot(t, y - 0.35), [1.7, 0.36, 1.7], yaw); if (!rope) return all; to.ink('#24282c'); for (const [a, b] of [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.4], [0.5, 0.4]]) to.rod(spot(t + a, y - 0.4, b), spot(t + a * 0.5, y - drop, b * 0.4), 0.028); to.ink(CZERWONY); to.box(spot(t, y - drop - 0.3), [0.8, 0.9, 0.5], yaw); to.ink('#24282c'); to.rod(spot(t, y - drop - 0.7), spot(t, y - drop - 1.4), 0.09);
  return all;
}
/** Dzwig przy skoczni pisze do zbioru farb. */
const farba = (k) => ({ ink: (hex) => k.paint.ink(hex), rod: (a, b, r) => k.paint.tube(a, b, r, 6), box: ([x, y, z], size, yaw) => k.paint.box(size, x, y, z, 0, yaw) });

/** Kontener budowlany z blachy trapezowej: srodek (x, z), y to spod. */
function kontener(k, { x, y, z, l = 6.2, w = 2.6, h = 2.7, hex = POMARANCZ, glass = 0.5, snow = true }) {
  k.paint.ink(hex).box([l, h, w], x, y + h / 2, z); const rib = (cx, cz, along) => k.paint.box(along ? [0.13, h - 0.36, 0.09] : [0.09, h - 0.36, 0.13], cx, y + h / 2, cz);
  for (let a = -l / 2 + 0.35; a < l / 2 - 0.2; a += 0.31) for (const s of [-1, 1]) if (Math.abs(a) > l * glass * 0.5 + 0.05) rib(x + a, z + s * (w / 2 + 0.03), true); for (let b = -w / 2 + 0.35; b < w / 2 - 0.2; b += 0.31) rib(x - l / 2 - 0.03, z + b, false);
  k.window.box([l * glass, 1.25, w + 0.12], x, y + 1.6, z).box([0.4, 1.25, w - 0.7], x + l / 2 - 0.12, y + 1.6, z);
  k.paint.ink(CZARNY); for (const a of [-l / 2, l / 2]) for (const b of [-w / 2, w / 2]) k.paint.box([0.2, h, 0.2], x + a * 0.985, y + h / 2, z + b * 0.985); for (const [up, t] of [[0.1, 0.2], [h - 0.08, 0.2]]) for (const s of [-1, 1]) k.paint.box([l + 0.06, t, 0.12], x, y + up, z + s * w / 2).box([0.12, t, w + 0.06], x + s * l / 2, y + up, z);
  for (const s of [-1, 1]) for (const a of [-1, 0, 1]) k.paint.box([0.07, 1.3, 0.05], x + (a * l * glass) / 2, y + 1.6, z + s * (w / 2 + 0.07)); if (snow) k.paint.ink(SNOW).box([l - 0.1, 0.24, w - 0.1], x, y + h + 0.12, z);
}

const BAY = 2.9, LIFT = 2.1; // m: odstep stojakow i wysokosc jednej kondygnacji
/** Pola rusztowania miedzy przekrojami xs: stojaki, rygle, stezenia, pomosty z desek i porecze. lines: rzedy stojakow, top(x), foot(x): od ktorej do ktorej wysokosci. */
function pola(k, { xs, lines, top, foot, decks }) {
  const base = Math.min(...xs.map(foot)); k.paint.ink(RURA);
  for (const x of xs) for (const z of lines) { const t = top(x), f = foot(x); if (t - f > 0.5) k.paint.tube([x, f - 0.5, z], [x, t, z], 0.055, 6); }
  for (const x of xs) { const t = top(x), f = foot(x); if (t - f < 0.5) continue; k.paint.tube([x, t - 0.06, lines[0]], [x, t - 0.06, lines.at(-1)], 0.05, 5); for (let y = base + LIFT; y < t - 0.3; y += LIFT) if (y > f + 0.6) k.paint.tube([x, y, lines[0]], [x, y, lines.at(-1)], 0.042, 5); }
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1], b = xs[i], low = Math.max(foot(a), foot(b)), high = Math.min(top(a), top(b)); let j = 0;
    for (const z of lines) if (top(a) - foot(a) > 0.5) k.paint.tube([a, top(a) - 0.03, z], [b, top(b) - 0.03, z], 0.05, 5);
    for (let y = base + LIFT; y < high - 0.2; y += LIFT, j++) {
      if (y < low + 0.6) continue; for (const z of lines) k.paint.ink(RURA).tube([a, y, z], [b, y, z], 0.045, 5);
      for (const [n, z] of [[0, lines[0]], [1, lines.at(-1)]]) { if (y + 1.1 < high) k.paint.tube([a, y + 1.05, z], [b, y + 1.05, z], 0.035, 5); if ((i + j + n) % 4 === 0 && y - LIFT > low) k.paint.ink(POMARANCZ).tube([a, y - LIFT, z], [b, y, z], 0.04, 5).ink(RURA); if ((i - j + 40 + n) % 4 === 1 && y - LIFT > low) k.paint.ink(POMARANCZ).tube([b, y - LIFT, z], [a, y, z], 0.04, 5).ink(RURA); }
      for (const [n, z0, z1] of decks) { if ((i * 5 + j * 3 + n * 7) % 9 < 2) continue; const mid = (z0 + z1) / 2, w = Math.abs(z1 - z0) - 0.12; k.wood.box([b - a - 0.04, 0.07, w], (a + b) / 2, y + 0.09, mid); if ((i + j + n) % 3) { k.paint.ink(DESKA).box([b - a, 0.17, 0.035], (a + b) / 2, y + 0.2, n ? z1 : z0).ink(RURA); } }
    }
  }
  k.wood.box([0.1, 0.1, 0.1], xs[0], base - 3, 0); for (const x of xs) for (const s of [0, lines.length - 2]) if (top(x) - foot(x) > 0.5) k.wood.box([0.3, 0.14, Math.abs(lines[s + 1] - lines[s]) + 0.7], x, foot(x) + 0.07, (lines[s] + lines[s + 1]) / 2);
}
/** Plandeka na rusztowaniu, szyta z pasow, z oczkami na linki. side: 1 prawy bok, -1 lewy. */
function plandeka(k, { x0, x1, y0, y1, z, side, hex }) {
  const n = Math.max(1, Math.round((x1 - x0) / BAY)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) k.paint.ink(hex).box([w + 0.02, y1 - y0, 0.03], x0 + (i + 0.5) * w, (y0 + y1) / 2, z + side * (i % 2 ? 0.02 : 0.045));
  k.paint.ink(CZARNY); for (const y of [y0, y1]) k.paint.box([x1 - x0 + 0.1, 0.12, 0.08], (x0 + x1) / 2, y, z + side * 0.04); for (const x of [x0, x1]) k.paint.box([0.12, y1 - y0, 0.08], x, (y0 + y1) / 2, z + side * 0.04);
}
const druk = (k, { x, y, z, w, h, yaw = 0 }, field) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(yaw)); o.position.set(x, y, z); k.napisy.push([o, field]); };

/** Rozbieg na gestym rusztowaniu od belki po prog, na bokach plandeki z nazwa, haslem i znakiem. */
export function rusztowanie(k, { hill, at, floor, W, max, under }) {
  const crown = hill.inrunAt(max), uAt = (x) => { let a = 0, b = max; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (hill.inrunAt(m).x > x) a = m; else b = m; } return (a + b) / 2; };
  const top = (x) => at(uAt(x), -1.12, 0)[1], foot = (x) => floor(uAt(x)), xs = []; for (let x = crown.x - 0.4; x < -4 && top(x) - foot(x) > 0.7; x += BAY) xs.push(x);
  const out = W + 1.95, inn = W + 0.35; pola(k, { xs, top, foot, lines: [-out, -inn, inn, out], decks: [[0, -out, -inn], [1, inn, out]] });
  // dzwigary pod torem i czarna krawedz
  for (const z of [-W + 0.2, W - 0.2]) for (let u = 1; u < max - 1; u += 2) k.paint.ink(CZARNY).box([2.06, 0.42, 0.18], ...at(u + 1, -0.94, z), -hill.inrunAt(u + 1).angle);
  // wielka plandeka z nazwa i haslem tam, gdzie rusztowanie jest najwyzsze, i mniejsze ze znakiem nizej
  for (const side of [1, -1]) {
    const z = side * (out + 0.1), yaw = side > 0 ? 0 : Math.PI, face = z + side * 0.09, x0 = xs[0] + BAY, x1 = x0 + 8 * BAY, y1 = top(x1) - 1.5, y0 = y1 - 11.4, mid = (x0 + x1) / 2, w = (x1 - x0) * 0.92, h = w * wysokosc('dzokerek');
    if (y0 > Math.max(foot(x0), foot(x1)) + 1) { plandeka(k, { x0, x1, y0, y1, z, side, hex: POMARANCZ }); druk(k, { x: mid, y: y1 - 0.7 - h / 2, z: face, w, h, yaw }, POLE.lico); druk(k, { x: mid, y: y0 + 2.6, z: face, w: w * 0.96, h: w * 0.96 * 0.15625, yaw }, POLE.podpis); }
    for (const [i, hex] of [[11, CZARNY], [16, BIEL], [21, CZARNY]]) { const a = xs[i]; if (a === undefined) break; const b = a + 2 * BAY, t = top(b) - 1.2, l = t - 5.6; if (l < foot(b) + 0.4) break; plandeka(k, { x0: a, x1: b, y0: l, y1: t, z, side, hex }); druk(k, { x: (a + b) / 2, y: (l + t) / 2, z: face, w: 4.7, h: 4.7, yaw }, POLE.znak); }
  }
}

/** Ciezar na linie dlugosci long: wiatr go wychyla, a po podmuchu jeszcze sie buja. -> funkcja (grupa, dt, stan sceny) */
export function wahadlo(x, long) {
  const w = 9.81 / long; let a = 0, va = 0, b = 0, vb = 0;
  const reach = (v) => Math.max(-0.5, Math.min(0.5, 0.022 * v + 0.009 * v * Math.abs(v)));
  return (o, dt, { time, windAt }) => {
    const [along = 0, , aside = 0] = windAt?.(x, 30) ?? [], goal = -reach(along) + 0.012 * Math.sin(time * 0.71), side = -reach(aside) + 0.01 * Math.sin(time * 0.53 + 1);
    for (let left = Math.min(dt, 0.25); left > 0; left -= 1 / 60) { const h = Math.min(left, 1 / 60); va += (w * (goal - a) - 0.22 * va) * h; a += va * h; vb += (w * (side - b) - 0.22 * vb) * h; b += vb * h; }
    o.rotation.set(b, 0.14 * Math.sin(time * 0.31), a);
  };
}
/** Winda towarowa na tyle wiezy: maszt z kratownicy i klatka, ktora jezdzi po nim w gore i w dol, z postojem na koncach. */
function winda(k, { x, z, low, high }) {
  k.paint.ink(RURA); for (const a of [-0.35, 0.35]) k.paint.tube([x + 0.9, low - 1, z + a], [x + 0.9, high + 2.4, z + a], 0.06, 5); for (let y = low, i = 0; y < high + 1.4; y += 1.5, i++) k.paint.tube([x + 0.9, y, z + (i % 2 ? -0.35 : 0.35)], [x + 0.9, y + 1.5, z + (i % 2 ? 0.35 : -0.35)], 0.03, 4); for (let y = low + 6; y < high; y += 8) k.paint.tube([x + 0.9, y, z], [x + 2, y, z], 0.05, 5);
  const own = { paint: batch(CZARNY), napisy: [] }, p = own.paint; p.ink(CZARNY).box([1.7, 0.16, 2.6], 0, 0, 0).box([1.7, 0.12, 2.6], 0, 2.6, 0); for (const a of [-0.8, 0.8]) for (const b of [-1.25, 1.25]) p.box([0.1, 2.6, 0.1], a, 1.3, b); p.ink(POMARANCZ).box([0.05, 1.2, 2.5], -0.82, 0.65, 0); for (const s of [-1, 1]) p.box([1.6, 1.2, 0.05], 0, 0.65, s * 1.27); p.ink(RURA); for (const y of [1.6, 2.1]) { p.tube([-0.82, y, -1.25], [-0.82, y, 1.25], 0.03, 5); for (const s of [-1, 1]) p.tube([-0.8, y, s * 1.25], [0.8, y, s * 1.25], 0.03, 5); } p.ink(SNOW).box([1.6, 0.08, 2.5], 0, 2.7, 0);
  const go = (high - low) / 1.4, stop = 7, all = 2 * (go + stop); // s jazdy w jedna strone i postoju
  k.ruch.push({ ...own, pivot: [x, low, z], move: (o, dt, { time }) => { const t = time % all, up = t < go ? t / go : t < go + stop ? 1 : t < 2 * go + stop ? 1 - (t - go - stop) / go : 0; o.position.y = low + (high - low) * up * up * (3 - 2 * up); } });
}

/** Gora: wieza z rusztowania, na niej kontenery startera, a obok dzwig, ktory trzyma nad rozbiegiem znak firmy. */
export function kontenery(k, { x, y, floor }) {
  const xs = [-4.2, -1.4, 1.4, 4.2].map((a) => x - 0.4 + a); pola(k, { xs, top: () => y - 0.45, foot: () => floor + 2, lines: [-4.3, -2.7, 2.7, 4.3], decks: [[0, -4.3, -2.7], [1, 2.7, 4.3]] });
  k.wood.box([9.6, 0.16, 9.6], x - 0.4, y - 0.34, 0); k.paint.ink(CZARNY).box([9.7, 0.3, 0.16], x - 0.4, y - 0.4, 4.85).box([9.7, 0.3, 0.16], x - 0.4, y - 0.4, -4.85);
  for (const z of [-1.36, 1.36]) kontener(k, { x: x - 0.2, y: y - 0.25, z, snow: false, l: 6.4 }); kontener(k, { x: x - 0.8, y: y + 2.55, z: 0, l: 7.4, w: 3.6, h: 3, hex: CZARNY, glass: 0.001 });
  const w = 6.7, h = w * wysokosc('dzokerek'); for (const s of [1, -1]) { k.paint.ink(POMARANCZ).box([7.1, h + 0.7, 0.08], x - 0.8, y + 4.1, s * 1.9); druk(k, { x: x - 0.8, y: y + 4.1, z: s * 1.98, w, h, yaw: s > 0 ? 0 : Math.PI }, POLE.lico); } k.paint.ink(CZARNY).box([0.08, 2.2, 3.4], x + 2.96, y + 4.1, 0); druk(k, { x: x + 3.04, y: y + 4.1, z: 0, w: 2, h: 2, yaw: Math.PI / 2 }, POLE.znak);
  k.paint.ink(RURA); for (const [a, b, c, d] of [[-5.1, 4.7, 4.3, 4.7], [-5.1, -4.7, 4.3, -4.7], [-5.1, -4.7, -5.1, 4.7]]) for (const up of [0.5, 1]) k.paint.tube([x + a, y - 0.25 + up, b], [x + c, y - 0.25 + up, d], 0.04, 5); for (const [a, b] of [[-5.1, 4.7], [-2, 4.7], [1.2, 4.7], [4.3, 4.7], [-5.1, -4.7], [-2, -4.7], [1.2, -4.7], [4.3, -4.7], [-5.1, 0]]) k.paint.tube([x + a, y - 0.3, b], [x + a, y + 0.8, b], 0.045, 5);
  // naswietlacze na dachu
  for (const a of [-3.6, 2]) for (const b of [-1.4, 1.4]) { k.paint.ink(CZARNY).tube([x + a, y + 5.5, b], [x + a, y + 7.1, b], 0.05, 5).box([0.5, 0.42, 0.7], x + a, y + 7.2, b, -0.5); k.window.box([0.06, 0.32, 0.6], x + a + 0.24, y + 7.1, b, -0.5); }
  // dzwig stoi za rozbiegiem, od strony, w ktora patrzy kamera z boku
  const yaw = 0.1, reach = 50, c = zuraw(farba(k), { x: x + 1.5, z: -12.5, foot: floor + 1.4, top: y + 15.5, yaw, reach, back: 15, trolley: 0.6, drop: 9, wide: 2.2, rope: false }), D = 6.4;
  // znak na haku buja sie na wietrze: wisi w osobnej grupie, zaczepionej w wozku
  { const pivot = c.spot(c.t, c.y - 0.4), low = c.hook - c.y + 0.4, own = { paint: batch(CZARNY), napisy: [] }, mid = low - 1.6 - D / 2, turn = 0.72; // skosem, zeby bylo go widac z boku i z dolu
    own.paint.ink('#24282c'); for (const [a, b] of [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.4], [0.5, 0.4]]) own.paint.tube([a, 0, b], [a * 0.5, low + 1.4, b * 0.4], 0.028, 5); own.paint.tube([0, low + 0.7, 0], [0, low, 0], 0.09, 6).ink(CZERWONY).box([0.8, 0.9, 0.5], 0, low + 1.1, 0);
    own.paint.ink('#24282c'); for (const s of [-1.6, 1.6]) own.paint.tube([0, low, 0], [Math.cos(turn) * s, mid + D / 2 - 0.35, -Math.sin(turn) * s], 0.035, 5); znak(own, { x: 0, y: mid, z: 0, yaw: turn, d: D, plyta: CZARNY });
    k.ruch.push({ ...own, pivot, move: wahadlo(pivot[0], -mid) }); }
  winda(k, { x: x - 6.4, z: 1.6, low: floor + 2, high: y - 0.5 });
  { // tablica na maszcie od strony doliny
    const up = -4.2; k.paint.ink(CZARNY).box([0.08, 4.6, 4.6], x + 1.5 + 1.2, y + 15.5 + up, -12.5); druk(k, { x: x + 1.5 + 1.26, y: y + 15.5 + up, z: -12.5, w: 4.1, h: 4.1, yaw: Math.PI / 2 }, POLE.znak); }
  // tablica z nazwa u nasady ramienia
  const long = 13, tall = long * wysokosc('dzokerek') + 0.5; for (const s of [1, -1]) { const [bx, by, bz] = c.spot(11.5, c.y + 0.5, s * 0.86), [px, py, pz] = c.spot(11.5, c.y + 0.5, s * 0.95); k.paint.ink(BIEL).box([long + 0.6, tall, 0.08], bx, by, bz, 0, yaw); druk(k, { x: px, y: py, z: pz, w: long, h: long * wysokosc('dzokerek'), yaw: yaw + (s > 0 ? 0 : Math.PI) }, POLE.nadruk); }
}

/** Sedziowie siedza w kontenerach budowlanych ustawionych na stalowej ramie, jeden na drugim, kazdy przesuniety. */
export function baraki(k, { x, y, z }) {
  k.paint.ink(CZARNY); for (const a of [-4.4, 0, 4.4]) for (const b of [-1.9, 1.9]) k.paint.box([0.3, 7.4, 0.3], x + a, y + 2.6, z + b); for (const b of [-1.9, 1.9]) { k.paint.tube([x - 4.4, y - 0.6, z + b], [x, y + 5.8, z + b], 0.08, 6).tube([x + 4.4, y - 0.6, z + b], [x, y + 5.8, z + b], 0.08, 6).box([9.6, 0.36, 0.3], x, y + 6.2, z + b); }
  for (let i = 0; i < 3; i++) for (const s of i === 2 ? [0] : [-1, 1]) kontener(k, { x: x + s * 3.15 + (i === 1 ? 0.5 : 0), y: y + 6.4 + i * 2.76, z: z + (i === 1 ? 0.25 : 0), w: 3.6, glass: 0.74, hex: i === 1 ? BIEL : POMARANCZ, snow: i === 2 || (i === 1 && s !== 0) });
  k.paint.ink(RURA).tube([x + 4.6, y + 11.9, z + 2], [x + 6.6, y + 11.9, z + 2], 0.04, 5);
}

/** Baner, ktory trzymaja nad koncem wybiegu dwie gigantyczne koparki (gigant w maszyny.js): nazwa i "trzyma poziom" z obu stron. on(x, z): grunt, off: ile m od osi stoi kazda koparka. */
export function baner(k, { x, off, on, w = 19 }) {
  const name = w * 0.9, h = name * wysokosc('dzokerek'), words = w * 0.92, tall = h + words * 0.15625 + 1.5, z = off - HAK[0], hooks = [-1, 1].map((s) => [s * z, on(x, s * off) + HAK[1]]), top = Math.min(...hooks.map((p) => p[1])) - 1.5, mid = top - tall / 2;
  k.paint.ink(POMARANCZ).box([0.12, tall, w], x, mid, 0).ink(CZARNY).box([0.26, 0.32, w + 0.5], x, top, 0).box([0.2, 0.2, w + 0.2], x, top - tall, 0); for (const s of [-1, 1]) k.paint.box([0.2, tall, 0.2], x, mid, (s * w) / 2);
  k.paint.ink('#4a5157'); for (const [a, y] of hooks) for (const d of [-1.1, 1.1]) k.paint.tube([x, y, a], [x, top + 0.1, a + d], 0.06, 5);
  for (const s of [-1, 1]) { const at = { x: x + s * 0.1, z: 0, yaw: (s * Math.PI) / 2 }; druk(k, { ...at, y: top - 0.6 - h / 2, w: name, h }, POLE.lico); druk(k, { ...at, y: top - tall + 0.6 + (words * 0.15625) / 2, w: words, h: words * 0.15625 }, POLE.podpis); }
}

/** Pacholki drogowe: [[x, y, z], ...], y to snieg pod nimi. */
export function pacholki(k, spots) {
  for (const [x, y, z] of spots) { k.paint.ink(CZARNY).box([0.5, 0.06, 0.5], x, y + 0.03, z).ink(POMARANCZ).drum(0.055, 0.19, 0.78, x, y + 0.44, z, 10).ink('#f4f5f3').drum(0.123, 0.149, 0.15, x, y + 0.42, z, 10).drum(0.09, 0.109, 0.11, x, y + 0.61, z, 10); }
}
