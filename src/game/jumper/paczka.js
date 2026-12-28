// Skoczek w paczce: ten sam model co z Blendera, tylko cztery razy lzejszy do pobrania. Robi ja tools/paczka.mjs z tools/blender/wynik/.
// Wspolrzedne i kierunki sa zaokraglone do siatki (STEP), zapisane jako roznice i scisniete zwyklym deflate, ktory przegladarka umie sama. Po rozpakowaniu powstaje zwykly GLB, wiec reszta gry o paczce nie wie.
import { read, write } from './lod.js';

/** Na ile czesci dzieli sie jednostka: metr polozenia (blad do 0,03 mm), kierunek powierzchni, polozenie na teksturze i poprawki fald. */
export const STEP = { POSITION: 16384, NORMAL: 1023, TEXCOORD: 16384, dPOSITION: 8192, dNORMAL: 1024 };
const BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

/** Ktore bajty modelu jak sie zapisuje: [{ how, at, n, wide }] po kolei wedlug rodzaju. Paczka i gra licza to z tego samego opisu GLB. */
function plan({ meshes, accessors, bufferViews }) {
  const parts = new Map(), add = (how, view, offset, type, n, wide) => { const at = (bufferViews[view].byteOffset ?? 0) + (offset ?? 0); if (bufferViews[view].byteStride) throw new Error('Przeplatanych danych paczka nie zna'); if (!parts.has(at)) parts.set(at, { how, at, n, wide, size: BYTES[type] * n * wide }); };
  const take = (how, i) => {
    const a = accessors[i], wide = WIDE[a.type], s = a.sparse; if (a.bufferView !== undefined) add(how, a.bufferView, a.byteOffset, a.componentType, a.count, wide);
    if (s) { add(BYTES[s.indices.componentType] === 2 ? 'short' : 'raw', s.indices.bufferView, s.indices.byteOffset, s.indices.componentType, s.count, 1); add(how, s.values.bufferView, s.values.byteOffset, a.componentType, s.count, wide); }
  };
  for (const m of meshes) for (const p of m.primitives) {
    for (const [k, i] of Object.entries(p.attributes)) { const { componentType: type } = accessors[i], name = k.split('_')[0]; take(type === 5121 ? 'byte' : type === 5126 && STEP[name] ? name : 'raw', i); }
    take(accessors[p.indices].componentType === 5123 ? 'index' : 'raw', p.indices);
    for (const t of p.targets ?? []) for (const [k, i] of Object.entries(t)) take(`d${k}`, i);
  }
  const order = [...new Set([...parts.values()].map((p) => p.how))], coded = [...parts.values()].filter((p) => p.how !== 'raw').sort((a, b) => order.indexOf(a.how) - order.indexOf(b.how) || a.at - b.at);
  return coded;
}
/** Kawalki, ktorych plan nie obejmuje, ida bez zmian. */
function rest(coded, total) { const list = []; let at = 0; for (const p of [...coded].sort((a, b) => a.at - b.at)) { if (p.at > at) list.push([at, p.at]); at = p.at + p.size; } if (at < total) list.push([at, total]); return list; }
/** Ile liczb calkowitych i ile bajtow na kazda ma dany kawalek. */
const shape = (p) => (p.how === 'NORMAL' ? { n: p.n, wide: 2, deep: 2 } : { n: p.n, wide: p.wide, deep: p.how === 'byte' ? 1 : p.how === 'index' || p.how === 'short' ? 2 : 3 });

const zig = (d) => (d >= 0 ? d * 2 : -d * 2 - 1), zag = (z) => (z & 1 ? -(z + 1) / 2 : z / 2);
/** Roznice miedzy sasiadami (bajty w kolko, 255 lezy obok 0), osobno dla kazdej skladowej, najpierw wszystkie dolne bajty: tak powtarza sie ich najwiecej. */
function deltas(values, { n, wide, deep }, index) {
  const out = new Uint8Array(n * wide * deep), all = n * wide, span = 2 ** (8 * deep); let q = 0, high = 0;
  for (let c = 0; c < wide; c++) for (let i = 0, was = 0; i < n; i++, q++) { const v = values[i * wide + c], d = index ? high - v : v - was, z = zig(deep === 1 ? ((d + 384) & 255) - 128 : d); if (index) high = Math.max(high, v + 1); was = v; if (z >= span) throw new Error('Za duza roznica'); for (let b = 0; b < deep; b++) out[b * all + q] = (z >> (8 * b)) & 255; }
  return out;
}
function sums(bytes, { n, wide, deep }, index, out) {
  const all = n * wide; let q = 0, high = 0;
  for (let c = 0; c < wide; c++) for (let i = 0, was = 0; i < n; i++, q++) { let z = bytes[q]; if (deep > 1) z |= bytes[all + q] << 8; if (deep > 2) z |= bytes[2 * all + q] << 16; const d = zag(z); if (index) { was = high - d; if (was >= high) high = was + 1; } else was += d; out[i * wide + c] = was; }
  return out;
}
/** Kierunek jako punkt na rozlozonym osmioscianie: dwie liczby zamiast trzech. */
function flat(x, y, z) { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; return z < 0 ? [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)] : [x, y]; }
function round(ints, n, out) { for (let i = 0; i < n; i++) { let x = ints[i * 2] / STEP.NORMAL, y = ints[i * 2 + 1] / STEP.NORMAL; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const was = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(was)) * (y < 0 ? -1 : 1); } const l = Math.hypot(x, y, z); out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l; } }

const CHUNK = (b) => [new DataView(b.buffer, b.byteOffset).getUint32(12, true), new DataView(b.buffer, b.byteOffset)];
const typed = (T, b, at, n) => new T(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + n * T.BYTES_PER_ELEMENT));
/** glb: bajty z Blendera, lods: Map z lod.js -> bajty przed scisnieciem. */
export function wrap(glb, lods) {
  const [long] = CHUNK(glb), text = glb.subarray(20, 20 + long), json = JSON.parse(new TextDecoder().decode(text)), bin = glb.subarray(28 + long), coded = plan(json), out = [];
  for (const p of coded) {
    const s = shape(p), { how, at, n, wide } = p; let v;
    if (how === 'byte') v = bin.subarray(at, at + n * wide); else if (how === 'index' || how === 'short') v = typed(Uint16Array, bin, at, n);
    else { const f = typed(Float32Array, bin, at, n * wide); if (how === 'NORMAL') { v = []; for (let i = 0; i < n; i++) v.push(...flat(f[i * 3], f[i * 3 + 1], f[i * 3 + 2]).map((x) => Math.round(x * STEP.NORMAL))); } else v = Array.from(f, (x) => Math.round(x * STEP[how])); }
    out.push(deltas(v, s, how === 'index'));
  }
  for (const [a, b] of rest(coded, bin.length)) out.push(bin.subarray(a, b));
  const small = write(lods), lists = new DataView(small.buffer).getUint32(0, true), from = 4 + lists + (lists % 2), list = typed(Uint16Array, small, from, (small.length - from) / 2); out.push(small.subarray(0, from), deltas(list, { n: list.length, wide: 1, deep: 2 }, false));
  const head = new Uint8Array(16), h = new DataView(head.buffer); [long, bin.length, from, list.length].forEach((x, i) => h.setUint32(i * 4, x, true));
  const all = [head, text, ...out], made = new Uint8Array(all.reduce((s, b) => s + b.length, 0)); let q = 0; for (const b of all) { made.set(b, q); q += b.length; } return made;
}
/** Odwrotnosc wrap: { glb: ArrayBuffer, lods: Map } */
export function unwrap(b) {
  const h = new DataView(b.buffer, b.byteOffset), [long, size, from, count] = [0, 4, 8, 12].map((i) => h.getUint32(i, true)), text = b.subarray(16, 16 + long), json = JSON.parse(new TextDecoder().decode(text)), coded = plan(json), start = 28 + long;
  const glb = new ArrayBuffer(start + size), out = new Uint8Array(glb), g = new DataView(glb); [0x46546c67, 2, glb.byteLength, long, 0x4e4f534a].forEach((v, i) => g.setUint32(i * 4, v, true)); out.set(text, 20); g.setUint32(20 + long, size, true); g.setUint32(24 + long, 0x004e4942, true);
  let q = 16 + long; const next = (n) => b.subarray(q, (q += n));
  for (const p of coded) {
    const s = shape(p), { how, at, n, wide } = p, bytes = next(s.n * s.wide * s.deep);
    if (how === 'byte') sums(bytes, s, false, out.subarray(start + at, start + at + n * wide));
    else if (how === 'index' || how === 'short') sums(bytes, s, how === 'index', new Uint16Array(glb, start + at, n));
    else { const ints = sums(bytes, s, false, new Int32Array(s.n * s.wide)), f = new Float32Array(glb, start + at, n * wide); if (how === 'NORMAL') round(ints, n, f); else for (let i = 0; i < f.length; i++) f[i] = ints[i] / STEP[how]; }
  }
  for (const [a, e] of rest(coded, size)) out.set(next(e - a), start + a);
  const small = new Uint8Array(from + count * 2); small.set(next(from)); sums(next(count * 2), { n: count, wide: 1, deep: 2 }, false, new Uint16Array(small.buffer, from, count));
  return { glb, lods: read(small.buffer) };
}
/** Rozciska plik. Safari sprzed wiosny 2023 nie ma DecompressionStream, wtedy dociaga sie maly program z paczki Three.js. */
export async function inflate(buffer) {
  if (typeof DecompressionStream === 'undefined') { const { inflateSync } = await import('three/examples/jsm/libs/fflate.module.js'); return inflateSync(new Uint8Array(buffer)); }
  return new Uint8Array(await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}
export const unpackJumper = async (buffer) => unwrap(await inflate(buffer));
