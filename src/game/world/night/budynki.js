// Bryly otoczenia skoczni: domy, bloki, koscioly, hale, wozy, slupy. Wszystko w jednej siatce i jednym materiale (okolica.js), okna liczy shader z komorek na scianie.
import * as THREE from 'three';
import { PLAC, RUCH } from './plac.js';

export { RUCH };

/** Uklady okien: [m miedzy oknami, m miedzy pietrami, szerokosc i wysokosc okna w komorce]. Kolejnosc jak STYLE w okolica.js. */
const PANES = { brak: 0, dom: 1, blok: 2, hala: 3, biuro: 4, kosciol: 5, szyba: 6, cale: 7 };
const CELL = [[1, 1], [2.9, 2.8], [3.3, 2.8], [5.2, 7], [2.5, 3.2], [4.4, 40], [1.9, 3.3], [1, 1]];
const SNOW = '#e9eef4', ROOFTOP = '#dfe6ee', IRON = '#4a5157', DARK = '#23272b';

const inks = new Map(), ink = (hex) => { let c = inks.get(hex); if (!c) { const k = new THREE.Color(hex); inks.set(hex, c = [k.r, k.g, k.b].map((v) => Math.round(Math.sqrt(v) * 255))); } return c; }; // pierwiastek: ciemne barwy w bajcie nie schodza w pasy, shader podnosi do kwadratu

/** Zbiera czworokaty. at ustawia miejsce i obrot, dalej wspolrzedne sa wlasne bryly: x wzdluz, y w gore, z w poprzek. */
export function pile() {
  let room = 6000, n = 0, pos = new Float32Array(room * 3), nor = new Int8Array(room * 4), col = new Uint8Array(room * 4), own = new Uint8Array(room * 4), wal = new Float32Array(room * 4), X = 0, Y = 0, Z = 0, c = 1, s = 0, glow = 0, lift = 0;
  const grow = () => { room *= 2; const more = (A, a) => { const b = new A(a.length * 2); b.set(a); return b; }; pos = more(Float32Array, pos); nor = more(Int8Array, nor); col = more(Uint8Array, col); own = more(Uint8Array, own); wal = more(Float32Array, wal); };
  const P = {
    at(x, y, z, yaw = 0) { X = x; Y = y; Z = z; c = Math.cos(yaw); s = Math.sin(yaw); return P; },
    /** Swiatlo wlasne nastepnych bryl: 0 nic, 1 pelne (iluminacja, lampa, neon). */
    glow(v) { glow = Math.round(v * 255); return P; },
    /** Ile m nad gruntem jest srodek ruchomej czesci: przy ziemi shader przyciemnia sciany. */
    lift(v) { lift = v; return P; },
    /** Czworokat a b c d. w: [u0, v0, u1, v1, ziarno, uklad okien + 16 * pietra] w komorkach okien; a jest w (u0, v0), c w (u1, v1). hex: barwa albo cztery, po jednej na naroznik. */
    quad(a, b, d, e, hex, w = null) {
      if (n + 4 > room) grow();
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], q = e[0] === a[0] && e[1] === a[1] && e[2] === a[2] ? d : e, vx = q[0] - a[0], vy = q[1] - a[1], vz = q[2] - a[2]; // trojkat ma dwa narozniki w jednym miejscu
       let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const len = Math.hypot(nx, ny, nz) || 1; nx *= 127 / len; ny *= 127 / len; nz *= 127 / len;
      const tones = Array.isArray(hex) ? hex.map(ink) : null, one = tones ? null : ink(hex), nX = nx * c + nz * s, nZ = nz * c - nx * s;
      for (let i = 0; i < 4; i++) {
        const p = i === 0 ? a : i === 1 ? b : i === 2 ? d : e, j = n + i, rgb = tones ? tones[i] : one; pos[j * 3] = X + p[0] * c + p[2] * s; pos[j * 3 + 1] = Y + p[1]; pos[j * 3 + 2] = Z + p[2] * c - p[0] * s;
        nor[j * 4] = nX; nor[j * 4 + 1] = ny; nor[j * 4 + 2] = nZ; col[j * 4] = rgb[0]; col[j * 4 + 1] = rgb[1]; col[j * 4 + 2] = rgb[2]; own[j * 4] = Math.min(255, Math.max(0, (p[1] + lift) * 8)); own[j * 4 + 1] = glow;
        if (w) { wal[j * 4] = i === 0 || i === 3 ? w[0] : w[2]; wal[j * 4 + 1] = i < 2 ? w[1] : w[3]; wal[j * 4 + 2] = w[4]; wal[j * 4 + 3] = w[5]; }
      }
      n += 4; return P;
    },
    /** Prostopadloscian bez spodu; y to dol. top: barwa wierzchu, taper: jaka czesc dlugosci i szerokosci zostaje u gory. */
    box(x, y, z, sx, sy, sz, hex, { top = hex, tx = 1, tz = tx, dx = 0, lid = true, w = null } = {}) {
      const a = sx / 2, b = sz / 2, A = a * tx, B = b * tz, h = y + sy, X1 = x + dx;
      P.quad([x - a, y, z + b], [x + a, y, z + b], [X1 + A, h, z + B], [X1 - A, h, z + B], hex, w).quad([x + a, y, z - b], [x - a, y, z - b], [X1 - A, h, z - B], [X1 + A, h, z - B], hex, w).quad([x + a, y, z + b], [x + a, y, z - b], [X1 + A, h, z - B], [X1 + A, h, z + B], hex, w).quad([x - a, y, z - b], [x - a, y, z + b], [X1 - A, h, z + B], [X1 - A, h, z - B], hex, w);
      return lid ? P.quad([X1 - A, h, z + B], [X1 + A, h, z + B], [X1 + A, h, z - B], [X1 - A, h, z - B], top) : P;
    },
    /** Sciana z oknami od (x0, z0) do (x1, z1), od gruntu do wysokosci high; dol siega 3 m pod ziemie. */
    wall(x0, z0, x1, z1, high, hex, pane = 0, seed = 0, floors = 99) {
      const long = Math.hypot(x1 - x0, z1 - z0), [cu, cv] = CELL[pane], many = Math.max(1, Math.floor((long - 0.6) / cu)), rim = 0.35 * (many / long);
      return P.quad([x0, -3, z0], [x1, -3, z1], [x1, high, z1], [x0, high, z0], hex, pane ? [-rim, -3 / cv, many + rim, high / cv, seed + many * 64, pane + 16 * floors] : null);
    },
    walls(l, w, high, hex, pane = 0, seed = 0, floors = 99, x = 0, z = 0) { const a = l / 2, b = w / 2; return P.wall(x - a, z + b, x + a, z + b, high, hex, pane, seed, floors).wall(x + a, z - b, x - a, z - b, high, hex, pane, seed + 0.17, floors).wall(x + a, z + b, x + a, z - b, high, hex, pane, seed + 0.31, floors).wall(x - a, z - b, x - a, z + b, high, hex, pane, seed + 0.53, floors); },
    /** Dach dwuspadowy z grubym sniegiem, kalenica wzdluz x. y: okap, eave: ile wystaje. gable: barwa szczytu, hip: jaka czesc szczytu scieta. */
    roof(l, w, y, pitch, { eave = 0.9, gable = '#5a4634', board = '#3a2c20', snow = 0.38, hex = SNOW, hip = 0, x = 0, z = 0, light = 0 } = {}) {
      const rise = (w / 2) * pitch, a = l / 2, b = w / 2, A = a + eave, B = b + eave, low = y - eave * pitch, top = y + rise, cut = hip * rise / pitch, R = A - (hip ? cut + eave * 0.4 : 0);
      for (const s of [-1, 1]) { // szczyty
        const X1 = x + s * a, g = gable; P.quad([X1, y, z - b], [X1, y, z + b], [X1, y + rise * (1 - hip), z + b * hip], [X1, y + rise * (1 - hip), z - b * hip], g);
        if (!hip) P.quad([X1, y, z - b], [X1, y, z + b], [X1, top, z], [X1, top, z], g); else P.quad([x + s * (A - 0.02), top - cut * pitch, z - cut], [x + s * (A - 0.02), top - cut * pitch, z + cut], [x + s * R, top + snow, z], [x + s * R, top + snow, z], hex);
        if (light) P.glow(0).quad([X1 + s * 0.06, y + 0.5, z - 0.6], [X1 + s * 0.06, y + 0.5, z + 0.6], [X1 + s * 0.06, y + 1.8, z + 0.6], [X1 + s * 0.06, y + 1.8, z - 0.6], '#8d8478', [0, 0, 1, 1, light, PANES.cale + 16]);
      }
      const zc = hip ? cut : 0;
      for (const s of [-1, 1]) {
        const eaveZ = z + s * B, up = z + s * zc;
        P.quad([x - A, low + snow, eaveZ], [x + A, low + snow, eaveZ], [x + (hip ? A : R), top + snow - zc * pitch, up], [x - (hip ? A : R), top + snow - zc * pitch, up], hex); if (hip) P.quad([x - A, top + snow - zc * pitch, up], [x + A, top + snow - zc * pitch, up], [x + R, top + snow, z], [x - R, top + snow, z], hex);
        P.quad([x - A, low - 0.16, eaveZ], [x + A, low - 0.16, eaveZ], [x + A, low + 0.06, eaveZ], [x - A, low + 0.06, eaveZ], board).quad([x - A, low + 0.06, eaveZ], [x + A, low + 0.06, eaveZ], [x + A, low + snow, eaveZ - s * 0.12], [x - A, low + snow, eaveZ - s * 0.12], hex);
        for (const e of [-1, 1]) { const X1 = x + e * A; P.quad([X1, low - 0.16, eaveZ], [X1, top - 0.16 - zc * pitch, up], [X1, top + 0.06 - zc * pitch, up], [X1, low + 0.06, eaveZ], board).quad([X1, low + 0.06, eaveZ], [X1, top + 0.06 - zc * pitch, up], [X1, top + snow - zc * pitch, up], [X1, low + snow, eaveZ], hex); }
      }
      return P;
    },
    /** Slup, komin, walec: many scian, promien u dolu i u gory. rings: [[y, r], ...] dla bryl obrotowych. */
    turn(x, z, rings, many, hex, { w = 0, seed = 0, cap = false, inks: tones = null } = {}) {
      for (let k = 1; k < rings.length; k++) for (let i = 0; i < many; i++) {
        const a = (i / many) * 6.2832, b = ((i + 1) / many) * 6.2832, [y0, r0] = rings[k - 1], [y1, r1] = rings[k];
        P.quad([x + Math.cos(b) * r0, y0, z + Math.sin(b) * r0], [x + Math.cos(a) * r0, y0, z + Math.sin(a) * r0], [x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1], [x + Math.cos(b) * r1, y1, z + Math.sin(b) * r1], tones?.[k - 1] ?? hex, w ? [0, 0, 1, 1, seed + i * 0.07 + k * 0.13, w + 16] : null);
      }
      if (cap) { const [y, r] = rings.at(-1), h = many / 2; for (let i = 0; i < h; i++) { const p = (j) => [x + Math.cos((j / many) * 6.2832) * r, y, z + Math.sin((j / many) * 6.2832) * r]; P.quad(p(i), p(i + 1), p(many - i - 1), p((many - i) % many), typeof cap === 'string' ? cap : hex); } }
      return P;
    },
    /** Pret miedzy punktami, przekroj trojkatny. */
    rod(a, b, r, hex, r1 = r) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d) || 1, side = Math.abs(d[1]) > len * 0.9 ? [1, 0, 0] : [-d[2] / Math.hypot(d[0], d[2]), 0, d[0] / Math.hypot(d[0], d[2])], up = [(d[1] * side[2] - d[2] * side[1]) / len, (d[2] * side[0] - d[0] * side[2]) / len, (d[0] * side[1] - d[1] * side[0]) / len];
      const at = (p, k, q) => { const u = Math.cos(k * 2.0944) * q, v = Math.sin(k * 2.0944) * q; return [p[0] + side[0] * u + up[0] * v, p[1] + side[1] * u + up[1] * v, p[2] + side[2] * u + up[2] * v]; };
      for (let k = 0; k < 3; k++) P.quad(at(a, k, r), at(a, k + 1, r), at(b, k + 1, r1), at(b, k, r1), hex);
      return P;
    },
    get count() { return n; },
    geometry() {
      const g = new THREE.BufferGeometry(), idx = new Uint32Array((n / 4) * 6); for (let i = 0, k = 0; i < n; i += 4) { idx[k++] = i; idx[k++] = i + 1; idx[k++] = i + 2; idx[k++] = i; idx[k++] = i + 2; idx[k++] = i + 3; }
      g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, n * 3), 3)); const part = (array) => new THREE.InterleavedBuffer(array.slice(0, n * 4), 4), field = (name, buffer, many, from = 0) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, many, from, true)), rest = part(own);
      field('normal', part(nor), 3); field('color', part(col), 3); field('tall', rest, 1); field('glow_', rest, 1, 1); g.setAttribute('wall', new THREE.BufferAttribute(wal.slice(0, n * 4), 4)); g.setIndex(new THREE.BufferAttribute(idx, 1));
      return g;
    },
  };
  return P;
}

/** Domy: barwy scian do wyboru, szczyt, deska okapu, wymiary [dlugosc, szerokosc], pietra, nachylenie dachu, okap, naczolek. */
const HOUSES = {
  podhale: { walls: ['#6b4a30', '#7a5638', '#5a3d28', '#d9cdb8', '#8a6440'], gable: ['#5a3d28', '#6b4a30'], base: '#8b857c', size: [[11, 9], [14, 10.5], [12, 9.5]], floors: [1, 2, 2], pitch: 1.12, eave: 1.1, hip: 0.3 },
  alpy: { walls: ['#efe8da', '#e8dcc4', '#f3efe6', '#e6d9c0'], gable: ['#6d4a30', '#82593a', '#5d412c'], base: '#d8d0c0', size: [[14, 11], [17, 13], [13, 11]], floors: [2, 3, 2], pitch: 0.46, eave: 1.8, balcony: true },
  nord: { walls: ['#a02c22', '#a02c22', '#c98a2c', '#ece9e2', '#31566e', '#8f2a20', '#4f6b52'], gable: null, base: '#77787a', size: [[10, 7.5], [12, 8], [9, 7]], floors: [1, 2, 1], pitch: 0.86, eave: 0.45, trim: '#f1efe9' },
  wloska: { walls: ['#d9c3a0', '#cdb08a', '#e2d3b8', '#c9a27c', '#d8b99a'], gable: null, base: '#a89a86', size: [[10, 8], [12, 9], [9, 8]], floors: [2, 3, 3], pitch: 0.36, eave: 0.5, roof: '#d9d5d2' },
  bale: { walls: ['#54402f', '#604834', '#483628'], gable: null, base: '#7d7a75', size: [[9, 7], [10, 7.5]], floors: [1, 1], pitch: 0.95, eave: 1 },
  osiedle: { walls: ['#e4dfd2', '#cfd6cf', '#e8d8b4', '#d8c8bc', '#c9d2da'], gable: null, base: '#8e8e8c', size: [[10, 9], [12, 9]], floors: [2, 2], pitch: 0.75, eave: 0.6 },
  huta: { walls: ['#8c5040', '#7e4638', '#9a6450', '#b9a48c'], gable: null, base: '#5f5a56', size: [[12, 9], [16, 9]], floors: [2, 2], pitch: 0.7, eave: 0.35 },
  anglia: { walls: ['#b8a888', '#ab9c7e', '#c2b498', '#b3a58a', '#cfc9ba'], gable: null, base: '#94825f', size: [[11, 7], [15, 7.5], [9, 7], [18, 7.5]], floors: [2, 2, 2, 2], pitch: 1.02, eave: 0.35, trim: null, roof: '#8b8576', chimneys: true },
  miasto: { walls: ['#c9c6c0', '#aeb2b6', '#d8d4cc', '#8f979e', '#bfae9c'], gable: null, base: '#8a8a88', size: [[18, 14], [24, 15], [15, 15]], floors: [4, 7, 5], pitch: 0, eave: 0 },
};

function house(P, { style = 'podhale', seed = 0, plain = false, dark = false }) {
  const o = HOUSES[style] ?? HOUSES.podhale, r = (k) => { const v = Math.sin((seed + 0.13) * 91.7 * k + k * 7.3) * 43758.5; return v - Math.floor(v); }, pick = (list, k) => list[Math.floor(r(k) * list.length)], i = Math.floor(r(1) * o.size.length), [l, w] = o.size[i], many = o.floors[i], h = many * 2.8 + 0.35, hex = pick(o.walls, 2), gable = o.gable ? pick(o.gable, 3) : hex;
  if (!o.pitch) { // kamienica z plaskim dachem
    const tall = many * (0.8 + 0.7 * r(5)) * 3.2 + 1; P.walls(l, w, tall, hex, dark ? 0 : r(6) < 0.5 ? PANES.biuro : PANES.blok, seed).box(0, tall - 0.02, 0, l, 0.02, w, hex, { top: ROOFTOP }); if (!plain) P.box(l * 0.2, tall, 0, 4, 2.6, 4, hex, { top: SNOW }); return tall;
  }
  if (plain) { P.walls(l, w, h, hex, PANES.dom, seed, many); P.roof(l, w, h, o.pitch, { eave: o.eave, gable, hex: o.roof ?? SNOW, hip: 0 }); return h; }
  P.walls(l + 0.16, w + 0.16, 0.75, o.base); P.walls(l, w, h, many > 1 && o.gable ? pick([o.walls.at(-2), '#ded3c0', hex], 4) : hex, PANES.dom, seed, many);
  if (many > 1 && o.gable) { const b = 2.8 * (many - 1) + 0.2; for (const s of [-1, 1]) P.quad([-l / 2, b, s * (w / 2 + 0.05)], [l / 2, b, s * (w / 2 + 0.05)], [l / 2, h, s * (w / 2 + 0.05)], [-l / 2, h, s * (w / 2 + 0.05)], gable, [-0.1, b / 2.8, Math.floor((l - 0.6) / 2.9) + 0.1, h / 2.8, seed + 0.4 + 64 * Math.floor((l - 0.6) / 2.9), PANES.dom + 16 * many]); }
  P.roof(l, w, h, o.pitch, { eave: o.eave, gable, hex: o.roof ?? SNOW, hip: o.hip ?? 0, light: seed + 0.71, board: o.trim ?? '#3a2c20' });
  const top = h + (w / 2) * o.pitch, cx = l * (0.15 + 0.2 * r(7)) * (r(8) < 0.5 ? -1 : 1); P.box(cx, top - 1.6, w * 0.12, 0.8, 2.7, 0.8, style === 'huta' || style === 'nord' ? '#7a4a3c' : '#9a9086', { top: SNOW });
  if (o.chimneys) for (const s of [-1, 1]) { const y = h + (w / 2) * o.pitch; P.box(s * (l / 2 - 0.45), h, 0, 0.9, y - h + 1.7, 1.5, w % 1 ? hex : '#8a5646', { top: SNOW }); for (const z of [-0.35, 0.35]) P.box(s * (l / 2 - 0.45), y + 1.65, z, 0.32, 0.55, 0.32, '#a2603f'); } // kominy w szczytach: na jednych domach z kamienia, na innych z czerwonej cegly
  if (o.balcony) for (const s of [-1, 1]) for (let f = 1; f < many; f++) P.box(0, f * 2.8 - 0.1, s * (w / 2 + 0.75), l * 0.94, 1.05, 0.16, gable).box(0, f * 2.8 - 0.2, s * (w / 2 + 0.4), l * 0.94, 0.12, 0.8, gable);
  if (o.trim) for (const a of [-1, 1]) for (const b of [-1, 1]) P.box(a * l / 2, 0, b * w / 2, 0.3, h, 0.3, o.trim);
  if (o.hip && l > 12) for (const s of [-1, 1]) { const y = h + 0.5; P.quad([-1.6, y, s * (w / 2 - 0.2)], [1.6, y, s * (w / 2 - 0.2)], [1.6, y + 1.7, s * (w / 2 - 0.2)], [-1.6, y + 1.7, s * (w / 2 - 0.2)], gable, [0, 0, 2, 1, seed + 0.9 + 128, PANES.dom + 16]).quad([-2, y + 1.7, s * (w / 2 + 0.3)], [2, y + 1.7, s * (w / 2 + 0.3)], [2, y + 2.6, s * (w / 2 - 2.6)], [-2, y + 2.6, s * (w / 2 - 2.6)], SNOW).quad([-2, y + 1.45, s * (w / 2 + 0.3)], [2, y + 1.45, s * (w / 2 + 0.3)], [2, y + 1.75, s * (w / 2 + 0.3)], [-2, y + 1.75, s * (w / 2 + 0.3)], '#3a2c20'); for (const e of [-1, 1]) P.quad([e * 1.6, y, s * (w / 2 - 0.2)], [e * 1.6, y + 1.7, s * (w / 2 - 0.2)], [e * 1.6, y + 2.3, s * (w / 2 - 2.4)], [e * 1.6, y, s * (w / 2 - 0.9)], gable); }
  return top;
}

const CHURCHES = { iglica: ['#e6ddcc', '#4c3b2e'], dzwonnica: ['#d9c3a0', '#b98c66'], cebula: ['#efe9da', '#59513f'], cegla: ['#8c4a38', '#3f4a4c'], klepki: ['#eceae4', '#2f3438'], norman: ['#b9a785', '#6f6a5c'], nowy: ['#d6d2ca', '#5b4a3c'] };
/** Kosciol: nawa wzdluz x, wieza na poczatku. W nocy oswietlony od dolu. */
function church(P, { style = 'iglica' }, night) {
  const [wall, top] = CHURCHES[style]; P.glow(night ? 0.55 : 0);
  if (style === 'nowy') { P.walls(26, 16, 7, wall, PANES.kosciol, 0.4, 1).roof(26, 16, 7, 1.25, { gable: wall, board: top, eave: 0.8 }).box(-20, -2, 6, 3.4, 30, 3.4, wall, { top: SNOW, tx: 0.7 }); P.glow(1).box(-20, 28.6, 6, 0.3, 4, 0.3, '#ffe9c0').box(-20, 30.6, 6, 0.3, 0.35, 2, '#ffe9c0').glow(0); return; }
  const slim = style === 'klepki', l = slim ? 18 : 25, w = slim ? 9 : 12, h = slim ? 6 : 9; P.walls(l, w, h, wall, PANES.kosciol, 0.3, 1).roof(l, w, h, style === 'dzwonnica' ? 0.45 : 1.15, { gable: wall, board: top, eave: 0.5 }).walls(7, w * 0.62, h * 0.8, wall, PANES.kosciol, 0.6, 1, l / 2 + 3).roof(7, w * 0.62, h * 0.8, 1, { x: l / 2 + 3, gable: wall, eave: 0.3 });
  const t = slim ? 4 : 6, tx = style === 'dzwonnica' ? -l / 2 - 5 : -l / 2 - t / 2 + 0.5, tz = style === 'dzwonnica' ? 9 : 0, high = slim ? 12 : style === 'dzwonnica' ? 27 : style === 'norman' ? 16 : 20; P.walls(t, t, high, wall, 0, 0, 1, tx, tz);
  for (const s of [-1, 1]) for (const q of [0, 1]) { const y = high - 4.2, a = [[-0.9, y], [0.9, y], [0.9, y + 2.8], [-0.9, y + 2.8]].map(([u, v]) => (q ? [tx + s * (t / 2 + 0.05), v, tz + u] : [tx + u, v, tz + s * (t / 2 + 0.05)])); P.quad(...a, DARK); }
  if (style === 'norman') { // krotka, gruba wieza z blankami i masztem, jak przy wiejskich kosciolach w Anglii
    P.box(tx, high, tz, t + 0.5, 0.45, t + 0.5, wall, { top: SNOW }); for (let i = 0; i < 4; i++) { const a = -t / 2 + (i + 0.5) * (t / 4) * 1.02; for (const s of [-1, 1]) if (i % 1 === 0) P.box(tx + a, high + 0.45, tz + s * (t / 2 + 0.05), t / 7, 1.1, 0.4, wall, { top: SNOW }).box(tx + s * (t / 2 + 0.05), high + 0.45, tz + a, 0.4, 1.1, t / 7, wall, { top: SNOW }); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) P.box(tx + a * (t / 2 + 0.2), -2, tz + b * (t / 2 + 0.2), 1.1, high * 0.8 + 2, 1.1, wall, { top: SNOW, tx: 0.7 }).box(tx + a * (t / 2), high + 0.45, tz + b * (t / 2), 0.55, 2.2, 0.55, wall, { top: SNOW, tx: 0.4 });
    P.rod([tx, high, tz], [tx, high + 7, tz], 0.07, '#d9d6cc').glow(0); return;
  }
  P.box(tx, high, tz, t + 0.9, 0.5, t + 0.9, top, { top: SNOW }); P.glow(night ? 0.25 : 0);
  if (style === 'cebula') P.turn(tx, tz, [[high + 0.5, t * 0.44], [high + 1.6, t * 0.62], [high + 3.4, t * 0.66], [high + 5, t * 0.36], [high + 6, t * 0.14], [high + 7.2, t * 0.2], [high + 10.5, 0.05]], 8, top, { inks: [top, top, top, SNOW, top, top] });
  else if (style === 'dzwonnica') P.turn(tx, tz, [[high + 0.5, t * 0.74], [high + 4.6, 0.05]], 4, SNOW); else P.turn(tx, tz, [[high + 0.5, t * 0.68], [high + (slim ? 8 : 15), 0.05]], 8, top, {}).turn(tx - 0.12, tz, [[high + 0.5, t * 0.67], [high + (slim ? 6 : 11), t * 0.18]], 8, SNOW);
  P.glow(night ? 0.8 : 0).rod([tx, high + 4, tz], [tx, high + (style === 'cebula' ? 12.5 : style === 'dzwonnica' ? 6.8 : slim ? 9.4 : 17), tz], 0.09, '#d8c48a').glow(0);
}

function hotel(P, { style = 'podhale', seed = 0.2 }, night) {
  const rough = style === 'schronisko', wood = style === 'alpy' ? '#7a5236' : '#5a3d28', plaster = rough ? '#8d8478' : style === 'alpy' ? '#efe8da' : '#d9cdb8', l = rough ? 34 : 48, w = rough ? 14 : 16, many = rough ? 3 : 5, h = many * 2.9 + 1;
  P.walls(l, w, 4, plaster, night || rough ? PANES.szyba : PANES.dom, seed, 1); // parter w szkle
  P.walls(l - 0.4, w - 0.4, h, wood, PANES.dom, seed + 0.2, many).roof(l, w, h, style === 'alpy' ? 0.5 : 0.95, { eave: 1.8, gable: wood, hip: style === 'podhale' ? 0.25 : 0, light: seed + 0.5 });
  for (const s of [-1, 1]) for (let f = 1; f < many; f++) P.box(0, f * 2.9 + 0.2, s * (w / 2 + 0.6), l * 0.96, 1, 0.14, f % 2 ? plaster : wood);
  for (const x of rough ? [0] : [-l * 0.28, l * 0.28]) { P.walls(10, w + 3.4, h + 2.4, plaster, PANES.dom, seed + x, many, x); for (const s of [-1, 1]) P.quad([x - 5.6, h + 2, s * (w / 2 + 2.3)], [x, h + 7.2, s * (w / 2 + 2.3)], [x, h + 7.6, 0], [x - 5.6, h + 2.4, 0], SNOW).quad([x + 5.6, h + 2, s * (w / 2 + 2.3)], [x, h + 7.2, s * (w / 2 + 2.3)], [x, h + 7.6, 0], [x + 5.6, h + 2.4, 0], SNOW).quad([x - 5, h + 2.4, s * (w / 2 + 1.7)], [x + 5, h + 2.4, s * (w / 2 + 1.7)], [x, h + 7, s * (w / 2 + 1.7)], [x, h + 7, s * (w / 2 + 1.7)], wood); }
  P.box(0, 3.3, w / 2 + 3, 9, 0.4, 4, wood, { top: SNOW }); for (const x of [-4, 4]) P.box(x, -2, w / 2 + 4.6, 0.4, 5.4, 0.4, wood);
  if (night) P.glow(0.9).box(0, 3.0, w / 2 + 4.9, 8.6, 0.24, 0.1, '#ffdca0').glow(0);
}

/** Blok z wielkiej plyty: loggie, pasy barwne na szczytach, nadbudowki wind. */
function flats(P, { floors = 4, seed = 0 }) {
  const tower = floors > 8, l = tower ? 24 : 46, w = tower ? 14 : 11, h = floors * 2.8 + 1.4, tint = ['#d8d2c2', '#cdd3cf', '#dcc9a8', '#c8ced6'][Math.floor(seed * 4)], band = ['#b8643a', '#3f7a72', '#c79a3a', '#5a78a0'][Math.floor(seed * 4)];
  P.walls(l, w, h, tint, PANES.blok, seed, floors).box(0, h - 0.4, 0, l + 0.3, 0.7, w + 0.3, '#8d8f90', { top: ROOFTOP });
  for (const s of [-1, 1]) P.quad([s * (l / 2 + 0.05), 0.8, -w * 0.18], [s * (l / 2 + 0.05), 0.8, w * 0.18], [s * (l / 2 + 0.05), h - 0.4, w * 0.18], [s * (l / 2 + 0.05), h - 0.4, -w * 0.18], band);
  for (let x = -l / 2 + 5; x < l / 2 - 2; x += 10.5) { for (let f = 1; f < floors; f++) P.box(x, f * 2.8 + 0.1, w / 2 + 0.5, 3.1, 1, 1, band); P.box(x + 3, h + 0.2, 0, 3, 2.2, 3.4, tint, { top: SNOW }).box(x + 4.4, -1, -w / 2 - 0.8, 3, 3.6, 1.7, '#6f7478', { top: SNOW }); }
}

function hall(P, { l = 58, w = 30, seed = 0 }) {
  const h = 11 + seed * 4, brick = seed > 0.55 ? '#7c4a3c' : '#8a5444', many = Math.round(l / 9.6), step = l / many;
  P.walls(l, w, h, brick, PANES.hala, seed, 1); for (let i = 0; i <= many; i++) for (const s of [-1, 1]) P.box(-l / 2 + i * step, -2, s * (w / 2 + 0.2), 0.9, h + 2.4, 0.6, '#6d4034', { top: SNOW });
  for (let i = 0; i < many; i++) { // dach pilasty: pochylo snieg, pionowo szklo
    const a = -l / 2 + i * step, b = a + step; P.quad([a, h, w / 2], [b, h + 4, w / 2], [b, h + 4, -w / 2], [a, h, -w / 2], SNOW).quad([b, h, -w / 2], [b, h, w / 2], [b, h + 4, w / 2], [b, h + 4, -w / 2], '#4c5358', [0, 0, Math.round(w / 2.4), 1, seed + i * 0.1 + 64 * Math.round(w / 2.4), PANES.szyba + 16]);
    for (const s of [-1, 1]) P.quad([a, h, s * w / 2], [b, h, s * w / 2], [b, h + 4, s * w / 2], [a, h, s * w / 2], brick);
  }
}

const COACH = ['#e8e9ea', '#b8242a', '#24528c', '#e0a322', '#2f6b4a', '#dfe2e4'], CAR = ['#c9ccd0', '#2a2d31', '#8b1f22', '#e8eaec', '#24406b', '#6a7076', '#3b5a44', '#b4b8bc'];
const LIFT = '#7d868d';

/** Rodzaj rzeczy -> jak ja zbudowac. o: wpis z okolice.js, e: { night, ground(x, z): wysokosc gruntu, base } */
/** Tarcza znaku Pig Squeal na scianie zwroconej wzdluz z: rozowe kolo z bialym ogonkiem. */
function disc(P, x, y, z, r) {
  const f = Math.sign(z), at = (a, q, up = 0) => [x + f * Math.cos(a) * q, y + Math.sin(a) * q, z + f * up], n = 20; for (let i = 0; i < n; i += 1) P.quad(at((i / n) * 6.2832, r), at(((i + 1) / n) * 6.2832, r), [x, y, z], [x, y, z], '#d9386a');
  const line = [[-0.6, -0.3], [-0.3, -0.38], [0.02, -0.36], [0.22, -0.16], [0.2, 0.12], [0, 0.24], [-0.18, 0.1], [-0.12, -0.16], [0.14, -0.3], [0.46, -0.22], [0.66, 0.04]].map(([a, b]) => [x + f * a * r, y + b * r]);
  for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [c, d] = line[i], len = Math.hypot(c - a, d - b), wide = r * (i === 1 || i > 9 ? 0.06 : 0.1), nx = -((d - b) / len) * wide, ny = ((c - a) / len) * wide, up = z + f * 0.04; P.quad([a - nx, b - ny, up], [c - nx, d - ny, up], [c + nx, d + ny, up], [a + nx, b + ny, up], '#ffffff'); }
}
/** Silos paszowy na nogach, z lejem u dolu. */
function paszowy(P, x, z) { P.turn(x, z, [[1.4, 0.25], [3, 1.35], [7, 1.35], [8, 0.3]], 14, '#eef1ef', { inks: ['#dfe4e1', '#f2f4f3', SNOW] }).turn(x, z, [[4.4, 1.38], [5, 1.38]], 14, '#00573a'); for (const a of [0.785, 2.356, 3.927, 5.498]) P.rod([x + Math.cos(a) * 1.3, -1, z + Math.sin(a) * 1.3], [x + Math.cos(a) * 1.3, 3.2, z + Math.sin(a) * 1.3], 0.08, '#98a1a6'); }
/** Swinia: beczkowaty tulow, ryj, klapniete uszy i zakrecony ogonek. */
function swinia(P, X, Y, Z, yaw, k, hex) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (x, y, z) => [X + (x * c + z * s) * k, Y + y * k, Z + (z * c - x * s) * k], n = 14, body = [[-0.7, 0.51, 0.06], [-0.68, 0.51, 0.14], [-0.62, 0.52, 0.22], [-0.5, 0.535, 0.28], [-0.3, 0.54, 0.31], [-0.1, 0.53, 0.32], [0.1, 0.52, 0.31], [0.26, 0.535, 0.29], [0.4, 0.55, 0.26], [0.52, 0.56, 0.235], [0.62, 0.56, 0.2], [0.71, 0.53, 0.15], [0.8, 0.5, 0.11], [0.88, 0.48, 0.1]];
  for (let j = 1; j < body.length; j++) for (let i = 0; i < n; i++) { const p = ([x, y, r], q) => at(x, y + Math.sin((q / n) * 6.2832) * r, Math.cos((q / n) * 6.2832) * r); P.quad(p(body[j - 1], i), p(body[j], i), p(body[j], i + 1), p(body[j - 1], i + 1), j === body.length - 1 ? '#c39a8d' : hex); }
  { const r = 0.1, p = (q) => at(0.88, 0.48 + Math.sin(q) * r, Math.cos(q) * r); P.quad(p(0.78), p(2.36), p(3.93), p(5.5), '#b08578'); }
  for (const e of [-1, 1]) P.quad(at(0.5, 0.74, e * 0.06), at(0.52, 0.72, e * 0.2), at(0.7, 0.62, e * 0.2), at(0.66, 0.68, e * 0.1), '#c79e92'); for (const [x, z] of [[-0.45, 0.16], [-0.45, -0.16], [0.36, 0.15], [0.36, -0.15]]) P.rod(at(x, 0.4, z), at(x + 0.02, -0.06, z), 0.065 * k, hex, 0.045 * k);
  const tail = [[-0.68, 0.6, 0], [-0.76, 0.66, 0.03], [-0.8, 0.6, 0.06], [-0.76, 0.56, 0.02], [-0.8, 0.62, -0.03], [-0.88, 0.62, 0]]; for (let i = 1; i < tail.length; i++) P.rod(at(...tail[i - 1]), at(...tail[i]), 0.018 * k, '#c79e92');
}

export const BUILD = {
  ...PLAC,
  dom: (P, o) => house(P, o), kosciol: (P, o, e) => church(P, o, e.night), hotel: (P, o, e) => hotel(P, o, e.night), blok: (P, o) => flats(P, o), hala: (P, o) => hall(P, o),
  stodola(P, { seed }) { const l = 18 + seed * 5, w = 10; P.walls(l + 0.3, w + 0.3, 1, '#8a857c').walls(l, w, 4.6, '#4b3a2c').roof(l, w, 4.6, 1.05, { eave: 1.3, gable: '#43342a', snow: 0.5, hip: 0.25 }); for (const s of [-1, 1]) P.box(1, -1, s * (w / 2 + 0.08), 3.8, 4.8, 0.14, '#33281e').box(1, 3.7, s * (w / 2 + 0.12), 4.2, 0.24, 0.2, '#6b5743'); P.rod([-l * 0.3, 0, w / 2 + 0.5], [-l * 0.3 + 1.2, 4.6, w / 2 + 0.2], 0.06, '#7d6a52').rod([-l * 0.3 + 0.7, 0, w / 2 + 0.5], [-l * 0.3 + 1.9, 4.6, w / 2 + 0.2], 0.06, '#7d6a52'); },
  /** Pub: dlugi kamienny dom pod lupkiem, ciemna witryna, szyld na slupie. */
  pub(P, { seed }, { night }) {
    house(P, { style: 'anglia', seed: 0.02 + seed * 0.1 }); P.walls(12, 9.2, 2.9, '#1f3a30', PANES.szyba, seed, 1); P.box(0, 2.9, 0, 12.4, 0.35, 9.6, '#1f3a30', { top: SNOW }); for (const s of [-1, 1]) P.box(0, 2.35, s * 4.66, 7, 0.5, 0.08, '#d8b25a');
    P.box(-9.5, -1, 6.2, 0.18, 5.6, 0.18, '#2a2d31', { top: SNOW }).box(-8.7, 3.1, 6.2, 1.3, 1.5, 0.1, '#7a2430').box(-8.7, 3.55, 6.26, 0.6, 0.6, 0.08, '#d8b25a'); if (night) P.glow(0.8).box(0, 2.9, 4.95, 6.6, 0.12, 0.1, '#ffdca0').glow(0);
  },
  /** Czerwona budka telefoniczna. */
  budkatel(P) { P.box(0, 0, 0, 0.95, 2.35, 0.95, '#b3161c').box(0, 2.35, 0, 1.05, 0.2, 1.05, '#b3161c', { top: SNOW, tx: 0.7 }); for (const s of [-1, 1]) P.quad([-0.36, 0.45, s * 0.485], [0.36, 0.45, s * 0.485], [0.36, 2, s * 0.485], [-0.36, 2, s * 0.485], '#cfd6d2', [0, 0, 1, 1, 0.12, PANES.cale + 16]).quad([s * 0.485, 0.45, -0.36], [s * 0.485, 0.45, 0.36], [s * 0.485, 2, 0.36], [s * 0.485, 2, -0.36], '#cfd6d2', [0, 0, 1, 1, 0.3, PANES.cale + 16]); },
  /** Namiot ekipy w gorach. */
  namiot(P, { seed }) { const hex = seed < 0.4 ? '#d9622a' : seed < 0.7 ? '#d8a53a' : '#31566e', r = 2.3; P.turn(0, 0, [[-0.3, r], [0.8, r * 0.94], [1.6, r * 0.66], [2.1, r * 0.25], [2.15, 0.05]], 10, hex); },
  szopa(P, { seed }) { P.walls(6 + seed * 2, 4.6, 2.3, '#54432f').roof(6 + seed * 2, 4.6, 2.3, 0.9, { eave: 0.7, gable: '#4b3a2c', snow: 0.42 }); },
  kapliczka(P) { P.box(0, -1, 0, 1, 3, 1, '#e4dccb').box(0, 2, 0, 0.8, 0.9, 0.8, '#5b4632').quad([-0.3, 2.1, 0.42], [0.3, 2.1, 0.42], [0.3, 2.75, 0.42], [-0.3, 2.75, 0.42], '#d9a860', [0, 0, 1, 1, 0.02, PANES.cale + 16]).roof(1, 1, 2.9, 1.2, { eave: 0.4, gable: '#5b4632', snow: 0.22 }).rod([0, 3.3, 0], [0, 4.4, 0], 0.05, '#6b5743'); },
  /** Bacowka: niski zrab i wielki, prawie do ziemi, dach z gontu; dym idzie przez dach (okolica.js). */
  bacowka(P, { seed }) { P.walls(10.2, 7.7, 0.6, '#8a857c').walls(10, 7.5, 2.1, seed < 0.5 ? '#5f4a35' : '#6d543b', PANES.dom, seed, 1).roof(10, 7.5, 2.1, 1.3, { eave: 1.2, gable: '#4b3a2b', snow: 0.46, hip: 0.35 }).box(-2.6, 0, 3.8, 1.1, 1.9, 0.12, '#3a2a1c').box(3.9, -0.4, 5, 2.6, 1.5, 1, '#7a5c3e', { top: SNOW }); },
  /** Stary dab bez lisci: gruby pien i konary, ktore dziela sie cztery razy. */
  dab(P, { seed }) {
    const wild = (k) => { const v = Math.sin(seed * 91.7 + k * 12.9898) * 43758.5; return v - Math.floor(v); }; let k = 0;
    const grow = (a, dir, long, r, left) => {
      const b = a.map((v, i) => v + dir[i] * long); P.rod(a, b, r, left ? '#4b4138' : '#5d5349', r * 0.62); if (!left) return;
      const n = left === 4 ? 5 : 3; for (let i = 0; i < n; i++) { const w = ((i + wild(++k) * 0.7) / n) * 6.283, out = 0.55 + 0.5 * wild(++k), d = [dir[0] * 0.7 + Math.cos(w) * out, dir[1] * 0.62 + 0.24, dir[2] * 0.7 + Math.sin(w) * out], l = Math.hypot(...d); grow(b, d.map((v) => v / l), long * (0.62 + 0.24 * wild(++k)), r * 0.6, left - 1); }
    };
    grow([0, -0.8, 0], [0, 1, 0], 4 + seed, 0.42 + seed * 0.1, 4);
  },
  /** Zywoplot przyproszony sniegiem. */
  zywoplot(P, { long }, e) { for (let x = -long / 2; x < long / 2; x += 3) { const g = e.under(x + 1.5, 0), h = 1.5 + 0.25 * Math.sin(x * 1.7); P.box(x + 1.5, g - 0.6, 0, 3.05, h + 0.6, 1.3, '#4a4a35', { top: SNOW, tz: 0.8 }); } },
  owca(P, { seed }) { const hex = seed < 0.85 ? '#d9d0bd' : '#4c4038'; P.box(0, 0.36, 0, 0.98, 0.52, 0.5, hex, { tx: 0.86, tz: 0.7 }).box(0.58, 0.62, 0, 0.32, 0.26, 0.22, '#3b332c', { tx: 0.8 }); for (const x of [-0.34, 0.32]) for (const z of [-0.15, 0.15]) P.box(x, -0.1, z, 0.08, 0.5, 0.08, '#3b332c'); },
  /** Serownia: jasna hala z zoltym pasem, przeszklona dojrzewalnia i rzad silosow na mleko. */
  serownia(P, o, { night }) {
    P.walls(58, 19, 9, '#efe9dc', 0).box(0, 8.6, 0, 58.6, 0.7, 19.6, '#9a2616', { top: ROOFTOP }).walls(24, 12, 5, '#cfd3d4', PANES.szyba, 0.4, 1, -14, 4.2); P.box(0, 5.9, 9.55, 58.1, 1.5, 0.12, '#f0b02a').box(-14, 4.9, 10.2, 25, 0.3, 1.6, '#9a2616', { top: SNOW });
    for (let i = 0; i < 4; i++) P.box(6 + i * 6.2, 0, 9.56, 4, 4, 0.12, '#b9bfc2').box(6 + i * 6.2, 4.3, 10.3, 5, 0.25, 1.7, '#9a2616', { top: SNOW });
    for (let i = 0; i < 4; i++) P.turn(-24 + i * 5.6, -13.5, [[-2, 2.4], [12.5, 2.4], [13.6, 1.4], [14, 0.1]], 16, '#c9ced1', { inks: ['#c9ced1', SNOW, SNOW] }).turn(-24 + i * 5.6, -13.5, [[9, 2.46], [10.6, 2.46]], 16, '#f0b02a');
    P.box(20, 9.2, -4, 7, 2.2, 5, '#aab0b4', { top: SNOW }); if (night) P.glow(0.6).box(0, 7.6, 9.7, 56, 0.14, 0.1, '#ffe4bc').glow(0);
  },
  /** Wielka gomolka na drewnianym podescie, z wycietym kawalkiem. */
  krag(P, { r }) {
    const h = r * 0.72, n = 36, from = 0.7, long = 6.2832 - 1.15, at = (i, q, y) => { const a = from + (long * i) / n; return [Math.cos(a) * q, y, Math.sin(a) * q]; }, rim = [[0.5, r * 0.94], [0.8, r], [0.5 + h - 0.5, r], [0.5 + h - 0.1, r * 0.95]];
    P.box(0, -1, 0, r * 2.3, 1.5, r * 2.3, '#7d6345', { top: SNOW });
    for (let i = 0; i < n; i++) { for (let j = 1; j < rim.length; j++) { const [y0, q0] = rim[j - 1], [y1, q1] = rim[j]; P.quad(at(i + 1, q0, y0), at(i, q0, y0), at(i, q1, y1), at(i + 1, q1, y1), '#9a2616'); } P.quad(at(i + 1, rim[3][1], rim[3][0]), at(i, rim[3][1], rim[3][0]), [0, rim[3][0], 0], [0, rim[3][0], 0], SNOW); }
    for (const i of [0, n]) { const s = i ? 1 : -1, a = from + (long * i) / n, c = Math.cos(a), q = Math.sin(a), out = [q * s * -0.03, -c * s * -0.03], spot = (u, y, k = 1) => [c * u + out[0] * k, y, q * u + out[1] * k]; P.quad(spot(0, 0.5), spot(r * 0.95, 0.5), spot(r * 0.97, 0.4 + h), spot(0, 0.4 + h), '#f3c044');
      for (const [u, v, w] of [[0.2, 0.3, 0.09], [0.42, 0.62, 0.13], [0.62, 0.26, 0.11], [0.8, 0.66, 0.08], [0.22, 0.8, 0.07], [0.5, 0.36, 0.05]]) { const ring = (j) => spot(u * r + Math.cos(j * 0.6283) * w * r, 0.5 + v * h + Math.sin(j * 0.6283) * w * r, 2.4); for (let j = 1; j < 9; j += 2) P.quad(ring(0), ring(j), ring(j + 1), ring(Math.min(9, j + 2)), '#b9720f'); } }
  },
  /** Dom z sera: kawalek z dziurami zamiast okien albo cala gomolka w wosku, na dachu snieg. */
  serdom(P, { seed }, { night }) {
    const Y = '#f0b02a', IN = '#a8640f', RED = '#9a2616', glass = night ? '#ffd58a' : '#39454e';
    /** Okragle okno w scianie: srodek c, u i v to kierunki w scianie, n na zewnatrz. */
    const porthole = (c, u, n, r, pane) => { const at = (j, q, o) => { const a = j * 0.5236, x = Math.cos(a) * q, y = Math.sin(a) * q; return [c[0] + u[0] * x + n[0] * o, c[1] + y, c[2] + u[1] * x + n[1] * o]; }, disc = (q, o, hex) => { for (let j = 1; j < 11; j += 2) P.quad(at(0, q, o), at(j, q, o), at(j + 1, q, o), at(j + 2, q, o), hex); }; disc(r, 0.03, IN); if (pane) { P.glow(night ? 0.8 : 0); disc(r * 0.78, 0.06, glass); P.glow(0); const bar = (a, b) => P.quad(...[[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => [c[0] + u[0] * x + n[0] * 0.09, c[1] + y, c[2] + u[1] * x + n[1] * 0.09]), '#5e3a22'); bar(r * 0.78, 0.045); bar(0.045, r * 0.78); } };
    if (seed < 0.5) { // kawalek: czubek z przodu, z tylu skorka w luku
      const T = [-5.4, 0], A = [3.4, 3.7], B = [3.4, -3.7], h = (x) => 3.3 + (x + 5.4) * 0.2, rim = Array.from({ length: 9 }, (_, i) => { const a = 0.83 - i * 0.2075; return [-0.35 + Math.cos(a) * 5.45, Math.sin(a) * 5.02]; });
      for (const [p, q] of [[T, A], [B, T]]) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], n = [-u[1], u[0]], front = p === T, N = front ? n : n, spot = (k, y) => [p[0] + u[0] * d * k, y, p[1] + u[1] * d * k]; P.quad([p[0], -3, p[1]], [q[0], -3, q[1]], [q[0], h(q[0]), q[1]], [p[0], h(p[0]), p[1]], Y);
        for (const [k, y, r, w] of [[0.24, 2, 0.62, 1], [0.52, 2.5, 0.78, 1], [0.86, 3.3, 0.6, 1], [0.4, 0.85, 0.36, 0], [0.14, 0.9, 0.3, 0], [0.7, 3.95, 0.34, 0], [0.36, 3.45, 0.3, 0], [0.92, 1.4, 0.42, 0]]) porthole(spot(front ? k : 1 - k, y), u, N, r, w); }
      for (let i = 1; i < rim.length; i++) { const [a, b] = [rim[i - 1], rim[i]]; P.quad([a[0], -3, a[1]], [b[0], -3, b[1]], [b[0], h(3.4) + 0.1, b[1]], [a[0], h(3.4) + 0.1, a[1]], RED); }
      const roof = (o, up, hex) => { const c = (p) => [p[0] * o, h(Math.min(3.4, p[0])) + up, p[1] * o]; P.quad(c(T), c(A), c(B), c(B), hex); for (let i = 1; i < rim.length; i++) P.quad(c(rim[i - 1]), c(rim[i]), c([0, 0]), c([0, 0]), hex); const all = [T, ...rim, T]; for (let i = 1; i < all.length; i++) { const p = c(all[i - 1]), q = c(all[i]); P.quad([p[0], p[1] - 0.34, p[2]], [q[0], q[1] - 0.34, q[2]], q, p, hex); } }; roof(1.03, 0.3, Y); roof(0.985, 0.62, SNOW);
      { const u = [0.9215, 0.3874], n = [-0.3874, 0.9215], c = [1.05, 2.72]; P.quad(...[[-0.62, -0.4], [0.62, -0.4], [0.62, 2.15], [-0.62, 2.15]].map(([x, y]) => [c[0] + u[0] * x + n[0] * 0.05, y, c[1] + u[1] * x + n[1] * 0.05]), '#7a2a18'); }
      P.box(1.6, h(1.6), -0.8, 0.8, 1.9, 0.8, '#8a857c', { top: SNOW });
    } else {
      const r = 4.1, H = 4.3; P.turn(0, 0, [[-3, r - 0.1], [0.2, r - 0.1], [0.7, r], [H - 0.6, r], [H - 0.12, r - 0.28], [H, r - 0.8]], 28, RED, { cap: RED }).turn(0, 0, [[H - 0.05, r - 0.5], [H + 0.36, r - 0.75], [H + 0.5, r - 1.6]], 28, SNOW, { cap: SNOW });
      for (const [a, y, q, w] of [[1.57, 2.55, 0, 0], [0.75, 2.2, 0.68, 1], [2.4, 2.2, 0.68, 1], [3.5, 2.2, 0.68, 1], [-1.57, 2.2, 0.68, 1], [-0.4, 2.2, 0.68, 1]]) { const n = [Math.cos(a), Math.sin(a)], u = [n[1], -n[0]], c = [n[0] * r, y, n[1] * r]; if (q) porthole(c, u, [n[0], n[1]], q, w); else P.quad(...[[-1.5, -2.9], [1.5, -2.9], [0.9, 0.95], [-0.9, 0.95]].map(([x, y1]) => [c[0] + u[0] * x + n[0] * 0.34, y + y1, c[2] + u[1] * x + n[1] * 0.34]), Y).quad(...[[-0.62, -2.9], [0.62, -2.9], [0.62, -0.35], [-0.62, -0.35]].map(([x, y1]) => [c[0] + u[0] * x + n[0] * 0.4, y + y1, c[2] + u[1] * x + n[1] * 0.4]), '#5e3a22'); }
      P.box(-1.4, H, 0.6, 0.8, 1.9, 0.8, '#8a857c', { top: SNOW });
    }
  },
  /** Stragan z serem: lada z desek i daszek w pasy. */
  stragan(P, { seed }, { night }) {
    P.box(0, 0, 1.2, 4.6, 1.05, 0.7, '#8a6644', { top: '#e9dcc0' }).box(0, 0, -1.4, 4.8, 2.5, 0.12, '#7a5a3c'); for (const x of [-2.3, 2.3]) for (const z of [-1.4, 1.5]) P.box(x, -0.3, z, 0.12, 2.9, 0.12, '#5d4634');
    for (let i = 0; i < 8; i++) { const a = -2.6 + i * 0.65, hex = i % 2 ? '#f0b02a' : seed < 0.5 ? '#9a2616' : '#f3ead6'; P.quad([a, 2.35, 1.9], [a + 0.65, 2.35, 1.9], [a + 0.65, 2.95, -1.6], [a, 2.95, -1.6], hex).quad([a, 2.05, 1.92], [a + 0.65, 2.05, 1.92], [a + 0.65, 2.35, 1.9], [a, 2.35, 1.9], hex); }
    for (let i = 0; i < 5; i++) P.turn(-1.8 + i * 0.9, 1.2, [[1.05, 0.26], [1.32 + (i % 2) * 0.2, 0.26]], 10, i % 2 ? '#9a2616' : '#f0b02a', { cap: i % 2 ? '#9a2616' : '#f6c750' }); if (night) P.glow(0.9).box(0, 2.28, 1.5, 4.2, 0.08, 0.08, '#ffd99a').glow(0);
  },
  /** Chlewnia: dluga niska hala, okna w pasie, w kalenicy rzad kominow wentylacyjnych, przy szczycie dwa silosy na pasze. */
  chlewnia(P, { l = 72, seed }) {
    const w = 15, h = 3.1; P.walls(l + 0.2, w + 0.2, 0.7, '#8a8f8d').walls(l, w, h, '#eceeea', PANES.dom, seed, 1).roof(l, w, h, 0.34, { eave: 0.7, gable: '#e4e8e4', board: '#00573a', snow: 0.3 });
    for (let x = -l / 2 + 5; x < l / 2 - 2; x += 7) P.turn(x, 0, [[h + 2.2, 0.55], [h + 4.4, 0.55], [h + 4.5, 0.75], [h + 4.8, 0.7]], 9, '#c9ced0', { cap: DARK });
    for (const s of [-1, 1]) P.box(s * (l / 2 + 0.06), -0.2, 0, 0.12, 2.7, 3, '#00573a').box(s * (l / 2 + 0.06), -0.2, 4.6, 0.12, 2.2, 1, '#aeb6b9');
    for (const x of [l / 2 - 3, l / 2 - 6.6]) paszowy(P, x, w / 2 + 2.6);
  },
  /** Wytwornia pasz: wysoka wieza mieszalni, przy niej hala, wiata zaladunkowa i galeria do silosow. */
  wytwornia(P, { seed }, { night }) {
    P.walls(34, 18, 8.4, '#e6eae8', PANES.hala, seed, 1).box(0, 8.2, 0, 34.4, 0.7, 18.4, '#00573a', { top: ROOFTOP }).walls(13, 13, 26, '#eef1ef', 0, 0, 1, -20, 0).box(-20, 25.4, 0, 13.6, 0.9, 13.6, '#00573a', { top: SNOW }).box(-20, 26.2, 0, 5, 3, 5, '#e6eae8', { top: SNOW });
    for (let i = 0; i <= 13; i++) for (const s of [-1, 1]) P.box(-26.5 + i, 0, s * 6.55, 0.14, 25.4, 0.12, '#f8faf9').box(-20 + s * 6.55, 0, -6.5 + i, 0.12, 25.4, 0.14, '#f8faf9');
    for (const s of [-1, 1]) { P.quad([-23.4, 13, s * 6.68], [-16.6, 13, s * 6.68], [-16.6, 19.8, s * 6.68], [-23.4, 19.8, s * 6.68], '#eef1ef'); disc(P, -20, 16.4, s * 6.72, 3.3); }
    for (let y = 4; y < 24; y += 4.4) P.quad([-13.42, y, 1.4], [-13.42, y, -1.4], [-13.42, y + 2, -1.4], [-13.42, y + 2, 1.4], '#8d9aa0', [0, 0, 2, 1, seed + y * 0.03 + 128, PANES.cale + 16]);
    for (const x of [-8, 0, 8]) P.box(x, -0.2, 9.08, 4.4, 5, 0.16, '#00573a'); P.box(0, 5.4, 11.4, 30, 0.35, 4.8, '#c9ced0', { top: SNOW }); for (const x of [-14, -5, 5, 14]) P.box(x, -1, 13.4, 0.3, 6.6, 0.3, IRON); if (night) P.glow(0.8).box(0, 5.25, 11.4, 28, 0.14, 0.2, '#ffe4bc').glow(0);
    P.rod([-14, 25, 0], [36, 20.6, 0], 0.7, '#c3cacd').turn(-26, 7.4, [[-1, 0.7], [27, 0.7]], 8, '#c3cacd', { cap: SNOW });
  },
  silos(P, { r, high }) { const rings = Array.from({ length: Math.round(high / 1.6) + 1 }, (_, i) => [i * 1.6 - 1, r + (i % 2) * 0.07]), top = rings.at(-1)[0]; P.turn(0, 0, rings, 18, '#bcc4c8', { inks: rings.slice(1).map(([y]) => (y > top - 6.6 && y < top - 0.8 ? '#eef1ef' : ['#c3cacd', '#b3bbbf'][Math.round(y / 1.6) & 1])) }).turn(0, 0, [[top, r + 0.2], [top + r * 0.5, 0.6], [top + r * 0.5 + 0.6, 0.6]], 18, SNOW, { cap: SNOW }); disc(P, 0, top - 4, r + 0.2, 2.2); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; P.rod([Math.cos(a) * (r + 0.12), -1, Math.sin(a) * (r + 0.12)], [Math.cos(a) * (r + 0.12), top - 7.4, Math.sin(a) * (r + 0.12)], 0.1, '#98a1a6'); } },
  /** Biogazownia: niski betonowy zbiornik pod zielona kopula z membrany. */
  biogaz(P, { r }) { P.turn(0, 0, [[-2, r], [4.2, r], [4.4, r + 0.15], [4.7, r + 0.15]], 26, '#a9aeac', { inks: ['#b4b8b5', '#5c6670', '#5c6670'] }); const rings = Array.from({ length: 7 }, (_, i) => [4.7 + Math.sin((i / 6) * 1.5) * r * 0.5, Math.cos((i / 6) * 1.5) * r]); P.turn(0, 0, rings, 26, '#0c6a48', { inks: ['#0b6344', '#0c6a48', '#0d7050', '#2c8062', '#c9d8d2', SNOW] }).box(r + 1.4, -1, 0, 2.4, 3.6, 3, '#dfe2e4', { top: SNOW }).rod([r * 0.7, 4.6, r * 0.72], [r * 0.7, 0, r * 1.2], 0.14, '#d8b13a'); },
  /** Paszowoz: ciagnik i dzielona cysterna na pasze z rura wyladunkowa na boku. */
  paszowoz(P) {
    P.box(0.9, 0.7, 0, 8.6, 0.35, 2.4, DARK).box(-4.6, 0.55, 0, 1.9, 2.5, 2.4, '#eef1ef', { top: SNOW, tx: 0.9, dx: 0.1 }).box(-5.35, 1.7, 0, 0.5, 0.9, 2.2, DARK, { tx: 0.4 }).box(-4.6, 0.55, 0, 1.94, 0.6, 2.44, '#00573a');
    for (let i = 0; i < 4; i++) P.box(-2.2 + i * 2.06, 1.05, 0, 1.3, 0.75, 1.5, '#dfe4e1', { tx: 1.55, tz: 1.55 }).box(-2.2 + i * 2.06, 1.8, 0, 2.02, 1.5, 2.36, '#f4f6f5', { top: SNOW }); P.box(0.9, 1.86, 0, 8.3, 0.3, 2.4, '#00573a'); for (const s of [-1, 1]) disc(P, 3.98, 2.75, s * 1.2, 0.55); P.rod([-2.8, 3.5, 1.28], [4.8, 3.35, 1.28], 0.12, '#aeb6b9');
    for (const x of [-4.7, 0.6, 2.4, 3.7]) P.box(x, 0, 0, 1, 0.9, 2.42, '#17191b');
  },
  /** Zimowy wybieg: sloma na rozdeptanym sniegu, blaszane budy z wygietej blachy, koryto, niski plot i swinie. */
  wybieg(P, { l, w }, e) {
    const y = (x, z) => e.under(x, z) + 0.06, rnd = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5) % 1;
    for (let i = 0; i < 170; i++) { const near = i % 3, cx = near ? [-l * 0.32, 0, l * 0.32][i % 9 % 3 === 0 ? 0 : i % 9 < 5 ? 1 : 2] + (rnd(i, 1) - 0.5) * 8 : (rnd(i, 1) - 0.5) * (l - 4), cz = (rnd(i, 2) - 0.5) * (w - 4), a = rnd(i, 3) * 6.28, r = 0.35 + rnd(i, 4) * 0.7, at = (q, k) => { const x = Math.max(0.3 - l / 2, Math.min(l / 2 - 0.3, cx + Math.cos(a + q) * r * k)), z = cz - Math.sin(a + q) * r; return [x, y(x, z) + i * 0.0004, z]; }; P.quad(at(0, 1.4), at(1.4, 1), at(3, 1.5), at(4.6, 1), ['#d3c8b0', '#dbd1bc', '#cabda2', '#e2dac8', '#cfc2a8'][i % 5]); }
    for (const x of [-l * 0.32, 0, l * 0.32]) { const g = e.under(x, -w * 0.22), n = 8, arc = (i, q) => [x + Math.cos((i / n) * Math.PI) * q, g - 0.1 + Math.sin((i / n) * Math.PI) * q * 0.86]; for (let i = 0; i < n; i++) { const [a, b] = arc(i, 1.6), [c, d] = arc(i + 1, 1.6); P.quad([a, b, 1.5 - w * 0.22], [a, b, -1.5 - w * 0.22], [c, d, -1.5 - w * 0.22], [c, d, 1.5 - w * 0.22], i > 1 && i < 6 ? SNOW : '#aeb7bb').quad([a, b, 1.46 - w * 0.22], [c, d, 1.46 - w * 0.22], [x, g, 1.46 - w * 0.22], [x, g, 1.46 - w * 0.22], '#1e1a17'); } }
    P.box(l * 0.16, e.under(l * 0.16, w * 0.34), w * 0.34, 3.4, 0.35, 0.5, '#8d969b');
    const post = (x, z) => P.box(x, e.under(x, z) - 0.3, z, 0.1, 1.35, 0.1, '#e6eae8'), rail = (x0, z0, x1, z1) => { for (const h of [0.4, 0.85]) P.rod([x0, e.under(x0, z0) + h, z0], [x1, e.under(x1, z1) + h, z1], 0.035, '#c9ced0'); };
    for (let x = -l / 2; x < l / 2; x += l / 12) for (const z of [-w / 2, w / 2]) { post(x, z); rail(x, z, x + l / 12, z); } for (const x of [-l / 2, l / 2]) for (let z = -w / 2; z < w / 2; z += w / 4) { post(x, z); rail(x, z, x, z + w / 4); }
    for (let i = 0; i < 9; i++) { const x = (rnd(i, 5) - 0.5) * (l - 5), z = w * (0.08 + 0.32 * rnd(i, 6)), a = rnd(i, 7) * 6.2832; swinia(P, x, y(x, z), z, a, 0.85 + 0.3 * rnd(i, 8), ['#e3cdc5', '#d9beb5', '#e9d8d0'][i % 3]); }
  },
  dostawczak(P) { P.box(0.6, 0.45, 0, 3.7, 2.1, 1.95, '#f0b02a', { top: SNOW }).box(0.6, 1, 0, 3.74, 0.5, 1.99, '#9a2616').box(-1.75, 0.45, 0, 1.2, 0.95, 1.9, '#f0b02a').box(-1.55, 1.4, 0, 0.9, 0.85, 1.8, DARK, { top: SNOW, tx: 0.7, dx: 0.12 }); for (const x of [-1.5, 1.5]) P.box(x, 0, 0, 0.66, 0.62, 2, '#17191b'); },
  ostrewka(P) { P.rod([0, 0, 0], [0, 3.1, 0], 0.07, '#6b5743').turn(0, 0, [[-0.2, 0.95], [0.9, 1.05], [2, 0.7], [2.7, 0.1]], 7, '#8d7a52', { inks: ['#7a6946', '#a99b78', SNOW] }); },
  plot(P, { long }, e) { for (let x = -long / 2; x <= long / 2; x += 2.6) { const g = e.under(x, 0), k = e.under(Math.min(long / 2, x + 2.6), 0); P.box(x, g - 0.4, 0, 0.14, 1.6, 0.14, '#5d4c39', { top: SNOW }); if (x + 2.6 <= long / 2) for (const y of [0.45, 0.95]) P.quad([x, g + y, 0], [x + 2.6, k + y, 0], [x + 2.6, k + y + 0.12, 0], [x, g + y + 0.12, 0], '#6b5743').quad([x, g + y + 0.12, 0.05], [x + 2.6, k + y + 0.12, 0.05], [x + 2.6, k + y + 0.2, 0], [x, g + y + 0.2, 0], SNOW); } },
  murek(P, { long }, e) { for (let x = -long / 2; x < long / 2; x += 4) { const g = e.under(x, 0), k = e.under(x + 4, 0); for (const s of [-1, 1]) P.quad([x, g - 1, s * 0.35], [x + 4, k - 1, s * 0.35], [x + 4, k + 0.95, s * 0.3], [x, g + 0.95, s * 0.3], '#6f675e'); P.quad([x, g + 0.95, 0.32], [x + 4, k + 0.95, 0.32], [x + 4, k + 1.02, -0.32], [x, g + 1.02, -0.32], SNOW); } },
  rorbu(P, { seed }) { for (const x of [-4, 0, 4]) for (const z of [-2.8, 2.8]) P.box(x, -3, z, 0.3, 4.6, 0.3, '#5d4c39'); P.box(0, 1.2, 0, 11.6, 0.3, 8.4, '#7d6a52', { top: SNOW }); P.box(0, 1.5, 0, 10, 2.9, 6, seed < 0.75 ? '#a02c22' : '#c98a2c', { lid: false, w: [0, 0, 3, 1, seed + 192, PANES.dom + 16] }).roof(10, 6, 4.4, 0.85, { eave: 0.5, gable: seed < 0.75 ? '#a02c22' : '#c98a2c', board: '#f1efe9', light: seed + 0.2 }); },
  pomost(P) { P.box(0, 0.7, 0, 22, 0.25, 2.6, '#6b5a47', { top: SNOW }); for (let x = -10; x <= 10; x += 5) for (const z of [-1.1, 1.1]) P.box(x, -3, z, 0.3, 4.6, 0.3, '#5d4c39', { top: SNOW }); },
  lodz(P, { seed }) { const hex = ['#e8e6e0', '#24528c', '#a02c22', '#3f6b52'][Math.floor(seed * 4)]; P.quad([-4, 0.1, 0.9], [3, 0.1, 0.9], [3.6, 1.5, 1.4], [-4.2, 1.2, 1.3], hex).quad([-4, 0.1, -0.9], [3, 0.1, -0.9], [3.6, 1.5, -1.4], [-4.2, 1.2, -1.3], hex).quad([3, 0.1, 0.9], [5.2, 1.9, 0], [5.2, 1.9, 0], [3.6, 1.5, 1.4], hex).quad([3, 0.1, -0.9], [5.2, 1.9, 0], [5.2, 1.9, 0], [3.6, 1.5, -1.4], hex).quad([-4, 0.1, -0.9], [-4, 0.1, 0.9], [-4.2, 1.2, 1.3], [-4.2, 1.2, -1.3], hex).quad([-4.2, 1.1, 1.2], [4, 1.4, 1.1], [4, 1.4, -1.1], [-4.2, 1.1, -1.2], SNOW).box(-1.6, 1.1, 0, 2.2, 1.9, 1.7, '#eceae4', { top: SNOW }).rod([0.4, 1, 0], [0.4, 5.6, 0], 0.05, IRON); },
  latarnia(P, o, { night }) { P.turn(0, 0, [[-3, 3.4], [6, 2.9], [12, 2.45], [17, 2.1]], 12, '#eeeae2', { inks: ['#eeeae2', '#b0302a', '#eeeae2'] }).turn(0, 0, [[17, 2.7], [17.4, 2.7]], 12, IRON, { cap: SNOW }).glow(night ? 1 : 0).turn(0, 0, [[17.4, 1.3], [19.4, 1.3]], 8, '#ffe2a8').glow(0).turn(0, 0, [[19.4, 1.7], [21, 0.1]], 8, '#b0302a'); },
  szkola(P) { P.walls(44, 13, 7.4, '#d9d2c2', PANES.szyba, 0.35, 2).box(0, 7.2, 0, 44.4, 0.6, 13.4, '#7f8487', { top: ROOFTOP }).walls(22, 18, 9.5, '#b9c3c8', PANES.hala, 0.2, 1, 32, 0).box(32, 9.3, 0, 22.4, 0.6, 18.4, '#7f8487', { top: ROOFTOP }).box(-6, -1, 8.4, 5, 4.2, 4, '#4f7a86', { top: SNOW }); },
  muzeum(P, o, { night }) { P.walls(46, 15, 5.6, '#4b5055', PANES.szyba, 0.45, 1).box(0, 5.6, 0, 50, 0.7, 19, '#eceff1', { top: ROOFTOP }).walls(20, 13, 10.4, '#4b5055', PANES.szyba, 0.75, 3, -10, 0).box(-10, 10.4, 0, 23, 0.6, 16, '#eceff1', { top: ROOFTOP }); if (night) P.glow(0.75).box(0, 5.45, 9.4, 50, 0.16, 0.1, '#ffe4bc').box(-10, 10.25, 7.9, 23, 0.16, 0.1, '#ffe4bc').glow(0); },
  wiezowiec(P, { floors, seed }) { const l = 22 + seed * 8, w = 14, h = floors * 3.2 + 1.2, hex = ['#c9c6c0', '#9aa2a9', '#d8d4cc', '#b7a896'][Math.floor(seed * 4)]; P.walls(l, w, h, hex, seed < 0.5 ? PANES.biuro : PANES.blok, seed).box(0, h - 0.5, 0, l + 0.2, 0.9, w + 0.2, '#6f767c', { top: ROOFTOP }).box(l * 0.2, h, 0, 5, 2.8, 5, hex, { top: SNOW }).turn(-l * 0.25, 0, [[h, 1.4], [h + 2.4, 1.4]], 8, '#aeb4b8', { cap: SNOW }); },
  familok(P, { seed }) { const l = 32, w = 10, h = 6.2, brick = ['#8c4a38', '#7e4334', '#94523e'][Math.floor(seed * 3)]; P.walls(l + 0.2, w + 0.2, 0.9, '#5f5a56').walls(l, w, h, brick, PANES.dom, seed, 2).roof(l, w, h, 0.8, { eave: 0.4, gable: brick, light: seed + 0.3 }); for (let i = 0; i < 4; i++) P.box(-12 + i * 8, h + 2.4, 0, 1.4, 3, 0.8, '#6d3c2f', { top: SNOW }).box(-8 + i * 8, -1, w / 2 + 0.8, 2.2, 3.4, 1.6, '#74402f', { top: SNOW }); },
  komin(P, { high }) { const r = 1.5 + high * 0.028, at = (k) => [k * high, r * (1 - 0.48 * k)]; P.turn(0, 0, [[-3, r * 1.15], [2.5, r * 1.12], at(0.08), at(0.62), at(0.72), at(0.82), at(0.92), at(1)], 12, '#8c5040', { inks: ['#6b3f33', '#6b3f33', '#8c5040', '#e6dfd6', '#b0302a', '#e6dfd6', '#b0302a'] }).glow(1).box(0, high, r * 0.55, 0.3, 0.3, 0.3, '#ff2a18').box(0, high * 0.7, r * 0.68, 0.3, 0.3, 0.3, '#ff2a18').glow(0); },
  zbiornik(P) { P.turn(0, 0, [[-2, 9], [11, 9], [13.4, 5], [14, 0.2]], 18, '#7d868d', { inks: ['#6d767c', SNOW, SNOW] }); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; P.box(Math.cos(a) * 9.7, -2, Math.sin(a) * 9.7, 0.4, 15.5, 0.4, '#4a5157'); } P.turn(0, 0, [[12.8, 9.9], [13.2, 9.9]], 18, '#4a5157').turn(0, 0, [[6.4, 9.9], [6.8, 9.9]], 18, '#4a5157'); },
  piec(P, o, { night }) {
    P.turn(0, 0, [[-2, 6.4], [9, 6.4], [13, 5], [24, 3.6], [30, 3.4], [33, 1.6]], 12, '#54433a', { inks: ['#4a4643', '#6b4a3c', '#5a4a42', '#54504c', '#6a7076'] }); for (const [x, z] of [[14, -7], [20, -7], [26, -7]]) P.turn(x, z, [[-2, 2.7], [19, 2.7], [21.6, 1.4], [22.4, 0.2]], 10, '#665048', { inks: ['#665048', SNOW, SNOW] });
    P.rod([0, 31, 0], [13, 25, -7], 1, '#5a5754').rod([13, 25, -7], [27, 22, -7], 0.9, '#5a5754'); for (const z of [-1.5, 1.5]) P.rod([-30, 1, z], [-2, 33, z], 0.35, '#6a5a50').rod([-30, 3.5, z], [-2, 35.5, z], 0.25, '#6a5a50'); for (let i = 1; i < 8; i++) { const k = i / 8, x = -30 + 28 * k, y = 1 + 32 * k; P.rod([x, y, -1.5], [x + 1.8, y + 4.4, 1.5], 0.16, '#6a5a50'); if (i % 3 === 0) P.box(x, -2, 0, 0.7, y + 2, 2.6, '#54504c'); }
    for (const y of [9, 16, 23, 30]) P.box(0, y, 0, 15 - y * 0.18, 0.3, 15 - y * 0.18, '#5a5754', { top: SNOW }); for (const a of [-1, 1]) for (const b of [-1, 1]) P.rod([a * 7, -2, b * 7], [a * 4.6, 34, b * 4.6], 0.36, '#54504c'); if (night) P.glow(0.8).box(0, 2, 6.6, 3, 2.4, 0.2, '#ff8a3a').glow(0);
  },
  wagon(P, { seed }) { const hex = ['#6d3f33', '#5a5f62', '#7a4a38', '#4c5a50'][Math.floor(seed * 4)]; P.box(0, 0.55, 0, 12.6, 0.4, 2.8, '#2f3336').box(0, 0.95, 0, 12.2, seed < 0.4 ? 2.7 : 1.9, 2.8, hex, { top: SNOW }); for (let x = -5; x <= 5; x += 2) for (const s of [-1, 1]) P.box(x, 0.95, s * 1.43, 0.16, 1.9, 0.1, DARK); for (const x of [-4.6, -3, 3, 4.6]) P.box(x, 0, 0, 0.9, 0.7, 1.7, DARK); },
  tv(P, { seed = 0 }, { night }) { P.box(0.6, 0.75, 0, 9.6, 3, 2.55, seed < 0.5 ? '#e6e9eb' : '#d3d9de', { top: SNOW }).box(-5.6, 0.5, 0, 2.2, 2.7, 2.5, '#e6e9eb', { top: SNOW, tx: 0.86, tz: 0.95, dx: 0.12 }).box(-6.5, 1.8, 0, 0.5, 1, 2.2, DARK, { tx: 0.5 }).box(0.6, 1.6, 0, 9.65, 0.5, 2.6, seed < 0.34 ? '#24528c' : seed < 0.67 ? '#b8242a' : '#2f6b4a', { lid: false }); for (const x of [-5.2, 1.6, 3.4]) P.box(x, 0, 0, 1.05, 0.9, 2.5, DARK); if (seed < 0.35) P.rod([3, 3.9, 0], [3, 5, 0], 0.12, IRON).turn(3, 0, [[4.7, 0.3], [5.3, 1.5]], 10, '#eef0f2'); if (night) P.glow(0.9).box(1.4, 2.4, 1.3, 0.9, 0.5, 0.06, '#ffe4bc').glow(0); },
  autokar(P, { seed }) { const hex = COACH[Math.floor(seed * COACH.length)]; P.box(0, 0.35, 0, 12, 1.3, 2.5, hex, { lid: false }).box(0, 1.65, 0, 11.9, 1.25, 2.46, DARK, { lid: false, w: seed < 0.35 ? [0, 0, 8, 1, seed + 512, PANES.szyba + 16] : null }).box(0, 2.9, 0, 11.9, 0.45, 2.46, hex, { top: SNOW, tx: 0.98, tz: 0.9 }); for (const x of [-3.9, 3.2, 4.4]) P.box(x, 0, 0, 1, 0.8, 2.54, '#17191b'); },
  auto(P, { seed }) { const hex = CAR[Math.floor(seed * CAR.length)], van = seed > 0.86; P.box(0, 0.28, 0, van ? 5 : 4.3, van ? 1.2 : 0.62, 1.8, hex).box(van ? 0.2 : -0.15, van ? 1.45 : 0.9, 0, van ? 4.2 : 2.5, 0.6, 1.66, DARK, { top: SNOW, tx: van ? 0.92 : 0.74, tz: 0.86 }).box(van ? -1 : -1.45, 0, 0, 0.62, 0.6, 1.84, '#17191b').box(1.4, 0, 0, 0.62, 0.6, 1.84, '#17191b'); },
  kontener(P) { P.box(0, 0, 0, 7.2, 2.7, 2.6, '#dfe2e4', { top: SNOW }).quad([-1, 0.9, 1.33], [2.6, 0.9, 1.33], [2.6, 2, 1.33], [-1, 2, 1.33], '#6d767c', [0, 0, 2, 1, 0.1 + 128, PANES.cale + 16]).box(-2.4, 0, 1.32, 0.95, 2.1, 0.06, '#8d9499'); },
  ratrak(P, o, { night }) { for (const s of [-1, 1]) P.box(0, 0.05, s * 1.6, 4.8, 0.95, 1.2, '#1d2022', { tx: 0.82, tz: 1 }); P.box(-0.3, 0.7, 0, 3.4, 0.9, 2, '#b8242a').box(0.7, 1.6, 0, 1.9, 1.4, 2, DARK, { top: '#b8242a', tx: 0.8, tz: 0.9 }).box(-1.3, 1.5, 0, 1.4, 0.7, 1.8, '#b8242a').quad([3.1, 0, -2.6], [3.1, 0, 2.6], [3.4, 1.2, 2.6], [3.4, 1.2, -2.6], '#8b1f22').quad([-3, 0, -2.5], [-3, 0, 2.5], [-3.9, 0.9, 2.5], [-3.9, 0.9, -2.5], '#2b2f33'); if (night) P.glow(1).box(1.2, 3, 0, 0.15, 0.2, 1.7, '#fff2d8').glow(0); },
  armatka(P) { P.rod([0, 0, 0], [0, 1.9, 0], 0.12, IRON).rod([-1, 0, 0.7], [0, 0.9, 0], 0.07, IRON).rod([-1, 0, -0.7], [0, 0.9, 0], 0.07, IRON).rod([1.1, 0, 0], [0, 0.9, 0], 0.07, IRON); const ring = (x, r) => Array.from({ length: 8 }, (_, i) => [x, 2.4 + (x + 1) * 0.42 + Math.sin(i * 0.7854) * r, Math.cos(i * 0.7854) * r]); const a = ring(-0.9, 0.62), b = ring(1, 0.74); for (let i = 0; i < 8; i++) P.quad(a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i], '#e0b32a'); P.quad(a[0], a[2], a[4], a[6], DARK); },
  kozolec(P) { for (let x = -9; x <= 9; x += 4.5) P.box(x, -1, 0, 0.35, 6.4, 0.35, '#6b5743'); for (let y = 0.8; y < 5; y += 0.7) P.box(0, y, 0, 18, 0.12, 0.12, '#7d6a52', { top: SNOW }); P.roof(18.5, 1.6, 5.4, 0.85, { eave: 0.5, gable: '#5b4632', snow: 0.3 }); },
  kopula(P, { r }) { P.turn(0, 0, [[-9, r * 0.96], [r * 0.35, r * 0.96]], 20, '#d5dade'); const rings = Array.from({ length: 6 }, (_, i) => [r * 0.35 + Math.sin((i / 5) * 1.5) * r, Math.cos((i / 5) * 1.5) * r]); P.turn(0, 0, rings, 20, '#eef1f4', { inks: ['#e4e8ec', '#e9edf0', '#eef1f4', SNOW, SNOW] }).quad([r * 0.72, r * 0.5, 0.9], [r * 0.72, r * 0.5, -0.9], [r * 0.2, r * 1.38, -0.9], [r * 0.2, r * 1.38, 0.9], '#3a4147').box(-r * 0.2, -7, r * 1.05, 5, 10, 4, '#d5dade', { top: SNOW }); },
  szklana(P, { r }) { const rings = Array.from({ length: 6 }, (_, i) => [Math.sin((i / 5) * 1.53) * r * 0.9, Math.cos((i / 5) * 1.53) * r]); P.turn(0, 0, [[-3, r * 1.02], [0.25, r * 1.02]], 14, '#aeb8be').turn(0, 0, rings.map(([y, q]) => [y + 0.2, q]), 14, '#93a5ae', { w: PANES.cale, seed: 0.2 }); for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283; for (let i = 1; i < 5; i++) { const p = (j) => [Math.cos(a) * rings[j][1] * 1.01, rings[j][0] + 0.2, Math.sin(a) * rings[j][1] * 1.01]; P.rod(p(i - 1), p(i), 0.07, '#e8eef2'); } } P.box(r + 0.8, -1, 0, 2.6, 3.4, 2.2, '#dfe6ea', { top: SNOW }); },
  maszt(P, { high }) { for (const [a, b] of [[-1, -1], [-1, 1], [1, 0]]) P.rod([a * high * 0.05, -1, b * high * 0.05], [a * 0.18, high, b * 0.18], 0.09, '#c4c9cd'); for (let y = 0, i = 0; y < high; y += high / 9, i++) { const k = (1 - y / high) * high * 0.05 + 0.18, n = (1 - (y + high / 9) / high) * high * 0.05 + 0.18; P.rod([-k, y, -k], [-n, y + high / 9, n], 0.05, i % 2 ? '#b0302a' : '#e6e9eb').rod([-k, y, k], [n, y + high / 9, 0], 0.05, i % 2 ? '#b0302a' : '#e6e9eb').rod([k, y, 0], [-n, y + high / 9, -n], 0.05, i % 2 ? '#b0302a' : '#e6e9eb'); } P.turn(0.5, 0, [[high * 0.6, 0.9], [high * 0.6 + 0.5, 0.95]], 8, '#eef0f2', { cap: true }).glow(1).box(0, high, 0, 0.4, 0.4, 0.4, '#ff2a18').glow(0); },
  stacja(P, o, { night }) { P.walls(17, 11, 4.4, '#6d767c', PANES.szyba, 0.6, 1).box(0, 4.4, 0, 19, 0.5, 13, '#b8242a').box(0, 4.9, 0, 18, 3.2, 9, '#aeb6bc', { top: SNOW, tx: 0.84, tz: 0.7 }); if (night) P.glow(0.7).box(0, 4.2, 6.6, 18, 0.16, 0.1, '#ffe4bc').glow(0); },
  lawina(P, o, e) { for (let z = -6; z <= 6; z += 3) { const g = e.under(0, z); P.box(0, g - 0.6, z, 0.16, 4, 0.16, '#6a5a50').rod([-2.4, e.under(-2.4, z), z], [0, g + 2.6, z], 0.07, '#6a5a50'); } for (const y of [0.7, 1.4, 2.1, 2.8]) P.quad([0, e.under(0, -6) + y, -6.4], [0, e.under(0, 6) + y, 6.4], [0, e.under(0, 6) + y + 0.22, 6.4], [0, e.under(0, -6) + y + 0.22, -6.4], '#7a6554'); },
  galeria(P, { long }) { P.quad([-long / 2, 5.4, 3.4], [long / 2, 5.4, 3.4], [long / 2, 8.8, -5.4], [-long / 2, 8.8, -5.4], SNOW).quad([-long / 2, 4.7, 3.4], [long / 2, 4.7, 3.4], [long / 2, 5.5, 3.4], [-long / 2, 5.5, 3.4], '#9a958d').quad([-long / 2, -2, -3.4], [long / 2, -2, -3.4], [long / 2, 6, -3.4], [-long / 2, 6, -3.4], '#6f6b66'); for (let x = -long / 2; x <= long / 2; x += 5) P.box(x, -2, 3, 0.7, 7, 0.7, '#a6a199'); for (let x = -long / 2 + 5; x < long / 2; x += 10) P.glow(0.8).box(x, 4.7, 0, 1.2, 0.12, 0.3, '#ffce8a').glow(0); },
  slup(P, { high }) { const w = high * 0.1, arm = high * 0.24; for (const a of [-1, 1]) for (const b of [-1, 1]) P.rod([a * w, -3, b * w], [a * 0.35, high * 0.72, b * 0.35], 0.13, '#7d868d').rod([a * 0.35, high * 0.72, b * 0.35], [0, high, 0], 0.1, '#7d868d'); for (let i = 0; i < 6; i++) { const y = (i / 6) * high * 0.72, k = w + (0.35 - w) * (i / 6), n = w + (0.35 - w) * ((i + 1) / 6), t = y + high * 0.12; for (const s of [-1, 1]) P.rod([-k, y, s * k], [n, t, s * n], 0.07, '#7d868d').rod([k, y, s * k], [-n, t, s * n], 0.07, '#7d868d').rod([s * k, y, -k], [s * n, t, n], 0.07, '#7d868d'); } for (const [y, l] of [[0.72, 1], [0.86, 0.72]]) for (const s of [-1, 1]) P.rod([0, high * y, 0], [0, high * y + 0.6, s * arm * l], 0.14, '#7d868d', 0.05).rod([0, high * y + 1.8, 0], [0, high * y + 0.6, s * arm * l], 0.08, '#7d868d'); },
  /** Sasiednia, mniejsza skocznia: zeskok lezy na stoku, rozbieg na kozlach. */
  skocznia(P, { K }, e) {
    const half = 4 + K * 0.045, top = -K * 0.86, line = []; for (let x = 0; x >= top; x -= K / 12) line.push([x, e.under(x, 0) + 0.35 + 2.4 * smoothstep(0, 1, -x / K) * (K / 95)]);
    for (let i = 1; i < line.length; i++) { const [x0, y0] = line[i - 1], [x1, y1] = line[i]; P.quad([x0, y0, half], [x1, y1, half * 0.86], [x1, y1, -half * 0.86], [x0, y0, -half], '#f4f7fa'); for (const s of [-1, 1]) P.quad([x0, y0 - 3, s * half], [x1, y1 - 3, s * half * 0.86], [x1, y1 + 0.9, s * half * 0.86], [x0, y0 + 0.9, s * half], i % 3 ? '#7a5a3c' : '#1c5a38'); }
    const [tx, ty] = line.at(-1), long = K * 0.85, tilt = 0.62, w = 1.7, at = (u) => [tx - 1 - Math.min(u, 7) - Math.max(0, u - 7) * Math.cos(tilt), ty + 2.4 + Math.min(u, 7) * 0.17 + Math.max(0, u - 7) * Math.sin(tilt)];
    for (let u = 0; u < long; u += 6) { const [x0, y0] = at(u), [x1, y1] = at(Math.min(long, u + 6)); P.quad([x0, y0, w], [x1, y1, w], [x1, y1, -w], [x0, y0, -w], '#f1f4f7'); for (const s of [-1, 1]) P.quad([x0, y0 - 0.9, s * w], [x1, y1 - 0.9, s * w], [x1, y1 + 0.5, s * w], [x0, y0 + 0.5, s * w], '#8a6644'); const g = e.under(x1, 0); if (y1 - g > 1.5) for (const s of [-1, 1]) P.rod([x1, g - 1, s * w * 1.5], [x1, y1 - 0.8, s * w], 0.2, '#6b5743').rod([x1, g, s * w * 1.4], [x0, y0 - 0.8, s * w], 0.13, '#6b5743'); }
    const [bx, by] = at(long); P.box(bx - 1.6, e.under(bx, 0) - 1, 0, 3.6, by - e.under(bx, 0) + 1, 4.4, '#7a5a3c').box(bx - 1.6, by, 0, 4, 2.6, 4.8, '#6b4a30', { top: SNOW, w: [0, 0, 2, 1, 0.3 + 128, PANES.dom + 16] }).roof(4, 4.8, by + 2.6, 0.6, { x: bx - 1.6, eave: 0.8, gable: '#6b4a30', snow: 0.3 });
  },
  /** Slup wyciagu. side: na ile m w bok wystaja krazki. */
  podpora(P, { high, side, kind }) { const w = kind === 'wagon' ? 1.6 : 0.3; if (kind === 'wagon') { for (const a of [-1, 1]) for (const b of [-1, 1]) P.rod([a * high * 0.09, -3, b * high * 0.09], [a * 0.5, high, b * 0.5], 0.2, LIFT); for (let i = 0; i < 5; i++) { const y = i * high / 5, k = high * 0.09 * (1 - i / 5) + 0.5 * (i / 5), t = y + high / 5, n = high * 0.09 * (1 - (i + 1) / 5) + 0.5 * ((i + 1) / 5); for (const s of [-1, 1]) P.rod([-k, y, s * k], [n, t, s * n], 0.09, LIFT).rod([s * k, y, -k], [s * n, t, n], 0.09, LIFT); } } else P.turn(0, 0, [[-2, w * 1.3], [high, w * 0.8]], 6, LIFT); P.box(0, high, 0, 0.5, 0.4, side * 2 + 0.6, LIFT, { top: SNOW }); for (const s of [-1, 1]) P.box(0, high + 0.35, s * side, 2.6, 0.3, 0.35, '#3a4147'); },
  lampa(P, { high = 7.5, reach = 1.2, white = false }, { night }) { P.turn(0, 0, [[-1, 0.11], [high, 0.07]], 3, '#6a7278').rod([0, high, 0], [0, high + 0.35, reach], 0.05, '#6a7278').glow(night ? 1 : 0).box(0, high + 0.22, reach, 0.3, 0.12, 0.6, night ? (white ? '#eef6ff' : '#ffc27a') : '#8d9499').glow(0); },
};
const smoothstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Tylko sciany i dach, dla domow w dali. dark: bez okien, bo z kilometra swieca tylko punkty (okolica.js). */
export const farHouse = (P, o) => house(P, { ...o, plain: true });
/** Wymiary jednej wielkiej plyty okien w stylu, zeby shader wiedzial, jaka czesc komorki to szyba. */
export const STYLES = [[0, 0, 0], [0.4, 0.46, 0.52], [0.56, 0.52, 0.5], [0.62, 0.66, 0.5], [0.7, 0.5, 0.52], [0.22, 0.15, 0.13], [0.9, 0.8, 0.46], [0.98, 0.98, 0.5]];
