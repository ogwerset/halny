// Wszystko, co na Hali Serowina jest z sera: blok pod rozbiegiem z dziurami na wylot, domek jak gomolka w czerwonym wosku i napisy sponsora.
import * as THREE from 'three';
import { createRng } from '../../../core/rng.js';
import { MARKI } from '../../marki.js';
import { brand } from '../../pismo.js';
import { canvasTexture, fuse } from './build.js';

export const WOSK = '#9a2616', SER = '#f0b02a', MIAZSZ = '#f6c750', GLAB = '#c17a18';

/** Rozrzuca kola tak, zeby zadne nie dotykalo sasiada ani brzegu. room(x, y): ile m do brzegu. -> [[x, y, r], ...] */
export function dziury(seed, [x0, x1, y0, y1], room, { many, min, max, gap = 0.28 }) {
  const rng = createRng(seed), out = [];
  for (let i = 0; i < many * 14 && out.length < many; i++) {
    const x = rng.range(x0, x1), y = rng.range(y0, y1), near = Math.min(room(x, y) - gap, ...out.map(([a, b, r]) => Math.hypot(a - x, b - y) - r - gap)), r = Math.min(near, min + (max - min) * rng.next() ** 1.7);
    if (r >= min) out.push([x, y, r]);
  }
  return out;
}

/** Plyta o obrysie outline z dziurami na wylot, gruba na deep wzdluz osi z. -> { lico, sciany }: dwie siatki, bo wnetrze dziur jest ciemniejsze. */
export function plyta(outline, holes, deep, side = 14) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [x, y, r] of holes) { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); shape.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false, curveSegments: side }), cut = ({ start, count }) => {
    const part = new THREE.BufferGeometry(); for (const [name, n] of [['position', 3], ['normal', 3], ['uv', 2]]) part.setAttribute(name, new THREE.BufferAttribute(g.attributes[name].array.slice(start * n, (start + count) * n), n));
    part.setIndex(Array.from({ length: count }, (_, i) => i)); return new THREE.Mesh(part);
  };
  const [lico, sciany] = g.groups.map(cut); g.dispose(); return { lico, sciany };
}

/** Rozbieg lezy na klinie sera: przy progu cienkim, u gory grubym na piec metrow. Klin niosa czerwone nogi w ksztalcie V. */
export function klin(k, { at, high, floor, W, max }) {
  const deep = (u) => Math.min(1.5 + 3.7 * (u / max), high(u) + 1.6), from = 1.5, end = max - 0.4, top = -0.58, n = Math.ceil((end - from) / 1.5), us = Array.from({ length: n + 1 }, (_, i) => from + ((end - from) * i) / n), half = W - 0.1;
  const flat = (u, v) => at(u, top - v, 0).slice(0, 2), holes = dziury(29, [from, end, 0, 5.4], (u, v) => Math.min(u - from, end - u, v, deep(u) - v), { many: 74, min: 0.24, max: 1.55 }).map(([u, v, r]) => [...flat(u, v), r]);
  const { lico, sciany } = plyta([...us.map((u) => flat(u, 0)), ...us.toReversed().map((u) => flat(u, deep(u)))], holes, 2 * half); for (const o of [lico, sciany]) o.position.z = -half;
  k.paint.ink(SER).put(lico).ink(GLAB).put(sciany);
  // skorka: pas wosku wzdluz dolnej krawedzi, po obu stronach i od spodu
  for (let i = 1; i < us.length; i++) { const a = us[i - 1], b = us[i]; k.paint.ink(WOSK); for (const z of [-half, half]) k.paint.tube(at(a, top - deep(a), z), at(b, top - deep(b), z), 0.13, 6); }
  for (const t of [0.3, 0.6, 0.88]) {
    const u = max * t, d = deep(u), [x, y] = at(u, top - d, 0), h = y - floor(u); if (h < 2.5) continue; const foot = floor(u);
    k.paint.ink('#b7b2a8').box([3.4, 1.8, 4.4], x, foot + 0.2, 0).ink(WOSK);
    for (const s of [-1, 1]) for (const way of [-1, 1]) { const reach = Math.min(4.6, h * 0.34), up = at(Math.min(end, Math.max(from, u + way * reach)), top - deep(u + way * reach), 0); k.paint.tube([x + way * 0.5, foot, s * 1.2], [up[0], up[1] + 0.25, s * (half - 0.35)], 0.36, 10, 0.27); }
    k.paint.box([1.2, 0.35, 2 * half], x, y + 0.02, 0);
  }
}

const CUT = [-0.3, 0.98], R = 5.3, H = 5.1; // rad: wyciety kawalek otwiera sie w strone zeskoku i kamer
/** Domek startowy: gomolka w wosku z wycietym kawalkiem, w wycieciu przeszklona izba. Stoi na drewnianym trzonie. */
export function gomolka(k, { x, y, floor }) {
  const X = x - 1.5, Y = y - 0.55, start = Math.PI / 2 - CUT[0], long = Math.PI * 2 - (CUT[1] - CUT[0]), put = (g) => { const o = new THREE.Mesh(g); o.position.set(X, Y, 0); return o; }, way = (a, r) => [X + Math.cos(a) * r, Math.sin(a) * r];
  k.wood.box([6.6, Y - floor + 0.3, 6.2], X - 0.2, (Y + floor) / 2, 0); k.paint.ink(WOSK); for (const a of [-3.35, 3.35]) for (const b of [-3.1, 3.1]) k.paint.box([0.34, Y - floor + 0.3, 0.34], X - 0.2 + a, (Y + floor) / 2, b);
  for (let f = Y - 5; f > floor + 3; f -= 5) k.window.box([1.3, 1.7, 6.35], X - 0.2, f, 0).box([6.75, 1.7, 1.3], X - 0.2, f, 0);
  k.paint.drum(4.9, 4.4, 0.5, X, Y - 0.2, 0, 40);
  const round = [[0, 0], [R - 0.75, 0], [R - 0.3, 0.1], [R - 0.08, 0.34], [R, 0.8], [R, H - 0.8], [R - 0.08, H - 0.34], [R - 0.3, H - 0.1], [R - 0.75, H], [0, H]].map((p) => new THREE.Vector2(...p));
  k.paint.ink(WOSK).put(put(new THREE.LatheGeometry(round, 56, start, long)));
  k.paint.ink('#eef2f6').put(put(new THREE.LatheGeometry([[R - 0.55, H - 0.06], [R - 0.62, H + 0.2], [R - 1.1, H + 0.34], [0, H + 0.42]].map((p) => new THREE.Vector2(...p)), 56, start + 0.03, long - 0.06)));
  CUT.forEach((a, i) => { // dwa przekroje: miazsz z dziurami, za nim ciemniejsze dno
    const s = i ? 1 : -1, edge = [[0, 0], [R - 0.3, 0.1], [R - 0.09, 0.5], [R - 0.09, H - 0.5], [R - 0.3, H - 0.1], [0, H]], holes = dziury(7 + i * 12, [0, R, 0, H], (u, v) => Math.min(u, R - 0.2 - u, v, H - v), { many: 13, min: 0.2, max: 0.95, gap: 0.2 }), { lico, sciany } = plyta(edge, holes, 0.42);
    for (const o of [lico, sciany]) { if (s < 0) o.geometry.translate(0, 0, -0.42); o.geometry.rotateY(-a); o.position.set(X, Y, 0); }
    const back = put(new THREE.PlaneGeometry(R - 0.3, H - 0.2).translate((R - 0.3) / 2, H / 2, s * 0.43).rotateY(-a)); k.paint.ink(MIAZSZ).put(lico).ink(GLAB).put(sciany).ink('#a8640f').put(back);
  });
  const mid = (CUT[0] + CUT[1]) / 2, [bx, bz] = way(mid, 2.45); k.wood.box([5.4, 0.16, 5.4], X + 2.2, y - 0.1, 1.4); k.window.box([2.1, 2.6, 2.1], bx, y + 1.3, bz); k.paint.ink('#5e3a22').box([2.5, 0.16, 2.5], bx, y + 2.7, bz); for (const a of [-1.06, 1.06]) for (const b of [-1.06, 1.06]) k.paint.box([0.12, 2.7, 0.12], bx + a, y + 1.3, bz + b);
  // okienka w wosku i napis nad nimi, od strony kamer i od tylu
  for (let i = 0; i < 9; i++) { const a = CUT[1] + 0.42 + i * 0.52, [wx, wz] = way(a, R - 0.05); k.paint.ink('#f3e6c4').box([0.16, 1.32, 1.42], wx, Y + 1.5, wz, 0, -a); const [gx, gz] = way(a, R + 0.02); k.window.box([0.14, 1.08, 1.18], gx, Y + 1.5, gz, 0, -a); }
  for (const a of [CUT[1] + 0.95, -1.45]) k.napisy.push([put(new THREE.CylinderGeometry(R + 0.035, R + 0.035, 1.02, 30, 1, true, Math.PI / 2 - a - 0.72, 1.44).translate(0, 3.55, 0)), 0]);
}

/** Dachowy albo stojacy na stoku napis z liter: w: szerokosc, w kilku warstwach, zeby litery mialy grubosc. (x, y, z): srodek dolu, turn: pochylenie razem ze stokiem. */
export function litery(k, { x, y, z, yaw = 0, turn = 0, w }) {
  const h = w * TALL, layers = 5, m = new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationZ(turn)).setPosition(x, y, z), spot = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(m).toArray();
  for (let i = 0; i < layers; i++) k.napisy.push([new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, -i * 0.07).applyMatrix4(m)), i ? 2 : 1]);
  k.paint.ink('#5c6670'); for (const [b, r] of [[0.02, 0.09], [h * 0.52, 0.05]]) k.paint.tube(spot(-w / 2, b * 1, -0.46), spot(w / 2, b, -0.46), r, 6);
  for (let a = -w / 2 + 0.6; a <= w / 2; a += w / Math.round(w / 2.6)) { const foot = spot(a, 0, -0.46), back = spot(a, 0, -0.46 - h * 0.55); k.paint.tube([foot[0], foot[1] - 2.2, foot[2]], spot(a, h * 0.8, -0.46), 0.06, 6).tube([back[0], back[1] - 2.2, back[2]], spot(a, h * 0.7, -0.46), 0.045, 5); }
}

const INKS = [MARKI.serowina.back, WOSK, '#5d1409'], [, , BW, BH] = MARKI.serowina.box, TALL = (BH * 1.12) / (BW * 1.03); // barwy wierszy obrazu: zolty na wosku, czerwony, ciemny bok liter
/** Wszystkie napisy sponsora jako jedna siatka. list: [[siatka z uv od 0 do 1, wiersz], ...]; material(parametry) daje material sceny. */
export function napisy(list, material) {
  const H1 = 160; for (const [o, row] of list) { const uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, (INKS.length - 1 - row + 0.02 + uv.getY(i) * 0.96) / INKS.length); }
  const map = canvasTexture(1024, H1 * INKS.length, (g, w) => { g.clearRect(0, 0, w, H1 * INKS.length); INKS.forEach((ink, i) => brand(g, 'serowina', w / 2, (i + 0.5) * H1, w * 0.97, H1 * 0.86, { ink: i === 1 ? undefined : ink, squeeze: 1 })); });
  const o = fuse(list.map(([m]) => m)); o.material = material({ map, alphaTest: 0.5, roughness: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); return o;
}
