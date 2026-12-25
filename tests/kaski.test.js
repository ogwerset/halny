// Wzory kaskow i gogle: kazdy da sie wybrac, trzyma sie tekstury i modelu, a rywale nie jada wszyscy w tym samym.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { RIVALS } from '../src/core/competition.js';
import { GOGLE, POLA, gogleOf, gogleRywala } from '../src/game/gogle.js';
import { KASKI, kaskOf, kaskRywala, paleta, zGory } from '../src/game/kaski.js';
import { KOLORY } from '../src/game/kolory.js';
import { MARKI } from '../src/game/marki.js';
import { read } from '../src/game/store.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));

test('co najmniej dwanascie wzorow kasku i osiem modeli gogli, kazdy ze swoja nazwa', () => {
  assert.ok(KASKI.length >= 12); assert.ok(GOGLE.length >= 8);
  for (const list of [KASKI, GOGLE]) for (const key of ['id', 'name']) assert.equal(new Set(list.map((m) => m[key])).size, list.length);
  for (const m of KASKI) { assert.ok(m.layers.length, m.id); assert.ok(['lakier', 'mat', 'metal', 'karbon', undefined].includes(m.finish), m.id); }
  for (const m of GOGLE) { assert.ok(MARKI[m.brand], m.id); for (const c of [...m.lens, m.third ?? [0, 0, 0]]) { assert.equal(c.length, 3, m.id); for (const v of c) assert.ok(v >= 0 && v <= 1, m.id); } }
});
test('stary zapis i nieznany model daja pierwszy, a wybrany zostaje', () => {
  const old = read(JSON.stringify({ v: 3, name: 'x' })); assert.equal(old.helmetArt, KASKI[0].id); assert.equal(old.goggles, GOGLE[0].id);
  assert.equal(kaskOf('czego nie ma'), KASKI[0]); assert.equal(gogleOf(undefined), GOGLE[0]);
  const own = read(JSON.stringify({ v: 3, helmetArt: 'karbon', goggles: 'noc' })); assert.equal(own.helmetArt, 'karbon'); assert.equal(own.goggles, 'noc');
});
test('rywale maja rozne kaski i gogle, sasiedzi na liscie zawsze inne', () => {
  for (const [of, least] of [[kaskRywala, 12], [gogleRywala, 8]]) { const on = RIVALS.map((r) => of(Number(r.id.slice(1))).id); assert.ok(new Set(on).size >= least); for (let i = 1; i < on.length; i++) assert.notEqual(on[i], on[i - 1]); }
});
test('wzor widac przy kazdej parze barw gracza', () => {
  for (const [top] of KOLORY) for (const [trim] of KOLORY) { const c = paleta(top, trim); assert.ok(far(c.A, c.B) > 55, `${top} ${trim}: ${c.B}`); assert.ok(far(c.A, c.G) > 55, `${top} ${trim}: tlo`); }
});
test('widok z gory trafia w teksture: czubek u gory, czolo w srodku, tyl na brzegu, za rownikiem w dol', () => {
  assert.ok(Math.abs(zGory(0, 0)[1] - 1) < 0.02); assert.ok(zGory(1, 0)[0] < 0.001); assert.ok(zGory(-1, 0)[0] > 0.499); assert.ok(Math.abs(zGory(0, 1)[0] - 0.25) < 0.001);
  let last = 2; for (let x = 0; x <= 1.8; x += 0.1) { const [, v] = zGory(x, 0.2); assert.ok(v < last); last = v; }
});
test('ramka i pasek w modelu biora barwe z pol, ktore rysuje gogle.js', () => {
  const file = readFileSync(new URL('../public/assets/skoczek/skoczek.glb', import.meta.url)), size = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + size)), bin = file.subarray(28 + size);
  const { primitives: [part] } = json.meshes[json.nodes.find((n) => n.name === 'goggles').mesh]; assert.equal(json.materials[part.material].name, 'helmet');
  const a = json.accessors[part.attributes.TEXCOORD_0], view = json.bufferViews[a.bufferView], step = view.byteStride ?? { 5123: 4, 5126: 8 }[a.componentType], hits = {};
  for (let i = 0; i < a.count; i++) {
    const at = (view.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * step, [u, v] = a.componentType === 5126 ? [bin.readFloatLE(at), bin.readFloatLE(at + 4)] : [bin.readUInt16LE(at) / 65535, bin.readUInt16LE(at + 2) / 65535];
    const name = Object.keys(POLA).find((k) => { const [x0, x1, y0, y1] = POLA[k]; return u >= x0 && u <= x1 && v >= y0 && v <= y1; }); assert.ok(name, `uv ${u} ${v} poza polami`); hits[name] = (hits[name] ?? 0) + 1;
  }
  for (const k of ['pasek', 'ramka', 'klamra', 'gabka']) assert.ok(hits[k] > 0, k);
});
