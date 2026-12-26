// Zlamane narty: siatka narty przycieta w miejscach pekniec, a kawalki, ktore odpadly, leca albo wisza osobno wedlug migawki (core/wreck.js).
// Laminat nie peka rowno: brzeg jest ukosny i zebaty, z rdzenia stercza drzazgi, a pas nadruku odkleja sie i zawija, zostawiajac gole drewno na drugim kawalku.
import * as THREE from 'three';
import { HEAD_AT } from '../../core/ragdoll.js';
import { BITS } from '../../core/wreck.js';

const SKIS = [['L', -1], ['R', 1]], CENTRE = [0.1, 0.012, 0.12]; // srodek narty w pozie stojacej, ten sam co w ragdoll.js
const NEAR = 0.1;       // m od pekniecia: tu siatka jest zageszczona, zeby zeby mialy ksztalt
const CHIPS = 46;       // wiory, ktore wylatuja przy peknieciu
const WOOD = [0.6, 0.41, 0.22], GLASS = [0.78, 0.8, 0.74], SLIDE = [0.05, 0.05, 0.055]; // rdzen, wlokno szklane, slizg
const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const noise = (v, seed) => { const i = Math.floor(v), f = v - i; return hash(i + seed * 31) * (1 - f) + hash(i + 1 + seed * 31) * f - 0.5; };
/** Kazde pekniecie ma wlasny charakter: jak bardzo na skos poszlo, jak grube sa zeby i po ktorej stronie zostal odklejony pas. */
const styleOf = (cut, s) => { const seed = Math.round(Math.abs(cut) * 1e4) % 997 + (s > 0 ? 0.5 : 0), a = hash(seed + 1), left = hash(seed + 4) < 0.5; return { seed, slant: (hash(seed) - 0.5) * 1.1, tooth: 0.03 + 0.045 * a, owner: hash(seed + 2) < 0.6 ? 1 : -1, long: 0.1 + 0.24 * hash(seed + 3), curl: 0.7 + 1.5 * hash(seed + 6), band: left ? [0.004, 0.45 + 0.25 * hash(seed + 5)] : [0.55 - 0.25 * hash(seed + 5), 0.996] }; };
/** O ile m od miejsca pekniecia lezy brzeg przy z: skos, kilka duzych zebow i drobne. */
const jag = (z, k) => { const w = (Math.abs(z) - 0.12) / 0.056; return Math.max(-0.085, Math.min(0.085, k.slant * 0.056 * w + k.tooth * noise(w * 2.6 + 9, k.seed) * 1.6 + 0.016 * noise(w * 9 + 40, k.seed + 3))); };

/** Siatka jako zwykle listy, zeby dalo sie dzielic trojkaty i dokladac wierzcholki. */
function open(g) {
  const list = Object.entries(g.attributes).map(([name, a]) => { const data = new Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) data[i * a.itemSize + c] = a.getComponent(i, c); return [name, { size: a.itemSize, data }]; });
  return { at: Object.fromEntries(list), index: Array.from(g.index.array.subarray(0, g.userData.levels?.[0][1] ?? g.index.count)) }; // bez krotszych list z lod.js
}
/** Dzieli na cztery kazdy trojkat przy pekniecu. */
function refine(d, cuts) {
  const { position: p, normal } = d.at, x = (i) => p.data[i * 3], mids = new Map(), out = [];
  const mid = (a, b) => {
    const key = a < b ? a * 1e6 + b : b * 1e6 + a, had = mids.get(key); if (had !== undefined) return had; const n = p.data.length / 3;
    for (const [name, { size, data }] of Object.entries(d.at)) for (let c = 0; c < size; c++) data.push(name.startsWith('skin') ? data[a * size + c] : (data[a * size + c] + data[b * size + c]) / 2);
    const l = Math.hypot(...normal.data.slice(n * 3, n * 3 + 3)) || 1; for (let c = 0; c < 3; c++) normal.data[n * 3 + c] /= l; mids.set(key, n); return n;
  };
  for (let i = 0; i < d.index.length; i += 3) {
    const [a, b, c] = d.index.slice(i, i + 3), low = Math.min(x(a), x(b), x(c)), high = Math.max(x(a), x(b), x(c));
    if (!cuts.some((cut) => low < cut + NEAR && high > cut - NEAR)) { out.push(a, b, c); continue; }
    const e = mid(a, b), f = mid(b, c), g = mid(c, a); out.push(a, e, g, e, b, f, g, f, c, e, f, g);
  }
  d.index = out; return d;
}
/** Czesc siatki miedzy lo i hi (m, os narty; null: do konca). Wierzcholki tuz za pekniciem wracaja na jego brzeg razem ze swoim miejscem na nadruku. */
function slice(whole, lo, hi, s) {
  const cuts = [lo, hi].filter((v) => v !== null), d = open(whole); for (let i = 0; i < 2; i++) refine(d, cuts);
  const p = d.at.position.data, uv = d.at.uv?.data, n = p.length / 3, a = lo !== null && styleOf(lo, s), b = hi !== null && styleOf(hi, s), side = new Int8Array(n), x = Float64Array.from({ length: n }, (_, i) => p[i * 3]), at = new Int32Array(n).fill(-1);
  let first = 0, last = 0; for (let i = 1; i < whole.attributes.position.count; i++) { if (x[i] < x[first]) first = i; if (x[i] > x[last]) last = i; }
  const du = uv ? (uv[last * 2] - uv[first * 2]) / (x[last] - x[first]) : 0;
  for (let i = 0; i < n; i++) { const z = p[i * 3 + 2], l = a ? lo + jag(z, a) : -9, h = b ? hi + jag(z, b) : 9, to = x[i] < l ? l : x[i] > h ? h : null; if (to === null) continue; side[i] = x[i] < l ? -1 : 1; p[i * 3] = to; if (uv) uv[i * 2] += (to - x[i]) * du; }
  const index = []; for (let i = 0; i < d.index.length; i += 3) { const t = d.index.slice(i, i + 3), q = t.map((v) => side[v]); if (q.some((v) => !v) || (q.includes(-1) && q.includes(1))) index.push(...t); }
  let used = 0; const keep = []; for (let i = 0; i < index.length; i++) { const v = index[i]; if (at[v] < 0) { at[v] = used++; keep.push(v); } index[i] = at[v]; }
  const out = {}; for (const [name, { size, data }] of Object.entries(d.at)) { const list = out[name] = { size, data: new Array(used * size) }; keep.forEach((v, k) => { for (let c = 0; c < size; c++) list.data[k * size + c] = data[v * size + c]; }); }
  return { at: out, index, du };
}
function close({ at, index }) {
  const g = new THREE.BufferGeometry(); for (const [name, { size, data }] of Object.entries(at)) g.setAttribute(name, name === 'skinIndex' ? new THREE.Uint16BufferAttribute(data, size) : new THREE.Float32BufferAttribute(data, size)); g.setIndex(index); return g;
}
/** Przekroj narty przy pekniecu: wysokosc wierzchu i spodu, i jak daleko od srodka siega. */
function section(whole, cut) {
  const p = whole.attributes.position; let low = 9, high = -9, near = 9, far = -9;
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - cut) < 0.06) { low = Math.min(low, p.getY(i)); high = Math.max(high, p.getY(i)); near = Math.min(near, Math.abs(p.getZ(i))); far = Math.max(far, Math.abs(p.getZ(i))); }
  return low > high ? null : { low, high, near, far };
}
/** Pas, ktory odkleil sie od narty: rzad po rzedzie od brzegu pekniecia, coraz bardziej odgiety. Zwraca rzedy [x, y, nx, ny, zeby z]. */
function ribbon(cut, way, k, y, { near, far }, { long = k.long, curl = k.curl, lift = 1 } = {}) {
  const rows = [], N = 11, z = (v) => near + (far - near) * v; let x = cut + jag(z((k.band[0] + k.band[1]) / 2), k) - way * 0.012, h = y, turn = 0; const step = (long + 0.012) / N;
  for (let i = 0; i <= N; i++) {
    const t = i / N, slim = 0.5 * t * t, mid = (k.band[0] + k.band[1]) / 2, half = (k.band[1] - k.band[0]) / 2;
    rows.push({ s: i * step - 0.012, x, y: h, n: [-Math.sin(turn) * way * lift, Math.cos(turn) * lift], z: [-1, 0, 1].map((q) => z(Math.max(0, Math.min(1, mid + q * half * (1 - slim) + 0.05 * noise(i * 0.9 + q * 5 + 20, k.seed))))) });
    x += way * Math.cos(turn) * step; h += lift * Math.sin(turn) * step; turn = curl * (i / N) ** 0.8;
  }
  return rows;
}
/** Dokleja do wierzchu narty odgiety pas z tym samym nadrukiem. */
function peel(part, whole, cut, way, s, cross) {
  const k = styleOf(cut, s), { position: p, normal: n, uv } = part.at; if (k.owner !== way || !uv) return;
  const q = whole.attributes.position, w = whole.attributes.uv, m = whole.attributes.normal; let a = -1, b = -1; // dwa miejsca na wierzchu przy pekniecu: z nich nadruk wzdluz i w poprzek
  for (let i = 0; i < q.count; i++) { if (m.getY(i) < 0.5 || Math.abs(q.getX(i) - cut) > 0.09) continue; const z = Math.abs(q.getZ(i)); if (a < 0 || z < Math.abs(q.getZ(a))) a = i; if (b < 0 || z > Math.abs(q.getZ(b))) b = i; } if (a < 0 || a === b) return;
  const za = Math.abs(q.getZ(a)), dv = (w.getY(b) - w.getY(a)) / (Math.abs(q.getZ(b)) - za || 1), rows = ribbon(cut, way, k, cross.high, cross), from = p.data.length / 3; let edge = 0; for (let i = 1; i < from; i++) if (Math.abs(p.data[i * 3] - cut) < Math.abs(p.data[edge * 3] - cut)) edge = i;
  for (const r of rows) for (const z of r.z) {
    p.data.push(r.x, r.y, z * s); n.data.push(r.n[0], r.n[1], 0); uv.data.push(w.getX(a) + (cut + way * r.s - q.getX(a)) * part.du, w.getY(a) + (z - za) * dv);
    for (const name of ['skinIndex', 'skinWeight']) if (part.at[name]) for (let c = 0; c < 4; c++) part.at[name].data.push(part.at[name].data[edge * 4 + c]);
  }
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < 2; j++) { const v = from + i * 3 + j, quad = [v, v + 3, v + 4, v, v + 4, v + 1]; part.index.push(...(way * s > 0 ? quad.reverse() : quad)); }
}
/** Wnetrze narty w miejscu pekniecia: drewniany rdzen, wlokna szkla, drzazgi roznej dlugosci, spod odklejonego pasa i gole drewno tam, skad sie oderwal. way: w ktora strone sterczy. */
function core(whole, cut, way, s, at, color) {
  const cross = section(whole, cut); if (!cross) return; const { low, high, near, far } = cross, k = styleOf(cut, s), n = 34, wide = far - near - 0.006, tall = high - low - 0.002, turn = k.seed + (way > 0 ? 0 : 50);
  const quad = (a, b, c, d, tint) => { for (const v of [a, b, c, a, c, d]) { at.push(...v); color.push(...tint); } };
  for (let i = 0; i < n; i++) {
    const z0 = near + 0.003 + (wide * i) / n, z1 = near + 0.003 + (wide * (i + 1)) / n, r = hash(i + turn * 17), glass = hash(i * 3 + turn) > 0.6, long = 0.012 + 0.15 * r ** 4 + (glass ? 0.014 : 0), y0 = low + 0.001 + (glass ? 0 : tall * 0.15 * hash(i + 5)), y1 = glass ? y0 + tall * 0.3 : low + tall * (0.75 + 0.25 * hash(i + 9));
    const base = cut + jag(z0, k) - way * 0.03, tip = cut + jag(z0, k) + way * long, bend = long * long * 2.2 * (hash(i + 23 + turn) - 0.4), mid = (y0 + y1) / 2 + 0.006 * (hash(i + 40) - 0.5) + bend, shade = 0.75 + 0.4 * hash(i + 71), tint = (glass ? GLASS : WOOD).map((v) => v * shade);
    const A = [base, y0, z0 * s], B = [base, y1, z0 * s], C = [base, y1, z1 * s], D = [base, y0, z1 * s], zm = ((z0 + z1) / 2 + 0.05 * long * (hash(i + 90) - 0.5)) * s, E = [tip, mid + 0.0008, zm], F = [tip, mid - 0.0008, zm];
    quad(B, C, E, E, tint); quad(A, D, F, F, tint.map((v) => v * 0.7)); quad(A, B, E, F, tint.map((v) => v * 0.85)); quad(D, C, E, F, tint.map((v) => v * 0.85));
  }
  const cloth = (rows, off, tint) => { for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < 2; j++) { const [a, b] = [rows[i], rows[i + 1]], v = (r, m) => [r.x - r.n[0] * off, r.y - r.n[1] * off, r.z[m] * s], g = 0.82 + 0.3 * hash(i * 7 + j + turn); quad(v(a, j), v(b, j), v(b, j + 1), v(a, j + 1), tint.map((c) => c * g)); } };
  if (k.owner === way) cloth(ribbon(cut, way, k, high, cross), 0.0012, GLASS);
  else { // po drugiej stronie pas nadruku zniknal: pod nim widac rdzen z wloknami
    const p = whole.attributes.position, top = (x) => { let y = high, best = 9; for (let i = 0; i < p.count; i++) { const d = Math.abs(p.getX(i) - x); if (d < best - 1e-6 || (d < best + 0.012 && p.getY(i) > y)) { best = Math.min(best, d); y = p.getY(i); } } return y; };
    const mid = (k.band[0] + k.band[1]) / 2, half = (k.band[1] - k.band[0]) / 2, STRIPS = 9, rows = []; let last = null;
    for (let i = 0; i < 9; i++) { const x = cut - way * (0.03 + (k.long * i) / 8), y = top(x); if (last !== null && Math.abs(y - last) > 0.005) break; last = y; rows.push({ x, y: y + 0.0014 }); } // plytka wiazania zatrzymuje oderwany pas
    for (let j = 0; j < STRIPS; j++) { // kazde wlokno puscilo w innym miejscu, wiec lata nie ma rownego konca
      const u = ((j + 0.5) / STRIPS) * 2 - 1, reach = rows.length - 1 - Math.round((1 - u * u) < 0.4 ? 3 : 2.6 * hash(j + turn)), z = (v) => (near + (far - near) * Math.max(0.02, Math.min(0.98, mid + v * half))) * s, z0 = z(u - 1 / STRIPS), z1 = z(u + 1 / STRIPS), tint = (hash(j * 3 + turn) > 0.55 ? GLASS : WOOD).map((c) => c * (0.7 + 0.45 * hash(j + 60 + turn)));
      for (let i = 0; i < reach; i++) { const [a, b] = [rows[i], rows[i + 1]], thin = i === reach - 1 ? 0.8 : 0, zm = (z0 + z1) / 2; quad([a.x, a.y, z0], [b.x, b.y, z0 + (zm - z0) * thin], [b.x, b.y, z1 + (zm - z1) * thin], [a.x, a.y, z1], tint); }
    }
  }
  if (hash(turn + 8) < 0.55) cloth(ribbon(cut, way, { ...k, band: [0.1, 0.9] }, low, cross, { long: 0.05 + 0.12 * hash(turn + 9), curl: 0.9, lift: -1 }), 0, SLIDE); // jezyk slizgu zwisa od spodu
}
const splinters = (at, color) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.computeVertexNormals(); return g; };

/** Kopia materialu skoczka. Tkanina ma w dodatkach tekstury, wiec nie moze isc przez zwykla kopie. */
export function copyOf(m) { const { userData, onBeforeCompile } = m; m.userData = {}; const c = m.clone(); m.userData = userData; c.userData = { cloth: userData.cloth }; c.onBeforeCompile = onBeforeCompile; return c; }

// Zanim narta peknie, kawalki maja po jednym zerowym trojkacie z tymi samymi atrybutami: karta sklada dla nich program przed skokiem (render.js, warm), a nie w klatce uderzenia
const NOTHING = splinters(Array(9).fill(0), Array(9).fill(1)), seed = (g) => { const s = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) s.setAttribute(name, new a.constructor(a.array.slice(0, 3 * a.itemSize), a.itemSize, a.normalized)); s.setIndex([0, 0, 0]); return s; };

/** Cienka kominiarka spod kasku: model nie ma pod nim czaszki, wiec bez niej glowa bylaby pusta. Brzeg idzie nad brwiami i schodzi za uszami w komin. */
function hood() {
  const AT = [-0.004, 1.716, 0], N = 40, M = 16, at = [], index = []; // srodek czaszki w pozie stojacej
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), front = Math.max(0, Math.min(1, (c + 0.05) / 0.75)), low = -0.15 + 0.142 * front * front * (3 - 2 * front), tall = 0.112, end = Math.acos(Math.max(-0.98, low / tall)), e = (j / M) * end, r = low < -tall && e > Math.PI / 2 ? 1 : Math.sin(e);
    const down = low < -tall ? (e < Math.PI / 2 ? Math.cos(e) * tall : (low * (e - Math.PI / 2)) / (end - Math.PI / 2)) : Math.cos(e) * tall, fold = 1 + 0.008 * Math.sin(a * 9 + e * 4) * Math.sin(e) ** 2;
    at.push(AT[0] + c * r * (c > 0 ? 0.101 : 0.094) * fold, AT[1] + down, AT[2] + s * r * 0.0815 * fold);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * (M + 1) + j, l = k + M + 1; index.push(k, k + 1, l, l, k + 1, l + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}

/** scene: wczytany model po pack(), rig: kosci. Kawalki musza istniec od razu, bo swiat ubiera materialy przy wczytaniu. */
export function createBreakage(scene, rig, cap = []) {
  const object = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }), made = new Map(); // made: gotowe czesci, klucz: narta i oba konce
  const skis = SKIS.map(([S, s]) => {
    const meshes = []; scene.traverse((o) => { if (o.isSkinnedMesh && o.skeleton.bones[0].name.startsWith(`ski_${S}`)) meshes.push(o); });
    const stubs = new THREE.Mesh(NOTHING, wood); stubs.visible = false; stubs.frustumCulled = false; stubs.receiveShadow = true;
    const rest = rig.bones.get(`ski_${S}_3`); // drzazgi siedza na narcie: uklad kosci sprowadzony do pozy stojacej
    stubs.matrixAutoUpdate = false; stubs.matrix.compose(rest.at, rest.q, new THREE.Vector3(1, 1, 1)).invert(); rest.bone.add(stubs);
    return { s, meshes, whole: meshes.map((m) => m.geometry), stubs };
  });
  const pieces = BITS.map((name, i) => {
    const ski = skis[i > 3 ? i - 4 : i >> 1], group = new THREE.Group(), body = new THREE.Group(); body.position.set(-CENTRE[0], -CENTRE[1], -CENTRE[2] * ski.s); group.add(body); group.visible = false; object.add(group);
    const parts = [...ski.meshes, null].map((m) => { const o = new THREE.Mesh(m ? seed(m.geometry) : NOTHING, m ? copyOf(m.material) : wood); if (m) o.name = m.material.name; o.castShadow = !!m && m.castShadow; o.receiveShadow = true; o.frustumCulled = false; body.add(o); return o; });
    return { group, parts, ski };
  });
  // kask: te same siatki co na glowie, tylko bez kosci
  const shell = new THREE.Group(), inner = new THREE.Group(); inner.position.set(...HEAD_AT).negate(); shell.add(inner); shell.visible = false; object.add(shell);
  const loose = cap.map((m) => { const o = new THREE.Mesh(m.geometry, copyOf(m.material)); o.name = m.name; o.castShadow = m.castShadow; o.receiveShadow = true; o.frustumCulled = false; o.renderOrder = m.renderOrder; inner.add(o); return o; });
  const under = new THREE.Mesh(hood(), new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.95, side: THREE.DoubleSide })), skull = rig.bones.get('head'); under.visible = false; under.frustumCulled = false; under.castShadow = under.receiveShadow = true;
  if (skull) { under.matrixAutoUpdate = false; under.matrix.compose(skull.at, skull.q, new THREE.Vector3(1, 1, 1)).invert(); skull.bone.add(under); }
  const chips = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wood, CHIPS), tint = new THREE.Color(); chips.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(chips.geometry.attributes.position.count * 3).fill(1), 3)); chips.visible = false; chips.frustumCulled = false; object.add(chips);
  for (let i = 0; i < CHIPS; i++) chips.setColorAt(i, tint.setRGB(...(i % 3 ? WOOD : GLASS).map((v) => v * (0.8 + 0.5 * hash(i + 3)))));
  let shown = '', plan = null, queue = []; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), axis = new THREE.Vector3(), size = new THREE.Vector3(), at = new THREE.Vector3();
  const keyOf = (k, lo, hi) => `${k}|${lo?.toFixed(3) ?? ''}|${hi?.toFixed(3) ?? ''}`, drop = () => { for (const list of made.values()) for (const g of list) g.dispose(); made.clear(); };
  /** Czesc narty k od lo do hi: siatki w kolejnosci materialow i drzazgi na koncu. Po jednej siatce na krok, bo cala czesc naraz to kilka ms. */
  function* carve(k, lo, hi) {
    const { s, whole, meshes } = skis[k], base = meshes.findIndex((o) => o.material.name !== 'ski_top'), ends = [[lo, -1], [hi, 1]].filter(([cut]) => cut !== null), bits = [[], []];
    const list = []; for (const [i, g] of whole.entries()) { const d = slice(g, lo, hi, s); if (i !== base) for (const [cut, way] of ends) { const cross = section(whole[base], cut); if (cross) peel(d, g, cut, way, s, cross); } list.push(close(d)); yield; }
    for (const [cut, way] of ends) { core(whole[base], cut, way, s, ...bits); } list.push(splinters(...bits)); return list;
  }
  let job = null; // czesc w trakcie robienia
  const begin = (p) => { job = { key: keyOf(...p), work: carve(...p) }; }, advance = () => { const { done, value } = job.work.next(); if (done) { made.set(job.key, value); job = null; } };
  /** Gotowa czesc, teraz. Raz zbudowana czeka na nastepne uzycie. */
  function part(...p) { const key = keyOf(...p); if (!made.has(key)) { if (job?.key !== key) begin(p); while (job) advance(); } return made.get(key); }
  /** Czego trzeba, gdy narta k peknie tak, jak mowi broken: [czesc przy bucie, przod, tyl, dziob]. */
  const partsOf = (k, broken) => { const [tip, tail, nose] = [broken[k * 2], broken[k * 2 + 1], broken[4 + k]]; return [[tail || null, tip || null], tip && [tip, nose || null], tail && [null, tail], nose && [nose, null]]; };
  /** Nowy plan: przycinanie rozklada sie na klatki, po jednej siatce, wiec w chwili uderzenia nic juz nie powstaje. */
  function ready(cracks) {
    if (cracks === plan) { while (!job && queue.length) { const next = queue.shift(); if (!made.has(keyOf(...next))) begin(next); } if (job) advance(); return; }
    plan = cracks; job = null; if (!shown.length) drop(); queue = []; if (!cracks) return;
    for (const k of [0, 1]) { const c = cracks.cut, seen = new Set(); for (const way of [[1, 0, 0], [1, 0, 1], [1, 1, 1]]) { const broken = c.map((v, i) => v * way[i > 3 ? 2 : i % 2]); for (const p of partsOf(k, broken)) if (p && !seen.has(keyOf(k, ...p))) { seen.add(keyOf(k, ...p)); queue.push([k, ...p]); } } }
  }
  function build(broken) {
    skis.forEach((ski, k) => {
      const [foot, ...loose] = partsOf(k, broken), hurt = foot.some((v) => v !== null), own = hurt ? part(k, ...foot) : ski.whole; ski.meshes.forEach((o, i) => { o.geometry = own[i]; }); ski.stubs.visible = hurt; if (hurt) ski.stubs.geometry = own.at(-1);
      loose.forEach((p, i) => { const { group, parts } = pieces[i > 1 ? 4 + k : k * 2 + i]; group.visible = !!p; if (!p) return; const list = part(k, ...p); parts.forEach((o, n) => { o.geometry = list[n]; if (ski.meshes[n]) o.material.map = ski.meshes[n].material.map; }); }); // nadruk tych nart, ktore skoczek ma teraz na nogach
    });
  }
  /** Wiory: leca z miejsca pierwszego pekniecia lukiem i po dwoch sekundach ida pod snieg. Licza sie z czasu od pekniecia, wiec powtorka daje to samo. */
  function spray(f, x, y) {
    const s = f.snap, t = s ? f.t - s.t : -1; chips.visible = t >= 0 && t < 2.2; if (!chips.visible) return;
    for (let i = 0; i < CHIPS; i++) {
      const [a, b, c, d] = [1, 2, 3, 4].map((k) => hash(i * 5.3 + k * 1.9 + (s.x % 13))), long = 0.012 + 0.07 * a ** 3; at.set(s.x - x + (a - 0.3) * 0.5 + (s.vx * (0.45 + 0.4 * b) + 3 * (c - 0.5)) * t, s.y - y + (1.4 + 4.6 * d) * t + s.vy * 0.5 * t - 4.9 * t * t, s.z + (b - 0.5) * 0.5 + 5 * (c - 0.5) * t);
      chips.setMatrixAt(i, m.compose(at, q.setFromAxisAngle(axis.set(a - 0.5, b - 0.5, c - 0.5).normalize(), (6 + 22 * d) * t + i), size.set(long, 0.0015 + 0.002 * b, 0.002 + 0.007 * c)));
    }
    chips.instanceMatrix.needsUpdate = true;
  }
  return {
    object, ready,
    /** f: migawka. Kawalki stoja wzgledem (x, y) skoku, tak jak punkty ciala. */
    place(f) {
      const fall = f?.fall, broken = fall?.broken ?? [0, 0, 0, 0, 0, 0], key = broken.some(Boolean) ? broken.map((v) => v.toFixed(3)).join() : ''; ready(f?.cracks ?? null); if (key !== shown) { shown = key; build(broken); }
      if (fall?.bits) pieces.forEach(({ group }, i) => { if (!group.visible) return; const b = fall.bits, j = i * 7; group.position.set(b[j], b[j + 1], b[j + 2]); group.quaternion.set(b[j + 3], b[j + 4], b[j + 5], b[j + 6]).normalize(); });
      const off = fall?.cap; if (off) { if (!shell.visible) loose.forEach((o, i) => { o.material.map = cap[i].material.map; o.material.blendColor?.copy(cap[i].material.blendColor); }); shell.position.set(off[0], off[1], off[2]); shell.quaternion.set(off[3], off[4], off[5], off[6]).normalize(); } shell.visible = under.visible = !!off;
      if (fall?.snap) spray(fall, f.x, f.y); else chips.visible = false;
    },
    get capless() { return shell.visible; },
    get under() { return under; },
    dispose() { drop(); chips.dispose(); },
  };
}
