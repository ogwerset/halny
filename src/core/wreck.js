// Co zostaje po uderzeniu z ogromnej wysokosci: lej w sniegu i narty zlamane przed i za wiazaniem. Czysta logika, bez losowania.
import { DT, G } from './tuning.js';
import { clamp, lerp } from './hill.js';

export const WRECK = {
  from: 7, stop: 85, most: 3.2, // m/s w glab sniegu, od ktorych zostaje lej; m/s2, z jakimi ubity snieg zatrzymuje cialo; m, najglebiej
  stands: 0.45,         // ustane ladowanie: reszte biora nogi i narty
  ahead: [0.16, 0.24],  // s jazdy, przez ktore cialo orze snieg za lejem, zanim wyjdzie na wierzch: zawsze i o ile dluzej, gdy lej jest plytki i cialo tylko sie po nim slizga
  snap: 9.4, second: 1.1, nose: 10, both: 13, // m/s: peka pierwsza narta, o tyle wiecej trzeba na druga, od tego dziob lamie sie jeszcze raz, a od tego takze tyly
  limp: 12,             // m/s w snieg, bande albo drzewo: od tylu cialo leci juz bezwladnie
  helmet: 9, helmetBoard: 9, // m/s w snieg i w bande: pekaja paski i kask zostaje w sniegu bez glowy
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

/** Miejsca w migawce: przod i tyl lewej narty, przod i tyl prawej, a na koncu same dzioby, gdy przod peknie drugi raz. Kazdy to polozenie i obrot czesci, od ktorej sie oderwal, wzgledem (x, y) skoku. */
export const BITS = ['tipL', 'tailL', 'tipR', 'tailR', 'noseL', 'noseR'];
/**
 * Plan pekniec jednego skoku, znany juz na belce, zeby obraz zdazyl przygotowac przyciete narty: cut w kolejnosci BITS (m od buta), hang: ile s kawalek wisi jeszcze na laminacie, zanim sie urwie (0: odpada od razu).
 * Laminat z rdzeniem peka tam, gdzie konczy sie plytka wiazania albo gdzie narta wygiela sie najmocniej, wiec za kazdym razem gdzie indziej.
 */
export function cracksOf(seed) {
  const h = (k) => { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, cut = [0, 0, 0, 0, 0, 0], hang = [0, 0, 0, 0, 0, 0];
  for (const k of [0, 1]) {
    const q = k * 10; cut[k * 2] = 0.38 + 0.24 * h(q + 1); cut[k * 2 + 1] = -0.32 - 0.2 * h(q + 2); cut[4 + k] = cut[k * 2] + 0.32 + 0.24 * h(q + 3);
    [k * 2, k * 2 + 1, 4 + k].forEach((slot, i) => { const u = h(q + 4 + i); hang[slot] = u < 0.6 ? 0.1 + 3.4 * u * u : 0; });
  }
  return { cut, hang };
}
/**
 * Kawalek jest pretem o dwoch koncach: tyle wystarcza, zeby koziolkowal, odbijal sie jednym koncem i kladl na plasko.
 * at, q: srodek i obrot czesci, z ktorej odpadl; v, w: jej predkosc i obrot; from, to: konce preta w jej ukladzie; kick: m/s, z jaka odskakuje.
 */
export function createBit({ at, q, v, w, from, to, up = [0, 1, 0], kick, roll = 0, thick = 0.014, rub = [0.42, 0.6] }) {
  const end = (p) => { const r = turned(q, p), c = cross(w, r); return { p: r.map((k, i) => k + at[i]), v: c.map((k, i) => k + v[i] + kick[i]) }; }, a = end(from), b = end(to);
  a.v = a.v.map((k, i) => k - 0.6 * kick[i]); // zlamany koniec zostaje, wolny wyskakuje, wiec kawalek zaczyna koziolkowac
  return { a, b, q: [...q], roll, from, axis: unit(to.map((k, i) => k - from[i])), up, long: Math.hypot(...to.map((k, i) => k - from[i])), thick, rub, still: 0 };
}
/** Krok 240 Hz. floor(x, z): wysokosc sniegu, slope(x): jego kat, wind: [wzdluz, w gore, w bok], wall: m do band, pin: { p, v, axis } konca, na ktorym kawalek jeszcze wisi, i kierunek narty za nim. */
export function stepBit(o, { floor, slope, wind = [0, 0, 0], wall = 8, pin = null }) {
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
  if (pin) { // zawias z wlokien: koniec idzie za narta, a sam kawalek lopocze, ciagnie do prostej i nie zlozy sie calkiem na plasko
    for (let i = 0; i < 3; i++) { o.a.p[i] = pin.p[i]; o.a.v[i] = pin.v[i]; }
    const way = unit(o.b.p.map((k, i) => k - pin.p[i])), bent = dot(way, pin.axis), pull = (bent < -0.75 ? 260 : 26) * DT; for (let i = 0; i < 3; i++) o.b.v[i] += (pin.axis[i] - way[i] * bent) * pull - (o.b.v[i] - pin.v[i]) * 5 * DT;
  }
  const { a, b } = o, d = b.p.map((k, i) => k - a.p[i]), l = Math.hypot(...d) || 1, n = d.map((k) => k / l), off = (l - o.long) / (pin ? 1 : 2), rate = (dot(b.v, n) - dot(a.v, n)) / (pin ? 1 : 2);
  for (let i = 0; i < 3; i++) { b.p[i] -= n[i] * off; b.v[i] -= n[i] * rate; if (!pin) { a.p[i] += n[i] * off; a.v[i] += n[i] * rate; } }
  o.q = times(arc(was, n), o.q);
  if (low) { // na sniegu kladzie sie na te strone, na ktora ma blizej
    const s = slope(a.p[0]), up = turned(o.q, o.up), normal = [Math.sin(s), Math.cos(s), 0], to = dot(up, normal) < 0 ? normal.map((k) => -k) : normal, lean = Math.atan2(dot(cross(up, to), n), dot(up, to));
    o.roll += (260 * lean - 22 * o.roll) * DT;
  }
  o.q = times(about(n, o.roll * DT), o.q); const m = Math.hypot(...o.q); o.q = o.q.map((k) => k / m);
}
/** Srodek czesci, od ktorej kawalek odpadl, gdyby dalej byla cala: obraz rysuje ja cala i przycina. */
export const placeOf = (o) => { const r = turned(o.q, o.from); return o.a.p.map((k, i) => k - r[i]); };

// ---- kask ----
const CAP = 0.14; // m, promien skorupy
/** Kask zerwany z glowy: kula, ktora odbija sie, toczy i w koncu lezy. at, q, v, w: polozenie, obrot i predkosci glowy, kick: m/s, z jaka odskakuje. */
export const createCap = ({ at, q, v, w, kick }) => ({ p: [...at], q: [...q], v: v.map((k, i) => k + kick[i]), w: [...w] });
export function stepCap(o, { floor, slope, wind = [0, 0, 0], wall = 8 }) {
  const { p, v, w } = o, rel = v.map((k, i) => k - wind[i]), air = Math.min(0.3, 0.012 * Math.hypot(...rel) * DT); for (let i = 0; i < 3; i++) { v[i] -= rel[i] * air; } v[1] -= G * DT; for (let i = 0; i < 3; i++) p[i] += v[i] * DT;
  if (Math.abs(p[2]) > wall) { p[2] = Math.sign(p[2]) * wall; v[2] *= -0.4; }
  const a = slope(p[0]), n = [Math.sin(a), Math.cos(a), 0], deep = CAP - (p[1] - floor(p[0], p[2])) * n[1];
  if (deep > 0) {
    const out = Math.min(deep, 0.04), vn = dot(v, n); for (let i = 0; i < 3; i++) p[i] += n[i] * out;
    if (vn < 0) { const back = -vn * (vn < -1 ? 1.38 : 1); for (let i = 0; i < 3; i++) v[i] += n[i] * back; }
    // slizga sie, dopoki nie zacznie sie toczyc: tarcie przy sniegu ciagnie oba ruchy do siebie
    const spin = cross(w, n.map((k) => -k * CAP)), slip = v.map((k, i) => k + spin[i]), l = Math.hypot(...slip); if (l > 1e-6) { const k = Math.min(l * 0.28, 0.5 * (Math.max(0, -vn) + G * n[1] * DT)) / l; for (let i = 0; i < 3; i++) v[i] -= slip[i] * k; const t = cross(n.map((c) => -c * CAP), slip.map((c) => -c * k)); for (let i = 0; i < 3; i++) w[i] += t[i] / (0.55 * CAP * CAP); }
    const roll = Math.exp(-(Math.abs(a) < 0.08 ? 2.2 : 0.55) * DT); for (let i = 0; i < 3; i++) { v[i] *= roll; w[i] *= roll; } // miekki snieg bierze swoje takze z toczenia, a skorupa ma daszek, wiec nie jedzie w nieskonczonosc
  }
  const r = Math.hypot(...w); if (r > 1e-6) { const k = Math.min(r, 45); o.q = times(about(w.map((c) => c / r), k * DT), o.q); const m = Math.hypot(...o.q); o.q = o.q.map((c) => c / m); }
}
