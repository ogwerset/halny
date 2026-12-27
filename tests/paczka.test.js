// Paczka skoczka: gra dostaje ten sam model, ktory wyszedl z Blendera, tylko lzej zapisany.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { keyOf } from '../src/game/jumper/lod.js';
import { STEP, unpackJumper, unwrap } from '../src/game/jumper/paczka.js';
import { packed } from '../tools/paczka.mjs';

const raw = readFileSync(new URL('../public/assets/skoczek/skoczek.bin', import.meta.url)), source = readFileSync(new URL('../tools/blender/wynik/skoczek.glb', import.meta.url)), { glb, lods } = unwrap(new Uint8Array(inflateRawSync(raw)));
const TYPES = { 5121: Uint8Array, 5123: Uint16Array, 5126: Float32Array }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
function open(file) {
  const b = Buffer.from(file), long = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + long)), at = (view, offset, T, n) => new T(b.buffer.slice(b.byteOffset + 28 + long + (json.bufferViews[view].byteOffset ?? 0) + (offset ?? 0), b.byteOffset + 28 + long + (json.bufferViews[view].byteOffset ?? 0) + (offset ?? 0) + n * T.BYTES_PER_ELEMENT));
  return { json, size: b.length, get(i) { const a = json.accessors[i], n = WIDE[a.type], s = a.sparse; return { a, all: a.bufferView === undefined ? null : at(a.bufferView, a.byteOffset, TYPES[a.componentType], a.count * n), which: s && at(s.indices.bufferView, s.indices.byteOffset, TYPES[s.indices.componentType], s.count), some: s && at(s.values.bufferView, s.values.byteOffset, TYPES[a.componentType], s.count * n) }; } };
}

test('skoczek.bin jest z aktualnego modelu i wazy najwyzej 1,3 MB', () => {
  assert.ok(Buffer.from(packed()).equals(inflateRawSync(raw)), 'po zmianie modelu uruchom node tools/paczka.mjs'); assert.ok(raw.length < 1.3e6, `${raw.length}`);
});

test('po rozpakowaniu kazda liczba modelu jest ta sama albo o wlos obok', () => {
  const a = open(source), b = open(glb), kinds = new Map(); assert.equal(a.size, b.size); assert.deepEqual(a.json, b.json);
  for (const m of a.json.meshes) for (const p of m.primitives) { for (const [k, i] of Object.entries(p.attributes)) kinds.set(i, k.split('_')[0]); for (const t of p.targets ?? []) for (const [k, i] of Object.entries(t)) kinds.set(i, `d${k}`); }
  a.json.accessors.forEach((acc, i) => {
    const x = a.get(i), y = b.get(i), kind = kinds.get(i), loose = acc.componentType === 5126 && STEP[kind]; if (x.which) assert.deepEqual(x.which, y.which);
    for (const part of ['all', 'some']) {
      if (!x[part]) continue; if (!loose) { assert.deepEqual(x[part], y[part], `${kind} ${i}`); continue; }
      let worst = 0; if (kind === 'NORMAL') for (let k = 0; k < x[part].length; k += 3) worst = Math.max(worst, Math.hypot(...[0, 1, 2].map((c) => x[part][k + c] - y[part][k + c]))); else x[part].forEach((v, k) => { worst = Math.max(worst, Math.abs(v - y[part][k])); });
      assert.ok(worst <= (kind === 'NORMAL' ? 0.0022 : 0.5 / STEP[kind] + 1e-6), `${kind} ${i}: ${worst}`);
    }
  });
});

test('gra rozpakowuje to samo w przegladarce i znajduje lzejsze listy kazdej czesci', async () => {
  const made = await unpackJumper(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), g = open(made.glb); assert.ok(Buffer.from(made.glb).equals(Buffer.from(glb))); assert.equal(made.lods.size, lods.size); let n = 0;
  for (const m of g.json.meshes) for (const p of m.primitives) { const small = made.lods.get(keyOf(g.json.materials[p.material].name, g.get(p.attributes.POSITION).all, g.json.accessors[p.indices].count)); assert.ok(small?.every((l) => l.length > 0), m.name); n++; }
  assert.equal(n, lods.size);
  const had = globalThis.DecompressionStream; delete globalThis.DecompressionStream; try { assert.ok(Buffer.from((await unpackJumper(raw)).glb).equals(Buffer.from(glb)), 'stare Safari'); } finally { globalThis.DecompressionStream = had; }
});
