// Lzejszy skoczek: gdy na ekranie ma 200 pikseli, 80 tysiecy trojkatow jest mniejszych od piksela i karta liczy kazdy piksel po kilka razy.
// Lista trojkatow kazdej siatki ma cztery czesci: pelna, srednia, mala i najmniejsza, ktorej uzywa tylko niska i srednia jakosc. Wierzcholki, kosci i faldy sa te same, wiec przelaczenie to tylko inny zakres listy.
// Plik lod.bin robi tools/lod-skoczek.mjs: uint32 dlugosc opisu, opis JSON { klucz czesci: [ile indeksow na kazdym poziomie] }, potem indeksy uint16 po kolei.
import { isLite } from '../world/night/lit.js';

export const SHARES = [0.3, 0.14, 0.07]; // jaka czesc trojkatow zostaje na poziomie 1, 2 i 3
export const HIGH = [640, 280];       // px: nizszy skoczek dostaje poziom 1, a jeszcze nizszy 2
export const HIGH_LITE = [640, 340, 250]; // to samo na niskiej i sredniej jakosci, gdzie dochodzi poziom 3
const SLACK = 1.12;                   // z powrotem dopiero, gdy jest o tyle wiekszy: na granicy nic nie mruga
const TALL = 1.85;                    // m

/** Po czym poznac czesc modelu: nazwy z pliku zmienia po drodze wczytywanie. */
export const keyOf = (material, position, count) => [material, position.length / 3, count, ...position.slice(0, 3)].map((v) => (typeof v === 'number' ? +v.toFixed(4) : v)).join('|');

export function write(parts) {
  const about = new TextEncoder().encode(JSON.stringify(Object.fromEntries([...parts].map(([key, levels]) => [key, levels.map((l) => l.length)])))), pad = about.length % 2, lists = [...parts.values()].flat(), size = lists.reduce((n, l) => n + l.length, 0), out = new Uint8Array(4 + about.length + pad + size * 2), view = new DataView(out.buffer);
  view.setUint32(0, about.length, true); out.set(about, 4); let at = 4 + about.length + pad;
  for (const list of lists) for (const v of list) { view.setUint16(at, v, true); at += 2; }
  return out;
}
/** -> Map klucz -> [indeksy poziomu 1, indeksy poziomu 2] */
export function read(buffer) {
  const view = new DataView(buffer), long = view.getUint32(0, true), about = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, long))), all = new Uint16Array(buffer, 4 + long + (long % 2)); let at = 0;
  return new Map(Object.entries(about).map(([key, sizes]) => [key, sizes.map((n) => all.subarray(at, at += n))]));
}

/** Dokleja do polaczonej siatki krotsze listy. parts: siatki w kolejnosci sklejenia, lods: read(). Czesc bez krotszej listy zostaje pelna. */
export function extend(geometry, parts, lods, material) {
  const full = geometry.index.array, lists = SHARES.map(() => []); let from = 0;
  for (const g of parts) {
    const small = lods?.get(keyOf(material, g.attributes.position.array, g.index.count)) ?? null;
    SHARES.forEach((_, l) => { for (const v of small?.[l] ?? g.index.array) lists[l].push(v + from); }); from += g.attributes.position.count;
  }
  const all = new full.constructor(full.length + lists.reduce((n, l) => n + l.length, 0)), levels = [[0, full.length]]; all.set(full); let at = full.length;
  for (const l of lists) { all.set(l, at); levels.push([at, l.length]); at += l.length; }
  geometry.index.array = all; geometry.index.count = all.length; geometry.userData.levels = levels; geometry.setDrawRange(...levels[0]);
}

/** Wybiera poziom osobno dla kazdego rysowania: z wysokosci skoczka na obrazie, a do cienia zawsze najlzejszy z dozwolonych. root: gdzie stoi skoczek. */
export function createLod(root) {
  let level = 0, eye = null, frame = -1;
  const pick = (renderer, camera) => {
    if (camera === eye && renderer.info.render.frame === frame) return level; eye = camera; frame = renderer.info.render.frame;
    const { x, y, z } = root.position, at = camera.position, high = renderer.getRenderTarget()?.height ?? renderer.domElement.height, tall = (TALL * camera.projectionMatrix.elements[5] * high) / 2 / Math.max(0.1, Math.hypot(at.x - x, at.y - y - 0.9, at.z - z));
    const need = (slack) => (isLite() ? HIGH_LITE : HIGH).filter((h) => tall < h * slack).length; return (level = Math.max(need(1), Math.min(level, need(SLACK))));
  };
  return {
    get level() { return level; },
    /** Podpina wybor pod siatke po extend(). */
    use(mesh) {
      const { levels } = mesh.geometry.userData; if (!levels) return;
      mesh.onBeforeRender = (renderer, scene, camera, geometry) => geometry.setDrawRange(...levels[pick(renderer, camera)]);
      mesh.onBeforeShadow = (renderer, object, camera, shadowCamera, geometry) => geometry.setDrawRange(...levels[isLite() ? 3 : 2]);
    },
  };
}
