// Mapy zagniecen: sa na dysku, a kombinezon i plastron maja na nich swoje miejsce.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const at = (name) => new URL(name.endsWith('.glb') ? `../tools/blender/wynik/${name}` : `../public/assets/skoczek/${name}`, import.meta.url);
const file = readFileSync(at('skoczek.glb')), size = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + size)), data = file.subarray(28 + size);

function read(i) {
  const a = json.accessors[i], v = json.bufferViews[a.bufferView], from = data.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  return new Float32Array(data.buffer.slice(from, from + a.count * 8));
}

test('kazda czesc z tkaniny ma miejsce na mapach zagniecen', () => {
  for (const name of ['lot', 'dojazd', 'telemark']) assert.ok(existsSync(at(`faldy-${name}.webp`)), name);
  let seen = 0;
  for (const m of json.meshes) for (const p of m.primitives) {
    const mat = json.materials[p.material]?.name, key = mat === 'bib' ? 'TEXCOORD_1' : mat === 'suit' ? 'TEXCOORD_0' : null; if (!key) continue;
    assert.ok(key in p.attributes, `${m.name}: brak ${key}`);
    const uv = read(p.attributes[key]), out = uv.filter((x) => !(x > -0.02 && x < 1.02)).length; seen++;
    assert.ok(out < uv.length * 0.002, `${m.name}: ${out} z ${uv.length} poza mapa`);
  }
  assert.ok(seen >= 10, `${seen} czesci`);
});
