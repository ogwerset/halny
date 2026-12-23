// Wywrotka: cialo jako punkty z masa polaczone stawami, kazdy z wlasnym zderzeniem i tarciem o snieg. Bez losowania i bez grafiki.
// Uklad: x w strone lotu, y w gore, z w prawo; metry. Punkty w pozie stojacej pochodza z modelu skoczka.
import { DT, G } from './tuning.js';
import { clamp } from './hill.js';

// [nazwa, x, y, z, masa kg, promien m]; strony L i R dopisuje petla
const MIDDLE = [['pelvis', 0, 0.99, 0, 12, 0.12], ['neck', -0.012, 1.487, 0, 15, 0.1], ['head', 0.01, 1.7, 0, 5.5, 0.13]];
const SIDE = [['hip', 0, 0.972, 0.094, 4, 0.11], ['knee', 0.012, 0.552, 0.108, 5.5, 0.065], ['ankle', -0.012, 0.152, 0.12, 3.4, 0.08], ['shoulder', -0.014, 1.493, 0.198, 4, 0.08], ['elbow', -0.014, 1.256, 0.362, 1.8, 0.05], ['hand', 0.016, 1, 0.54, 0.9, 0.05], ['tail', -0.92, 0, 0.12, 1.6, 0.012], ['tip', 1.45, 0, 0.12, 1.6, 0.012]];
export const POINTS = [...MIDDLE, ...['L', 'R'].flatMap((s) => SIDE.map(([n, x, y, z, m, r]) => [n + s, x, y, s === 'L' ? -z : z, m, r]))];
const FADING = Math.exp(-1 / 240 / 0.05); // uderzenie cichnie w 0,05 s
export const INDEX = Object.fromEntries(POINTS.map(([n], i) => [n, i]));
export const RADIUS = POINTS.map((p) => p[5]);
const N = POINTS.length, INV = POINTS.map((p) => 1 / p[4]), MASS = POINTS.reduce((a, p) => a + (/tip|tail/.test(p[0]) ? 0 : p[4]), 0);
const isSki = POINTS.map(([n]) => /tip|tail/.test(n)), TIED = 0.013; // m poprawki wiazania w jednym kroku, od ktorej narta sie wypina

const rest = (a, b) => Math.hypot(...[1, 2, 3].map((k) => POINTS[INDEX[a]][k] - POINTS[INDEX[b]][k]));
const link = (a, b, stiff = 1) => [INDEX[a], INDEX[b], rest(a, b), stiff];
const both = (f) => ['L', 'R'].flatMap((s) => f(s, s === 'L' ? 'R' : 'L'));
const BONES = [link('pelvis', 'neck'), link('hipL', 'hipR'), link('shoulderL', 'shoulderR'), link('neck', 'head'),
  ...both((s) => [link('pelvis', `hip${s}`), link('neck', `hip${s}`, 0.5), link('neck', `shoulder${s}`), link('pelvis', `shoulder${s}`, 0.35), link('head', `shoulder${s}`, 0.2),
    link(`hip${s}`, `knee${s}`), link(`knee${s}`, `ankle${s}`), link(`shoulder${s}`, `elbow${s}`), link(`elbow${s}`, `hand${s}`), link(`tail${s}`, `tip${s}`)])];
const BINDINGS = ['L', 'R'].map((s) => [link(`ankle${s}`, `tail${s}`), link(`ankle${s}`, `tip${s}`)]);
// najmniejsza i najwieksza odleglosc: tak zgiete kolano, bark czy szyja dochodza do oporu
const LIMITS = [['kneeL', 'kneeR', 0.14, 0.85], ['ankleL', 'ankleR', 0.15, 1.15], ['handL', 'handR', 0.1, 9], ['head', 'pelvis', 0.6, 9],
  ...both((s, o) => [[`hip${s}`, `ankle${s}`, 0.34, 9], ['neck', `knee${s}`, 0.34, 9], [`shoulder${s}`, `hand${s}`, 0.2, 9], ['pelvis', `hand${s}`, 0.17, 9], ['head', `knee${s}`, 0.26, 9], ['head', `hand${s}`, 0.17, 9], [`knee${s}`, `ankle${o}`, 0.14, 9]])].map(([a, b, lo, hi]) => [INDEX[a], INDEX[b], lo, hi]);
// odruch: skoczek zaslania sie rekami i podkurcza nogi, coraz slabiej
const BRACE = both((s) => [[`hip${s}`, `ankle${s}`, 0.62], [`shoulder${s}`, `hand${s}`, 0.42], ['pelvis', `hand${s}`, 0.62], ['neck', `knee${s}`, 0.75]]).map(([a, b, d]) => [INDEX[a], INDEX[b], d]);

export const SNOW = {
  cloth: 0.42,   // tarcie kombinezonu o snieg, zmierzone 0,19-0,48
  dig: 0.3,      // dochodzi, gdy w snieg wchodza stopy, kolana, lokcie i rece
  along: 0.06, across: 0.75, // narta wzdluz i w poprzek
  bounce: 0.22, soft: 1.2,   // odbicie i predkosc, od ktorej w ogole sie odbija
  flat: 0.12,    // puch na wybiegu hamuje mocniej
};
const TURNS = 11; // powtorzen na krok: tyle trzeba, zeby kosci nie rozciagaly sie przy mocnym uderzeniu
const DIGS = POINTS.map(([n]) => (/ankle|knee|elbow|hand/.test(n) ? 1 : 0)), WALL = 8; // m w bok do band

/** figure: { ski, legs, reach, torso } w radianach i metrach: katy do poziomu i odleglosc biodra od kostki. spin: rad/s, + to dzioby w gore. */
export function createRagdoll({ hill, x, y, vx, vy, figure, spin = 0, bank = 0, open = 0, twist = 0 }) {
  const p = new Float64Array(N * 3), v = new Float64Array(N * 3), set = (n, a, b, c) => { const i = INDEX[n] * 3; p[i] = a; p[i + 1] = b; p[i + 2] = c; };
  const { ski, legs, reach, torso } = figure, c = Math.cos, s = Math.sin, ax = -s(ski) * 0.15, ay = c(ski) * 0.15;
  const hx = ax + c(legs) * reach, hy = ay + s(legs) * reach, tx = c(torso), ty = s(torso); // tx, ty: od miednicy do karku
  set('pelvis', hx, hy, 0); set('neck', hx + tx * 0.5, hy + ty * 0.5, 0); set('head', hx + tx * 0.68 + 0.04, hy + ty * 0.68 + 0.07, 0);
  for (const [S, k] of [['L', -1], ['R', 1]]) {
    const d = reach, along = clamp((0.42 ** 2 - 0.4 ** 2 + d * d) / (2 * d), 0, d), out = Math.sqrt(Math.max(0, 0.4 ** 2 - (d - along) ** 2)); // kolano wychodzi do przodu
    set(`ankle${S}`, ax, ay, k * (0.12 + 0.12 * open)); set(`hip${S}`, hx, hy - 0.02, k * 0.094);
    set(`knee${S}`, hx - c(legs) * along + s(legs) * out, hy - s(legs) * along - c(legs) * out, k * (0.11 + 0.06 * open));
    set(`shoulder${S}`, hx + tx * 0.5, hy + ty * 0.5, k * 0.198); set(`elbow${S}`, hx + tx * 0.27, hy + ty * 0.27, k * 0.36); set(`hand${S}`, hx + tx * 0.02 + ty * 0.04, hy + ty * 0.02 - tx * 0.04, k * 0.48);
    const yaw = open * 0.25 * k; // V: dzioby na zewnatrz
    set(`tail${S}`, -0.92 * c(ski) * c(yaw), -0.92 * s(ski), k * (0.12 + 0.12 * open) - 0.92 * s(yaw)); set(`tip${S}`, 1.45 * c(ski) * c(yaw), 1.45 * s(ski), k * (0.12 + 0.12 * open) + 1.45 * s(yaw));
  }
  // srodek ciala, przechyl na bok wokol toru i predkosci z obrotu
  const com = centre(p), cb = c(bank), sb = s(bank), ux = c(ski), uy = s(ski);
  for (let i = 0; i < N; i++) {
    const j = i * 3; let rx = p[j] - com[0], ry = p[j + 1] - com[1], rz = p[j + 2] - com[2];
    const a = rx * ux + ry * uy, b = -rx * uy + ry * ux, b2 = b * cb - rz * sb, z2 = b * sb + rz * cb; // obrot wokol osi nart
    rx = a * ux - b2 * uy; ry = a * uy + b2 * ux; rz = z2;
    p[j] = x + com[0] + rx; p[j + 1] = y + com[1] + ry; p[j + 2] = com[2] + rz;
    v[j] = vx - spin * ry; v[j + 1] = vy + spin * rx - twist * rz; v[j + 2] = twist * ry;
  }
  // figura nie zaczyna pod sniegiem, bo pierwszy krok wystrzelilby ja w gore
  let deep = 0;
  for (let i = 0; i < N; i++) { const a = hill.floorSlope(p[i * 3]); deep = Math.max(deep, RADIUS[i] / Math.cos(a) + hill.floor(p[i * 3]) - p[i * 3 + 1]); }
  if (deep < 1) for (let i = 0; i < N; i++) p[i * 3 + 1] += deep;
  const now = centre(p);
  return { p, v, q: new Float64Array(p), feet: [now[0] - x, now[1] - y], free: [false, false], t: 0, calm: 0, contact: false, hit: 0, com: now, vx, vy, vz: 0, speed: Math.hypot(vx, vy), end: Infinity };
}

/** Energia ruchu i wysokosci. */
function energyOf(p, v) {
  let k = 0, h = 0;
  for (let i = 0; i < N; i++) { const j = i * 3, m = POINTS[i][4]; k += 0.5 * m * (v[j] * v[j] + v[j + 1] * v[j + 1] + v[j + 2] * v[j + 2]); h += m * G * p[j + 1]; }
  return [k, h];
}

/** Srodek ciala bez nart. */
function centre(p) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < N; i++) if (!isSki[i]) { const m = POINTS[i][4]; x += p[i * 3] * m; y += p[i * 3 + 1] * m; z += p[i * 3 + 2] * m; }
  return [x / MASS, y / MASS, z / MASS];
}

/** Przesuwa pare punktow do odleglosci d z ulamkiem stiff. Zwraca wielkosc poprawki. */
function pull(p, a, b, d, stiff) {
  const i = a * 3, j = b * 3, x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-9, k = ((l - d) / l) * stiff / (INV[a] + INV[b]), u = k * INV[a], w = k * INV[b];
  p[i] += x * u; p[i + 1] += y * u; p[i + 2] += z * u; p[j] -= x * w; p[j + 1] -= y * w; p[j + 2] -= z * w;
  return Math.abs(l - d);
}

/** Kolano nie zgina sie do przodu, udo nie idzie za plecy, a lokiec nie wychodzi przed reke. */
function joints(p) {
  const P = INDEX.pelvis * 3, C = INDEX.neck * 3, L = INDEX.hipL * 3, R = INDEX.hipR * 3;
  const ux = p[C] - p[P], uy = p[C + 1] - p[P + 1], uz = p[C + 2] - p[P + 2], rx = p[R] - p[L], ry = p[R + 1] - p[L + 1], rz = p[R + 2] - p[L + 2];
  let fx = uy * rz - uz * ry, fy = uz * rx - ux * rz, fz = ux * ry - uy * rx; const l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l;
  for (const S of ['L', 'R']) {
    const h = INDEX[`hip${S}`] * 3, k = INDEX[`knee${S}`] * 3, a = INDEX[`ankle${S}`] * 3, s = INDEX[`shoulder${S}`] * 3, e = INDEX[`elbow${S}`] * 3, w = INDEX[`hand${S}`] * 3;
    // srodkowy staw idzie w jedna strone, a oba konce w druga: suma pedow zostaje zerowa, wiec stawy nie dodaja energii
    const push = (mid, a, b, o) => { const m = POINTS[mid / 3][4], ma = POINTS[a / 3][4], mb = POINTS[b / 3][4], r = m / (ma + mb), all = 1 + r; for (const [i, w] of [[mid, 1 / all], [a, -r / all], [b, -r / all]]) { p[i] += fx * o * w; p[i + 1] += fy * o * w; p[i + 2] += fz * o * w; } };
    const knee = (p[k] - (p[h] + p[a]) / 2) * fx + (p[k + 1] - (p[h + 1] + p[a + 1]) / 2) * fy + (p[k + 2] - (p[h + 2] + p[a + 2]) / 2) * fz;
    if (knee < 0.01) push(k, h, a, (0.01 - knee) * 0.5);
    const back = (p[k] - p[h]) * fx + (p[k + 1] - p[h + 1]) * fy + (p[k + 2] - p[h + 2]) * fz; if (back < -0.13) push(k, h, P, (-0.13 - back) * 0.5);
    const elbow = (p[e] - (p[s] + p[w]) / 2) * fx + (p[e + 1] - (p[s + 1] + p[w + 1]) / 2) * fy + (p[e + 2] - (p[s + 2] + p[w + 2]) / 2) * fz; if (elbow > 0.04) push(e, s, w, (0.04 - elbow) * 0.5);
  }
}

/** Jeden krok 240 Hz. wind: [x, y] predkosc powietrza. */
export function stepRagdoll(r, hill, wind = [0, 0]) {
  const { p, v, q } = r, dt = DT; r.t += dt;
  for (let i = 0; i < N; i++) {
    const j = i * 3, ax = v[j] - wind[0], ay = v[j + 1] - wind[1], az = v[j + 2], fast = Math.sqrt(ax * ax + ay * ay + az * az), drag = Math.min(0.5, 0.008 * fast * dt);
    v[j] -= ax * drag; v[j + 1] -= ay * drag; v[j + 2] -= az * drag;
  }
  // powietrze lapie narte cala powierzchnia: to ono obraca skoczka, zanim spadnie
  for (const [k, S] of ['L', 'R'].entries()) {
    const a = INDEX[`tail${S}`] * 3, b = INDEX[`tip${S}`] * 3, n = INDEX[(r.free[k] ? 'tail' : 'knee') + S] * 3; let dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    let nx = r.free[k] ? 0 : p[n] - p[a], ny = r.free[k] ? 1 : p[n + 1] - p[a + 1], nz = r.free[k] ? 0 : p[n + 2] - p[a + 2]; const o = nx * dx + ny * dy + nz * dz; nx -= o * dx; ny -= o * dy; nz -= o * dz; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
    for (const e of [a, b]) { const vn = (v[e] - wind[0]) * nx + (v[e + 1] - wind[1]) * ny + v[e + 2] * nz, f = clamp(0.055 * vn * Math.abs(vn) * dt, -0.6 * Math.abs(vn), 0.6 * Math.abs(vn)); v[e] -= nx * f; v[e + 1] -= ny * f; v[e + 2] -= nz * f; }
  }
  const energy = energyOf(p, v);
  for (let i = 0; i < N; i++) v[i * 3 + 1] -= G * dt;
  q.set(p); for (let i = 0; i < N * 3; i++) p[i] += v[i] * dt;

  const brace = 0.03 * Math.exp(-r.t / 1.1); let touched = false; const load = [0, 0], ground = [];
  for (let i = 0; i < N; i++) { const a = hill.floorSlope(p[i * 3]); ground.push([Math.sin(a), Math.cos(a), hill.floor(p[i * 3]), p[i * 3], 0]); } // normalna stoku i punkt na nim
  for (let turn = 0; turn < TURNS; turn++) {
    for (const [a, b, d, k] of BONES) pull(p, a, b, d, k);
    for (const k of [0, 1]) if (!r.free[k]) for (const [a, b, d] of BINDINGS[k]) load[k] = Math.max(load[k], turn ? pull(p, a, b, d, 1) : (pull(p, a, b, d, 1), 0));
    for (const [a, b, lo, hi] of LIMITS) { const i = a * 3, j = b * 3, l = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]); if (l < lo) pull(p, a, b, lo, 0.6); else if (l > hi) pull(p, a, b, hi, 0.6); }
    for (const [a, b, d] of BRACE) pull(p, a, b, d, brace);
    joints(p);
    for (let i = 0; i < N; i++) {
      const j = i * 3, g = ground[i], deep = RADIUS[i] - ((p[j] - g[3]) * g[0] + (p[j + 1] - g[2]) * g[1]);
      if (deep <= 0) continue;
      if (deep > 0.6 && g[3] < 0) { p[j] = 0; continue; } // sciana progu, widziana od strony buli
      touched = true; g[4] += deep; p[j] += g[0] * deep; p[j + 1] += g[1] * deep;
      // tarcie: przesuniecie po sniegu maleje najwyzej o tyle, na ile pozwala nacisk
      let tx = (p[j] - q[j]) * g[1] - (p[j + 1] - q[j + 1]) * g[0], tz = p[j + 2] - q[j + 2]; const soft = g[0] < 0.08 ? SNOW.flat : 0;
      if (isSki[i]) {
        const a = INDEX[POINTS[i][0].replace('tip', 'tail')] * 3, b = INDEX[POINTS[i][0].replace('tail', 'tip')] * 3; let dx = (p[b] - p[a]) * g[1] - (p[b + 1] - p[a + 1]) * g[0], dz = p[b + 2] - p[a + 2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        let s = tx * dx + tz * dz, c = -tx * dz + tz * dx; s -= clamp(s, -(SNOW.along + soft) * deep, (SNOW.along + soft) * deep); c -= clamp(c, -SNOW.across * deep, SNOW.across * deep);
        const nx = s * dx - c * dz, nz = s * dz + c * dx, mx = nx - tx; p[j] += mx * g[1]; p[j + 1] -= mx * g[0]; p[j + 2] += nz - tz;
      } else {
        const l = Math.hypot(tx, tz) || 1e-9, k = Math.min(1, ((SNOW.cloth + SNOW.dig * DIGS[i] + soft) * deep) / l), mx = -tx * k; p[j] += mx * g[1]; p[j + 1] -= mx * g[0]; p[j + 2] -= tz * k;
      }
    }
  }
  let hit = 0;
  for (let i = 0; i < N; i++) {
    const j = i * 3, g = ground[i], before = v[j] * g[0] + v[j + 1] * g[1];
    if (Math.abs(p[j + 2]) > WALL) p[j + 2] = Math.sign(p[j + 2]) * WALL;
    if (p[j] > r.end) p[j] = r.end;
    for (let k = 0; k < 3; k++) v[j + k] = (p[j + k] - q[j + k]) / dt;
    if (g[4] > 0 && before < -SNOW.soft) { const now = v[j] * g[0] + v[j + 1] * g[1], up = Math.max(0, -before * SNOW.bounce - Math.max(0, now)); v[j] += g[0] * up; v[j + 1] += g[1] * up; if (!isSki[i]) hit = Math.max(hit, -before); }
    const l = Math.hypot(v[j], v[j + 1], v[j + 2]); if (l > 120) for (let k = 0; k < 3; k++) v[j + k] *= 120 / l;
  }
  // zderzenia i stawy moga energie tylko zabrac
  const [kinetic, height] = energyOf(p, v), left = energy[0] + energy[1] - height;
  if (kinetic > left) { const k = Math.sqrt(Math.max(0, left) / kinetic); for (let i = 0; i < N * 3; i++) v[i] *= k; }
  for (const k of [0, 1]) if (!r.free[k] && load[k] > TIED) r.free[k] = true;
  const was = r.com; r.com = centre(p); r.contact = touched; r.hit = hit; r.felt = Math.max(hit, (r.felt ?? 0) * FADING); // slad uderzenia, zeby nie zginelo miedzy klatkami obrazu
  r.vx = (r.com[0] - was[0]) / dt; r.vy = (r.com[1] - was[1]) / dt; r.vz = (r.com[2] - was[2]) / dt; r.speed = Math.hypot(r.vx, r.vy, r.vz);
  r.calm = touched && r.speed < 0.4 ? r.calm + dt : 0;
}

/** Punkty wzgledem (x, y): tyle potrzebuje obraz. */
export const pointsFrom = (r, x, y) => Array.from(r.p, (a, i) => a - (i % 3 === 0 ? x : i % 3 === 1 ? y : 0));
