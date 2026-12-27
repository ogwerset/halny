// Lzejszy skoczek na daleki kadr i do cienia: te same wierzcholki, tylko mniej trojkatow. Po kazdej zmianie skoczek.glb: node tools/lod-skoczek.mjs, a potem node tools/paczka.mjs
// Uproszczenie liczy meshoptimizer (MIT), ktory jest w paczce Three.js. Wynik: tools/blender/wynik/lod.bin, uklad opisuje src/game/jumper/lod.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as M } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { keyOf, SHARES, write } from '../src/game/jumper/lod.js';

const DIR = new URL('blender/wynik/', import.meta.url), KEEP = { skin: 0.55, ski_base: 2.4, ski_top: 2.4, visor: 1.8 }, FLAT = /^(patch|label|goggles)/; // twarz jest pod goglami i kaskiem, narta musi miec czym sie wygiac, a naszywka zachowac ksztalt. Drobne czesci na poziomie 3 zostaja jak na 2, bo z pieciu trojkatow nie ma juz bryly
export function readGlb(file) {
  const json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12))), bin = 20 + file.readUInt32LE(12) + 8, TYPES = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const read = (i) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView], T = TYPES[a.componentType], n = SIZE[a.type], step = v.byteStride ?? n * T.BYTES_PER_ELEMENT, at = bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), out = new T(a.count * n); for (let k = 0; k < a.count; k++) out.set(new T(file.buffer.slice(file.byteOffset + at + k * step, file.byteOffset + at + k * step + n * T.BYTES_PER_ELEMENT)), k * n); return out; };
  return json.meshes.flatMap((m) => m.primitives.map((p) => ({ name: m.name, material: json.materials[p.material].name, index: read(p.indices), position: read(p.attributes.POSITION), normal: read(p.attributes.NORMAL), uv: p.attributes.TEXCOORD_0 === undefined ? null : read(p.attributes.TEXCOORD_0) })));
}
if (process.argv[1]?.endsWith('lod-skoczek.mjs')) {
  await M.ready; const parts = new Map(), sum = SHARES.map(() => 0); let all = 0;
  for (const { name, material, index, position, normal, uv } of readGlb(readFileSync(new URL('skoczek.glb', DIR)))) {
    const n = position.length / 3, wide = uv ? 5 : 3, attrs = new Float32Array(n * wide); for (let i = 0; i < n; i++) { attrs.set(normal.subarray(i * 3, i * 3 + 3), i * wide); if (uv) attrs.set(uv.subarray(i * 2, i * 2 + 2), i * wide + 3); }
    const levels = SHARES.map((share, l) => {
      const want = Math.max(4, Math.round((index.length / 3) * Math.min(1, (index.length < 600 ? Math.max(share, SHARES[1]) : share) * (FLAT.test(name) ? 2.6 : KEEP[material] ?? 1)))) * 3, [made, error] = M.simplifyWithAttributes(new Uint32Array(index), position, 3, attrs, wide, uv ? [0.25, 0.25, 0.25, 0.5, 0.5] : [0.25, 0.25, 0.25], null, Math.min(want, index.length), [0.04, 0.12, 0.2][l], ['Prune']);
      sum[l] += made.length / 3; process.stdout.write(`${l ? '' : `${name}/${material}`.padEnd(28)} ${index.length / 3} -> ${made.length / 3} (blad ${error.toFixed(3)})`); return Uint16Array.from(made);
    });
    process.stdout.write('\n'); all += index.length / 3; const key = keyOf(material, position, index.length); if (parts.has(key)) throw new Error(`Dwie takie same czesci: ${key}`); parts.set(key, levels);
  }
  const out = write(parts); writeFileSync(new URL('lod.bin', DIR), out); console.log(`razem ${all} -> ${sum.join(' i ')} trojkatow, ${(out.length / 1024).toFixed(0)} kB`);
}
