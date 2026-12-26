// Budowle skoczni: na czym stoi rozbieg, domek na gorze, wieza sedziowska. Kazdy typ to jedna funkcja, a ktory dostaje skocznia, mowi sites.js.
// k: zbiory bryl wedlug materialu { concrete, wood, paint, ice, window }; paint ma wlasna barwe kazdej bryly (ink).
import * as THREE from 'three';
import { icefall, ring } from './glacier.js';
import { gomolka, klin } from './ser.js';

const DARK = '#1b1f24', SNOW = '#eef2f6', STEEL = '#5c6670';

/** Kratownica miedzy dwoma pasami: slupki i krzyzujace sie zastrzaly. a(t), b(t): punkty gornego i dolnego pasa dla t od 0 do 1. */
function lattice(to, a, b, n, r) {
  for (let i = 0; i < n; i++) { const t = i / n, s = (i + 1) / n; to.tube(a(t), a(s), r * 1.5, 6).tube(b(t), b(s), r * 1.5, 6).tube(a(t), b(t), r, 5).tube(...(i % 2 ? [a(t), b(s)] : [b(t), a(s)]), r, 5); }
  to.tube(a(1), b(1), r, 5);
}
/** Czteronozna wieza z kratownicy, zwezajaca sie ku gorze. */
function pylon(to, x, z, foot, top, wide, narrow, r) {
  const n = Math.max(2, Math.round((top - foot) / 4.2)), at = (sx, sz) => (t) => { const w = wide + (narrow - wide) * t; return [x + (sx * w) / 2, foot + (top - foot) * t, z + (sz * w) / 2]; };
  for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) lattice(to, at(...p), at(...q), n, r);
}

/** Podpory rozbiegu. c: { hill, at, high(u): ile m od spodu pomostu do gruntu, floor(u), W: pol szerokosci ze scianka, max, steel } */
export const RUNS = {
  klin,
  slupy(k, { at, high, floor, W, max, steel }) {
    k.paint.ink(steel);
    for (let u = 7; u < max; u += 11) {
      const [x, y] = at(u, -0.95, 0), h = high(u); k.paint.box([0.3, 0.4, 2 * W + 1.6], x, y, -0.55); if (h < 0.8) continue;
      for (const z of [-1.5, 1.5]) k.concrete.box([0.62, h + 1, 0.46], x, floor(u) + h / 2 - 0.5, z);
      if (h > 3) k.paint.tube([x, floor(u) + 0.4, -1.5], [x, y, 1.5], 0.06, 6).tube([x, floor(u) + 0.4, 1.5], [x, y, -1.5], 0.06, 6);
    }
    for (let u = 0; u < max; u += 2) for (const z of [-1.5, 1.5]) k.paint.tube(at(u, -1.02, z), at(Math.min(max, u + 2), -1.02, z), 0.22, 4);
  },
  kozly(k, { at, high, floor, W, max }) {
    for (let u = 1.2; u < max; u += 2.4) {
      const [x, y] = at(u, -0.75, 0), h = high(u); k.wood.box([0.18, 0.2, 2 * W + 1.5], x, y, -0.5);
      if (h > 0.25) for (const z of [-W, W]) k.wood.box([0.2, h + 0.8, 0.2], x, floor(u) + h / 2 - 0.4, z);
      if (h > 1.4) k.wood.tube([x, floor(u), -W], [x, y, W], 0.06, 5).tube([x, floor(u), W], [x, y, -W], 0.06, 5);
      k.wood.box([0.14, 1.05, 0.12], x, at(u, 0.1, 0)[1], -W - 0.04);
    }
  },
  krata(k, { at, high, floor, W, max, steel }) {
    k.paint.ink(steel);
    const deep = 2.5, from = 9, n = Math.round((max - from) / 2.8);
    for (const z of [-W, W]) lattice(k.paint, (t) => at(from + (max - from) * t, -0.75, z), (t) => at(from + (max - from) * t, -0.75 - deep * Math.min(1, t * 6 + 0.2), z), n, 0.075);
    for (let u = from + 4; u < max; u += 5.6) k.paint.tube(at(u, -0.75 - deep, -W), at(u, -0.75 - deep, W), 0.07, 5).tube(at(u, -0.75 - deep, -W), at(u + 2.8, -0.75 - deep, W), 0.05, 5);
    for (const t of [0.38, 0.7]) { const u = max * t, [x, y] = at(u, -0.75 - deep, 0); if (high(u) > 5) pylon(k.paint, x, 0, floor(u) - 1, y, 4.6 + high(u) * 0.09, 2.6, 0.09); }
  },
  mur(k, { at, W, max, steel }) {
    // przypory co 6 m i kamienny murek, na ktorym stoja lampy
    for (let u = 3; u < max; u += 6) for (const z of [-W - 0.2, W + 0.2]) { const [x, y] = at(u, -1.1, 0); k.concrete.box([0.9, 2.9, 0.55], x, y, z); }
    k.paint.ink(steel); for (let u = 0; u < max; u += 2) k.paint.tube(at(u, 0.98, -W - 0.1), at(Math.min(max, u + 2), 0.98, -W - 0.1), 0.045, 6);
  },
  zebra(k, { at, high, floor, W, max, steel }) {
    k.paint.ink(steel);
    for (let u = 14; u < max - 4; u += 17) {
      const [x, y] = at(u, -1.5, 0), h = high(u) - 0.8; if (h < 1) continue;
      // jedna szeroka pletwa pod osia, u gory rozchylona w glowice
      const wide = 2.2 + h * 0.13; k.paint.box([wide, h + 2, 0.9], x - 0.3, floor(u) + h / 2 - 1, 0).box([2.6, 0.9, 2 * W + 0.5], x, y - 0.35, 0).box([2.4, 1.1, 2.1], x, y - 1.2, 0);
    }
    k.paint.ink('#f2c530'); for (let u = 0; u < max; u += 2) for (const z of [-W - 0.02, W + 0.02]) k.paint.tube(at(u, -0.35, z), at(Math.min(max, u + 2), -0.35, z), 0.07, 6);
  },
  liny(k, { at, high, floor, W, max, steel }) {
    const mast = max * 0.6, [x, y] = at(mast, -0.8, 0), foot = floor(mast) - 2, top = y + 31, side = W + 1.1, far = 2.4; // liny ida obok toru, nie nad nim: z boku nie moga przeciac skoczka
    k.paint.ink(steel);
    for (const s of [-1, 1]) k.paint.tube([x, foot, s * (side + 3.2)], [x, y, s * (side + 0.9)], 0.75, 10, 0.62).tube([x, y, s * (side + 0.9)], [x, top, s * far], 0.62, 10, 0.4).box([1, 2.4, 1], x, top, s * far);
    k.paint.box([0.9, 0.9, 2 * side + 1.8], x, y - 0.3, 0).box([0.7, 0.9, 2 * far + 0.5], x, y + 17, 0).box([0.7, 0.9, 2 * far], x, top, 0);
    k.paint.ink('#d9dde0');
    for (let i = 1; i <= 9; i++) for (const s of [-1, 1]) for (const way of [-1, 1]) { const u = mast + way * i * (way > 0 ? (max - mast - 1) / 9 : (mast - 8) / 9); k.paint.tube(at(u, -0.5, s * far), [x, top - 1.6 - (9 - i) * 1.25, s * far], 0.035, 5).tube(at(u, -0.5, s * W), at(u, -0.5, s * (far + 0.05)), 0.05, 6); }
    k.paint.ink('#7d868d'); for (let u = 6; u < max; u += 5) { const [bx, by] = at(u, -1, 0); k.paint.box([0.35, 0.6, 2 * W + 0.3], bx, by, 0); }
    for (const u of [9, 20]) if (high(u) > 1) { const [bx] = at(u, 0, 0); k.concrete.box([1, high(u) + 1, 2.4], bx, floor(u) + high(u) / 2 - 0.5, 0); }
  },
  lod(k, { at, W, max }) {
    // rozbieg wyciety w lodospadzie: ze scianek zwisaja kolumny i sople, a po lewej, za schodami, stoi zamarzniety prog ze sniegiem na wierzchu
    const edge = (up, z, way, from = 0, to = max) => { const out = [], n = Math.ceil((to - from) / 0.3); for (let i = 0; i <= n; i++) { const [x, y] = at(from + ((to - from) * i) / n, up, 0); out.push([x, y, z, 0, way, -x]); } return out; };
    k.ice.put(icefall(edge(0.12, W + 0.01, 1), { long: () => 3.1, deep: 0.42 }), icefall(edge(-0.75, -W - 0.02, -1), { long: () => 2.4, deep: 0.4, seed: 30 }));
    k.ice.put(icefall(edge(0.9, -W - 3.1, 1, 6), { long: (s) => 2.2 + Math.sin(s * 0.13), deep: 0.8, seed: 60 }));
    k.paint.ink(SNOW); for (const way of [1, -1]) k.paint.put(icefall(edge(0.95, -W - 3.1, way, 6), { long: () => 0.5, deep: 0.95, rows: 5, seed: 60 }));
  },
  pletwy(k, { at, high, floor, W, max, steel }) {
    k.paint.ink(steel);
    // zebra pochylone na zewnatrz po lewej: z boku widac je za skoczkiem, a prawa strona zostaje otwarta
    for (let u = 3; u < max; u += 6) k.paint.tube(at(u, -0.8, -W - 0.1), at(u + 0.4, 1.1, -W - 0.75), 0.13, 6, 0.1).tube(at(u + 0.4, 1.1, -W - 0.75), at(u + 1.3, 2.5, -W - 0.35), 0.1, 6, 0.05);
    for (let u = 0; u < max; u += 2) k.paint.tube(at(u, 1.1, -W - 0.75), at(Math.min(max, u + 2), 1.1, -W - 0.75), 0.05, 6);
    for (const t of [0.3, 0.62]) { const u = max * t, [x, y] = at(u, -1, 0), h = high(u); for (const s of [-1, 1]) k.paint.tube([x - 5, floor(u) - 6, s * (3 + h * 0.05)], [x, y, s * W], 0.95, 12, 0.5).tube([x + 7, floor(u) - 6, s * (3 + h * 0.05)], [x, y, s * W], 0.7, 12, 0.4); k.paint.box([2, 1, 2 * W + 0.6], x, y, 0); }
    k.paint.ink('#8d7fe0'); for (let u = 0; u < max; u += 2) k.paint.tube(at(u, -0.95, W + 0.05), at(Math.min(max, u + 2), -0.95, W + 0.05), 0.09, 6);
  },
  nasyp(k, { at, high, floor, W, max }) {
    // rozbieg usypany na zboczu: boki trzyma palisada z okraglakow, dolem biegnie belka, a przy progu, gdzie stok ucieka, stoja nizsze kozly
    for (let u = 0.6; u < max; u += 1.05) for (const z of [-W - 0.06, W + 0.06]) { const [x, y] = at(u, 0.1 + 0.12 * Math.abs(Math.sin(u * 7.1)), z); k.wood.tube([x, Math.min(floor(u), y - 1) - 0.5, z * 1.05], [x, y, z], 0.13, 6); }
    for (let u = 0; u < max; u += 3) for (const z of [-W - 0.24, W + 0.24]) k.wood.tube(at(u, -0.28, z), at(Math.min(max, u + 3), -0.28, z), 0.1, 6);
    for (let u = 0.8; u < 14; u += 2.6) { const h = high(u); if (h > 0.6) { const [x, y] = at(u, -0.8, 0); k.wood.box([0.22, 0.24, 2 * W + 0.8], x, y, 0).tube([x, floor(u), -W], [x, y, W], 0.08, 5).tube([x, floor(u), W], [x, y, -W], 0.08, 5); } }
  },
  luki(k, { at, high, floor, W, max }) {
    // wiadukt z cegly jak pod kolejka hutnicza: filary co 9 m, miedzy nimi luki, nad nimi pelna sciana
    const span = 9, pier = 1.7, n = Math.max(2, Math.round((max - 2) / span)), step = (max - 1) / n;
    for (let i = 0; i < n; i++) {
      const a = 0.4 + i * step, b = a + step, h = high(a), x0 = at(a, 0, 0)[0], x1 = at(b, 0, 0)[0], wide = x0 - x1, rise = Math.min(wide / 2 - pier / 2, Math.max(0.6, high((a + b) / 2) - 1.6));
      k.concrete.box([pier, h + 2.4, 2 * W + 0.1], x0, floor(a) + h / 2 - 1.2, 0); if (h > 5) k.concrete.box([pier + 0.5, 0.35, 2 * W + 0.6], x0, at(a, -0.9, 0)[1] - rise - 0.6, 0);
      const mid = (x0 + x1) / 2, r = wide / 2 - pier / 2, spring = at((a + b) / 2, -1.3, 0)[1] - rise, line = [];
      for (let j = 0; j <= ARCH; j++) { const turn = Math.PI * (j / ARCH), x = mid - r * Math.cos(turn), top = at(a + ((x0 - x) / wide) * step, -0.62, 0)[1]; line.push([x, Math.min(top, spring + rise * Math.sin(turn)), top, -(x - mid) / (r * r), -Math.sin(turn) / rise]); }
      k.concrete.put(archWall(line, W - 0.05));
    }
  },
  wstega(k, { hill, at, high, floor, W, max, steel }) {
    // jedna gladka skrzynia, ktora gestnieje ku srodkowi, na dwoch rozwidlonych slupach; dolem biegnie czerwona linia
    const deep = (u) => 0.9 + 1.5 * Math.sin(Math.PI * Math.min(1, u / max)); k.paint.ink(steel);
    for (let u = 3; u < max; u += 1.5) { const [x, y] = at(u, -0.7 - deep(u) / 2, 0); k.paint.box([1.62, deep(u), 2 * W - 0.5], x, y, 0, -hill.inrunAt(u).angle); }
    for (const t of [0.34, 0.74]) { const u = max * t, [x, y] = at(u, -0.8 - deep(u), 0), h = high(u) - deep(u); if (h < 3) continue; const fork = floor(u) + h * 0.42; k.concrete.box([2.2, h * 0.42 + 2, 2.6], x, floor(u) + h * 0.21 - 1, 0); for (const way of [-1, 1]) k.paint.ink(steel).tube([x, fork - 0.4, 0], [x + way * h * 0.16, y + way * h * -0.1, 0], 0.95, 10, 0.7); }
    k.paint.ink('#d8321f'); for (let u = 1; u < max; u += 2) for (const z of [-W - 0.05, W + 0.05]) k.paint.tube(at(u, -0.62, z), at(Math.min(max, u + 2), -0.62, z), 0.075, 6);
  },
  klejonka(k, { at, high, floor, W, max, steel }) {
    // drewno klejone: pary ukosnych podpor w ksztalcie V, dwa dzwigary i stalowe okucia
    for (const z of [-W + 0.25, W - 0.25]) for (let u = 1; u < max; u += 3) k.wood.tube(at(u, -1.15, z), at(Math.min(max, u + 3), -1.15, z), 0.34, 4);
    for (let u = 9; u < max - 3; u += 13) {
      const h = high(u); if (h < 1.2) continue; const [x] = at(u, 0, 0), y = floor(u), side = W + h * 0.12;
      for (const s of [-1, 1]) { for (const way of [-1, 1]) k.wood.tube([x, y - 1.4, s * side], at(Math.min(max, Math.max(1, u + way * Math.min(6.2, h * 0.55))), -1.4, s * (W - 0.3)), 0.36, 6, 0.26); k.paint.ink(steel).box([1, 0.7, 1], x, y + 0.1, s * side); }
      if (h > 7) k.wood.tube([x, y + h * 0.45, -side * 0.8], [x, y + h * 0.45, side * 0.8], 0.2, 6);
    }
  },
};

/** Schody dwuspadowego dachu: dwie polacie i snieg na nich. */
function gable(k, x, y, z, long, wide, pitch, color) {
  const slope = wide / 2 / Math.cos(pitch), rise = (wide / 4) * Math.tan(pitch);
  for (const s of [-1, 1]) { k.paint.ink(color).box([long, 0.14, slope + 0.3], x, y + rise, z + (s * wide) / 4, 0, 0, s * pitch); k.paint.ink(SNOW).box([long + 0.1, 0.24, slope + 0.2], x, y + rise + 0.2, z + (s * wide) / 4, 0, 0, s * pitch); }
}
/** Okna z ramami na czterech scianach. */
const ARCH = 18; // odcinkow luku miedzy filarami
/** Sciana nad lukiem: dwa lica i podniebienie. line: [x, dol, gora, normalna podniebienia x, y], half: polowa grubosci. */
function archWall(line, half) {
  const pos = [], nor = [], uv = [], idx = []; let along = 0;
  const strip = (rows, flip) => { rows.forEach(([a, b, n, ua, ub], j) => { const at = pos.length / 3; pos.push(...a, ...b); nor.push(...n, ...n); uv.push(...ua, ...ub); if (j) { const q = [at - 2, at, at + 1, at - 2, at + 1, at - 1]; idx.push(...(flip ? q.reverse() : q)); } }); };
  for (const z of [half, -half]) strip(line.map(([x, low, top]) => [[x, low, z], [x, top, z], [0, 0, Math.sign(z)], [x, low], [x, top]]), z < 0);
  strip(line.map(([x, low, , nx, ny], j) => { if (j) along += Math.hypot(x - line[j - 1][0], low - line[j - 1][1]); const l = Math.hypot(nx, ny) || 1; return [[x, low, -half], [x, low, half], [nx / l, ny / l, 0], [along, 0], [along, 2 * half]]; }), false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return new THREE.Mesh(g);
}
function glazing(k, [lx, ly, lz], x, y, z, frame, step = 1.1) {
  k.window.box([lx, ly, lz], x, y, z); k.paint.ink(frame);
  for (let i = 0; i <= Math.round(lz / step); i++) for (const s of [-1, 1]) k.paint.box([0.1, ly + 0.05, 0.1], x + (s * lx) / 2, y, z - lz / 2 + (i * lz) / Math.round(lz / step));
  for (let i = 1; i < Math.round(lx / step); i++) for (const s of [-1, 1]) k.paint.box([0.1, ly + 0.05, 0.1], x - lx / 2 + (i * lx) / Math.round(lx / step), y, z + (s * lz) / 2);
}

/** Domek na gorze rozbiegu. (x, y): srodek podlogi, floor: grunt. */
export const HOUSES = {
  gomolka,
  domek(k, { x, y, floor }) {
    k.concrete.box([6.4, y - 0.2 - floor, 6.2], x, (y - 0.2 + floor) / 2, 0); k.wood.box([6.8, 1.1, 7.2], x, y + 0.45, 0).box([6.8, 0.9, 7.2], x, y + 3.35, 0);
    glazing(k, [6.5, 1.9, 6.9], x, y + 1.95, 0, DARK); k.paint.ink(DARK).box([8.2, 0.18, 8.6], x + 0.3, y + 3.9, 0).ink(SNOW).box([8.1, 0.34, 8.5], x + 0.3, y + 4.16, 0);
  },
  chata(k, { x, y, floor }) {
    for (const s of [-2.2, 2.2]) for (const z of [-2.3, 2.3]) k.wood.box([0.3, y - floor + 1, 0.3], x + s, (y + floor) / 2 - 0.5, z);
    for (let i = 0; i < 9; i++) for (const z of [-2.5, 2.5]) k.wood.tube([x - 2.9, y + 0.15 + i * 0.27, z], [x + 2.9, y + 0.15 + i * 0.27, z], 0.15, 7);
    for (let i = 0; i < 9; i++) for (const s of [-2.6, 2.6]) k.wood.tube([x + s, y + 0.28 + i * 0.27, -2.8], [x + s, y + 0.28 + i * 0.27, 2.8], 0.15, 7);
    k.window.box([5.5, 0.8, 0.9], x, y + 1.5, -1).box([1.2, 0.8, 5.3], x, y + 1.5, 0); k.wood.box([5.4, 1.3, 4.9], x, y + 2.75, 0);
    gable(k, x, y + 2.5, 0, 7, 7, 0.72, '#4c3a2a'); k.concrete.box([0.7, 2.2, 0.7], x - 1.4, y + 5, 1.2);
  },
  kabina(k, { x, y, floor }) {
    k.paint.ink('#b03a2e'); pylon(k.paint, x, 0, floor - 1, y - 0.4, 8.5, 4.6, 0.13);
    k.paint.ink('#eceff1').box([6.4, 0.5, 6.4], x, y - 0.1, 0); glazing(k, [5.6, 2.7, 5.6], x, y + 1.5, 0, '#eceff1', 1.4);
    k.paint.ink('#b03a2e').box([7, 0.45, 7], x, y + 3.1, 0).tube([x, y + 3, 0], [x, y + 13, 0], 0.13, 6, 0.05).ink(SNOW).box([6.8, 0.2, 6.8], x, y + 3.4, 0);
    k.paint.ink('#eceff1'); for (const z of [-3.1, 3.1]) k.paint.tube([x - 3.1, y + 1.1, z], [x + 3.1, y + 1.1, z], 0.04, 5);
  },
  bunkier(k, { x, y, floor }) {
    // sklepienie z kamiennych plyt wtopione w stok
    const r = 4.4, n = 9; for (let i = 0; i < n; i++) { const a = (Math.PI * (i + 0.5)) / n; k.concrete.box([8, 0.7, (Math.PI * r) / n + 0.35], x - 1, y - 0.2 + Math.sin(a) * r, Math.cos(a) * r, 0, 0, Math.PI / 2 - a); }
    k.concrete.box([8, y - floor + 1.5, 9.6], x - 1, (y + floor) / 2 - 0.9, 0); k.window.box([0.3, 2.4, 6.2], x + 2.2, y + 1.3, 0).box([0.3, 1, 3.6], x + 2.2, y + 3, 0);
    k.paint.ink('#2a2422'); for (let i = -3; i <= 3; i++) k.paint.box([0.16, i % 3 ? 3 : 3.8, 0.14], x + 2.35, y + 1.7, i * 1.02); k.paint.box([0.2, 0.18, 6.6], x + 2.36, y + 2.5, 0);
    k.paint.ink(SNOW).box([7.6, 0.5, 4.6], x - 1, y + r + 0.35, 0);
  },
  korona(k, { x, y, floor }) {
    k.paint.ink('#e8ecef').box([5.2, y - floor, 5.6], x, (y + floor) / 2 - 0.4, 0);
    [[7.5, 8], [9, 10.4], [10.6, 12.8]].forEach(([lx, lz], i) => { const f = y - 0.3 + i * 3.4; k.paint.ink('#e8ecef').box([lx, 0.55, lz], x - i * 0.9, f, 0); glazing(k, [lx - 0.7, 2.85, lz - 0.7], x - i * 0.9, f + 1.7, 0, '#d4dade', 1.6); });
    k.paint.ink('#e8ecef').box([11.4, 0.6, 13.6], x - 1.8, y + 10, 0).ink('#f2c530').box([11.5, 0.22, 13.7], x - 1.8, y + 9.55, 0).ink(SNOW).box([11, 0.3, 13.2], x - 1.8, y + 10.45, 0);
    k.paint.ink('#9aa3ab').tube([x - 3, y + 10, 3], [x - 3, y + 19, 3], 0.12, 6, 0.04);
  },
  gondola(k, { x, y }) {
    k.paint.ink('#23272d').box([7.6, 0.6, 7], x, y - 0.3, 0).ink('#e2702a').box([7.4, 0.9, 6.8], x, y + 0.4, 0); glazing(k, [7.2, 1.9, 6.6], x, y + 1.8, 0, '#23272d', 1.2);
    k.paint.ink('#e2702a').box([7.4, 0.8, 6.8], x, y + 3.1, 0).ink(SNOW).box([7.2, 0.3, 6.6], x, y + 3.62, 0).ink('#23272d');
    // wsporniki do skaly za plecami i winda po scianie
    for (const z of [-2.6, 2.6]) k.paint.tube([x + 2.8, y - 0.5, z], [x - 9, y - 11, z * 0.8], 0.24, 8).tube([x - 3, y - 0.5, z], [x - 14, y - 2, z], 0.2, 8);
    k.paint.tube([x - 3.4, y - 40, -1], [x - 3.4, y, -1], 0.12, 6).tube([x - 3.4, y - 40, 1], [x - 3.4, y, 1], 0.12, 6); k.window.box([1.6, 2.4, 1.8], x - 3.4, y - 17, 0);
  },
  lodowa(k, { x, y, floor }) {
    // kolumna zamarznietej wody, w niej przeszklona izba pod lodowym okapem
    const X = x - 0.4; k.ice.drum(4.1, 4.5, y - floor + 0.6, X, (y + floor) / 2 - 0.4, 0, 30).put(ring(X, y - 0.1, 0, 4.1, 4.2, { long: () => y - floor + 2, deep: 0.9, rows: 14 }), ring(X, y - 0.05, 0, 4.2, 4.3, { long: () => 1.9, deep: 0.6, seed: 17 }));
    k.window.box([5, 2.5, 5.2], x, y + 1.3, 0);
    for (let i = 0; i < 9; i++) { const a = 0.75 + (i / 8) * 4.78, r = 0.2 + 0.16 * Math.abs(Math.sin(i * 7.77)), at = [X + Math.cos(a) * 3.7, 0, Math.sin(a) * 3.8]; k.ice.tube([at[0], y - 0.2, at[2]], [at[0], y + 1.5, at[2]], r * 1.5, 9, r).tube([at[0], y + 1.5, at[2]], [at[0], y + 3.2, at[2]], r, 9, r * 1.7); }
    k.ice.drum(4.1, 4.4, 0.5, X, y + 3.1, 0, 30).put(ring(X, y + 3.3, 0, 4.3, 4.4, { long: () => 1.5, deep: 0.35, seed: 41 })); k.paint.ink(SNOW).drum(2.2, 4.3, 0.75, X, y + 3.7, 0, 30).drum(0.4, 2.2, 0.3, X, y + 4.2, 0, 30);
  },
  dysk(k, { x, y, floor }) {
    k.paint.ink('#f4f4f6').drum(1.9, 4.6, y - floor + 6, x, (y + floor) / 2 - 3.4, 0, 18).drum(6.4, 2.6, 1.7, x, y - 1, 0).drum(6.9, 6.4, 0.5, x, y + 0.1, 0);
    k.window.drum(6.1, 6.1, 2.3, x, y + 1.5, 0); k.paint.ink('#f4f4f6'); for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; k.paint.box([0.12, 2.35, 0.12], x + Math.cos(a) * 6.15, y + 1.5, Math.sin(a) * 6.15, 0, -a); }
    k.paint.ink('#8d7fe0').drum(7, 7, 0.22, x, y + 2.78, 0).ink('#f4f4f6').drum(4.4, 6.9, 1.1, x, y + 3.4, 0).ink(SNOW).drum(4, 4.4, 0.3, x, y + 4.1, 0).ink('#f4f4f6').tube([x, y + 4, 0], [x, y + 21, 0], 0.3, 8, 0.05);
  },
  budka(k, { x, y, floor }) {
    // budka startera na zboczu, jak przy szkolnych skoczniach: deski, jedno okno, daszek ze sniegiem i maszt z flaga klubu
    k.wood.box([4.6, y - floor + 0.4, 4.4], x, (y + floor) / 2 - 0.1, 0).box([3.4, 2.5, 3.2], x - 0.3, y + 1.35, 0); k.window.box([3.5, 1, 2.2], x - 0.3, y + 1.6, 0).box([1.6, 1, 3.3], x - 0.3, y + 1.6, 0);
    k.paint.ink('#2f4a6b').box([4.3, 0.14, 4.1], x - 0.1, y + 2.85, 0, 0.14).ink(SNOW).box([4.2, 0.36, 4], x - 0.1, y + 3.1, 0, 0.14);
    k.paint.ink('#c9ced2').tube([x - 2.6, floor, 2.4], [x - 2.6, y + 7.5, 2.4], 0.06, 6, 0.03).ink('#c4252b').box([1.5, 0.9, 0.03], x - 1.8, y + 6.9, 2.4);
  },
  baszta(k, { x, y, floor }) {
    // ceglana wieza wyciagowa po hucie: pilastry w naroznikach, gzyms, stromy blaszany dach i kolo linowe na szczycie
    k.concrete.box([5.8, y - floor + 3.4, 5.8], x, (y + 3.4 + floor) / 2, 0); for (const a of [-2.8, 2.8]) for (const b of [-2.8, 2.8]) k.concrete.box([0.9, y - floor + 8.6, 0.9], x + a, (y + floor) / 2 + 2.6, b);
    for (let f = y - 6; f > floor + 3; f -= 5) k.window.box([1.2, 2, 5.9], x, f, 0).box([5.9, 2, 1.2], x, f, 0);
    k.concrete.box([5.8, 1.2, 5.8], x, y + 6.6, 0).box([6.9, 0.5, 6.9], x, y + 7.2, 0); glazing(k, [5.5, 2.6, 5.5], x, y + 4.7, 0, '#22282d', 1.35);
    for (const s of [-1, 1]) { k.paint.ink('#3c4a4c').box([7.2, 0.16, 5], x, y + 9.3, s * 1.75, 0, 0, s * 0.95).ink(SNOW).box([7, 0.2, 4], x, y + 9.35, s * 2.2, 0, 0, s * 0.95); k.concrete.box([0.3, 3.8, 3.4], x + s * 2.9, y + 8.9, 0); }
    k.paint.ink('#2c3236'); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, b = ((i + 1) / 14) * 6.283; k.paint.tube([x + Math.cos(a) * 1.5, y + 13 + Math.sin(a) * 1.5, 0], [x + Math.cos(b) * 1.5, y + 13 + Math.sin(b) * 1.5, 0], 0.1, 5); if (i % 2) k.paint.tube([x, y + 13, 0], [x + Math.cos(a) * 1.5, y + 13 + Math.sin(a) * 1.5, 0], 0.04, 4); } k.paint.tube([x - 1.2, y + 10.4, 0.5], [x, y + 13, 0.2], 0.1, 5).tube([x + 1.2, y + 10.4, 0.5], [x, y + 13, 0.2], 0.1, 5);
  },
  taras(k, { x, y, floor }) {
    // punkt widokowy nad miastem: szyb windy, dwa przesuniete szklane pietra i taras z podswietlona krawedzia
    k.concrete.box([4.4, y - floor + 12, 4], x - 2.6, (y + floor) / 2 + 5.6, 0);
    [[8.6, 7, 0], [11.4, 9.6, -1.2]].forEach(([lx, lz, dx], i) => { const f = y - 0.3 + i * 3.7; k.paint.ink('#eceff1').box([lx, 0.5, lz], x + dx, f, 0); glazing(k, [lx - 0.5, 3.1, lz - 0.5], x + dx, f + 1.85, 0, '#30363c', 1.7); });
    k.paint.ink('#eceff1').box([12.4, 0.5, 10.6], x - 1.2, y + 7.2, 0).ink('#d8321f').box([12.5, 0.14, 10.7], x - 1.2, y + 6.86, 0).ink(SNOW).box([7.4, 0.24, 10], x - 3.4, y + 7.56, 0).ink('#9aa3ab');
    for (const z of [-5.1, 5.1]) k.paint.tube([x - 7, y + 8.5, z], [x + 4.7, y + 8.5, z], 0.045, 5); k.paint.tube([x + 4.7, y + 8.5, -5.1], [x + 4.7, y + 8.5, 5.1], 0.045, 5).tube([x - 2.6, y + 11, 0], [x - 2.6, y + 19, 0], 0.14, 6, 0.04);
  },
  latarnia(k, { x, y, floor }) {
    // drewniana latarnia: kamienny cokol, izba za pionowymi lamelami i wysoki gontowy dach
    k.concrete.box([6.6, y - floor, 6.6], x, (y + floor) / 2 - 0.3, 0); k.wood.box([7.4, 0.5, 7.4], x, y + 0.1, 0); k.window.box([6, 5.4, 6], x, y + 3, 0);
    for (let i = 0; i <= 12; i++) for (const s of [-1, 1]) { const at = -3.3 + i * 0.55; if (i % 4 !== 2) k.wood.box([0.14, 5.8, 0.3], x + at, y + 3, s * 3.3).box([0.3, 5.8, 0.14], x + s * 3.3, y + 3, at); }
    k.wood.box([7.2, 0.45, 7.2], x, y + 6.1, 0); k.paint.ink('#51402f').drum(0.25, 5.6, 5.2, x, y + 8.9, 0, 4).ink(SNOW).drum(0.2, 5.5, 5, x + 0.05, y + 9.15, 0, 4).ink('#d6b25a').tube([x, y + 11.4, 0], [x, y + 13.6, 0], 0.07, 5, 0.02);
  },
};

/** Wieza sedziowska. (x, y, z): grunt u jej stop, front: strona zwrocona do zeskoku. */
export const JUDGES = {
  wieza(k, { x, y, z }) {
    k.concrete.box([4.6, 9, 5], x, y + 3.5, z);
    for (let i = 0; i < 2; i++) { const f = y + 8 + i * 3; k.wood.box([10, 0.95, 6], x, f + 0.45, z).box([10, 0.4, 6], x, f + 2.8, z); glazing(k, [9.8, 1.7, 5.8], x, f + 1.75, z, DARK, 1); }
    k.paint.ink(DARK).box([11.1, 0.16, 7.1], x, y + 14.05, z).ink(SNOW).box([11, 0.3, 7], x, y + 14.25, z);
  },
  chata(k, { x, y, z }) {
    for (const a of [-3, 0, 3]) for (const b of [-1.6, 1.6]) k.wood.box([0.32, 6.5, 0.32], x + a, y + 2.4, z + b); k.wood.tube([x - 3, y - 0.4, z + 1.6], [x + 3, y + 5, z + 1.6], 0.09, 6).tube([x + 3, y - 0.4, z + 1.6], [x - 3, y + 5, z + 1.6], 0.09, 6);
    k.wood.box([7.6, 1.1, 4.4], x, y + 5.9, z).box([7.6, 0.4, 4.4], x, y + 8.1, z); glazing(k, [7.3, 1.5, 4.1], x, y + 7.2, z, '#4c3a2a', 1.2); gable(k, x, y + 8.2, z, 8.6, 5.6, 0.6, '#4c3a2a');
  },
  stal(k, { x, y, z }) {
    k.paint.ink('#b03a2e'); pylon(k.paint, x, z, y - 1, y + 9, 5.6, 4.6, 0.11);
    for (let i = 0; i < 2; i++) { k.paint.ink('#eceff1').box([8.6, 0.35, 5.4], x, y + 9 + i * 2.9, z); glazing(k, [8.2, 2.4, 5], x, y + 10.4 + i * 2.9, z, '#eceff1', 1.4); }
    k.paint.ink('#b03a2e').box([9.2, 0.4, 6], x, y + 14.9, z).ink(SNOW).box([9, 0.2, 5.8], x, y + 15.2, z);
  },
  bunkier(k, { x, y, z }) {
    for (let i = 0; i < 3; i++) { const f = y + i * 3.1; k.concrete.box([13 - i * 2.4, 1.7, 6 - i * 0.6], x + i * 0.8, f + 0.2, z - i * 0.4); glazing(k, [12.6 - i * 2.4, 1.4, 5.7 - i * 0.6], x + i * 0.8, f + 1.7, z - i * 0.4, '#2a2422', 1.45); }
    k.concrete.box([8.6, 0.7, 5.4], x + 2, y + 9.1, z - 0.9); k.paint.ink(SNOW).box([8.4, 0.25, 5.2], x + 2, y + 9.55, z - 0.9);
  },
  szklo(k, { x, y, z }) {
    k.paint.ink('#e8ecef').drum(1.7, 2.3, 13, x, y + 5.5, z, 18);
    for (let i = 0; i < 2; i++) { const r = 4.6 + i * 0.7, f = y + 11.5 + i * 3.1; k.paint.ink('#e8ecef').drum(r, r - 0.7, 0.55, x, f, z); k.window.drum(r - 0.1, r - 0.25, 2.5, x, f + 1.5, z); k.paint.ink('#d4dade'); for (let n = 0; n < 16; n++) { const a = (n / 16) * 6.283; k.paint.box([0.1, 2.55, 0.1], x + Math.cos(a) * (r - 0.1), f + 1.5, z + Math.sin(a) * (r - 0.1), 0, -a); } }
    k.paint.ink('#e8ecef').drum(4.6, 5.6, 0.7, x, y + 18, z).ink(SNOW).drum(4.3, 4.6, 0.25, x, y + 18.4, z);
  },
  // polka przykrecona do sciany: podpory ida w tyl, w skale albo lod
  polka(k, { x, y, z, wall }) {
    const f = Math.max(y, wall) + 3; k.paint.ink('#23272d').box([9, 0.5, 5.4], x, f, z); for (const a of [-3.6, 0, 3.6]) k.paint.tube([x + a, f - 0.2, z + 2.2], [x + a, f - 6.5, z - 5], 0.16, 7).tube([x + a, f, z - 2], [x + a, f, z - 8], 0.14, 6);
    glazing(k, [8.6, 2.3, 5], x, f + 1.4, z, '#23272d', 1.4); k.paint.ink(STEEL).box([9.4, 0.4, 5.8], x, f + 2.8, z).ink(SNOW).box([9.2, 0.25, 5.6], x, f + 3.1, z);
  },
};
