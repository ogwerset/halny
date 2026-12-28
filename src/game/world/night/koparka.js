// Ruch koparki: przeguby w miejscach prawdziwych sworzni modelu (tools/maszyny.mjs), silowniki same celuja w swoje konce. Same liczby, bez Three.js.
// Uklad maszyny: x do przodu, y w gore, poczatek w osi obrotu nadwozia na ziemi, metry. Katy w radianach, 0 to poza, w ktorej model przyszedl; plus podnosi albo wyciaga do przodu.

/** Sworznie: stopa wysiegnika, wysiegnik i ramie, ramie i lyzka, a dalej konce silownikow [cylinder, tloczysko]. ZEBY: najdalszy punkt lyzki. */
const A = [-0.125, 1.66], B = [4.87, 3.435], C = [4.93, 1.58], ZEBY = [4.45, 0.42];
const SILOWNIKI = { wysieg: [[0.625, 1.2], [1.83, 3.205]], ramie: [[2.37, 3.595], [5.165, 4.02]], lyzka: [[5.545, 3.715], [5.46, 1.42]] };
/** Czesci modelu po kolei: gasienice, nadwozie, wysiegnik, ramie, lyzka, cylinder i tloczysko wysiegnika, ramienia i lyzki. */
export const CZESCI = 11;

/** Obrot o a, ktory przenosi punkt from w to -> [cos, sin, przesuniecie x, y] */
const about = (a, from, to) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, to[0] - c * from[0] + s * from[1], to[1] - s * from[0] - c * from[1]]; };
const move = ([c, s, x, y], p) => [c * p[0] - s * p[1] + x, s * p[0] + c * p[1] + y];
const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);

/** Ustawienie wszystkich czesci dla katow wysiegnika, ramienia i lyzki -> { czesci: [[cos, sin, x, y], ...], hak, tloki: ile m od konca do konca kazdy silownik } */
export function poza(boom, stick, bucket) {
  const w = about(boom, A, A), r = about(boom + stick, B, move(w, B)), l = about(boom + stick + bucket, C, move(r, C)), still = [1, 0, 0, 0], rams = [], tloki = [];
  for (const [[p, q], from, to] of [[SILOWNIKI.wysieg, still, w], [SILOWNIKI.ramie, w, r], [SILOWNIKI.lyzka, r, l]]) { const P = move(from, p), Q = move(to, q), turn = angle(P, Q) - angle(p, q); rams.push(about(turn, p, P), about(turn, q, Q)); tloki.push(Math.hypot(Q[0] - P[0], Q[1] - P[1])); }
  return { czesci: [still, still, w, r, l, ...rams], hak: move(l, ZEBY), tloki };
}

/** Praca przy haldzie, 15 s: [ulamek cyklu, obrot nadwozia, wysiegnik, ramie, lyzka] */
const PRACA = [[0, 0, 0.08, 0.3, 0.2], [0.12, 0, -0.06, 0.26, 0.15], [0.32, 0, -0.03, -0.24, -0.6], [0.44, 0, 0.36, -0.18, -0.8], [0.58, 1.25, 0.38, 0.02, -0.75], [0.68, 1.25, 0.38, 0.2, 0.25], [0.76, 1.25, 0.36, 0.24, 0.25], [0.94, 0, 0.1, 0.3, 0.2], [1, 0, 0.08, 0.3, 0.2]];
/** Nabiera, obraca sie, wysypuje i wraca -> [obrot nadwozia, wysiegnik, ramie, lyzka] */
export function kopie(t, seed = 0) { const p = (((t / 15 + seed) % 1) + 1) % 1, i = Math.max(1, PRACA.findIndex((k) => k[0] >= p)), a = PRACA[i - 1], b = PRACA[i], k = (p - a[0]) / (b[0] - a[0]), f = k * k * (3 - 2 * k); return [1, 2, 3, 4].map((j) => a[j] + (b[j] - a[j]) * f); }

/** Gigantyczna koparka gornicza: ta sama bryla, WIELKA razy wieksza, z ramieniem wyciagnietym nad wybieg. HAK: gdzie wisi na niej baner, [m przed osia obrotu, m nad ziemia]. */
export const WIELKA = 3.2, TRZYMA = [0.5, 0.75, 0.9], HAK = poza(...TRZYMA).hak.map((v) => v * WIELKA);
