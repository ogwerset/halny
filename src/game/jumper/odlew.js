// Odlew: caly skoczek w jednej siatce, bez nadrukow i materialow. Rysuje sie jednym wywolaniem zamiast kilkunastoma, a wystarcza tam, gdzie widac sam ksztalt: w cieniu i w duchu.
import * as THREE from 'three';
import { isLite } from '../world/night/lit.js';

/** Szkielety czesci zlozone w jeden: kazda kosc raz. */
function skeletonOf(meshes) {
  const at = new Map(), inverses = [];
  for (const { skeleton } of meshes) skeleton.bones.forEach((b, i) => { if (!at.has(b)) { at.set(b, at.size); inverses.push(skeleton.boneInverses[i]); } });
  return { at, skeleton: new THREE.Skeleton([...at.keys()], inverses) };
}

/**
 * meshes: czesci po pack(), levels: ktore poziomy z lod.js maja wejsc, od najgestszego. normals: czy odlew bedzie oswietlony (cien ich nie potrzebuje).
 * Bierze tylko te wierzcholki, ktorych uzywaja wybrane poziomy: z 46 tysiecy zostaje kilka. geometry.userData.levels: zakresy listy w tej samej kolejnosci.
 */
export function castGeometry(meshes, levels, normals = false, folds = true) {
  const { at, skeleton } = skeletonOf(meshes), names = folds ? [...new Set(meshes.flatMap((m) => Object.keys(m.morphTargetDictionary ?? {})))] : [], out = { position: [], normal: [], skinIndex: [], skinWeight: [] }, bends = names.map(() => ({ position: [], normal: [] })), lists = levels.map(() => []); let n = 0;
  for (const m of meshes) {
    const { attributes: a, index, morphAttributes: morph, userData } = m.geometry, own = new Map(), put = (to, from, i, size) => { for (let k = 0; k < size; k++) to.push(from ? from.getComponent(i, k) : 0); };
    levels.forEach((l, k) => { const [from, count] = userData.levels[l]; for (let i = from; i < from + count; i++) { const v = index.array[i]; if (!own.has(v)) own.set(v, n + own.size); lists[k].push(own.get(v)); } });
    for (const v of own.keys()) {
      put(out.position, a.position, v, 3); if (normals) put(out.normal, a.normal, v, 3); put(out.skinWeight, a.skinWeight, v, 4); for (let k = 0; k < 4; k++) out.skinIndex.push(at.get(m.skeleton.bones[a.skinIndex.getComponent(v, k)]));
      names.forEach((name, b) => { const i = m.morphTargetDictionary?.[name]; put(bends[b].position, i === undefined ? null : morph.position[i], v, 3); if (normals) put(bends[b].normal, i === undefined ? null : morph.normal?.[i], v, 3); });
    }
    n += own.size;
  }
  const g = new THREE.BufferGeometry(), float = (list) => new THREE.Float32BufferAttribute(list, 3);
  g.setAttribute('position', float(out.position)); if (normals) g.setAttribute('normal', float(out.normal)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(out.skinIndex, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(out.skinWeight, 4));
  if (names.length) { g.morphTargetsRelative = true; g.morphAttributes.position = bends.map((b) => float(b.position)); if (normals) g.morphAttributes.normal = bends.map((b) => float(b.normal)); }
  const long = []; let from = 0; for (const l of lists) { long.push([from, l.length]); from += l.length; } g.setIndex(new THREE.Uint16BufferAttribute(lists.flat(), 1)); g.userData.levels = long;
  return { geometry: g, skeleton, names };
}

/** Siatka z odlewu, podpieta pod te same kosci i faldy co czesci, z ktorych powstala. */
export function createCast(meshes, material, levels, normals) {
  const { geometry, skeleton, names } = castGeometry(meshes, levels, normals), one = new THREE.SkinnedMesh(geometry, material);
  one.name = 'odlew'; one.frustumCulled = false; one.bind(skeleton, meshes[0].bindMatrix); one.morphTargetDictionary = Object.fromEntries(names.map((n, i) => [n, i])); one.morphTargetInfluences = names.map(() => 0);
  meshes[0].parent.add(one); return one;
}

let mould = null; // odlew ducha: jedna geometria dla wszystkich, wiec tylko pierwszy sklada ja z czesci
/**
 * Duch: ten sam ksztalt w jednej siatce, bez fald i bez gestej siatki: przez swiecaca sylwetke i tak ich nie widac, a karta liczy kilka tysiecy wierzcholkow zamiast siedemnastu razy czternascie poprawek.
 * model: swieza kopia modelu, parts(): jego czesci po pack(). Kosci kazda kopia ma swoje, w tej samej kolejnosci.
 */
export function castGhost(model, parts, lod) {
  const nodes = []; model.traverse((o) => { if (!o.isMesh) nodes.push(o); }); const meshes = () => { const list = []; model.traverse((o) => { if (o.isMesh) list.push(o); }); return list; };
  if (!mould) { const from = parts().filter((m) => m.visible), { geometry, skeleton } = castGeometry(from, [2, 3], true, false), [a, b] = geometry.userData.levels; geometry.userData.levels = [a, a, a, b]; mould = { geometry, bones: skeleton.bones.map((x) => nodes.indexOf(x)), inverses: skeleton.boneInverses, bind: from[0].bindMatrix.clone(), under: nodes.indexOf(from[0].parent) }; for (const m of from) m.geometry.dispose(); }
  const one = new THREE.SkinnedMesh(mould.geometry, new THREE.MeshBasicMaterial()); one.name = 'odlew'; one.frustumCulled = false; one.bind(new THREE.Skeleton(mould.bones.map((i) => nodes[i]), mould.inverses), mould.bind);
  for (const m of meshes()) m.removeFromParent(); nodes[mould.under].add(one); lod.use(one); return one;
}

/**
 * Cien skoczka: na obrazie odlewu nie ma, jest tylko w mapach cienia. -> { whole(on) }: gdy brakuje czegos z calosci (peknieta narta, zgubiony kask, kamera z oczu), cien rzucaja znow osobne czesci.
 * Poziomy te same, co osobno: najlzejszy, a na niskiej i sredniej jakosci jeszcze lzejszy.
 */
export function createShadeCast(meshes) {
  const parts = meshes.filter((m) => m.castShadow && m.visible), cast = createCast(parts, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), [2, 3], false), { levels } = cast.geometry.userData; let now = false;
  cast.onBeforeRender = (renderer, scene, camera, geometry) => geometry.setDrawRange(0, 0);
  cast.onBeforeShadow = (renderer, object, camera, shadowCamera, geometry) => geometry.setDrawRange(...levels[isLite() ? 1 : 0]);
  const whole = (on) => { if (on === now) return; now = on; cast.castShadow = cast.visible = on; for (const m of parts) m.castShadow = !on; };
  whole(true); return { cast, whole };
}
