// Co zostaje po uderzeniu z ogromnej wysokosci: lej w sniegu i narty zlamane przed i za wiazaniem. Czysta logika, bez losowania.
import { DT, G } from './tuning.js';
import { clamp, lerp } from './hill.js';

export const WRECK = {
  from: 7, stop: 85, most: 3.2, // m/s w glab sniegu, od ktorych zostaje lej; m/s2, z jakimi ubity snieg zatrzymuje cialo; m, najglebiej
  stands: 0.45,         // ustane ladowanie: reszte biora nogi i narty
  ahead: [0.16, 0.24],  // s jazdy, przez ktore cialo orze snieg za lejem, zanim wyjdzie na wierzch: zawsze i o ile dluzej, gdy lej jest plytki i cialo tylko sie po nim slizga
  snap: 9.4, second: 1.1, both: 15, // m/s: peka pierwsza narta, o tyle wiecej trzeba na druga, a od tego lamia sie tez tyly
  limp: 12,             // m/s w snieg, bande albo drzewo: od tylu cialo leci juz bezwladnie
  board: 6,             // m/s w poprzek: banda puszcza
};

/** Co wolno zniszczyc; gracz wlacza to w menu osobno. holes: leje w sniegu, breaks: pekajace narty, damage: bandy, drzewa, stroj i bezwladne cialo. */
export const RUIN = { holes: true, breaks: true, damage: true };

// ---- bandy ----
/** Polowa szerokosci wyrownanego pasa, na jej koncu stoi banda: na rozbiegu stala, na zeskoku rosnie ku dolowi. */
export const halfWidth = (hill, x) => { const t = clamp(x / hill.flatX, 0, 1); return x > 0 ? lerp(8, 17, t * t * (3 - 2 * t)) : 5; };
/** Wysokosc samej bandy i bandy z siatka (m nad sniegiem). */
export const BOARD = 0.95; export const fenceAt = (hill, x) => (x > hill.n * 0.5 && x < hill.flatX + 30 ? BOARD + 1.5 : BOARD);
/** Ile metrow za banda jest pierwsza rzecz, ktorej cialo juz nie ruszy: drzewa, a przy wybiegu sciana trybun. */
export const behindBoard = (hill, x) => (x > hill.flatX - 45 ? 2.4 : 4.8);

// ---- lej ----
/**
 * vn: predkosc w glab sniegu, vt: wzdluz stoku. Zwraca null, gdy snieg tylko sie ugial.
 * Rodzaj dziury wynika z kata: pionowo w dol zostaje okragla studnia o stromych scianach (well blisko 1), a na skos dluga bruzda, ktora z przodu lagodnie wychodzi na wierzch (well blisko 0). warp: jak krzywy jest brzeg.
 */
export function makeHole({ vn, vt, x, z = 0, stands = false }) {
  const W = WRECK, deep = Math.min(W.most, (vn * vn - W.from * W.from) / (2 * W.stop)) * (stands ? W.stands : 1); if (deep < 0.06) return null;
  const along = Math.max(0, Math.min(vt, 45)), well = clamp((vn / (vn + along) - 0.35) / 0.4, 0, 1), across = (0.6 + 0.55 * deep) * (1 - 0.12 * (1 - well));
  return { x, z, deep, across, back: across * (1.35 - 0.3 * well), ahead: across + along * (W.ahead[0] + W.ahead[1] * Math.exp(-1.2 * deep)), time: (2 * deep) / vn, age: 0, vn, vt, well, warp: (x * 7.3) % 6.283 };
}
/** Ksztalt leja: 1 na dnie, 0 na brzegu i dalej. Sciany strome, przednia wybiega dlugo i lagodnie w strone jazdy, wiec cialo po niej wyjezdza, zamiast sie wybijac. */
export function shapeOf(h, x, z) {
  const u = (x - h.x) / (x < h.x ? h.back : h.ahead), w = (z - h.z) / h.across; let r = u * u + w * w; if (r >= 1) return 0; if (r < 1e-9) return 1;
  // brzeg nie jest elipsa: trzy i piec wybrzuszen, zawsze do srodka, i tylko na boki, bo os jazdy zostaje dluga
  const t = Math.atan2(w, u); r *= 1 + 0.16 * Math.abs(w) * (2 + Math.sin(3 * t + h.warp) + Math.sin(5 * t - 2 * h.warp)); if (r >= 1) return 0;
  const steep = r * r, wall = lerp((1 - r) * (1 + 0.4 * r), 1 - steep * r, h.well), l = Math.sqrt(r), ramp = 1 - l * l * (3 - 2 * l), front = u > 0 ? (u * u) / (u * u + w * w) : 0;
  return lerp(wall, ramp, front * (1 - 0.75 * h.well));
}
/** Jaka czesc glebokosci juz powstala: snieg ustepuje dokladnie tak szybko, jak wbija sie cialo. */
export const grown = (h) => (h.age >= h.time ? 1 : 1 - (1 - h.age / h.time) ** 2);
/** O ile metrow snieg jest teraz nizej. */
export const bowl = (h, x, z) => (h ? h.deep * shapeOf(h, x, z) * grown(h) : 0);
/** Z jaka predkoscia dno jeszcze ucieka w dol. */
export const sinking = (h, x, z) => (h.age >= h.time ? 0 : (h.deep * shapeOf(h, x, z) * 2 * (1 - h.age / h.time)) / h.time);

// ---- kawalki ----
const turned = (q, v) => { const [a, c, d, w] = q, [x, y, z] = v, tx = 2 * (c * z - d * y), ty = 2 * (d * x - a * z), tz = 2 * (a * y - c * x); return [x + w * tx + c * tz - d * ty, y + w * ty + d * tx - a * tz, z + w * tz + a * ty - c * tx]; };
const times = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const about = ([x, y, z], a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
/** Najkrotszy obrot z a na b. */
const arc = (a, b) => { const c = cross(a, b), w = 1 + dot(a, b), l = Math.hypot(...c, w); return l < 1e-6 ? [0, 0, 0, 1] : [c[0] / l, c[1] / l, c[2] / l, w / l]; };

/** Miejsca w migawce: dziob i tyl lewej narty, dziob i tyl prawej. Kazdy to polozenie i obrot czesci, od ktorej sie oderwal, wzgledem (x, y) skoku. */
export const BITS = ['tipL', 'tailL', 'tipR', 'tailR'];
/**
 * Kawalek jest pretem o dwoch koncach: tyle wystarcza, zeby koziolkowal, odbijal sie jednym koncem i kladl na plasko.
 * at, q: srodek i obrot czesci, z ktorej odpadl; v, w: jej predkosc i obrot; from, to: konce preta w jej ukladzie; kick: m/s, z jaka odskakuje.
 */
export function createBit({ at, q, v, w, from, to, up = [0, 1, 0], kick, roll = 0, thick = 0.014, rub = [0.42, 0.6] }) {
  const end = (p) => { const r = turned(q, p), c = cross(w, r); return { p: r.map((k, i) => k + at[i]), v: c.map((k, i) => k + v[i] + kick[i]) }; }, a = end(from), b = end(to);
  a.v = a.v.map((k, i) => k - 0.6 * kick[i]); // zlamany koniec zostaje, wolny wyskakuje, wiec kawalek zaczyna koziolkowac
  return { a, b, q: [...q], roll, from, axis: unit(to.map((k, i) => k - from[i])), up, long: Math.hypot(...to.map((k, i) => k - from[i])), thick, rub, still: 0 };
}
/** Krok 240 Hz. floor(x, z): wysokosc sniegu, slope(x): jego kat, wind: [wzdluz, w gore, w bok], wall: m do band. */
export function stepBit(o, { floor, slope, wind = [0, 0, 0], wall = 8 }) {
  let low = false; const was = turned(o.q, o.axis);
  for (const e of [o.a, o.b]) {
    const { p, v } = e, rel = [v[0] - wind[0], v[1] - wind[1], v[2] - wind[2]], air = Math.min(0.3, 0.02 * Math.hypot(...rel) * DT);
    for (let i = 0; i < 3; i++) v[i] -= rel[i] * air; v[1] -= G * DT; for (let i = 0; i < 3; i++) p[i] += v[i] * DT;
    if (Math.abs(p[2]) > wall) { p[2] = Math.sign(p[2]) * wall; v[2] *= -0.3; }
    const s = slope(p[0]), nx = Math.sin(s), ny = Math.cos(s), deep = o.thick - (p[1] - floor(p[0], p[2])) * ny; if (deep <= 0) continue;
    low = true; const out = Math.min(deep, 0.03); p[0] += nx * out; p[1] += ny * out;
    const vn = v[0] * nx + v[1] * ny, hit = Math.max(0, -vn), back = vn < 0 ? hit * (hit > 1.2 ? 1.32 : 1) : 0; v[0] += nx * back; v[1] += ny * back;
    // tarcie: wzdluz mniejsze, bo to dalej narta, ale zlamany koniec drze snieg
    const along = unit([was[0] * ny * ny - was[1] * nx * ny, -(was[0] * ny - was[1] * nx) * nx, was[2]]), side = cross(along, [nx, ny, 0]), press = hit + G * ny * DT;
    for (const [n, mu] of [[along, o.rub[0]], [side, o.rub[1]]]) { const u = dot(v, n), k = clamp(u, -mu * press, mu * press); for (let i = 0; i < 3; i++) v[i] -= n[i] * k; }
  }
  const { a, b } = o, d = b.p.map((k, i) => k - a.p[i]), l = Math.hypot(...d) || 1, n = d.map((k) => k / l), off = (l - o.long) / 2, rate = dot(b.v, n) - dot(a.v, n);
  for (let i = 0; i < 3; i++) { a.p[i] += n[i] * off; b.p[i] -= n[i] * off; a.v[i] += (n[i] * rate) / 2; b.v[i] -= (n[i] * rate) / 2; }
  o.q = times(arc(was, n), o.q);
  if (low) { // na sniegu kladzie sie na te strone, na ktora ma blizej
    const s = slope(a.p[0]), up = turned(o.q, o.up), normal = [Math.sin(s), Math.cos(s), 0], to = dot(up, normal) < 0 ? normal.map((k) => -k) : normal, lean = Math.atan2(dot(cross(up, to), n), dot(up, to));
    o.roll += (260 * lean - 22 * o.roll) * DT;
  }
  o.q = times(about(n, o.roll * DT), o.q); const m = Math.hypot(...o.q); o.q = o.q.map((k) => k / m);
}
/** Srodek czesci, od ktorej kawalek odpadl, gdyby dalej byla cala: obraz rysuje ja cala i przycina. */
export const placeOf = (o) => { const r = turned(o.q, o.from); return o.a.p.map((k, i) => k - r[i]); };
