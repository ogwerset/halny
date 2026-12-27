// Wywrotka: pietnascie sztywnych czesci ciala i nart polaczonych stawami, ktore maja takie zakresy ruchu jak u czlowieka.
// Kolano i lokiec to zawiasy, biodro, bark, pas i szyja maja granice wychylenia i skretu. Skoczek jest przytomny: miesnie trzymaja cialo i slabna z czasem.
// Bez losowania i bez grafiki. Metoda: XPBD dla bryl sztywnych (Muller i in., 2020), wiele malych krokow zamiast wielu powtorzen.
// Uklad: x w strone lotu, y w gore, z w prawo; metry. Poza spoczynkowa (obroty zerowe) to stojacy model skoczka.
import { DT, G, RAD } from './tuning.js';
import { clamp, lerp } from './hill.js';
import { behindBoard, BITS, bowl, cracksOf, createBit, createCap, fenceAt, halfWidth, placeOf, RUIN, sinking, stepBit, stepCap, WRECK } from './wreck.js';

const SIDES = [['L', -1], ['R', 1]], both = (f) => SIDES.flatMap(([S, s]) => f(S, s));
export const REST = { waist: [0, 1.159, 0], neck: [-0.012, 1.5, 0], hip: [0, 1.009, 0.094], knee: [0.012, 0.58, 0.108], ankle: [-0.012, 0.152, 0.12], toe: [0.165, 0.045, 0.12], shoulder: [-0.014, 1.478, 0.185], elbow: [-0.014, 1.221, 0.363], wrist: [0.016, 1.011, 0.508] };
const at = (name, s = 1) => { const [x, y, z] = REST[name]; return [x, y, z * s]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, mid = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const THIGH = Math.hypot(...sub(REST.hip, REST.knee)), SHIN = Math.hypot(...sub(REST.knee, REST.ankle));

// [nazwa, masa kg, srodek, os dluga, dlugosc m, grubosc m]
const limb = (name, m, a, b, k, thick) => [name, m, mid(a, b, k), unit(sub(b, a)), Math.hypot(...sub(b, a)), thick];
const BODIES = [
  ['hips', 16, [0, 1.045, 0], [0, 1, 0], 0.3, 0.3], ['chest', 23, [-0.005, 1.345, 0], [0, 1, 0], 0.42, 0.32], ['head', 6, [0.01, 1.69, 0], [0, 1, 0], 0.28, 0.25],
  ...both((S, s) => [limb(`upperarm_${S}`, 2.3, at('shoulder', s), at('elbow', s), 0.45, 0.1), limb(`forearm_${S}`, 1.8, at('elbow', s), [0.03, 0.925, 0.556 * s], 0.5, 0.09),
    limb(`thigh_${S}`, 7.6, at('hip', s), at('knee', s), 0.45, 0.16), limb(`shin_${S}`, 3.4, at('knee', s), at('ankle', s), 0.45, 0.12),
    [`foot_${S}`, 2.2, [0.05, 0.07, 0.12 * s], [1, 0, 0], 0.3, 0.12], [`ski_${S}`, 3.4, [0.1, 0.012, 0.12 * s], [1, 0, 0], 2.38, 0.12]]),
];
/** Kolejnosc obrotow w migawce. */
export const PARTS = BODIES.map(([n]) => n);
const ID = Object.fromEntries(PARTS.map((n, i) => [n, i])), B = BODIES.length, isSki = PARTS.map((n) => n.startsWith('ski')), CENTRE = BODIES.map((b) => b[2]);
const MASS = BODIES.map((b) => b[1]), INV = MASS.map((m) => 1 / m), LONG = BODIES.map((b) => b[3]), BODY = MASS.reduce((a, m, i) => a + (isSki[i] ? 0 : m), 0);
// bezwladnosc bryly obrotowej: wokol osi dlugiej i w poprzek
// reka jest cienka, wiec wokol wlasnej osi krecilaby sie od byle czego: rekaw, rekawica i miesnie licza sie jak dodatkowa masa z dala od osi
const ALONG = BODIES.map(([n, m, , , , d], i) => 1 / (isSki[i] ? 0.03 : ((m * d * d) / 7) * (/arm/.test(n) ? 5 : 1))), ACROSS = BODIES.map(([, m, , , l, d]) => 1 / (m * (l * l + d * d) / 12));
/** Srodek glowy w pozie stojacej: wokol niego kreci sie kask. */
export const HEAD_AT = CENTRE[ID.head];
const local = (name, p) => sub(p, CENTRE[ID[name]]);

// Punkty na ciele: do rysowania, sladow i testow. Kolejnosc jest umowa z reszta gry
const MARKS = [['pelvis', 'hips', [0, 1.029, 0], 0.12], ['neck', 'chest', [-0.012, 1.487, 0], 0.1], ['head', 'head', [0.01, 1.7, 0], 0.13],
  ...both((S, s) => [['hip', 'hips', at('hip', s), 0.11], ['knee', `thigh_${S}`, at('knee', s), 0.065], ['ankle', `shin_${S}`, at('ankle', s), 0.08], ['shoulder', 'chest', at('shoulder', s), 0.08], ['elbow', `upperarm_${S}`, at('elbow', s), 0.05], ['hand', `forearm_${S}`, [0.028, 0.94, 0.551 * s], 0.05],
    ['tail', `ski_${S}`, [-0.812, 0, 0.12 * s], 0.012], ['tip', `ski_${S}`, [1.42, 0, 0.12 * s], 0.012], ['ski', `ski_${S}`, [-0.012, 0, 0.12 * s], 0.012]].map(([n, b, p, r]) => [n + S, b, p, r]))];
export const POINTS = MARKS.map(([n]) => n), INDEX = Object.fromEntries(POINTS.map((n, i) => [n, i])), RADIUS = MARKS.map((m) => m[3]);
const MARK_AT = MARKS.map(([n, b, p]) => [ID[b], ...local(b, p), n.startsWith('tip') ? 0 : n.startsWith('tail') ? 1 : -1]); // ostatnie: ktory koniec narty, bo ten sie wygina

// Narta w upadku: [m od buta, sztywnosc N/m, ile najwyzej sie ugnie, ktory koniec: 0 dziob, 1 tyl]. Pod butem jest twarda, dziob jest najbardziej miekki
const FLEX = [[-0.812, 4200, 0.11, 1], [0, 1e6, 0, -1], [0.8, 5200, 0.05, -1], [1.42, 900, 0.2, 0]];
// Kule, ktorymi cialo opiera sie o snieg: [bryla, x, y, z, promien, czy wbija sie w snieg]
const TOUCH = [
  ['hips', [-0.03, 0.997, 0.08], 0.105], ['hips', [-0.03, 0.997, -0.08], 0.105], ['hips', [0.04, 1.055, 0], 0.1], ['chest', [-0.03, 1.36, 0.09], 0.105], ['chest', [-0.03, 1.36, -0.09], 0.105], ['chest', [0.05, 1.38, 0], 0.095], ['chest', [0.02, 1.222, 0], 0.1],
  ['head', [0.01, 1.71, 0], 0.135],
  ...both((S, s) => [['chest', at('shoulder', s * 0.86), 0.075], [`upperarm_${S}`, at('elbow', s), 0.045, 1], [`forearm_${S}`, [0.028, 0.95, 0.546 * s], 0.045, 1], [`thigh_${S}`, at('knee', s), 0.062, 1], [`thigh_${S}`, mid(at('hip', s), at('knee', s), 0.45), 0.08], [`shin_${S}`, mid(at('knee', s), at('ankle', s), 0.5), 0.055],
    [`foot_${S}`, [-0.07, 0.05, 0.12 * s], 0.045, 1], [`foot_${S}`, [0.17, 0.045, 0.12 * s], 0.04, 1], ...FLEX.flatMap(([x, firm, most, end], k) => [-0.05, 0.05].map((e) => [`ski_${S}`, [x, 0.012, 0.12 * s + e], 0.012, 0, { firm: firm / 2, most, end: end < 0 ? -1 : (s < 0 ? 0 : 2) + end }, k]))]),
].map(([b, p, r, dig = 0, flex = null, part = 0]) => ({ part, b: ID[b], at: local(b, p), r, dig, ski: b.startsWith('ski'), flex: flex?.end >= 0 || flex?.firm < 1e5 ? flex : null }));
// Czesci, ktore nie moga przez siebie przejsc: srodek kuli na bryle i suma promieni
const BLOCK = [
  ...both((S, s) => { const hand = [`forearm_${S}`, [0.02, 0.965, 0.536 * s]], fore = [`forearm_${S}`, mid(at('elbow', s), at('wrist', s), 0.5)], elbow = [`upperarm_${S}`, at('elbow', s)], trunk = [['chest', [0, 1.38, 0], 0.15], ['chest', [0, 1.24, 0], 0.145], ['hips', [0, 1.036, 0], 0.15]];
    return [...[hand, fore, elbow].flatMap(([b, p]) => trunk.map(([c, q, r]) => [b, p, c, q, r + 0.045])), [...hand, 'head', [0.01, 1.7, 0], 0.18], [...fore, 'head', [0.01, 1.7, 0], 0.175], [...hand, `thigh_${S}`, mid(at('hip', s), at('knee', s), 0.55), 0.115], [`thigh_${S}`, at('knee', s), 'chest', [0, 1.34, 0], 0.21], [`thigh_${S}`, at('knee', s), 'head', [0.01, 1.7, 0], 0.2]]; }),
  ['thigh_L', at('knee', -1), 'thigh_R', at('knee', 1), 0.125], ['shin_L', mid(at('knee', -1), at('ankle', -1), 0.5), 'shin_R', mid(at('knee', 1), at('ankle', 1), 0.5), 0.11], ['foot_L', [0.05, 0.08, -0.12], 'foot_R', [0.05, 0.08, 0.12], 0.115], ['shin_L', at('ankle', -1), 'thigh_R', at('knee', 1), 0.13], ['shin_R', at('ankle', 1), 'thigh_L', at('knee', -1), 0.13],
].map(([a, p, b, q, d]) => ({ a: ID[a], pa: local(a, p), b: ID[b], pb: local(b, q), d }));

// Stawy. cones: [kierunek w ukladzie rodzica, najwiekszy kat miedzy nim a osia dziecka]; twist: skret wokol wlasnej osi; hinge: os zawiasu i zakres zgiecia. Stopnie.
const deg = (v) => v * RAD, X = [1, 0, 0], Y = [0, 1, 0], minus = (a) => a.map((v) => -v), out = (s) => [0, 0, s];
const ball = (parent, child, spot, axis, cones, twist, tone, calm) => ({ a: ID[parent], b: ID[child], pa: local(parent, spot), pb: local(child, spot), axis, cones: cones.map(([n, max]) => [unit(n), deg(max)]), twist: twist.map(deg), tone, calm });
const hinge = (parent, child, spot, axis, side, [from, to], tone, calm) => { const m = deg((from + to) / 2), c = Math.cos(m), s = Math.sin(m), third = cross(axis, side); return { a: ID[parent], b: ID[child], pa: local(parent, spot), pb: local(child, spot), hinge: axis, middle: side.map((v, i) => v * c + third[i] * s), side, half: deg((to - from) / 2), tone, calm }; };
/** Zakresy ruchu w stopniach. Zrodlo rzedu wielkosci: normy AAOS; pas liczony razem z odcinkiem ledzwiowym. */
export const RANGE = { waist: { front: 50, back: 22, side: 24, twist: 32 }, neck: { front: 42, back: 45, side: 35, twist: 60 }, hip: { front: 122, back: 16, out: 44, in: 18, twist: 38 }, knee: [2, 138], elbow: [3, 142], ankle: [-28, 40], heel: [0, 26], shoulder: { back: 118.6, in: 112, twist: 85 } };
const { waist, neck, hip, shoulder } = RANGE;
const JOINTS = [
  ball('hips', 'chest', REST.waist, Y, [[minus(X), 90 + waist.front], [X, 90 + waist.back], [out(1), 90 + waist.side], [out(-1), 90 + waist.side]], [-waist.twist, waist.twist], 170, 7),
  ball('chest', 'head', REST.neck, Y, [[minus(X), 90 + neck.front], [X, 90 + neck.back], [out(1), 90 + neck.side], [out(-1), 90 + neck.side]], [-neck.twist, neck.twist], 30, 1.6),
  ...both((S, s) => {
    const arm = unit(sub(at('elbow', s), at('shoulder', s))), bend = unit(cross(arm, X));
    return [
      ball('chest', `upperarm_${S}`, at('shoulder', s), arm, [[[1, -0.3, 0], shoulder.back], [out(s), shoulder.in]], [-shoulder.twist, shoulder.twist], 26, 1.4),
      hinge(`upperarm_${S}`, `forearm_${S}`, at('elbow', s), bend, X, RANGE.elbow, 14, 0.6),
      ball('hips', `thigh_${S}`, at('hip', s), minus(Y), [[X, 90 + hip.back], [minus(Y), hip.front], [out(-s), 90 + hip.out], [out(s), 90 + hip.in]], [-hip.twist, hip.twist], 95, 5),
      hinge(`thigh_${S}`, `shin_${S}`, at('knee', s), out(-1), minus(Y), RANGE.knee, 60, 2.4),
      hinge(`shin_${S}`, `foot_${S}`, at('ankle', s), out(1), X, RANGE.ankle, 40, 1.4),
      { ...hinge(`foot_${S}`, `ski_${S}`, at('toe', s), out(1), X, RANGE.heel, 30, 0.8), ski: S === 'L' ? 0 : 1 },
    ];
  }),
];
// Odruch: broda do piersi, plecy zaokraglone, rece przed twarza, kolana podkurczone. Obroty dziecka wzgledem rodzica
const qAxis = ([x, y, z], a) => { const s = Math.sin(deg(a) / 2); return [x * s, y * s, z * s, Math.cos(deg(a) / 2)]; }, qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], qTurn = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
const Zed = [0, 0, 1];
JOINTS.forEach((j) => {
  const n = PARTS[j.b], s = n.endsWith('L') ? -1 : 1;
  // druga poza: skoczek szuka oparcia, rece i nogi ida na boki, raz jedna, raz druga; bez tego sunal sztywno jak kukla
  j.reach = n === 'chest' ? qAxis(Zed, 6) : n === 'head' ? qAxis(Zed, 10) : n.startsWith('upperarm') ? qMul(qAxis(Zed, 78), qAxis(X, 52 * -s)) : n.startsWith('forearm') ? qAxis(j.hinge, 28) : n.startsWith('thigh') ? qMul(qAxis(Zed, 12), qAxis(X, -24 * s)) : n.startsWith('shin') ? qAxis(j.hinge, 18) : qAxis(j.hinge, 12);
  j.beat = [0.9 + 0.23 * (JOINTS.indexOf(j) % 5), 1.9 * JOINTS.indexOf(j)]; // rad na radian fali i przesuniecie, zeby konczyny nie ruszaly sie razem
  j.pose = n === 'chest' ? qAxis(Zed, -16) : n === 'head' ? qAxis(Zed, -14) : n.startsWith('upperarm') ? qMul(qAxis(Zed, 48), qAxis(X, 6 * s)) : n.startsWith('forearm') ? qAxis(j.hinge, 74) : n.startsWith('thigh') ? qMul(qAxis(Zed, 38), qAxis(X, -7 * s)) : n.startsWith('shin') ? qAxis(j.hinge, 52) : qAxis(j.hinge, 4);
});

export const SNOW = {
  cloth: 0.42,   // tarcie kombinezonu o snieg, zmierzone 0,19-0,48
  dig: 0.32,     // dochodzi, gdy w snieg wchodza stopy, kolana, lokcie i rece
  along: 0.05,   // narta wzdluz
  across: [0.95, 0.85, 0.6, 0.25], // narta w poprzek: tyl, pod butem, przed butem, dziob. Zadarty dziob nie trzyma, tyl z rowkiem trzyma, wiec narta sama ustawia sie dziobem w strone jazdy
  settle: 14, roll: 9, yaw: 1.6, // 1/s, jak szybko snieg uspokaja odpieta narte: podskok i koziolkowanie, przewrot na bok, krecenie sie na plasko
  bounce: 0.18, soft: 1.2,   // odbicie i predkosc, od ktorej w ogole sie odbija
  flat: 0.12,    // puch na wybiegu hamuje mocniej
  layer: 0.11, over: 0.028, stop: 85, // m: tak gleboko cialo wchodzi w ubity snieg i o tyle najwyzej ponad promien samej czesci; m/s2, z jakimi snieg je zatrzymuje, tyle samo co w leju (wreck.js)
  ride: 0.35, rise: 0.22, // jaka czesc tej glebokosci zostaje w slizgu; m w gore na metr drogi, czyli jak szybko sunace cialo wychodzi na wierzch
  plough: 0.5,   // o tyle wiecej hamuje cialo zanurzone na cala warstwe, bo pcha snieg przed soba
  heels: 0.75,   // tyle dokladaja piety i rece, gdy skoczek po dlugim zjezdzie zaczyna hamowac
};
const PARTS_OF_STEP = 4, H = DT / PARTS_OF_STEP, TURNS = 2; // kroki czastkowe i powtorzenia w kazdym
const TRACK = 1.45, EDGE = 0.12; // m w bok do scianki rozbiegu; tyle od bandy zatrzymuje sie srodek kuli
const ICE = 0.45;        // na rozbiegu jest lod: tyle zostaje z tarcia ciala i kantow
const RELEASE = { twist: 190, pull: 480, lag: 0.012, settle: 0.06 }; // Nm: skret albo szarpniecie w bok i zgiecie ponad trzpien, od ktorych puszcza wiazanie; s, przez ktore musi trwac, i s na ulozenie stawow po przejeciu ciala
const GIVE = 0.05, SLIDE = 0.004; // rad i m: tyle najwyzej oddaje opor stawu albo ciala w jednym powtorzeniu, wiec nic nie wystrzeli
const BRAKE = [6, 5];   // s: po tylu na sniegu zaczyna hamowac i tyle to narasta
const MIRE = { drag: 3, up: 14, deep: 0.7 }; // 1/s: jak szybko w leju ginie predkosc wzdluz stoku i podskok, m: od takiej glebokosci w pelni. Sciana leja nie jest skocznia, cialo w niej grzeznie
const PIVOT = { from: 0.7, grow: 0.8, rate: 2.4, gain: 16, most: 5.5, least: 4 }; // skoczek w slizgu obraca sie nogami w dol stoku: po ilu s, jak szybko sie za to bierze, rad/s, 1/s, rad/s2 (tyle da odepchniecie sie rekami od sniegu), od ilu m/s juz mu sie nie chce
const SPIN = PARTS.map((n) => (n.startsWith('ski') ? 90 : /arm|foot/.test(n) ? 42 : 30)); // rad/s, szybciej zadna czesc sie nie kreci: reka miotacza dochodzi do 40
const DAZE = { from: 2.5, full: 7, most: 0.8, lasts: 0.7 }; // m/s ponad kopniecia, od ktorych cialo wiotczeje i przy ktorych zostaje mu 20% sily; s, po ktorych wraca
const CATCH = { from: 9, full: 21, spin: [4, 9.5], pop: [0.9, 2.6], cost: [0.7, 2.2], lasts: 0.09, gap: [0.42, 0.95], tone: 0.4 }; // m/s, od ktorych cialo zahacza o snieg i koziolkuje, i przy ktorych juz w pelni; rad/s, m/s w gore i m/s straconej predkosci na jedno zahaczenie, slabe i pelne; s, przez ktore trwa, s przerwy; tyle napiecia zostaje, zeby cialo obrocilo sie w calosci
const LIMP = 1.5;        // s, po tylu miesnie slabna do 37%
const AIR_DRAG = 0.008, PLATE = 0.1; // opor ciala i plaszczyzny narty

// ---- arytmetyka na tablicach; wyniki trafiaja do O i T, zeby w petli nic nie powstawalo ----
const O = new Float64Array(3), T = new Float64Array(3), U = new Float64Array(3), P1 = new Float64Array(3), P2 = new Float64Array(3);
function turnBy(Q, b, x, y, z, o) { const i = b * 4, a = Q[i], c = Q[i + 1], d = Q[i + 2], w = Q[i + 3], tx = 2 * (c * z - d * y), ty = 2 * (d * x - a * z), tz = 2 * (a * y - c * x); o[0] = x + w * tx + c * tz - d * ty; o[1] = y + w * ty + d * tx - a * tz; o[2] = z + w * tz + a * ty - c * tx; return o; }
/** Odwrotna bezwladnosc razy wektor. */
function inertia(Q, b, x, y, z, o) { const l = LONG[b]; turnBy(Q, b, l[0], l[1], l[2], U); const k = (ALONG[b] - ACROSS[b]) * (x * U[0] + y * U[1] + z * U[2]), c = ACROSS[b]; o[0] = c * x + k * U[0]; o[1] = c * y + k * U[1]; o[2] = c * z + k * U[2]; return o; }
function rotate(Q, b, x, y, z) { const i = b * 4, a = Q[i], c = Q[i + 1], d = Q[i + 2], w = Q[i + 3]; const n0 = a + 0.5 * (x * w + y * d - z * c), n1 = c + 0.5 * (y * w + z * a - x * d), n2 = d + 0.5 * (z * w + x * c - y * a), n3 = w - 0.5 * (x * a + y * c + z * d), l = 1 / Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2 + n3 * n3); Q[i] = n0 * l; Q[i + 1] = n1 * l; Q[i + 2] = n2 * l; Q[i + 3] = n3 * l; }
const TORQUE = new Float64Array(3); // suma impulsow ostatniego ograniczenia, jako wektor
/** Obraca dziecko o wektor (x, y, z) wzgledem rodzica, kazde wedlug swojej bezwladnosci. give: podatnosc. Zwraca wielkosc impulsu. */
function twistPair(Q, a, b, x, y, z, give = 0) {
  const l = Math.sqrt(x * x + y * y + z * z); if (l < 1e-9) return 0; x /= l; y /= l; z /= l;
  inertia(Q, a, x, y, z, O); const ax = O[0], ay = O[1], az = O[2]; inertia(Q, b, x, y, z, O); const bx = O[0], by = O[1], bz = O[2], k = l / (ax * x + ay * y + az * z + bx * x + by * y + bz * z + give);
  rotate(Q, a, -ax * k, -ay * k, -az * k); rotate(Q, b, bx * k, by * k, bz * k); TORQUE[0] += x * k; TORQUE[1] += y * k; TORQUE[2] += z * k; return k;
}
/** Ile przesunie sie punkt r bryly b w strone n od impulsu 1. */
function ease(Q, b, r, x, y, z) { const cx = r[1] * z - r[2] * y, cy = r[2] * x - r[0] * z, cz = r[0] * y - r[1] * x; inertia(Q, b, cx, cy, cz, O); return INV[b] + cx * O[0] + cy * O[1] + cz * O[2]; }
function shove(s, b, r, x, y, z) { const i = b * 3; s.X[i] += x * INV[b]; s.X[i + 1] += y * INV[b]; s.X[i + 2] += z * INV[b]; inertia(s.Q, b, r[1] * z - r[2] * y, r[2] * x - r[0] * z, r[0] * y - r[1] * x, O); rotate(s.Q, b, O[0], O[1], O[2]); }
/** Zsuwa dwa punkty na odleglosc d (0 = staw). less: tylko gdy sa blizej niz d. */
function pin(s, a, pa, b, pb, d = 0, less = false) { // zachodzace na siebie czesci rozsuwaja sie powoli
  turnBy(s.Q, a, pa[0], pa[1], pa[2], P1); turnBy(s.Q, b, pb[0], pb[1], pb[2], P2);
  const i = a * 3, j = b * 3; let x = s.X[i] + P1[0] - s.X[j] - P2[0], y = s.X[i + 1] + P1[1] - s.X[j + 1] - P2[1], z = s.X[i + 2] + P1[2] - s.X[j + 2] - P2[2]; const l = Math.sqrt(x * x + y * y + z * z);
  if (l < 1e-9 || (less && l >= d)) return; x /= l; y /= l; z /= l;
  const k = (less ? Math.max(l - d, -SLIDE) : l - d) / (ease(s.Q, a, P1, x, y, z) + ease(s.Q, b, P2, x, y, z)); shove(s, a, P1, -x * k, -y * k, -z * k); shove(s, b, P2, x * k, y * k, z * k);
}
/** Wypieta narta i cialo: ktore na nia zjedzie, zsuwa ja spod siebie bokiem, a nie przechodzi przez nia. Wlasny but i golen dopiero ja puscily, wiec sie nie licza. */
const ASIDE = [['hips', [0, 1.02, 0], 0.15], ['chest', [0, 1.24, 0], 0.15], ['chest', [0, 1.4, 0], 0.155], ['head', [0.01, 1.7, 0], 0.15], ...both((S, s) => [[`thigh_${S}`, at('knee', s), 0.085], [`thigh_${S}`, mid(at('hip', s), at('knee', s), 0.45), 0.095], [`forearm_${S}`, [0.02, 0.965, 0.536 * s], 0.06]])].map(([b, p, r]) => ({ b: ID[b], at: local(b, p), r }));
const DECK = [-0.912, 1.32], TILT = 0.25, ASIDE_MOST = 0.0025; // konce narty od jej srodka (m), ile z odpychania idzie w gore i m na krok czastkowy
function aside(s, ski, out) {
  let hit = false; const i = ski * 3; turnBy(s.Q, ski, 1, 0, 0, T); const tx = T[0], ty = T[1], tz = T[2];
  for (const c of ASIDE) {
    const j = c.b * 3; turnBy(s.Q, c.b, c.at[0], c.at[1], c.at[2], P1); let x = s.X[i] - s.X[j] - P1[0], y = s.X[i + 1] - s.X[j + 1] - P1[1], z = s.X[i + 2] - s.X[j + 2] - P1[2];
    const k = clamp(-(x * tx + y * ty + z * tz), DECK[0], DECK[1]); x += tx * k; y += ty * k; z += tz * k; const deep = c.r + 0.03 - Math.sqrt(x * x + y * y + z * z); if (deep <= 0) continue;
    if (Math.abs(z) < 0.02) z = 0.02 * out; y *= TILT; const l = Math.sqrt(x * x + y * y + z * z); x /= l; y /= l; z /= l; P2[0] = tx * k; P2[1] = ty * k; P2[2] = tz * k;
    const w = Math.min(deep, ASIDE_MOST) / (ease(s.Q, c.b, P1, x, y, z) + ease(s.Q, ski, P2, x, y, z)); shove(s, c.b, P1, -x * w, -y * w, -z * w); shove(s, ski, P2, x * w, y * w, z * w); hit = true;
  }
  return hit;
}
const angle = (x, y) => Math.atan2(y, x), soft = (v) => clamp(v, -GIVE, GIVE);

/** Granice jednego stawu. Moment, ktorym je trzyma, zbiera TORQUE. */
function limit(s, j) {
  const { Q } = s, { a, b } = j;
  if (j.hinge) {
    const h = j.hinge; turnBy(Q, a, h[0], h[1], h[2], P1); turnBy(Q, b, h[0], h[1], h[2], P2);
    twistPair(Q, a, b, P2[1] * P1[2] - P2[2] * P1[1], P2[2] * P1[0] - P2[0] * P1[2], P2[0] * P1[1] - P2[1] * P1[0]);
    turnBy(Q, a, h[0], h[1], h[2], T); const m = j.middle, d = j.side; turnBy(Q, a, m[0], m[1], m[2], P1); turnBy(Q, b, d[0], d[1], d[2], P2);
    const now = angle(P1[0] * P2[0] + P1[1] * P2[1] + P1[2] * P2[2], (P1[1] * P2[2] - P1[2] * P2[1]) * T[0] + (P1[2] * P2[0] - P1[0] * P2[2]) * T[1] + (P1[0] * P2[1] - P1[1] * P2[0]) * T[2]), past = now > j.half ? j.half - now : now < -j.half ? -j.half - now : 0, over = clamp(past, -3 * GIVE, 3 * GIVE);
    if (over) twistPair(Q, a, b, T[0] * over, T[1] * over, T[2] * over);
    return;
  }
  const l = j.axis;
  for (const [n, max] of j.cones) {
    turnBy(Q, a, n[0], n[1], n[2], P1); turnBy(Q, b, l[0], l[1], l[2], P2);
    const x = P2[1] * P1[2] - P2[2] * P1[1], y = P2[2] * P1[0] - P2[0] * P1[2], z = P2[0] * P1[1] - P2[1] * P1[0], sine = Math.sqrt(x * x + y * y + z * z), over = angle(P1[0] * P2[0] + P1[1] * P2[1] + P1[2] * P2[2], sine) - max, give = soft(over);
    if (over > 0 && sine > 1e-6) twistPair(Q, a, b, (x / sine) * give, (y / sine) * give, (z / sine) * give);
  }
  // skret wokol wlasnej osi: czesc obrotu wzglednego lezaca na osi dlugiej
  const i = a * 4, k = b * 4, ax = -Q[i], ay = -Q[i + 1], az = -Q[i + 2], aw = Q[i + 3], bx = Q[k], by = Q[k + 1], bz = Q[k + 2], bw = Q[k + 3];
  const rx = aw * bx + ax * bw + ay * bz - az * by, ry = aw * by - ax * bz + ay * bw + az * bx, rz = aw * bz + ax * by - ay * bx + az * bw, rw = aw * bw - ax * bx - ay * by - az * bz;
  let t = 2 * Math.atan2(rx * l[0] + ry * l[1] + rz * l[2], rw); if (t > Math.PI) t -= 2 * Math.PI; else if (t < -Math.PI) t += 2 * Math.PI;
  // gdy os dziecka stoi prawie odwrotnie niz w spoczynku (reka nad glowa), skret przestaje byc okreslony i skacze o pol obrotu: tam granica puszcza
  const along = rx * l[0] + ry * l[1] + rz * l[2], sure = clamp((along * along + rw * rw - 0.06) / 0.2, 0, 1);
  const over = sure * soft(t > j.twist[1] ? j.twist[1] - t : t < j.twist[0] ? j.twist[0] - t : 0);
  if (over) { turnBy(Q, b, l[0], l[1], l[2], P2); twistPair(Q, a, b, P2[0] * over, P2[1] * over, P2[2] * over); }
}
const AIM = new Float64Array(4);
function aim(j, w) { let l = 0; for (let i = 0; i < 4; i++) { AIM[i] = j.pose[i] * (1 - w) + j.reach[i] * w; l += AIM[i] * AIM[i]; } l = 1 / Math.sqrt(l); for (let i = 0; i < 4; i++) AIM[i] *= l; }
/** Miesnie: ciagna staw do pozy obronnej ze sztywnoscia tone (Nm/rad). */
function muscle(s, j, tone) {
  const { Q } = s, i = j.a * 4, k = j.b * 4, p = AIM; aim(j, s.seek * (0.5 - 0.5 * Math.cos(s.t * 5.2 * j.beat[0] + j.beat[1])));
  const ax = Q[i], ay = Q[i + 1], az = Q[i + 2], aw = Q[i + 3];
  const tx = aw * p[0] + ax * p[3] + ay * p[2] - az * p[1], ty = aw * p[1] - ax * p[2] + ay * p[3] + az * p[0], tz = aw * p[2] + ax * p[1] - ay * p[0] + az * p[3], tw = aw * p[3] - ax * p[0] - ay * p[1] - az * p[2];
  const bx = -Q[k], by = -Q[k + 1], bz = -Q[k + 2], bw = Q[k + 3], ex = tw * bx + tx * bw + ty * bz - tz * by, ey = tw * by - tx * bz + ty * bw + tz * bx, ez = tw * bz + tx * by - ty * bx + tz * bw, ew = tw * bw - tx * bx - ty * by - tz * bz, two = ew < 0 ? -2 : 2;
  twistPair(Q, j.a, j.b, ex * two, ey * two, ez * two, 1 / (j.tone * tone * H * H));
}

/** figure: { ski, legs, reach, torso } w radianach i metrach: katy do poziomu i odleglosc biodra od kostki. spin: rad/s, + to dzioby w gore. */
export function createRagdoll({ ruin = RUIN, cracks = cracksOf(0), hill, x, y, vx, vy, figure, spin = 0, bank = 0, open = 0, vee = [0, 0], twist = 0, yaw = 0, wind = 0 }) {
  const { ski, legs, reach, torso } = figure, q = {}, d = 180 / Math.PI, z = (a) => qAxis(Zed, a * d);
  const bow = (side, near, far) => Math.acos(clamp((near * near + reach * reach - far * far) / (2 * near * reach), -1, 1)) * side, shin = legs - bow(1, SHIN, THIGH), thigh = legs + bow(1, THIGH, SHIN), lean = z(torso - Math.PI / 2);
  q.hips = q.chest = lean; q.head = qMul(z(Math.min(0, torso - Math.PI / 2 + 0.6)), [0, 0, 0, 1]);
  const spots = {}; // polozenia stawow; reszta wynika z nich
  spots.hips = [-Math.sin(ski) * 0.15 + Math.cos(legs) * reach, Math.cos(ski) * 0.15 + Math.sin(legs) * reach, 0];
  const place = {}, hang = (name, joint, where) => { place[name] = where.map((v, i) => v - qTurn(q[name], local(name, joint))[i]); }, end = (name, p) => qTurn(q[name], local(name, p)).map((v, i) => v + place[name][i]);
  hang('hips', [0, REST.hip[1], 0], spots.hips); hang('chest', REST.waist, end('hips', REST.waist)); hang('head', REST.neck, end('chest', REST.neck));
  for (const [S, s] of SIDES) {
    const wide = qAxis(X, -9 * open * s), arm = qMul(qMul(lean, qAxis(Zed, -14)), qAxis(X, 18 * s)), bend = JOINTS.find((j) => j.b === ID[`forearm_${S}`]).hinge;
    q[`upperarm_${S}`] = arm; q[`forearm_${S}`] = qMul(arm, qAxis(bend, 12)); q[`thigh_${S}`] = qMul(z(thigh - Math.PI / 2), wide); q[`shin_${S}`] = qMul(z(shin - Math.PI / 2), wide);
    const heel = clamp((ski - shin + Math.PI / 2) * d - 38, 0, RANGE.heel[1] - 2); q[`ski_${S}`] = qMul(z(ski), qAxis(Y, (-vee[s > 0 ? 0 : 1] / RAD) * s)); q[`foot_${S}`] = qMul(q[`ski_${S}`], qAxis(Zed, -heel));
    hang(`upperarm_${S}`, at('shoulder', s), end('chest', at('shoulder', s))); hang(`forearm_${S}`, at('elbow', s), end(`upperarm_${S}`, at('elbow', s)));
    hang(`thigh_${S}`, at('hip', s), end('hips', at('hip', s))); hang(`shin_${S}`, at('knee', s), end(`thigh_${S}`, at('knee', s))); hang(`foot_${S}`, at('ankle', s), end(`shin_${S}`, at('ankle', s))); hang(`ski_${S}`, at('toe', s), end(`foot_${S}`, at('toe', s)));
  }
  const X0 = new Float64Array(B * 3), Q0 = new Float64Array(B * 4), V = new Float64Array(B * 3), W = new Float64Array(B * 3); PARTS.forEach((n, i) => { X0.set(place[n], i * 3); Q0.set(q[n], i * 4); });
  // przechyl na bok wokol osi nart i predkosci z obrotu
  const com = centre(X0), tall = [-Math.sin(ski), Math.cos(ski), 0], tilt = qMul(qAxis([Math.cos(ski), Math.sin(ski), 0], bank * d), qAxis(tall, yaw * d)); // yaw i wind: obrot wokol osi ciala z helikoptera
  for (let i = 0; i < B; i++) {
    const r = qTurn(tilt, [X0[i * 3] - com[0], X0[i * 3 + 1] - com[1], X0[i * 3 + 2] - com[2]]), j = i * 3;
    X0[j] = x + com[0] + r[0]; X0[j + 1] = y + com[1] + r[1]; X0[j + 2] = com[2] + r[2]; Q0.set(qMul(tilt, [...Q0.subarray(i * 4, i * 4 + 4)]), i * 4);
    V[j] = vx - spin * r[1]; V[j + 1] = vy + spin * r[0] - twist * r[2]; V[j + 2] = twist * r[1]; W[j] = twist; W[j + 2] = spin;
    if (wind) { const [nx, ny] = tall; V[j] += wind * ny * r[2]; V[j + 1] -= wind * nx * r[2]; V[j + 2] += wind * (nx * r[1] - ny * r[0]); W[j] += wind * nx; W[j + 1] += wind * ny; }
  }
  // figura nie zaczyna pod sniegiem, bo pierwszy krok wystrzelilby ja w gore
  let deep = 0;
  for (const c of TOUCH) { turnBy(Q0, c.b, c.at[0], c.at[1], c.at[2], P1); const px = X0[c.b * 3] + P1[0], a = hill.floorSlope(px); deep = Math.max(deep, c.r / Math.cos(a) + hill.floor(px) - X0[c.b * 3 + 1] - P1[1]); }
  if (deep < 1 || x > 5) for (let i = 0; i < B; i++) X0[i * 3 + 1] += deep; // przy samym progu gleboko znaczy: pod stolem, a nie pod sniegiem
  const now = centre(X0), r = { X: X0, Q: Q0, V, W, X1: new Float64Array(B * 3), Q1: new Float64Array(B * 4), V0: new Float64Array(TOUCH.length), press: new Float64Array(TOUCH.length), ground: new Float64Array(TOUCH.length * 5), wall: new Float64Array(TOUCH.length), ruin, breach: null, tree: null, cracks, over: false, limp: false, knock: 0, hits: [], dazed: 0, seek: 0, p: new Float64Array(POINTS.length * 3), feet: [now[0] - x, now[1] - y], free: [false, false], spots: TOUCH.map((c) => c.at), off: new Uint8Array(TOUCH.length), sunk: new Float64Array(TOUCH.length), dig: new Float64Array(TOUCH.length), dug: new Float64Array(TOUCH.length), pace: new Float64Array(TOUCH.length), marks: [...MARK_AT], broken: [0, 0, 0, 0, 0, 0], bits: null, hole: null, slam: 0, slamT: 0, flex: new Float64Array(4), wrench: new Float64Array(6), strain: [0, 0], t: 0, sliding: 0, brake: 0, calm: 0, cap: null, trip: null, catchT: 0.03, catches: 0, contact: false, hit: 0, com: now, vx, vy, vz: 0, speed: Math.hypot(vx, vy), end: Infinity };
  marks(r); return r;
}
function marks(r) { for (let i = 0; i < MARK_AT.length; i++) { const [b, x, y, z, end] = r.marks[i]; turnBy(r.Q, b, x, end < 0 ? y : y + r.flex[(PARTS[b] === 'ski_L' ? 0 : 2) + end] * (end ? 1 : 0.78), z, P1); for (let k = 0; k < 3; k++) r.p[i * 3 + k] = r.X[b * 3 + k] + P1[k]; } }
/** Srodek ciala bez nart. */
function centre(X) { let x = 0, y = 0, z = 0; for (let i = 0; i < B; i++) if (!isSki[i]) { x += X[i * 3] * MASS[i]; y += X[i * 3 + 1] * MASS[i]; z += X[i * 3 + 2] * MASS[i]; } return [x / BODY, y / BODY, z / BODY]; }
/** Energia ruchu, obrotu i wysokosci (J). */
export function energyOf(r) {
  let e = 0;
  for (let i = 0; i < B; i++) { const j = i * 3, m = MASS[i], [x, y, z] = [r.W[j], r.W[j + 1], r.W[j + 2]]; turnBy(r.Q, i, ...LONG[i], U); const along = x * U[0] + y * U[1] + z * U[2]; e += 0.5 * m * (r.V[j] ** 2 + r.V[j + 1] ** 2 + r.V[j + 2] ** 2) + m * G * r.X[j + 1] + 0.5 * ((x * x + y * y + z * z - along * along) / ACROSS[i] + (along * along) / ALONG[i]); }
  return e;
}

/** Jeden krok 240 Hz. wind: [x, y] predkosc powietrza. */
export function stepRagdoll(r, hill, wind = [0, 0]) {
  const { X: P, Q, V, W, X1, Q1, V0, press, ground } = r, h = H; r.t += DT;
  // snieg pod kazda kula: normalna stoku i punkt na nim; w czasie kroku stok sie nie zmienia. wall: dokad siega w bok; co przelecialo nad banda albo juz za nia lezy, tam zostaje
  for (let i = 0; i < TOUCH.length; i++) {
    const c = TOUCH[i], o = r.spots[i]; turnBy(Q, c.b, o[0], o[1], o[2], P1); const x = P[c.b * 3] + P1[0], a = hill.floorSlope(x), g = i * 5; const half = halfWidth(hill, x); r.wall[i] = half - EDGE + (r.breach || r.over || P[c.b * 3 + 1] + P1[1] - hill.floor(x) > fenceAt(hill, x) || Math.abs(P[c.b * 3 + 2] + P1[2]) > half + 0.25 ? behindBoard(hill, x) : 0); ground[g] = Math.sin(a); ground[g + 1] = Math.cos(a); ground[g + 2] = x; ground[g + 3] = hill.floor(x); ground[g + 4] = 0;
    if (r.hole) { const z = P[c.b * 3 + 2] + P1[2]; ground[g + 3] -= bowl(r.hole, x, z) / ground[g + 1]; ground[g + 4] = sinking(r.hole, x, z); } // dno leja ucieka spod ciala, wiec uderzenie nie odbija
    if (!c.ski && x > 0) yieldTo(r, i, P[c.b * 3 + 1] + P1[1]);
  }
  // powietrze: opor ciala, a narte lapie cala powierzchnia, wiec obraca skoczka, zanim spadnie
  const wz = wind[2] ?? 0; for (let b = 0; b < B; b++) {
    const j = b * 3, x = V[j] - wind[0], y = V[j + 1] - wind[1], z = V[j + 2] - wz, k = Math.min(0.5, AIR_DRAG * Math.sqrt(x * x + y * y + z * z) * DT); V[j] -= x * k; V[j + 1] -= y * k; V[j + 2] -= z * k;
    if (!isSki[b]) continue;
    turnBy(Q, b, 0, 1, 0, T); turnBy(Q, b, 1, 0, 0, P2);
    const loose = r.free[PARTS[b] === 'ski_L' ? 0 : 1], ahead = loose ? 0.22 * Math.sign((V[j] - wind[0]) * P2[0] + (V[j + 1] - wind[1]) * P2[1] + (V[j + 2] - wz) * P2[2]) : 0; // wypieta narta jest niestateczna: parcie lapie ja z przodu i nia obraca
    for (const e of [-0.7, 0.8]) {
      turnBy(Q, b, e, 0, 0, P1); const vn = (V[j] - wind[0] + W[j + 1] * P1[2] - W[j + 2] * P1[1]) * T[0] + (V[j + 1] - wind[1] + W[j + 2] * P1[0] - W[j] * P1[2]) * T[1] + (V[j + 2] - wz + W[j] * P1[1] - W[j + 1] * P1[0]) * T[2];
      const f = clamp(PLATE * (loose ? 0.55 : 1) * (1 + ahead * Math.sign(e)) * vn * Math.abs(vn) * DT, -0.6 * Math.abs(vn), 0.6 * Math.abs(vn)), fx = -T[0] * f, fy = -T[1] * f, fz = -T[2] * f; V[j] += fx * INV[b]; V[j + 1] += fy * INV[b]; V[j + 2] += fz * INV[b];
      inertia(Q, b, P1[1] * fz - P1[2] * fy, P1[2] * fx - P1[0] * fz, P1[0] * fy - P1[1] * fx, O); W[j] += O[0]; W[j + 1] += O[1]; W[j + 2] += O[2];
    }
  }
  boards(r, hill); if (r.hole) mire(r, hill);
  // mocne uderzenie odbiera sily: im szybciej w snieg, tym slabiej trzymaja miesnie, a wracaja po sekundzie
  r.dazed *= Math.exp(-DT / DAZE.lasts); let tone = r.limp ? 0.03 : (0.06 + 0.94 * Math.exp(-r.t / LIMP)) * (1 - Math.min(DAZE.most, r.dazed)); const was = r.com; if (r.trip || r.ruin.damage && r.speed > CATCH.from) tone = Math.max(tone, CATCH.tone);
  r.seek += ((r.limp || !r.sliding ? 0 : clamp((r.speed - 3) / 9, 0, 1) * clamp((r.sliding - 0.35) / 0.6, 0, 1)) - r.seek) * Math.min(1, 4 * DT);
  const load = [0, 0, 0, 0, 0, 0], under = [false, false]; let touched = false, hitX = r.com?.[0] ?? P[0], hitZ = r.com?.[2] ?? 0, hit = r.knock; r.knock = 0; r.dazed = Math.max(r.dazed, clamp((hit - DAZE.from) / (DAZE.full - DAZE.from), 0, 1));
  for (let n = 0; n < PARTS_OF_STEP; n++) {
    for (let i = 0; i < TOUCH.length; i++) { const c = TOUCH[i], j = c.b * 3, g = i * 5; const o = r.spots[i]; turnBy(Q, c.b, o[0], o[1], o[2], P1); V0[i] = (V[j] + W[j + 1] * P1[2] - W[j + 2] * P1[1]) * ground[g] + (V[j + 1] + W[j + 2] * P1[0] - W[j] * P1[2]) * ground[g + 1] + ground[g + 4]; press[i] = 0; }
    X1.set(P); Q1.set(Q);
    for (let b = 0; b < B; b++) { const j = b * 3; V[j + 1] -= G * h; P[j] += V[j] * h; P[j + 1] += V[j + 1] * h; P[j + 2] += V[j + 2] * h; rotate(Q, b, W[j] * h, W[j + 1] * h, W[j + 2] * h); }
    for (const j of JOINTS) if (!(j.ski !== undefined && r.free[j.ski])) muscle(r, j, tone);
    for (let turn = 0; turn < TURNS; turn++) {
      for (const j of JOINTS) {
        if (j.ski !== undefined) { if (r.free[j.ski]) continue; TORQUE.fill(0); limit(r, j); for (let k = 0; k < 3; k++) load[j.ski * 3 + k] += TORQUE[k] / (h * h * PARTS_OF_STEP); } else limit(r, j);
        pin(r, j.a, j.pa, j.b, j.pb);
      }
      for (const c of BLOCK) pin(r, c.a, c.pa, c.b, c.pb, c.d, true);
      for (let i = 0; i < TOUCH.length; i++) if (contact(r, i)) touched = true;
    }
    for (const j of JOINTS) if (j.ski !== undefined) under[j.ski] = r.free[j.ski] && aside(r, j.b, j.ski ? 1 : -1);
    for (const j of JOINTS) if (j.hinge && j.ski === undefined) { limit(r, j); pin(r, j.a, j.pa, j.b, j.pb); } // snieg nie dogina kolan i lokci ponad granice
    for (let b = 0; b < B; b++) {
      const j = b * 3, i = b * 4; for (let k = 0; k < 3; k++) V[j + k] = (P[j + k] - X1[j + k]) / h;
      const ax = -Q1[i], ay = -Q1[i + 1], az = -Q1[i + 2], aw = Q1[i + 3], bx = Q[i], by = Q[i + 1], bz = Q[i + 2], bw = Q[i + 3], two = (bw * aw - bx * ax - by * ay - bz * az < 0 ? -2 : 2) / h;
      W[j] = (bw * ax + bx * aw + by * az - bz * ay) * two; W[j + 1] = (bw * ay - bx * az + by * aw + bz * ax) * two; W[j + 2] = (bw * az + bx * ay - by * ax + bz * aw) * two;
      const l = Math.sqrt(V[j] ** 2 + V[j + 1] ** 2 + V[j + 2] ** 2); if (l > 120) for (let k = 0; k < 3; k++) V[j + k] *= 120 / l;
      const turn = Math.sqrt(W[j] ** 2 + W[j + 1] ** 2 + W[j + 2] ** 2); if (turn > SPIN[b]) for (let k = 0; k < 3; k++) W[j + k] *= SPIN[b] / turn;
    }
    // stawy i miesnie tlumia ruch, a mocne uderzenie troche odbija
    for (const j of JOINTS) {
      if (j.ski !== undefined && r.free[j.ski]) continue;
      const a = j.a * 3, b = j.b * 3; let x = W[b] - W[a], y = W[b + 1] - W[a + 1], z = W[b + 2] - W[a + 2]; const l = Math.sqrt(x * x + y * y + z * z); if (l < 1e-6) continue; x /= l; y /= l; z /= l;
      inertia(Q, j.a, x, y, z, O); const ax = O[0], ay = O[1], az = O[2]; inertia(Q, j.b, x, y, z, O); const w = ax * x + ay * y + az * z + O[0] * x + O[1] * y + O[2] * z, k = (l / w) * Math.min(1, j.calm * (0.35 + 0.65 * tone) * h * w);
      W[a] += ax * k; W[a + 1] += ay * k; W[a + 2] += az * k; W[b] -= O[0] * k; W[b + 1] -= O[1] * k; W[b + 2] -= O[2] * k;
    }
    // narta, po ktorej wlasnie przejezdza cialo, wysuwa sie spod niego, zamiast wyskakiwac jak z procy
    for (const j of JOINTS) if (j.ski !== undefined && under[j.ski]) { const b = j.b * 3, a = hill.floorSlope(P[b]), nx = Math.sin(a), ny = Math.cos(a), vn = V[b] * nx + V[b + 1] * ny; if (vn > 0.5) { const k = (vn - 0.5) * 0.5; V[b] -= k * nx; V[b + 1] -= k * ny; } for (let k = 0; k < 3; k++) W[b + k] *= 0.985; }
    // odpieta deska nie ma na sobie czlowieka: snieg gasi jej podskok i koziolkowanie, zostaje slizg
    for (const j of JOINTS) if (j.ski !== undefined && r.free[j.ski]) {
      let on = -1; for (let i = 0; i < TOUCH.length; i++) if (press[i] && TOUCH[i].b === j.b) on = i; if (on < 0) continue;
      const b = j.b * 3, g = on * 5, nx = ground[g], ny = ground[g + 1], keep = Math.exp(-SNOW.settle * h), up = Math.max(0, V[b] * nx + V[b + 1] * ny) * (1 - keep), steep = turnBy(Q, j.b, 1, 0, 0, T)[0] * nx + T[1] * ny, yaw = (W[b] * nx + W[b + 1] * ny) * (Math.exp(-(SNOW.yaw + 30 * steep * steep) * h) - keep); // stojaca na sztorc nie kreci sie jak bak, tylko sie przewraca
      const roll = (W[b] * T[0] + W[b + 1] * T[1] + W[b + 2] * T[2]) * (Math.exp(-SNOW.roll * h) - keep);
      V[b] -= up * nx; V[b + 1] -= up * ny; W[b] = W[b] * keep + yaw * nx + roll * T[0]; W[b + 1] = W[b + 1] * keep + yaw * ny + roll * T[1]; W[b + 2] = W[b + 2] * keep + roll * T[2];
    }
    for (let i = 0; i < TOUCH.length; i++) {
      if (!press[i] || V0[i] > -SNOW.soft || TOUCH[i].ski) continue; // narta odbija sie sama, bo jest sprezysta
      const c = TOUCH[i], o = r.spots[i], j = c.b * 3, g = i * 5, nx = ground[g], ny = ground[g + 1]; if (-V0[i] > hit) { hit = -V0[i]; hitX = P[j]; hitZ = P[j + 2]; }
      turnBy(Q, c.b, o[0], o[1], o[2], P1); const vn = (V[j] + W[j + 1] * P1[2] - W[j + 2] * P1[1]) * nx + (V[j + 1] + W[j + 2] * P1[0] - W[j] * P1[2]) * ny, up = -V0[i] * SNOW.bounce - vn - ground[g + 4]; if (up <= 0) continue;
      const k = up / ease(Q, c.b, P1, nx, ny, 0), fx = nx * k, fy = ny * k; V[j] += fx * INV[c.b]; V[j + 1] += fy * INV[c.b]; inertia(Q, c.b, -P1[2] * fy, P1[2] * fx, P1[0] * fy - P1[1] * fx, O); W[j] += O[0]; W[j + 1] += O[1]; W[j + 2] += O[2];
    }
  }
  // wiazanie puszcza kazda narte osobno: liczy sie moment, ktory trwa, a nie jedno drgniecie
  for (const j of JOINTS) if (j.ski !== undefined && !r.free[j.ski] && r.t > RELEASE.settle) {
    const { wrench } = r, k = j.ski * 3, w = 1 - Math.exp(-DT / RELEASE.lag); for (let i = 0; i < 3; i++) wrench[k + i] += (load[k + i] - wrench[k + i]) * w;
    turnBy(Q, j.b, 0, 0, 1, T); const pull = wrench[k] * T[0] + wrench[k + 1] * T[1] + wrench[k + 2] * T[2], twist = Math.hypot(wrench[k] - pull * T[0], wrench[k + 1] - pull * T[1], wrench[k + 2] - pull * T[2]);
    r.strain[j.ski] = Math.max(twist / RELEASE.twist, Math.abs(pull) / RELEASE.pull);
    if (touched && r.strain[j.ski] > 1) r.free[j.ski] = true;
  }
  if (r.ruin.breaks && r.slam > WRECK.snap && r.t - r.slamT < 0.6) snapSkis(r, press);
  if (r.bits) r.bits.forEach((o, slot) => { if (o) stepBit(o, { pin: hangs(r, slot), floor: (x, z) => hill.floor(x) - bowl(r.hole, x, z), slope: hill.floorSlope, wind: [wind[0], wind[1], wz], wall: halfWidth(hill, o.a.p[0]) - EDGE + (r.breach && Math.sign(o.a.p[2]) === r.breach.side ? 3 : 0) }); });
  if (r.ruin.damage && !r.cap && (r.slam > WRECK.helmet && r.t - r.slamT > 0.05 || r.breach?.v > WRECK.helmetBoard)) loseHelmet(r);
  if (r.cap) stepCap(r.cap, { floor: (x, z) => hill.floor(x) - bowl(r.hole, x, z), slope: hill.floorSlope, wind: [wind[0], wind[1], wz], wall: halfWidth(hill, r.cap.p[0]) - EDGE + (r.breach && Math.sign(r.cap.p[2]) === r.breach.side ? 3 : 0) });
  if (r.ruin.damage) catchOn(r, hill, touched);
  if (touched && !r.limp && !r.trip && r.sliding > PIVOT.from && r.speed > PIVOT.least) pivot(r, hill);
  bendSkis(r);
  if (touched) r.sliding += DT; r.brake = r.limp ? 0 : SNOW.heels * clamp((r.sliding - BRAKE[0]) / BRAKE[1], 0, 1);
  r.com = centre(P); r.contact = touched; r.hit = hit; note(r, hit, hitX, hitZ); r.felt = Math.max(hit, (r.felt ?? 0) * FADING); // slad uderzenia, zeby nie zginelo miedzy klatkami obrazu
  r.vx = (r.com[0] - was[0]) / DT; r.vy = (r.com[1] - was[1]) / DT; r.vz = (r.com[2] - was[2]) / DT; r.speed = Math.hypot(r.vx, r.vy, r.vz);
  r.calm = touched && r.speed < 0.4 ? r.calm + DT : 0;
  marks(r);
}
const LOOSE = { slow: 0.3, still: 0.25, slide: 7, most: 14 }; // m/s i s, po ktorych odpieta narta albo kawalek juz lezy; s, po ktorych nie czekamy na to, co jeszcze zjezdza po sniegu, i na nic
/** Cialo juz lezy, a odpiete narty i kawalki leca dalej, az spadna. Zwraca prawde, gdy wszystko lezy. */
export function stepLoose(r, hill, wind) {
  const l = (r.loose ??= { t: 0, calm: 0 }); if (l.calm > LOOSE.still || l.t > (l.air ? LOOSE.most : LOOSE.slide)) return true;
  const mine = PARTS.map((n, b) => b).filter((b) => !(isSki[b] && r.free[PARTS[b] === 'ski_L' ? 0 : 1])), kept = mine.map((b) => [r.X.slice(b * 3, b * 3 + 3), r.Q.slice(b * 4, b * 4 + 4)]), { com, calm } = r; l.t += DT;
  if (mine.length < PARTS.length || r.cap || r.bits?.some(Boolean)) stepRagdoll(r, hill, wind); else { l.calm = 9; return true; }
  mine.forEach((b, i) => { r.X.set(kept[i][0], b * 3); r.Q.set(kept[i][1], b * 4); r.V.fill(0, b * 3, b * 3 + 3); r.W.fill(0, b * 3, b * 3 + 3); }); r.com = com; r.calm = calm; r.vx = r.vy = r.vz = r.speed = r.hit = 0;
  const fast = Math.max(0, ...PARTS.map((n, b) => (mine.includes(b) ? 0 : Math.hypot(r.V[b * 3], r.V[b * 3 + 1], r.V[b * 3 + 2]))), ...(r.bits ?? []).filter(Boolean).flatMap((o) => [Math.hypot(...o.a.v), Math.hypot(...o.b.v)]), r.cap ? Math.hypot(...r.cap.v) : 0); l.calm = fast < LOOSE.slow ? l.calm + DT : 0;
  l.air = [...PARTS.flatMap((n, b) => (mine.includes(b) ? [] : [[r.X[b * 3], r.X[b * 3 + 1]]])), ...(r.bits ?? []).filter(Boolean).map((o) => o.a.p), ...(r.cap ? [r.cap.p] : [])].some(([x, y]) => y - hill.floor(x) > 0.5);
  return false;
}
/**
 * Ubity snieg ustepuje pod kazda czescia ciala osobno: dno ucieka spod niej tak szybko, jak ona sie wbija, i staje po drodze v2 / 2a. Uderzenie trwa wtedy kilka klatek, a nie jeden krok.
 * W slizgu cialo wychodzi powoli na wierzch, ale nie do konca. dig: ile sie ugnie, pace: predkosc uderzenia, dug: ile s to juz trwa, sunk: ile m ponizej powierzchni jest teraz dno.
 */
function yieldTo(r, i, y) {
  const c = TOUCH[i], g = i * 5, { ground, V, W, sunk, dig, dug, pace } = r, nx = ground[g], ny = ground[g + 1], j = c.b * 3;
  const near = c.r - (y - ground[g + 3]) * ny + sunk[i], vx = V[j] + W[j + 1] * P1[2] - W[j + 2] * P1[1], vy = V[j + 1] + W[j + 2] * P1[0] - W[j] * P1[2], vz = V[j + 2] + W[j] * P1[1] - W[j + 1] * P1[0], into = -(vx * nx + vy * ny) - ground[g + 4];
  const most = Math.min(SNOW.layer, c.r + SNOW.over);
  if (near < -0.02) { sunk[i] = Math.max(0, sunk[i] - 0.6 * DT); dig[i] = 0; if (sunk[i] <= 0) return; } // w powietrzu dolek zostaje za cialem
  else {
    const left = most - sunk[i], rate = dig[i] ? (dig[i] * 2 * (1 - dug[i] / pace[i])) / pace[i] : 0;
    if (near > -into * DT * 1.5 && into > SNOW.soft && into > rate + 0.8 && left > 0.004) { // nowe uderzenie albo mocniejsze niz to, ktore trwa
      if (near > -0.004) { dig[i] = Math.min(left, (into * into) / (2 * SNOW.stop)); pace[i] = (2 * dig[i]) / into; dug[i] = 0; r.knock = Math.max(r.knock, into); }
    }
    if (dig[i]) { const was = 1 - (1 - dug[i] / pace[i]) ** 2; dug[i] = Math.min(pace[i], dug[i] + DT); const now = 1 - (1 - dug[i] / pace[i]) ** 2; sunk[i] += dig[i] * (now - was); if (dug[i] >= pace[i]) dig[i] = 0; else ground[g + 4] += (dig[i] * 2 * (1 - dug[i] / pace[i])) / pace[i]; }
    else { const ride = most * SNOW.ride, go = Math.hypot(vx * ny - vy * nx, vz); if (sunk[i] > ride) sunk[i] = Math.max(ride, sunk[i] - SNOW.rise * go * DT); else sunk[i] = Math.min(ride, sunk[i] + 0.12 * DT); }
  }
  ground[g + 3] -= sunk[i] / ny;
}
/** W leju cialo pcha przed soba snieg: traci predkosc wzdluz stoku, a sciana, na ktora wjezdza, nie wyrzuca go w gore. */
function mire(r, hill) {
  const { X: P, V } = r;
  for (let b = 0; b < B; b++) {
    const j = b * 3; if (isSki[b] && r.free[PARTS[b] === 'ski_L' ? 0 : 1]) continue; const under = Math.min(1, Math.max(0, hill.floor(P[j]) - P[j + 1] + 0.12) / MIRE.deep, bowl(r.hole, P[j], P[j + 2]) * 1.6); if (under <= 0) continue;
    const a = hill.floorSlope(P[j]), nx = Math.sin(a), ny = Math.cos(a), vn = V[j] * nx + V[j + 1] * ny, vt = V[j] * ny - V[j + 1] * nx, kt = Math.exp(-MIRE.drag * under * DT), kn = vn > 0 && !r.trip ? Math.exp(-(r.catches ? 0.3 : 1) * MIRE.up * DT) : 1;
    V[j] = vt * kt * ny + vn * kn * nx; V[j + 1] = -vt * kt * nx + vn * kn * ny; V[j + 2] *= kt;
  }
}
/** Zapis mocniejszych uderzen ciala o snieg, sam obraz z nich korzysta (gejzer.js): t: s od poczatku upadku, miejsce, v: m/s, go: z jaka predkoscia cialo sunie. Seria drgniec to jedno uderzenie, chyba ze drugie jest duzo mocniejsze. */
export const HITS = { least: 2.6, apart: 0.5, stronger: 1.6, most: 14 };
function note(r, v, x, z) {
  const last = r.hits.at(-1); if (v < HITS.least || r.hits.length >= HITS.most || (last && r.t - last.t < (v > last.v * HITS.stronger ? 0.12 : HITS.apart))) return;
  r.hits.push({ t: r.t, x, z, v, go: r.vx });
}
/** Pierwsze zderzenie ze sniegiem z predkoscia vn (m/s w glab): od niej zalezy, co peknie. Lej powstaje pod cialem i ustepuje razem z nim. */
export function slam(r, vn, hole) { r.slam = vn; r.limp ||= r.ruin.damage && vn > WRECK.limp; r.slamT = r.t; r.hole = hole; r.felt = Math.max(r.felt ?? 0, vn); }
/**
 * Narta, ktora uderzyla za mocno, peka wedlug planu skoku (cracksOf): przed wiazaniem, przy wiekszej sile jeszcze raz blizej dzioba, a na koncu za wiazaniem.
 * But z plytka zostaje przy nodze. Czesc kawalkow wisi chwile na laminacie i lopocze, zanim sie urwie.
 */
function snapSkis(r, press) {
  for (const [S, s] of SIDES) {
    const k = S === 'L' ? 0 : 1, b = ID[`ski_${S}`], first = Math.sin(7 * r.X[0]) > 0 ? 0 : 1, more = k === first ? 0 : WRECK.second; if (r.broken[k * 2] || r.slam < WRECK.snap + more) continue;
    if (!TOUCH.some((c, i) => c.b === b && press[i])) continue;
    const i = b * 3, e = Math.min(1.6, r.slam / 12), { cut, hang } = r.cracks, nose = r.slam >= WRECK.nose + more, base = { at: [...r.X.subarray(i, i + 3)], q: [...r.Q.subarray(b * 4, b * 4 + 4)], w: [0, 0, 0] }; r.bits ??= BITS.map(() => null); r.snap ??= { t: r.t, x: r.X[i], y: r.X[i + 1], z: r.X[i + 2], vx: r.V[i], vy: Math.max(0, r.V[i + 1]) };
    const off = (slot, far, up, kick, roll) => { r.broken[slot] = cut[slot]; r.bits[slot] = createBit({ ...base, v: [r.V[i], Math.max(0, r.V[i + 1]) + up * e, r.V[i + 2]], from: [cut[slot] - CENTRE[b][0], 0, 0], to: [far - CENTRE[b][0], 0, 0], kick: kick.map((v) => v * e), roll }); r.bits[slot].hang = hang[slot]; }, aside = (slot) => s * (1.6 + 1.1 * Math.sin(5 * r.X[0] + slot));
    for (const end of ['tip', 'tail']) {
      if (end === 'tail' && r.slam < WRECK.both + more) continue;
      const tip = end === 'tip', slot = k * 2 + (tip ? 0 : 1), at = cut[slot] - CENTRE[b][0];
      TOUCH.forEach((c, n) => { if (c.b !== b || !(tip ? c.part >= 2 : c.part === 0)) return; if (tip ? c.part === 2 : true) r.spots[n] = [at - 0.02 * Math.sign(cut[slot]), r.spots[n][1], r.spots[n][2]]; else r.off[n] = 1; });
      const m = MARKS.findIndex(([n]) => n === `${end}${S}`); r.marks[m] = [b, at, r.marks[m][2], r.marks[m][3], -1]; r.flex[slot] = 0;
      off(slot, tip ? (nose ? cut[4 + k] : 1.42) : -0.812, 1.2, tip ? [2.2, 3.1, aside(slot)] : [-1.5, 2.4, aside(slot)], s * 9 * e);
    }
    if (nose) off(4 + k, 1.42, 1.6, [3.2, 4, -aside(4 + k) * 0.8], -s * 13 * e);
  }
}
/** Na czym kawalek jeszcze wisi: dziob na przodzie narty, reszta na czesci przy bucie. Null, gdy juz sie urwal. */
function hangs(r, slot) {
  const o = r.bits[slot]; if (!(o.hang > 0)) return null;
  o.hang -= DT; if (o.hang <= 0) { o.b.v[1] += 1.4; o.roll += 5 * Math.sin(o.a.p[0] * 9); return null; }
  if (slot > 3) { const on = r.bits[(slot - 4) * 2]; return { p: on.b.p, v: on.b.v, axis: on.b.p.map((v, i) => (v - on.a.p[i]) / on.long) }; }
  const b = ID[`ski_${slot < 2 ? 'L' : 'R'}`], at = r.cracks.cut[slot] - CENTRE[b][0], q = r.Q, j = b * 4, [x, y, z, w] = [q[j], q[j + 1], q[j + 2], q[j + 3]], along = [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)], i = b * 3;
  const c = [r.W[i + 1] * along[2] - r.W[i + 2] * along[1], r.W[i + 2] * along[0] - r.W[i] * along[2], r.W[i] * along[1] - r.W[i + 1] * along[0]];
  return { p: along.map((v, n) => r.X[i + n] + v * at), v: c.map((v, n) => r.V[i + n] + v * at), axis: slot % 2 ? along.map((v) => -v) : along };
}
/**
 * Bandy: trzymaja, dopoki cialo nie uderzy za mocno. Wtedy pekaja, a cialo leci dalej, do drzew albo do sciany trybun. Kto przelatuje gora, ten bandy nie rusza.
 * breach: { side, from, to, x, v, age }, tree: { side, x, z, v, age }: co i gdzie puscilo, dla obrazu.
 */
function boards(r, hill) {
  const { X: P, V, com } = r; if (com[0] < 2) return;
  const half = halfWidth(hill, com[0]), side = Math.sign(com[2]) || 1, high = com[1] - hill.floor(com[0]);
  // w powietrzu wiatr z boku niesie najdalej za bandy, a nie nad las
  if (high > 1.5) { const lim = Math.max(0.4, 1.6 * (half + 2.6 - Math.abs(com[2]))); for (let b = 0; b < B; b++) { const j = b * 3 + 2; if (V[j] * side > lim) V[j] += (side * lim - V[j]) * 12 * DT; } }
  if (r.breach) r.breach.age += DT; if (r.tree) r.tree.age += DT;
  const top = fenceAt(hill, com[0]), out = V[ID.hips * 3 + 2] * side, fast = Math.max(out, -V[ID.hips * 3 + 1]); let near = false, past = false;
  for (let i = 0; i < TOUCH.length; i++) {
    const c = TOUCH[i], j = c.b * 3; if (isSki[c.b] && r.free[PARTS[c.b] === 'ski_L' ? 0 : 1]) continue;
    const o = r.spots[i]; turnBy(r.Q, c.b, o[0], o[1], o[2], P1); const x = P[j] + P1[0], z = (P[j + 2] + P1[2]) * side, w = halfWidth(hill, x), up = P[j + 1] + P1[1] - hill.floor(x); if (z < w - 0.3 || z > w + 0.7 || up > top) continue;
    near = true; past ||= z > w + 0.2; if (r.breach && r.breach.side === side) { r.breach.from = Math.min(r.breach.from, x - 0.25); r.breach.to = Math.max(r.breach.to, x + 0.25); }
  }
  if (r.breach || r.over) {
    if (near && r.breach) { const k = Math.exp(-2.4 * DT); for (let i = 0; i < V.length; i++) V[i] *= k; }
    const lim = half - EDGE + behindBoard(hill, com[0]); if (!r.tree && r.ruin.damage && Math.abs(com[2]) > lim - 0.45 && high < 4) { r.tree = { side, x: com[0], z: side * (lim + 0.5), v: Math.max(0, out), age: 0 }; r.limp ||= out > WRECK.limp * 0.6; }
  }
  if (r.breach || !r.ruin.damage) return;
  if (near && fast > WRECK.board) {
    r.breach = { side, from: com[0] - 0.8, to: com[0] + 0.8, x: com[0], v: fast, speed: Math.abs(V[ID.hips * 3]), going: Math.sign(V[ID.hips * 3]) || 1, age: 0 }; r.limp ||= fast > WRECK.limp * 0.8; r.felt = Math.max(r.felt ?? 0, fast);
    for (let b = 0; b < B; b++) { V[b * 3 + 2] *= 0.7; V[b * 3] *= 0.88; }
  } else if (past || (Math.abs(com[2]) > half - 0.2 && high > top)) r.over = true;
}
/** Odepchniecia rekami w slizgu: cale cialo obraca sie wokol normalnej stoku, az nogi beda mniej wiecej z przodu, a potem jedzie, jak go niesie. */
function pivot(r, hill) {
  const { X: P, V, W, com } = r, a = hill.floorSlope(com[0]), nx = Math.sin(a), ny = Math.cos(a), chest = ID.chest, j = chest * 3;
  turnBy(r.Q, chest, 0, 1, 0, T); const yaw = Math.atan2(T[2], T[0] * ny - T[1] * nx), left = Math.PI - Math.abs(yaw); r.turned = left < (r.turned ? 1 : 0.4); if (r.turned) return;
  const rate = -(W[j] * nx + W[j + 1] * ny), want = (yaw < 0 ? -1 : 1) * PIVOT.rate * Math.min(1, left / 0.9);
  const w = -clamp(PIVOT.gain * (want - rate), -PIVOT.most, PIVOT.most) * clamp((r.sliding - PIVOT.from) / PIVOT.grow, 0, 1) * DT, wx = w * nx, wy = w * ny;
  for (let b = 0; b < B; b++) {
    if (isSki[b] && r.free[PARTS[b] === 'ski_L' ? 0 : 1]) continue;
    const i = b * 3, x = P[i] - com[0], y = P[i + 1] - com[1], z = P[i + 2] - com[2]; V[i] += wy * z; V[i + 1] -= wx * z; V[i + 2] += wx * y - wy * x; W[i] += wx; W[i + 1] += wy;
  }
}
/** Paski puszczaja: kask leci dalej tak, jak leciala glowa, i jeszcze troche w gore i w bok. */
function loseHelmet(r) {
  const b = ID.head, i = b * 3, side = Math.sin(9 * r.X[0]) > 0 ? 1 : -1, e = Math.min(1.7, Math.max(r.slam, r.breach?.v ?? 0) / 11);
  r.cap = createCap({ at: r.X.subarray(i, i + 3), q: r.Q.subarray(b * 4, b * 4 + 4), v: [Math.min(30, r.V[i]), Math.max(-2, r.V[i + 1]), r.V[i + 2]], w: r.W.subarray(i, i + 3), kick: [1.8 * e, 3.6 * e, side * 2.4 * e] });
}
/**
 * Koziolkowanie: rozpedzone cialo co chwile zahacza o snieg barkiem, biodrem albo kolanem i przewraca sie przez to miejsce, raz przez glowe, raz bokiem.
 * Obrot i podskok sa z predkosci jazdy: cost to zawsze wiecej, niz one biora, wiec energii nie przybywa. Wybor zalezy od samego skoku, wiec ten sam skok koziolkuje zawsze tak samo.
 */
function catchOn(r, hill, touched) {
  const h = (k) => { const v = Math.sin((r.catches + 1) * 12.9898 + k * 37.719 + r.slam * 78.233) * 43758.5453; return v - Math.floor(v); };
  r.catchT -= DT;
  if (!r.trip) {
    if (r.catchT > 0 || !touched || r.speed < CATCH.from) return;
    const k = clamp((r.speed - CATCH.from) / (CATCH.full - CATCH.from), 0, 1), a = hill.floorSlope(r.com[0]), nx = Math.sin(a), ny = Math.cos(a), vt = r.vx * ny - r.vy * nx, l = Math.hypot(vt, r.vz) || 1, fx = (vt / l) * ny, fy = (-vt / l) * nx, fz = r.vz / l;
    // przez glowe w strone jazdy, a do tego troche sruby wokol kierunku jazdy i troche mlynka na plasko
    const over = 0.75 + 0.25 * h(1), roll = 0.9 * (h(2) - 0.5), flat = 0.7 * (h(3) - 0.5), axis = unit([(ny * fz) * over + fx * roll + nx * flat, (-nx * fz) * over + fy * roll + ny * flat, (nx * fy - ny * fx) * over + fz * roll]), w = lerp(...CATCH.spin, k) * (0.8 + 0.4 * h(4));
    r.trip = { axis, w, up: lerp(...CATCH.pop, k) * (0.7 + 0.6 * h(5)), slow: lerp(...CATCH.cost, k) / Math.max(1, r.speed), n: [nx, ny] }; r.catchT = CATCH.lasts; r.catches++;
  }
  const { X: P, V, W, com, trip: t } = r, k = DT / CATCH.lasts, [ax, ay, az] = t.axis, j = ID.hips * 3, now = W[j] * ax + W[j + 1] * ay + W[j + 2] * az, w = Math.max(0, Math.min(1, (t.w - now) / t.w)) * t.w * k, wx = ax * w, wy = ay * w, wz = az * w, up = t.up * k, keep = 1 - t.slow * k; // kto juz sie kreci w te strone, tego nie rozkreca bardziej
  for (let b = 0; b < B; b++) {
    if (isSki[b] && r.free[PARTS[b] === 'ski_L' ? 0 : 1]) continue; const i = b * 3, x = P[i] - com[0], y = P[i + 1] - com[1], z = P[i + 2] - com[2];
    V[i] = V[i] * keep + wy * z - wz * y + t.n[0] * up; V[i + 1] = V[i + 1] * keep + wz * x - wx * z + t.n[1] * up; V[i + 2] = V[i + 2] * keep + wx * y - wy * x; W[i] += wx; W[i + 1] += wy; W[i + 2] += wz;
  }
  if (r.catchT <= 0) { r.trip = null; r.catchT = lerp(...CATCH.gap, h(6)); }
}
const FADING = Math.exp(-1 / 240 / 0.05); // uderzenie cichnie w 0,05 s

/** Snieg pod jedna kula: wypycha ja na powierzchnie i hamuje najwyzej tyle, na ile pozwala nacisk. */
function contact(r, i) {
  if (r.off[i]) return false;
  const c = TOUCH[i], o = r.spots[i], { b } = c, sink = SLIDE + Math.max(0, -r.V0[i]) * H, { X: P, Q, X1, Q1, ground, press } = r, j = b * 3, g = i * 5, nx = ground[g], ny = ground[g + 1];
  turnBy(Q, b, o[0], o[1], o[2], P1);
  const x = P[j] + P1[0], y = P[j + 1] + P1[1], z = P[j + 2] + P1[2];
  const icy = ground[g + 2] < 0, wall = icy ? TRACK : r.wall[i], rub = icy ? ICE : r.breach && Math.abs(z) > wall - 4 ? 2 : 1; if (Math.abs(z) > wall) { const to = Math.sign(z); P[j + 2] -= to * Math.min(Math.abs(z) - wall, Math.max(0, (P[j + 2] - X1[j + 2]) * to)); } // banda zabiera ruch w bok, ale nikogo nie odrzuca // za banda lezy kopny snieg
  if (x > r.end) P[j] += r.end - x;
  const deep = c.r - ((x - ground[g + 2]) * nx + (y - ground[g + 3]) * ny);
  if (deep <= 0) return false;
  if (deep > 0.6 && ground[g + 2] < 0) { P[j] -= x; return false; } // sciana progu, widziana od strony buli
  let k = Math.min(deep, sink) / ease(Q, b, P1, nx, ny, 0);
  if (c.flex) { // koniec narty ugina sie jak sprezyna, ale tylko na plask; na kancie jest twardy
    turnBy(Q, b, 0, 1, 0, T); const flat = (T[0] * nx + T[1] * ny) ** 2, most = c.flex.most * flat, w = ease(Q, b, P1, nx, ny, 0), loose = flat / (c.flex.firm * H * H);
    k = Math.max(0, (deep - loose * press[i]) / (w + loose), Math.min(deep - most, sink) / w); if (!k) return true;
    turnBy(Q, b, o[0], o[1], o[2], P1);
  }
  press[i] += k; shove(r, b, P1, nx * k, ny * k, 0);
  // tarcie: przesuniecie po sniegu od poczatku kroku czastkowego
  turnBy(Q, b, o[0], o[1], o[2], P1); turnBy(Q1, b, o[0], o[1], o[2], P2);
  const dx = P[j] + P1[0] - X1[j] - P2[0], dy = P[j + 1] + P1[1] - X1[j + 1] - P2[1], dz = P[j + 2] + P1[2] - X1[j + 2] - P2[2], s = dx * ny - dy * nx, soft = nx < 0.08 ? SNOW.flat : 0; // s: wzdluz stoku
  if (c.ski) {
    turnBy(Q, b, 1, 0, 0, T); let u = T[0] * ny - T[1] * nx, w = T[2]; const l = Math.hypot(u, w) || 1; u /= l; w /= l;
    drag(r, i, u * ny, -u * nx, w, s * u + dz * w, (SNOW.along + soft) * k); drag(r, i, -w * ny, w * nx, u, -s * w + dz * u, SNOW.across[c.part] * rub * k);
  } else { const l = Math.hypot(s, dz); if (l > 1e-9) drag(r, i, (s / l) * ny, (-s / l) * nx, dz / l, l, ((SNOW.cloth + SNOW.dig * c.dig + (SNOW.plough * r.sunk[i]) / SNOW.layer) * rub + soft + (icy ? 0 : r.brake)) * k); }
  return true;
}
/** O ile snieg wygina teraz konce nart (m, plus w strone wierzchu narty). */
function bendSkis(r) {
  const { X: P, Q, flex, ground } = r; flex.fill(0);
  for (let i = 0; i < TOUCH.length; i++) {
    const c = TOUCH[i], end = c.flex?.end ?? -1; if (end < 0 || r.off[i]) continue;
    const o = r.spots[i], g = i * 5, nx = ground[g], ny = ground[g + 1]; turnBy(Q, c.b, o[0], o[1], o[2], P1); turnBy(Q, c.b, 0, 1, 0, T);
    const up = T[0] * nx + T[1] * ny, deep = c.r - ((P[c.b * 3] + P1[0] - ground[g + 2]) * nx + (P[c.b * 3 + 1] + P1[1] - ground[g + 3]) * ny); if (deep <= 0) continue;
    const to = clamp((deep * up) / (end % 2 ? 1 : 0.78), -0.26, 0.26); if (Math.abs(to) > Math.abs(flex[end])) flex[end] = to;
  }
}
function drag(r, i, x, y, z, far, most) { const { b } = TOUCH[i], k = -clamp(far / ease(r.Q, b, P1, x, y, z), -most, most); shove(r, b, P1, x * k, y * k, z * k); }

/** Punkty wzgledem (x, y) i obroty czesci: tyle potrzebuje obraz. */
export const pointsFrom = (r, x, y) => Array.from(r.p, (a, i) => a - (i % 3 === 0 ? x : i % 3 === 1 ? y : 0));
export const turnsFrom = (r) => Array.from(r.Q);
/** Kawalki wedlug BITS: polozenie wzgledem (x, y) i obrot czesci, z ktorej odpadly, po siedem liczb. null, dopoki wszystko jest cale. */
export const bitsFrom = (r, x, y) => r.bits && r.bits.flatMap((o) => { if (!o) return [0, 0, 0, 0, 0, 0, 1]; const [px, py, pz] = placeOf(o); return [px - x, py - y, pz, ...o.q]; });
/** Zerwany kask: polozenie wzgledem (x, y) i obrot, siedem liczb. null, dopoki siedzi na glowie. */
export const capFrom = (r, x, y) => r.cap && [r.cap.p[0] - x, r.cap.p[1] - y, r.cap.p[2], ...r.cap.q];
