// Kroj kombinezonu wedlug zdjec i przepisow FIS: stroj idzie po ciele, wiec widac udo, kolano i lydke, a nad butem nie ma dzwonu.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const file = readFileSync(new URL('../public/assets/skoczek/skoczek.glb', import.meta.url)), size = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + size)), data = file.subarray(28 + size);
const floats = (i) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView], from = data.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0); return new Float32Array(data.buffer.slice(from, from + a.count * 12)); };
const part = (name) => json.meshes.flatMap((m) => m.primitives).filter((p) => json.materials[p.material]?.name === name).map((p) => floats(p.attributes.POSITION));

/** Prawa nogawka w pasku wokol wysokosci y: [szerokosc, glebokosc]. */
function around(y) {
  const box = [9, -9, 9, -9];
  for (const p of part('suit')) for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i + 1] - y) < 0.012 && p[i + 2] > 0 && p[i + 2] < 0.3) { box[0] = Math.min(box[0], p[i + 2]); box[1] = Math.max(box[1], p[i + 2]); box[2] = Math.min(box[2], p[i]); box[3] = Math.max(box[3], p[i]); }
  return [box[1] - box[0], box[3] - box[2]];
}
const say = (list) => list.map((x) => x.toFixed(3)).join(' ');
test('nogawka idzie po nodze: udo, lydka i kolano maja swoje obwody, bez dzwonu nad butem', () => {
  const [low, calf, knee, mid, thigh] = [0.25, 0.4, 0.55, 0.67, 0.78].map((y) => around(y)[0]), all = say([low, calf, knee, mid, thigh]);
  assert.ok(low < 0.135, all); assert.ok(calf > 0.11 && calf < 0.14, all); assert.ok(knee < 0.14, all); assert.ok(mid > knee, all); assert.ok(thigh > 0.145 && thigh < 0.2, all);
});
