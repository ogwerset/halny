// Skleja czesci modelu o tym samym materiale i szkielecie. Model ma ponad 40 czesci, a kazda rysuje sie trzy razy (obraz i dwa cienie).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { extend } from './lod.js';

const HEAD = new Set(['head', 'gaiter', 'helmet', 'goggles', 'visor', 'label', 'chinstrap', 'buckle', 'bare']); // czego nie widac jego oczami
const CAP = new Set(['helmet', 'goggles', 'visor', 'label', 'chinstrap', 'buckle']); // co odlatuje razem z kaskiem
const BARE = new Set(['bare']); // cala glowa ze skora, tylko gdy nie ma kasku: wtedy zastepuje twarz
const FLAT = new Set(['visor', 'skin', 'ski_top']); // zaslania je kask albo slizg, wiec nie dokladaja nic do cienia
const under = (o, names) => { for (let up = o; up; up = up.parent) if (names.has(up.name)) return true; return false; };

/** Atrybut, ktorego czesc nie ma, a inne z jej grupy maja: kolor staje sie biela, uv zerem (tak samo widzi je shader bez atrybutu). */
function blank(name, { array, itemSize, normalized }, count) {
  const full = normalized ? 2 ** (8 * array.BYTES_PER_ELEMENT) - 1 : 1;
  return new THREE.BufferAttribute(new array.constructor(count * itemSize).fill(name === 'color' ? full : 0), itemSize, normalized);
}

/** Kazda czesc dostaje komplet poprawek calej grupy (names), a te, ktorych nie ma, sa zerowe: buty bez fald i rekawice z samym chwytem daja sie wtedy skleic z kombinezonem. */
function still(g, own, names, like) {
  const mine = g.morphAttributes; g.morphAttributes = {}; g.morphTargetsRelative = like.morphTargetsRelative;
  for (const key in like.morphAttributes) {
    const [a] = like.morphAttributes[key];
    g.morphAttributes[key] = names.map((n) => (own && n in own && mine[key]?.[own[n]]) || new THREE.BufferAttribute(new a.array.constructor(g.attributes.position.count * a.itemSize), a.itemSize, a.normalized));
  }
}

/** Ksztalty gogli leza w modelu jako klucze (glowa.py). Gra nie zmienia ich w ruchu, wiec nie ida na karte: wychodza z klatki, a wybrany wpisuje sie prosto w punkty siatki. -> { nazwa: [przesuniecia, zmiany kierunku] } albo null */
const FORM = 'gogle_';
function formsOf(m) {
  const names = Object.keys(m.morphTargetDictionary ?? {}).filter((n) => n.startsWith(FORM)); if (!names.length) return null;
  const { position, normal } = m.geometry.morphAttributes, out = Object.fromEntries(names.map((n) => { const i = m.morphTargetDictionary[n]; return [n.slice(FORM.length), [position[i], normal?.[i]]]; }));
  delete m.morphTargetDictionary; delete m.morphTargetInfluences; return out;
}

/** lods: krotsze listy trojkatow (lod.js), lod: kto wybiera miedzy nimi. Zwraca czesci glowy, zeby kamera z oczu skoczka mogla je schowac, z nich osobno kask (cap), a poza nimi gola glowe (bald), ktora zastepuje twarz, gdy kask odleci. all: wszystkie czesci, form(nazwa): ksztalt gogli, bez nazwy zwykly */
export function pack(model, lods, lod) {
  const groups = new Map(), head = [], cap = [], bald = [], all = [], forms = [], shared = new Map(); // shared: czesci na tych samych kosciach maja wspolny szkielet, wiec w klatce liczy sie i idzie na karte raz, a nie jedenascie razy
  const boned = (s) => { const key = s.bones.map((b) => b.uuid).join(), known = shared.get(key); if (known?.boneInverses.every((m, i) => m.equals(s.boneInverses[i]))) return known; if (!known) shared.set(key, s); return s; };
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const hides = o.material.name === 'skin' || under(o, HEAD), loose = under(o, CAP), bare = under(o, BARE), key = `${o.skeleton.bones[0].uuid}|${o.material.name}|${hides}|${loose}|${bare}`;
    if (!groups.has(key)) groups.set(key, { hides, loose, bare, meshes: [] });
    groups.get(key).meshes.push(o);
  });
  for (const { hides, loose, bare, meshes } of groups.values()) {
    const shapes = meshes.map(formsOf), [first] = meshes, folded = meshes.filter((m) => m.morphTargetDictionary), names = [...new Set(folded.flatMap((m) => Object.keys(m.morphTargetDictionary)))], every = Object.assign({}, ...meshes.map((m) => m.geometry.attributes));
    const parts = meshes.map((m) => {
      const g = m.geometry.clone(); if (shapes[meshes.indexOf(m)]) { g.morphAttributes = {}; g.morphTargetsRelative = false; }
      for (const n in every) if (!g.attributes[n]) g.setAttribute(n, blank(n, every[n], g.attributes.position.count));
      if (names.length) still(g, m.morphTargetDictionary, names, folded[0].geometry);
      return g;
    });
    const one = new THREE.SkinnedMesh(mergeGeometries(parts), (meshes.find((m) => m.material.vertexColors) ?? first).material);
    one.name = first.material.name; one.bind(boned(first.skeleton), first.bindMatrix); all.push(one); one.frustumCulled = false; one.receiveShadow = true; one.castShadow = (bare || !FLAT.has(one.name)) && !(hides && one.name === 'boots'); // ramka gogli tez jest w cieniu kasku
    if (one.name === 'visor') one.renderOrder = 1; // jasna szyba przepuszcza twarz, wiec rysuje sie po niej
    extend(one.geometry, parts, lods, first.material.name); lod.use(one);
    { let from = 0; parts.forEach((g, i) => { if (shapes[i]) forms.push({ to: one.geometry.attributes, from, base: [g.attributes.position.array.slice(), g.attributes.normal.array.slice()], sets: shapes[i] }); from += g.attributes.position.count; }); }
    if (names.length) { one.morphTargetDictionary = Object.fromEntries(names.map((n, i) => [n, i])); one.morphTargetInfluences = names.map(() => 0); }
    first.parent.add(one);
    for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); }
    for (const g of parts) g.dispose();
    if (bare) { bald.push(one); one.visible = false; } else { if (hides) head.push(one); if (loose) cap.push(one); }
  }
  const form = (name) => {
    for (const { to, from, base, sets } of forms) ['position', 'normal'].forEach((key, k) => { const add = sets[name]?.[k]; if (add) for (let i = 0; i < add.count; i++) to[key].setXYZ(from + i, base[k][i * 3] + add.getX(i), base[k][i * 3 + 1] + add.getY(i), base[k][i * 3 + 2] + add.getZ(i)); else to[key].array.set(base[k], from * 3); to[key].needsUpdate = true; });
  };
  return { head, cap, bald, all, form };
}
