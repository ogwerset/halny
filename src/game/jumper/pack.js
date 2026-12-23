// Skleja czesci modelu o tym samym materiale i szkielecie. Model ma 37 czesci, a kazda rysuje sie trzy razy (obraz i dwa cienie).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const HEAD = new Set(['head', 'helmet', 'goggles', 'visor', 'strap', 'chinstrap']); // czego nie widac jego oczami
const FLAT = new Set(['visor', 'skin']); // zaslania je kask, wiec nie dokladaja nic do cienia
const under = (o, names) => { for (let up = o; up; up = up.parent) if (names.has(up.name)) return true; return false; };

/** Atrybut, ktorego czesc nie ma, a inne z jej grupy maja: kolor staje sie biela, uv zerem (tak samo widzi je shader bez atrybutu). */
function blank(name, { array, itemSize, normalized }, count) {
  const full = normalized ? 2 ** (8 * array.BYTES_PER_ELEMENT) - 1 : 1;
  return new THREE.BufferAttribute(new array.constructor(count * itemSize).fill(name === 'color' ? full : 0), itemSize, normalized);
}

/** Zwraca czesci glowy, zeby kamera z oczu skoczka mogla je schowac. */
export function pack(model) {
  const groups = new Map(), head = [];
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const hides = under(o, HEAD), key = `${o.skeleton.bones[0].uuid}|${o.material.name}|${hides}`;
    if (!groups.has(key)) groups.set(key, { hides, meshes: [] });
    groups.get(key).meshes.push(o);
  });
  for (const { hides, meshes } of groups.values()) {
    const [first] = meshes, all = Object.assign({}, ...meshes.map((m) => m.geometry.attributes));
    const parts = meshes.map((m) => {
      const g = m.geometry.clone();
      for (const n in all) if (!g.attributes[n]) g.setAttribute(n, blank(n, all[n], g.attributes.position.count));
      return g;
    });
    const one = new THREE.SkinnedMesh(mergeGeometries(parts), (meshes.find((m) => m.material.vertexColors) ?? first).material);
    one.name = first.material.name; one.bind(first.skeleton, first.bindMatrix); one.frustumCulled = false; one.receiveShadow = true; one.castShadow = !FLAT.has(one.name);
    first.parent.add(one);
    for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); }
    for (const g of parts) g.dispose();
    if (hides) head.push(one);
  }
  return { head };
}
