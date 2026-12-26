// Lzejszy skoczek: kazda czesc modelu ma krotsze listy trojkatow z tych samych wierzcholkow, a poziom zalezy od wielkosci na ekranie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createLod, extend, HIGH, keyOf, read } from '../src/game/jumper/lod.js';
import { readGlb } from '../tools/lod-skoczek.mjs';

const at = (name) => readFileSync(new URL(`../public/assets/skoczek/${name}`, import.meta.url)), file = at('lod.bin'), lods = read(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)), parts = readGlb(at('skoczek.glb'));
const box = (position, list) => { const b = new THREE.Box3(), p = new THREE.Vector3(); for (const i of list) b.expandByPoint(p.fromArray(position, i * 3)); return b; };

test('lod.bin pasuje do skoczek.glb: po zmianie modelu trzeba go policzyc od nowa', () => {
  const sum = [0, 0, 0];
  for (const { name, material, index, position } of parts) {
    const small = lods.get(keyOf(material, position, index.length)); assert.ok(small, `${name}/${material}: brak lzejszej wersji, uruchom node tools/lod-skoczek.mjs`);
    const whole = box(position, index); sum[0] += index.length / 3;
    small.forEach((list, l) => {
      sum[l + 1] += list.length / 3; assert.ok(list.length > 0 && list.length % 3 === 0 && Math.max(...list) < position.length / 3, `${name}/${material}`);
      const b = box(position, list); assert.ok(b.min.distanceTo(whole.min) < 0.02 && b.max.distanceTo(whole.max) < 0.02, `${name}/${material}: poziom ${l + 1} zmienia wymiary`);
    });
  }
  assert.equal(lods.size, parts.length); assert.ok(sum[1] < sum[0] * 0.4 && sum[2] < sum[0] * 0.2, sum.join(', '));
});

test('sklejona siatka ma trzy listy, a poziom idzie za wysokoscia skoczka na obrazie; cien bierze najlzejsza', () => {
  const { material, index, position } = parts.find((p) => p.name === 'suit' && p.material === 'suit'), part = () => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(position, 3)).setIndex(new THREE.BufferAttribute(index, 1));
  const n = position.length / 3, one = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([...position, ...position]), 3)).setIndex(new THREE.BufferAttribute(Uint16Array.from([...index, ...index].map((v, i) => (i < index.length ? v : v + n))), 1));
  extend(one, [part(), part()], lods, material); const { levels } = one.userData, small = lods.get(keyOf(material, position, index.length));
  assert.deepEqual(levels.map(([, long]) => long), [index.length * 2, small[0].length * 2, small[1].length * 2]); assert.equal(one.index.count, levels[2][0] + levels[2][1]);
  assert.equal(one.index.getX(levels[1][0] + small[0].length), small[0][0] + n, 'druga czesc ma wlasne wierzcholki');
  const root = new THREE.Object3D(), lod = createLod(root), mesh = new THREE.Mesh(one), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500), renderer = { info: { render: { frame: 0 } }, getRenderTarget: () => null, domElement: { height: 1000 } }; lod.use(mesh);
  const from = (px) => { renderer.info.render.frame++; camera.position.set(0, 0.9, (1.85 * camera.projectionMatrix.elements[5] * 1000) / 2 / px); mesh.onBeforeRender(renderer, null, camera, one); return lod.level; };
  assert.equal(from(HIGH[0] * 1.2), 0); assert.equal(one.drawRange.count, levels[0][1]); assert.equal(from(HIGH[0] * 0.98), 1); assert.equal(from(HIGH[0] * 1.05), 1, 'na granicy nie mruga'); assert.equal(from(HIGH[0] * 1.2), 0); assert.equal(from(HIGH[1] * 0.9), 2);
  from(HIGH[0] * 2); mesh.onBeforeShadow(renderer, mesh, camera, camera, one); assert.deepEqual([one.drawRange.start, one.drawRange.count], levels[2]);
});
