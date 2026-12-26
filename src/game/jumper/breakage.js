// Zlamane narty: siatka narty zostaje przycieta w miejscu pekniecia, a kawalek, ktory odpadl, leci osobno wedlug migawki (core/wreck.js).
import * as THREE from 'three';
import { BITS } from '../../core/wreck.js';

const SKIS = [['L', -1], ['R', 1]], CENTRE = [0.1, 0.012, 0.12]; // srodek narty w pozie stojacej, ten sam co w ragdoll.js
const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
/** Poszarpany brzeg: laminat peka zebami, a wzdluz krawedzi stalowej najkrocej. */
const jag = (z, seed) => { const k = (Math.abs(z) - 0.06) / 0.12 * 9 + seed * 7, i = Math.floor(k), f = k - i; return 0.05 * (hash(i + seed * 31) * (1 - f) + hash(i + 1 + seed * 31) * f - 0.5); };

/** Czesc siatki miedzy lo i hi (m, os narty). Wierzcholki tuz za pekniciem wracaja na jego brzeg razem ze swoim miejscem na nadruku. */
function slice(whole, lo, hi, seed) {
  const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(whole.attributes)) g.setAttribute(n, a.clone());
  const p = g.attributes.position, uv = g.attributes.uv, index = whole.index, out = [], limit = (z) => [lo === null ? -9 : lo + jag(z, seed), hi === null ? 9 : hi + jag(z, seed)];
  let a = 0, b = 0; for (let i = 1; i < p.count; i++) { if (p.getX(i) < p.getX(a)) a = i; if (p.getX(i) > p.getX(b)) b = i; }
  const du = uv ? (uv.getX(b) - uv.getX(a)) / (p.getX(b) - p.getX(a)) : 0, x = Float32Array.from({ length: p.count }, (_, i) => p.getX(i)), side = (i) => { const [l, h] = limit(p.getZ(i)); return x[i] < l ? -1 : x[i] > h ? 1 : 0; };
  for (let i = 0; i < index.count; i += 3) { const t = [index.getX(i), index.getX(i + 1), index.getX(i + 2)], s = t.map(side); if (s.some((v) => !v) || (s.includes(-1) && s.includes(1))) out.push(...t); }
  for (let i = 0; i < p.count; i++) { const s = side(i); if (!s) continue; const to = limit(p.getZ(i))[s < 0 ? 0 : 1]; p.setX(i, to); if (uv) uv.setX(i, uv.getX(i) + (to - x[i]) * du); }
  g.setIndex(out); return g;
}
/** Wnetrze narty w miejscu pekniecia: drewniany rdzen, wlokna szkla i drzazgi roznej dlugosci. way: w ktora strone sterczy. */
function core(whole, cut, way, side, seed) {
  const p = whole.attributes.position; let low = 9, high = -9, near = 9, far = -9;
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - cut) < 0.06) { low = Math.min(low, p.getY(i)); high = Math.max(high, p.getY(i)); near = Math.min(near, Math.abs(p.getZ(i))); far = Math.max(far, Math.abs(p.getZ(i))); }
  if (low > high) return null;
  const at = [], color = [], quad = (a, b, c, d, k) => { for (const v of [a, b, c, a, c, d]) { at.push(...v); color.push(...k); } }, n = 26, wide = far - near - 0.006, tall = high - low - 0.002;
  for (let i = 0; i < n; i++) {
    const z0 = near + 0.003 + (wide * i) / n, z1 = near + 0.003 + (wide * (i + 1)) / n, r = hash(i + seed * 17), glass = hash(i * 3 + seed) > 0.62, long = 0.012 + 0.075 * r ** 3 + (glass ? 0.012 : 0), y0 = low + 0.001 + (glass ? 0 : tall * 0.15 * hash(i + 5)), y1 = glass ? y0 + tall * 0.3 : low + tall * (0.75 + 0.25 * hash(i + 9));
    const base = cut + jag(z0, seed) - way * 0.03, tip = cut + jag(z0, seed) + way * long, mid = (y0 + y1) / 2 + 0.006 * (hash(i + 40) - 0.5), shade = 0.75 + 0.4 * hash(i + 71), k = (glass ? [0.78, 0.8, 0.74] : [0.6, 0.41, 0.22]).map((v) => v * shade), A = [base, y0, z0 * side], B = [base, y1, z0 * side], C = [base, y1, z1 * side], D = [base, y0, z1 * side], zm = ((z0 + z1) / 2) * side, E = [tip, mid + 0.0008, zm], F = [tip, mid - 0.0008, zm];
    quad(B, C, E, E, k); quad(A, D, F, F, k.map((v) => v * 0.7)); quad(A, B, E, F, k.map((v) => v * 0.85)); quad(D, C, E, F, k.map((v) => v * 0.85));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.computeVertexNormals(); return g;
}

/** Kopia materialu skoczka. Tkanina ma w dodatkach tekstury, wiec nie moze isc przez zwykla kopie. */
export function copyOf(m) { const { userData, onBeforeCompile } = m; m.userData = {}; const c = m.clone(); m.userData = userData; c.userData = { cloth: userData.cloth }; c.onBeforeCompile = onBeforeCompile; return c; }

/** scene: wczytany model po pack(), rig: kosci. Kawalki musza istniec od razu, bo swiat ubiera materialy przy wczytaniu. */
export function createBreakage(scene, rig) {
  const object = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }), mine = [];
  const skis = SKIS.map(([S, s]) => {
    const meshes = []; scene.traverse((o) => { if (o.isSkinnedMesh && o.skeleton.bones[0].name.startsWith(`ski_${S}`)) meshes.push(o); });
    const stubs = new THREE.Mesh(new THREE.BufferGeometry(), wood); stubs.visible = false; stubs.frustumCulled = false; stubs.receiveShadow = true;
    const rest = rig.bones.get(`ski_${S}_3`); // drzazgi siedza na narcie: uklad kosci sprowadzony do pozy stojacej
    stubs.matrixAutoUpdate = false; stubs.matrix.compose(rest.at, rest.q, new THREE.Vector3(1, 1, 1)).invert(); rest.bone.add(stubs);
    return { s, meshes, whole: meshes.map((m) => m.geometry), stubs };
  });
  const pieces = BITS.map((name, i) => {
    const ski = skis[i >> 1], group = new THREE.Group(), body = new THREE.Group(); body.position.set(-CENTRE[0], -CENTRE[1], -CENTRE[2] * ski.s); group.add(body); group.visible = false; object.add(group);
    const parts = [...ski.meshes, null].map((m) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), m ? copyOf(m.material) : wood); if (m) o.name = m.material.name; o.castShadow = !!m && m.castShadow; o.receiveShadow = true; o.frustumCulled = false; body.add(o); return o; });
    return { group, parts };
  });
  let shown = '';
  const drop = () => { for (const g of mine) g.dispose(); mine.length = 0; }, own = (g) => { if (g) mine.push(g); return g; };
  function build(broken) {
    drop(); let any = false;
    skis.forEach((ski, k) => {
      const [tip, tail] = [broken[k * 2], broken[k * 2 + 1]], seed = k + 1; ski.meshes.forEach((m, i) => { m.geometry = tip || tail ? own(slice(ski.whole[i], tail || null, tip || null, seed)) : ski.whole[i]; });
      const ends = [tip && core(ski.whole[0], tip, 1, ski.s, seed), tail && core(ski.whole[0], tail, -1, ski.s, seed)].filter(Boolean); ski.stubs.visible = ends.length > 0; any ||= !!(tip || tail);
      if (ends.length) { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) g.setAttribute(n, new THREE.Float32BufferAttribute(ends.flatMap((e) => [...e.attributes[n].array]), 3)); for (const e of ends) e.dispose(); ski.stubs.geometry = own(g); }
      [tip, tail].forEach((cut, end) => {
        const { group, parts } = pieces[k * 2 + end]; group.visible = !!cut; if (!cut) return;
        parts.forEach((o, i) => { o.geometry = own(i < ski.meshes.length ? slice(ski.whole[i], end ? null : cut, end ? cut : null, seed) : core(ski.whole[0], cut, end ? 1 : -1, ski.s, seed + 3)) ?? o.geometry; });
      });
    });
    return any;
  }
  return {
    object,
    /** fall: upadek z migawki albo nic. Kawalki stoja wzgledem (x, y) skoku, tak jak punkty ciala. */
    place(fall) {
      const broken = fall?.broken ?? [0, 0, 0, 0], key = broken.map((v) => v.toFixed(3)).join(); if (key !== shown) { shown = key; build(broken); }
      if (fall?.bits) pieces.forEach(({ group }, i) => { if (!group.visible) return; const b = fall.bits, j = i * 7; group.position.set(b[j], b[j + 1], b[j + 2]); group.quaternion.set(b[j + 3], b[j + 4], b[j + 5], b[j + 6]).normalize(); });
    },
    dispose: drop,
  };
}
