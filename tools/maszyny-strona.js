// Strona dla tools/maszyny.mjs: czyta modele, dzieli na czesci, maluje atlas i upraszcza siatki.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import { brand, fonts } from '../src/game/pismo.js';

const SIZE = 2048, cells = new Map(), atlas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), G = atlas.getContext('2d', { willReadFrequently: true });
// pola atlasu: [x, y, szer, wys] w kratkach po 128 pikseli
const CELLS = { wysieg: [0, 0, 8, 8], tlo: [8, 0, 4, 4], ramie: [12, 0, 4, 4], lyzka: [8, 4, 4, 4], gasienica: [12, 4, 4, 4], rama: [0, 8, 4, 4], dol: [4, 8, 4, 4], zolte: [8, 8, 4, 4], srebrne: [12, 8, 4, 4], gruszka: [0, 12, 4, 2], opona: [4, 12, 2, 2], koloE: [6, 12, 2, 2], czarne: [8, 12, 2, 2], siln: [10, 12, 2, 2], krata: [12, 12, 2, 2], drzwi: [14, 12, 2, 2], obrot: [0, 14, 2, 2], skrzynia: [2, 14, 2, 2], kabina: [4, 14, 2, 2], kab2: [6, 14, 2, 2], znak: [8, 14, 2, 2], napis: [10, 14, 4, 1], szyba: [10, 15, 1, 1], daszek: [11, 15, 1, 1], barwy: [14, 14, 2, 2] };
const at = (id, u, v) => { const [x, y, w, h] = CELLS[id], m = 1.5 / 128, k = (t, n) => m / n + Math.min(1, Math.max(0, t)) * (1 - (2 * m) / n); return [(x + k(u, w) * w) / 16, (y + k(v, h) * h) / 16]; };
const BARWY = ['#1a1b1d', '#2b2f33', '#55595d', '#8f979c', '#ff6a00', '#e6e8e6', '#12181d', '#c4c9cd', '#ff8a1e', '#7a1510', '#3a3d40', '#b9bcbc', '#d9540a', '#f4f1e6', '#23272b', '#6b6f72'];
const flat = (hex) => { const i = BARWY.indexOf(hex); if (i < 0) throw new Error(hex); return ['barwy', ((i % 4) + 0.5) / 4, (Math.floor(i / 4) + 0.5) / 4]; };

/** Przemalowanie: kazda zolc i oliwka to teraz pomarancz firmy, brud i cienie zostaja. lift: o ile rozjasnic. */
function repaint(id, { lift = 1, dirt = 1 } = {}) {
  const [x, y, w, h] = CELLS[id].map((v) => v * 128), d = G.getImageData(x, y, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], g = p[i + 1], b = p[i + 2], top = Math.max(r, g, b), low = Math.min(r, g, b), sat = top ? (top - low) / top : 0, hue = top === low ? 0 : top === r ? (60 * (g - b)) / (top - low) : 120 + (60 * (b - r)) / (top - low);
    const k = Math.min(1, Math.max(0, (sat - 0.34) / 0.3)) * (hue > 26 && hue < 66 ? 1 : 0), v = Math.min(1, (top / 255) ** dirt * lift), soot = 1 - sat; // soot: ile brudu bylo w kolorze
    const to = [255 * v, (104 + 60 * soot) * v, 90 * soot * v]; for (let c = 0; c < 3; c++) p[i + c] = p[i + c] * (1 - k) + to[c] * k;
  }
  G.putImageData(d, x, y);
}
/** Szary lakier na pomarancz: jasnosc wzgledem sredniej zostaje, wiec zostaja tez krawedzie i brud. */
function lakieruj(id) { const [x, y, w, h] = CELLS[id].map((v) => v * 128), d = G.getImageData(x, y, w, h), p = d.data; let mean = 0; for (let i = 0; i < p.length; i += 4) mean += p[i + 1]; mean /= p.length / 4; for (let i = 0; i < p.length; i += 4) { const v = Math.min(1.12, 0.35 + 0.6 * (p[i + 1] / mean)); p[i] = 246 * v; p[i + 1] = 98 * v; p[i + 2] = 6 * v; } G.putImageData(d, x, y); }
const put = (id, img, tint = null) => { const [x, y, w, h] = CELLS[id].map((v) => v * 128); G.drawImage(img, x, y, w, h); if (tint) { G.globalCompositeOperation = 'multiply'; G.fillStyle = tint; G.fillRect(x, y, w, h); G.globalCompositeOperation = 'source-over'; } };
/** Logo producenta znika pod lakierem, na nim staje napis Dzokerka. at i along w pikselach tekstury 2048; w teksturze strona jest odbita, wiec napis tez. */
function przemaluj(id, [cx, cy], along, long, tall, patch, name) {
  const [x, y, w] = CELLS[id].map((v) => v * 128), k = w / 2048, l = Math.hypot(...along), [ax, ay] = along.map((v) => v / l); G.save(); G.beginPath(); G.rect(x, y, w, w); G.clip(); G.setTransform(ax * k, ay * k, ay * k, -ax * k, x + cx * k, y + cy * k);
  const [sx, sy] = patch, copy = document.createElement('canvas'); copy.width = long * k; copy.height = tall * k; const g = copy.getContext('2d'); g.translate(copy.width / 2, copy.height / 2); g.transform(ax, ay, ay, -ax, 0, 0); g.drawImage(atlas, x + sx * k - copy.width, y + sy * k - copy.width, copy.width * 2, copy.width * 2, -copy.width, -copy.width, copy.width * 2, copy.width * 2);
  G.drawImage(copy, -long / 2, -tall / 2, long, tall); if (name) brand(G, 'dzokerek', 0, 0, name, name * 0.4, { ink: '#141414' }); G.restore();
}

const parts = {}; // nazwa siatki -> { czesc -> [wierzcholki: x y z, normalna, u v] po trzy na trojkat }
const add = (mesh, part, v) => { (((parts[mesh] ??= {})[part]) ??= []).push(...v); };
const load = async (kind) => { const { scene } = await new GLTFLoader().loadAsync(`/__model/${kind}/scene.gltf`); scene.updateMatrixWorld(true); return scene; };
/** Trojkaty siatki w ukladzie maszyny: przod w +x, gora y, ziemia w zerze. */
function* faces(m, frame) {
  const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, all = new THREE.Matrix4().multiplyMatrices(frame, m.matrixWorld), nn = new THREE.Matrix3().getNormalMatrix(all), a = new THREE.Vector3(), n = new THREE.Vector3(), many = g.index ? g.index.count : P.count, flip = all.determinant() < 0;
  for (let i = 0; i < many; i += 3) { const out = []; for (const q of flip ? [0, 2, 1] : [0, 1, 2]) { const j = g.index ? g.index.getX(i + q) : i + q; a.fromBufferAttribute(P, j).applyMatrix4(all); n.fromBufferAttribute(N, j).applyMatrix3(nn).normalize(); out.push([a.x, a.y, a.z, n.x, n.y, n.z, T ? T.getX(j) : 0, T ? T.getY(j) : 0]); } yield out; }
}
const take = (mesh, part, m, frame, cell, keep = () => true) => { for (const f of faces(m, frame)) if (keep(f)) for (const [x, y, z, a, b, c, u, v] of f) add(mesh, part, [x, y, z, a, b, c, ...(typeof cell === 'string' ? at(cell, u, v) : at(...cell))]); };
const image = (m) => m.material.map?.image;

/** Naklejka na bok maszyny: promien od boku znajduje blache i kladzie na niej prostokat. */
function naklejka(mesh, part, [x, y, side], w, h, cell, { off = 0.012, from = 6 } = {}) {
  const list = parts[mesh][part], o = new THREE.Vector3(x, y, side * from), dir = new THREE.Vector3(0, 0, -side), ray = new THREE.Ray(o, dir), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), hit = new THREE.Vector3(); let best = null;
  for (let i = 0; i < list.length; i += 24) { a.fromArray(list, i); b.fromArray(list, i + 8); c.fromArray(list, i + 16); if (ray.intersectTriangle(a, b, c, false, hit)) { const d = hit.distanceTo(o); if (!best || d < best.d) best = { d, p: hit.clone(), n: b.clone().sub(a).cross(c.clone().sub(a)).normalize() }; } }
  if (!best) throw new Error(`Naklejka obok maszyny: ${mesh} ${part}`); if (best.n.dot(dir) > 0) best.n.negate();
  const up = new THREE.Vector3(0, 1, 0), r = up.clone().cross(best.n).normalize(), u = best.n.clone().cross(r), q = (i, j) => { const p = best.p.clone().addScaledVector(r, (i * w) / 2).addScaledVector(u, (j * h) / 2).addScaledVector(best.n, off); return [p.x, p.y, p.z, best.n.x, best.n.y, best.n.z, ...at(cell, (i + 1) / 2, (1 - j) / 2)]; };
  console.log(`naklejka ${mesh} ${best.p.toArray().map((v) => v.toFixed(2))}`); return [q(-1, -1), q(1, -1), q(1, 1), q(-1, -1), q(1, 1), q(-1, 1)].flat();
}
const stick = {}, extraFull = {}, extraLight = {}; // stick: oba poziomy, extraFull tylko dokladny, extraLight tylko lekki
const nalep = (mesh, part, ...rest) => { (stick[`${mesh}|${part}`] ??= []).push(...naklejka(mesh, part, ...rest)); };

/** Gasienice od zera: w modelu to 148 tys. trojkatow srub i sworzni, ktorych nie da sie uproscic. Tasma z plyt z ostrogami, kolo napedowe, napinajace i rolki; lekki poziom to sama tasma. */
function gasienice() {
  const L = -2.62, R = 2.15, H = 0.97, r = H / 2, flatLong = R - L - H, long = 2 * flatLong + Math.PI * H, full = [], light = [];
  const on = (d) => { d = ((d % long) + long) % long; if (d < flatLong) return [L + r + d, 0, 0, -1]; d -= flatLong; if (d < Math.PI * r) { const a = -Math.PI / 2 + d / r; return [R - r + Math.cos(a) * r, r + Math.sin(a) * r, Math.cos(a), Math.sin(a)]; } d -= Math.PI * r; if (d < flatLong) return [R - r - d, H, 0, 1]; d -= flatLong; const a = Math.PI / 2 + d / r; return [L + r + Math.cos(a) * r, r + Math.sin(a) * r, Math.cos(a), Math.sin(a)]; };
  const quad = (out, a, b, c, d, seed) => { const u = new THREE.Vector3().subVectors(b, a), v = new THREE.Vector3().subVectors(d, a), n = u.clone().cross(v).normalize(), k = 0.22, s = (seed * 0.371) % 0.7, t = (seed * 0.617) % 0.7; for (const [p, x, y] of [[a, 0, 0], [b, u.length(), 0], [c, u.length(), v.length()], [a, 0, 0], [c, u.length(), v.length()], [d, 0, v.length()]]) out.push(p.x, p.y, p.z, n.x, n.y, n.z, ...at('gasienica', s + x * k, t + y * k)); };
  // bryla nad tasma: od d0 do d1 wzdluz, od lo do hi na zewnatrz, w poprzek od z0 do z1
  const slab = (out, d0, d1, lo, hi, z0, z1, seed) => { const m = on((d0 + d1) / 2), t = [-m[3], m[2]], h = (d1 - d0) / 2, p = (a, o, z) => new THREE.Vector3(m[0] + t[0] * a * h + m[2] * o, m[1] + t[1] * a * h + m[3] * o, z), q = (a, o, z) => p(a, o ? hi : lo, z ? z1 : z0); quad(out, q(-1, 1, 0), q(-1, 1, 1), q(1, 1, 1), q(1, 1, 0), seed); quad(out, q(-1, 0, 1), q(-1, 0, 0), q(1, 0, 0), q(1, 0, 1), seed + 1); quad(out, q(-1, 0, 1), q(1, 0, 1), q(1, 1, 1), q(-1, 1, 1), seed + 2); quad(out, q(1, 0, 0), q(-1, 0, 0), q(-1, 1, 0), q(1, 1, 0), seed + 3); quad(out, q(1, 0, 1), q(1, 0, 0), q(1, 1, 0), q(1, 1, 1), seed + 4); quad(out, q(-1, 0, 0), q(-1, 0, 1), q(-1, 1, 1), q(-1, 1, 0), seed + 5); };
  const wheel = (out, x, y, rad, z0, z1, many) => { const g = new THREE.CylinderGeometry(rad, rad, z1 - z0, many).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) out.push(x + P.getX(i), y + P.getZ(i), (z0 + z1) / 2 - P.getY(i), N.getX(i), N.getZ(i), -N.getY(i), ...at('gasienica', 0.5 + P.getX(i) * 0.3, 0.5 + P.getZ(i) * 0.3)); };
  for (const side of [-1, 1]) {
    const Z = (a, b) => (side > 0 ? [a, b] : [-b, -a]), [z0, z1] = Z(0.98, 1.64), [c0, c1] = Z(1.18, 1.44), [w0, w1] = Z(1.12, 1.5), n = 50, step = long / n;
    for (let i = 0; i < n; i++) { const d = i * step; slab(full, d + 0.012, d + step - 0.012, -0.075, -0.035, z0, z1, i * 7 + side); slab(full, d + step * 0.38, d + step * 0.56, -0.035, 0, z0, z1, i * 5 + side); slab(full, d + 0.03, d + step - 0.03, -0.15, -0.075, c0, c1, i * 3); }
    for (let i = 0; i < 24; i++) slab(light, (i * long) / 24, ((i + 1) * long) / 24, -0.14, 0, z0, z1, i * 7 + side);
    for (const [out, many] of [[full, 20], [light, 8]]) { wheel(out, L + r, r, r - 0.15, w0, w1, many); wheel(out, R - r, r, r - 0.17, w0, w1, many); }
    { const p = (x, y, z) => new THREE.Vector3(x, y, z), [b0, b1] = Z(1.06, 1.53), x0 = L + H + 0.02, x1 = R - H - 0.02, lo = 0.3, hi = 0.62; for (const out of [full, light]) { quad(out, p(x0, lo, b1), p(x1, lo, b1), p(x1, hi, b1), p(x0, hi, b1), 3); quad(out, p(x1, lo, b0), p(x0, lo, b0), p(x0, hi, b0), p(x1, hi, b0), 5); quad(out, p(x0, hi, b1), p(x1, hi, b1), p(x1, hi, b0), p(x0, hi, b0), 7); quad(out, p(x0, lo, b0), p(x0, lo, b1), p(x0, hi, b1), p(x0, hi, b0), 9); quad(out, p(x1, lo, b1), p(x1, lo, b0), p(x1, hi, b0), p(x1, hi, b1), 11); } } for (let i = 0; i < 7; i++) wheel(full, L + r + 0.55 + i * 0.45, 0.24, 0.1, w0, w1, 10); for (const x of [-1.1, 0.5]) wheel(full, x, H - 0.24, 0.08, w0, w1, 10);
  }
  extraFull['koparka|0'] = full; extraLight['koparka|0'] = light;
}
const CZLON = [[0, 'tire1_pCylinder|polySurface828|polySurface829|polySurface830'], [2, 'pCube5_|polySurface812|pCylinder13_|pCylinder114_|polySurface795|pCylinder115|pCylinder116'], [3, 'polySurface834|pCylinder118|pCylinder117|pCylinder119|polySurface797|polySurface796|polySurface800'], [4, 'polySurface832|polySurface833|polySurface798|pCube14_|polySurface831|polySurface799'], [5, 'polySurface817|polySurface818'], [6, 'polySurface814|polySurface813'], [7, 'polySurface819'], [8, 'polySurface815'], [9, 'polySurface820'], [10, 'polySurface816']].map(([k, r]) => [k, new RegExp(r)]);
async function koparka() {
  const s = await load('koparka'), box = new THREE.Box3().setFromObject(s), k = 3.4 / (box.max.x - box.min.x), W = { 124: 'wysieg', 130: 'tlo', 127: 'ramie', 141: 'lyzka', 139: 'gasienica', 129: 'dol', 143: 'rama', 151: 'drzwi', 149: 'obrot', 146: 'siln', 144: 'krata', 137: 'kab2', 154: 'daszek', 153: 'daszek' }, seen = {};
  const frame = new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(1.395, 2.06, -0.665)).multiply(new THREE.Matrix4().makeScale(k, k, k)), list = []; s.traverse((m) => { if (m.isMesh) list.push(m); });
  for (const m of list) { const no = m.material.name.match(/(\d+)$/)?.[1], cell = W[no]; if (cell && !seen[cell]) { seen[cell] = 1; put(cell, image(m)); } }
  for (const [id, mid, along, long, tall, patch, name] of [['wysieg', [428, 1275], [300, -340], 130, 78, [560, 1100], 215], ['wysieg', [804, 1241], [-250, -290], 130, 78, [893, 1340], 215], ['tlo', [277, 178], [0, -1], 226, 172, [270, 700], 0]]) przemaluj(id, mid, along, long, tall, patch, name);
  for (const id of ['wysieg', 'tlo', 'ramie', 'lyzka', 'dol', 'rama', 'drzwi', 'obrot']) repaint(id, { lift: 1.06 });
  const SOLID = { lambert1: '#23272b', 38: '#1a1b1d', lambert2: '#1a1b1d', 145: '#c4c9cd', 147: '#8f979c', 123: '#55595d', Material: '#2b2f33', 142: '#1a1b1d', 150: '#2b2f33', 136: '#12181d' };
  for (const m of list) if (!/139$|152$/.test(m.material.name)) { const id = m.material.name, key = Object.keys(SOLID).find((v) => id.endsWith(v)), cell = W[id.match(/(\d+)$/)?.[1]] ?? flat(SOLID[key]), part = CZLON.find(([, r]) => r.test(m.name))?.[0] ?? 1; take('koparka', part, m, frame, cell); }
  gasienice(); for (const s2 of [-1, 1]) nalep('koparka', 1, [-1.72, 1.45, s2], 0.78, 0.78, 'znak', { off: 0.1 });
}
/** Ciezarowki maja kabine w -x, tak stoja w okolice.js. */
async function wywrotka() {
  const s = await load('wywrotka'), box = new THREE.Box3().setFromObject(s), list = []; s.traverse((m) => { if (m.isMesh) list.push(m); }); const z = box.getSize(new THREE.Vector3()), k = 7.3 / z.z, mid = box.getCenter(new THREE.Vector3());
  const frame = new THREE.Matrix4().makeRotationY(-Math.PI / 2).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z)), by = (r) => list.filter((m) => r.test(m.material.name));
  put('koloE', image(by(/_E_/)[0])); put('skrzynia', image(by(/_A_/)[0])); repaint('skrzynia', { lift: 1.9 }); put('kabina', image(by(/B_01/)[0])); lakieruj('kabina');
  const paint = { M_dumb_truck_B_01: '#2b2f33', 'M_dumb_truck_B_01.1': 'kabina', M_dump_truck_A_01: 'skrzynia', M_dump_truck_D_01: '#23272b', M_dump_truck_E_01: 'koloE', old_lamp_glass_inst: '#12181d' };
  for (const m of list) { const p = paint[m.material.name], bed = /_A_/.test(m.material.name); take(bed ? 'skrzynia' : 'podwozie', 0, m, frame, CELLS[p] ? p : flat(p)); }
}
async function ladowarka() {
  const s = await load('ladowarka'), box = new THREE.Box3().setFromObject(s), k = 8 / (box.max.z - box.min.z), mid = box.getCenter(new THREE.Vector3()), frame = new THREE.Matrix4().makeRotationY(Math.PI / 2).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z)), W = { Yellow_Metal: 'zolte', Silver_Metal: 'srebrne', Tire: 'opona', Black_Metal: 'czarne', Glass: 'szyba' };
  const list = []; s.traverse((m) => { if (m.isMesh) list.push(m); }); for (const m of list) { const c = W[m.material.name]; if (c) put(c, image(m)); } repaint('zolte', { lift: 1.12, dirt: 0.8 });
  for (const m of list) take('ladowarka', 0, m, frame, W[m.material.name] ?? flat(m.material.name === 'Orange_Light' ? '#ff8a1e' : '#c4c9cd'));
}
/** Nadbudowa betoniarki, zrobiona od zera na podwoziu wywrotki: gruszka obraca sie wokol osi x, reszta stoi. */
function gruszka() {
  const [cx, cy, cw, ch] = CELLS.gruszka.map((v) => v * 128); G.fillStyle = '#e9e8e2'; G.fillRect(cx, cy, cw, ch); G.save(); G.beginPath(); G.rect(cx, cy, cw, ch); G.clip(); G.strokeStyle = '#ff6a00'; G.lineWidth = ch * 0.3; for (let i = -3; i < 6; i++) { G.beginPath(); G.moveTo(cx + (i - 1.5) * cw * 0.34, cy - ch / 2); G.lineTo(cx + (i + 0.5) * cw * 0.34, cy + ch * 1.5); G.stroke(); }
  for (let i = 0; i < 2600; i++) { const x = Math.random(), y = Math.random(), a = 0.05 + 0.1 * Math.random(); G.fillStyle = `rgba(${90 + 60 * Math.random()},84,76,${a * (0.3 + x)})`; G.fillRect(cx + x * cw, cy + y * ch, 1 + 9 * Math.random() ** 3, 1 + 22 * Math.random() ** 4); } G.restore();
  const put3 = (part, geo, cell, m4) => { const g = geo.toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, nn = new THREE.Matrix3().getNormalMatrix(m4), p = new THREE.Vector3(), n = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m4); n.fromBufferAttribute(N, i).applyMatrix3(nn).normalize(); const c = typeof cell === 'function' ? cell(T.getX(i), T.getY(i)) : cell; add(part, 0, [...p.toArray(), ...n.toArray(), ...at(...c)]); } };
  const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
  // profil: dennica, stozek, walec, dlugi stozek z tylu, obrecz i otwor
  const R = [[-2.45, 0.02], [-2.42, 0.34], [-2.3, 0.62], [-1.6, 1.02], [-1.15, 1.17], [-0.95, 1.2], [0.05, 1.2], [0.3, 1.17], [1.5, 0.86], [2.1, 0.66], [2.12, 0.74], [2.3, 0.74], [2.32, 0.6], [2.6, 0.55], [2.6, 0.46], [2.2, 0.4]], lathe = new THREE.LatheGeometry(R.map(([x, r]) => new THREE.Vector2(r, x)), 30), lay = new THREE.Matrix4().makeRotationZ(-Math.PI / 2);
  put3('gruszka', lathe, (u, v) => ['gruszka', v, u], lay); for (let i = 0; i < 3; i++) put3('gruszka', new THREE.BoxGeometry(0.34, 0.05, 0.22), flat('#55595d'), new THREE.Matrix4().makeRotationX(i * 2.094).multiply(M(-0.4, 1.22, 0)));
  const box = (w, h, d, hex, ...p) => put3('nadbudowa', new THREE.BoxGeometry(w, h, d), flat(hex), M(...p)), rod = (a, b, r, hex) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); put3('nadbudowa', new THREE.CylinderGeometry(r, r, d.length(), 10), flat(hex), new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).setPosition(A.add(B).multiplyScalar(0.5))); };
  for (const z of [-0.42, 0.42]) box(5.7, 0.22, 0.14, '#23272b', 1.0, 1.14, z); for (const x of [-1.5, 0.2, 1.7, 3.2]) box(0.12, 0.16, 0.9, '#23272b', x, 1.14, 0);
  // przedni wspornik z silnikiem, tylna rama z rolkami
  box(0.34, 1.0, 1.0, '#2b2f33', -1.62, 1.7, 0); box(0.4, 0.55, 0.6, '#55595d', -1.5, 2.1, 0); for (const z of [-0.78, 0.78]) { rod([2.75, 1.1, z * 0.7], [2.62, 2.75, z], 0.07, '#23272b'); rod([3.5, 1.1, z * 0.6], [2.7, 2.7, z], 0.05, '#23272b'); rod([2.5, 2.35, z * 0.55], [2.75, 2.35, z * 0.55], 0.13, '#55595d'); } rod([2.62, 2.75, -0.78], [2.62, 2.75, 0.78], 0.06, '#23272b');
  // zbiornik na wode, schodki, lej i rynna
  put3('nadbudowa', new THREE.CapsuleGeometry(0.27, 1.0, 6, 16), flat('#e6e8e6'), M(-1.02, 1.55, 0.86, Math.PI / 2 * 0, 0, Math.PI / 2)); put3('nadbudowa', new THREE.CylinderGeometry(0.62, 0.3, 0.6, 16, 1, true, Math.PI * 0.15, Math.PI * 1.7), flat('#ff6a00'), M(3.0, 3.42, 0, 0, Math.PI / 2, -0.25)); put3('nadbudowa', new THREE.CylinderGeometry(0.28, 0.34, 0.7, 14, 1, true), flat('#d9540a'), M(3.28, 2.35, 0, 0, 0, 0.35));
  { const chute = new THREE.CylinderGeometry(0.24, 0.24, 1.5, 12, 1, true, 0, Math.PI); put3('nadbudowa', chute, flat('#ff6a00'), M(3.95, 1.6, 0.1, 0, 0.06, 0.95).multiply(new THREE.Matrix4().makeRotationY(Math.PI))); } for (const z of [0.98, 1.22]) rod([3.1, 0.75, z], [2.75, 3.1, z - 0.2], 0.025, '#c4c9cd'); for (let i = 0; i < 8; i++) { const t = i / 8; rod([3.1 - 0.35 * t, 0.85 + 2.3 * t, 0.98 - 0.2 * t], [3.1 - 0.35 * t, 0.85 + 2.3 * t, 1.22 - 0.2 * t], 0.02, '#c4c9cd'); } box(0.8, 0.05, 0.7, '#8f979c', 2.62, 3.05, 0.95);
}
function wlasne() {
  const area = (id) => CELLS[id].map((v) => v * 128); { const [x, y, w] = area('barwy'); BARWY.forEach((c, i) => { G.fillStyle = c; G.fillRect(x + ((i % 4) * w) / 4, y + (Math.floor(i / 4) * w) / 4, w / 4, w / 4); }); }
  { const [x, y, w, h] = area('znak'); G.fillStyle = '#17181a'; G.fillRect(x, y, w, h); brand(G, 'dzokerek', x + w / 2, y + h / 2, w * 0.8, h * 0.8, { ink: '#ff6a00', sign: true }); } { const [x, y, w, h] = area('napis'); G.fillStyle = '#ff6a00'; G.fillRect(x, y, w, h); brand(G, 'dzokerek', x + w / 2, y + h / 2, w * 0.86, h * 0.84, { ink: '#141414', accent: '#ffffff' }); }
}

/** Spaja wierzcholki, upraszcza do zadanej liczby trojkatow i zapisuje dwa poziomy: dokladny i lekki. */
const LEKKI = { podwozie: 0.45, ladowarka: 0.55 }; // kola rozpadaja sie przy mocniejszym cieciu
function pack(targets) {
  const head = { siatki: {} }, chunks = []; let offset = 0; const push = (a) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), from = offset; chunks.push(b); offset += b.length; const more = (4 - (offset % 4)) % 4; if (more) { chunks.push(new Uint8Array(more)); offset += more; } return from; };
  for (const [name, byPart] of Object.entries(parts)) {
    const verts = [], full = [], light = [];
    for (const [part, list] of Object.entries(byPart)) {
      const seen = new Map(), v = [], idx = [], extra = stick[`${name}|${part}`] ?? []; for (let i = 0; i < list.length; i += 8) { const key = list.slice(i, i + 8).map((n, j) => Math.round(n * (j < 3 ? 2000 : j < 6 ? 24 : 4096))).join(); let j = seen.get(key); if (j === undefined) { j = v.length; seen.set(key, j); v.push(list.slice(i, i + 8)); } idx.push(j); }
      const pos = new Float32Array(v.flatMap((q) => q.slice(0, 3))), att = new Float32Array(v.flatMap((q) => q.slice(3))), I = new Uint32Array(idx), share = targets[name][part] ?? targets[name].reszta, cut = (many, err) => { const want = Math.min(I.length, Math.round(many) * 3); if (I.length <= want) return I; for (let e = err; ; e *= 1.3) { const r = S.simplifyWithAttributes(I, pos, 3, att, 5, [0.12, 0.12, 0.12, 1.5, 1.5], null, want, e, ['Prune'])[0]; if (r.length <= want * 1.25 || e > 0.3) return r; } };
      const a = cut(share, 0.01), b = cut(share * (LEKKI[name] ?? 0.36), 0.02), base = verts.length; for (const q of v) verts.push([...q, +part]); for (const i of a) full.push(i + base); for (const i of b) light.push(i + base);
      const id = `${name}|${part}`; for (const [more, into] of [[extra, [full, light]], [extraFull[id] ?? [], [full]], [extraLight[id] ?? [], [light]]]) { const same = new Map(); for (let i = 0; i < more.length; i += 8) { const v = more.slice(i, i + 8), key = v.map((q) => q.toFixed(4)).join(); let j = same.get(key); if (j === undefined) { j = verts.length; same.set(key, j); verts.push([...v, +part]); } for (const list of into) list.push(j); } } console.log(`${name} ${part}: ${I.length / 3} -> ${a.length / 3} i ${b.length / 3}`);
    }
    // zostaja tylko uzyte wierzcholki, w kolejnosci uzycia; lekki poziom bierze z tej samej puli
    const order = new Map(), used = [], re = (i) => { let j = order.get(i); if (j === undefined) { j = used.length; order.set(i, j); used.push(verts[i]); } return j; }, index = Uint16Array.from([...full, ...light], re); if (used.length > 65535) throw new Error(`${name}: za duzo wierzcholkow`);
    const reach = used.reduce((top, q) => Math.max(top, Math.abs(q[0]), Math.abs(q[1]), Math.abs(q[2])), 0), n = used.length, P = new Int16Array(n * 3), N = new Int8Array(n * 3), T = new Uint16Array(n * 2), C = new Uint8Array(n); used.forEach((q, i) => { for (let j = 0; j < 3; j++) { P[i * 3 + j] = Math.round((q[j] / reach) * 32767); N[i * 3 + j] = Math.round(q[3 + j] * 127); } T[i * 2] = Math.round(q[6] * 65535); T[i * 2 + 1] = Math.round(q[7] * 65535); C[i] = q[8]; });
    head.siatki[name] = { n, reach: +reach.toFixed(5), full: full.length, light: light.length, P: push(P), N: push(N), T: push(T), C: push(C), I: push(index) };
  }
  const body = new Uint8Array(offset); let o = 0; for (const c of chunks) { body.set(c, o); o += c.length; } return { head, body };
}
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768)); return btoa(s); };
window.zrob = async () => {
  await Promise.all([S.ready, fonts?.ready]); G.fillStyle = '#2b2f33'; G.fillRect(0, 0, SIZE, SIZE); await koparka(); await wywrotka(); await ladowarka(); gruszka(); wlasne();
  for (const s of [-1, 1]) { nalep('podwozie', 0, [-2.62, 1.12, s], 0.62, 0.62, 'znak'); nalep('skrzynia', 0, [1.5, 1.85, s], 2.6, 0.65, 'napis', { off: 0.1 }); nalep('ladowarka', 0, [-2.7, 1.75, s], 0.62, 0.62, 'znak'); }
  const made = pack({ koparka: { 0: 452, 1: 3000, 2: 1700, 3: 1300, 4: 1100, reszta: 260 }, podwozie: { 0: 12000 }, skrzynia: { 0: 1500 }, ladowarka: { 0: 8000 }, gruszka: { 0: 1200 }, nadbudowa: { 0: 1600 } }); window.gotowe = made;
  const blob = await new Promise((r) => atlas.toBlob(r, 'image/webp', 0.84)); return { head: made.head, body: b64(made.body), atlas: b64(new Uint8Array(await blob.arrayBuffer())) };
};
/** Podglad gotowych siatek na jednym obrazie. */
window.podglad = (low) => {
  document.body.replaceChildren(); const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), map = new THREE.CanvasTexture(atlas); r.setSize(1500, 900); document.body.append(r.domElement); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; scene.background = new THREE.Color('#cfd8df'); scene.add(new THREE.HemisphereLight('#eef4ff', '#8f9499', 2.4)); const sun = new THREE.DirectionalLight('#fff3e0', 2.6); sun.position.set(-4, 6, 8); scene.add(sun);
  const { head, body } = window.gotowe, mat = new THREE.MeshStandardMaterial({ map, roughness: 0.7, side: THREE.DoubleSide }), show = (name, x, z, yaw, more = [0, 0, 0]) => { const h = head.siatki[name], g = new THREE.BufferGeometry(), A = (T, o, n) => new T(body.buffer, body.byteOffset + o, n); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(A(Int16Array, h.P, h.n * 3)).map((v) => (v / 32767) * h.reach), 3)); g.setAttribute('normal', new THREE.BufferAttribute(A(Int8Array, h.N, h.n * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(A(Uint16Array, h.T, h.n * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(A(Uint16Array, h.I + (low ? h.full * 2 : 0), low ? h.light : h.full), 1)); const o = new THREE.Group(), m = new THREE.Mesh(g, mat); m.position.set(...more); if (name === 'gruszka') m.rotation.z = 0.2; o.add(m); o.position.set(x, 0, z); o.rotation.y = yaw; scene.add(o); };
  for (const [z, yaw] of [[0, 0.5], [9, Math.PI + 0.5]]) { show('koparka', -13, z, yaw); show('ladowarka', -2.5, z, yaw); show('podwozie', 6, z, yaw); show('skrzynia', 6, z, yaw); show('podwozie', 14.5, z, yaw); show('nadbudowa', 14.5, z, yaw); show('gruszka', 14.5, z, yaw, [0.55, 2.35, 0]); }
  const cam = new THREE.PerspectiveCamera(30, 1500 / 900, 0.1, 200); cam.position.set(0, 16, 48); cam.lookAt(1, 1.4, 4); r.render(scene, cam);
};
