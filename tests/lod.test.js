// Lzejszy skoczek: kazda czesc modelu ma krotsze listy trojkatow z tych samych wierzcholkow, a poziom zalezy od wielkosci na ekranie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createLod, extend, HIGH, HIGH_LITE, keyOf, read } from '../src/game/jumper/lod.js';
import { castGeometry } from '../src/game/jumper/odlew.js';
import { setLite } from '../src/game/world/night/lit.js';
import { readGlb } from '../tools/lod-skoczek.mjs';

const at = (name) => readFileSync(new URL(`../tools/blender/wynik/${name}`, import.meta.url)), file = at('lod.bin'), lods = read(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)), parts = readGlb(at('skoczek.glb'));
const box = (position, list) => { const b = new THREE.Box3(), p = new THREE.Vector3(); for (const i of list) b.expandByPoint(p.fromArray(position, i * 3)); return b; };

test('lod.bin pasuje do skoczek.glb: po zmianie modelu trzeba go policzyc od nowa', () => {
  const sum = [0, 0, 0, 0];
  for (const { name, material, index, position } of parts) {
    const small = lods.get(keyOf(material, position, index.length)); assert.ok(small, `${name}/${material}: brak lzejszej wersji, uruchom node tools/lod-skoczek.mjs`);
    const whole = box(position, index); sum[0] += index.length / 3;
    small.forEach((list, l) => {
      sum[l + 1] += list.length / 3; assert.ok(list.length > 0 && list.length % 3 === 0 && Math.max(...list) < position.length / 3, `${name}/${material}`);
      const b = box(position, list); assert.ok(b.min.distanceTo(whole.min) < (l > 1 ? 0.03 : 0.02) && b.max.distanceTo(whole.max) < (l > 1 ? 0.03 : 0.02), `${name}/${material}: poziom ${l + 1} zmienia wymiary`);
    });
  }
  assert.equal(lods.size, parts.length); assert.ok(sum[1] < sum[0] * 0.4 && sum[2] < sum[0] * 0.2 && sum[3] < sum[0] * 0.1, sum.join(', '));
});

test('sklejona siatka ma cztery listy, a poziom idzie za wysokoscia skoczka na obrazie; najlzejsza tylko na oszczednym obrazie', () => {
  const { material, index, position } = parts.find((p) => p.name === 'suit' && p.material === 'suit'), part = () => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(position, 3)).setIndex(new THREE.BufferAttribute(index, 1));
  const n = position.length / 3, one = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([...position, ...position]), 3)).setIndex(new THREE.BufferAttribute(Uint16Array.from([...index, ...index].map((v, i) => (i < index.length ? v : v + n))), 1));
  extend(one, [part(), part()], lods, material); const { levels } = one.userData, small = lods.get(keyOf(material, position, index.length));
  assert.deepEqual(levels.map(([, long]) => long), [index.length * 2, small[0].length * 2, small[1].length * 2, small[2].length * 2]); assert.equal(one.index.count, levels[3][0] + levels[3][1]);
  assert.equal(one.index.getX(levels[1][0] + small[0].length), small[0][0] + n, 'druga czesc ma wlasne wierzcholki');
  const root = new THREE.Object3D(), lod = createLod(root), mesh = new THREE.Mesh(one), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500), renderer = { info: { render: { frame: 0 } }, getRenderTarget: () => null, domElement: { height: 1000 } }; lod.use(mesh);
  const from = (px) => { renderer.info.render.frame++; camera.position.set(0, 0.9, (1.85 * camera.projectionMatrix.elements[5] * 1000) / 2 / px); mesh.onBeforeRender(renderer, null, camera, one); return lod.level; };
  assert.equal(from(HIGH[0] * 1.2), 0); assert.equal(one.drawRange.count, levels[0][1]); assert.equal(from(HIGH[0] * 0.98), 1); assert.equal(from(HIGH[0] * 1.05), 1, 'na granicy nie mruga'); assert.equal(from(HIGH[0] * 1.2), 0); assert.equal(from(HIGH[1] * 0.9), 2);
  const shade = () => { mesh.onBeforeShadow(renderer, mesh, camera, camera, one); return [one.drawRange.start, one.drawRange.count]; };
  assert.equal(from(HIGH_LITE[2] * 0.9), 2, 'na wysokiej jakosci najlzejszego nie ma'); from(HIGH[0] * 2); assert.deepEqual(shade(), levels[2]);
  setLite(true); assert.equal(from(HIGH_LITE[2] * 0.9), 3); assert.equal(from(HIGH_LITE[1] * 0.9), 2); assert.deepEqual(shade(), levels[3]); setLite(false);
});

test('odlew: te same trojkaty, kosci i faldy co osobne czesci, a wierzcholkow tylko tyle, ile trzeba', () => {
  const bones = Array.from({ length: 5 }, () => new THREE.Bone()), part = (name, own, morph) => {
    const { material, index, position, normal } = parts.find((p) => p.name === name), n = position.length / 3, g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(position, 3)).setAttribute('normal', new THREE.BufferAttribute(normal, 3)).setIndex(new THREE.BufferAttribute(Uint16Array.from(index), 1));
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(Uint8Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : (i >> 2) % own.length)), 4)).setAttribute('skinWeight', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 1)), 4));
    if (morph) { g.morphTargetsRelative = true; g.morphAttributes.position = [new THREE.Float32BufferAttribute(position.map((v) => v * 0.1), 3)]; }
    const all = new THREE.BufferGeometry().copy(g); extend(all, [g], lods, material); const m = new THREE.SkinnedMesh(all); m.bind(new THREE.Skeleton(own), new THREE.Matrix4()); if (morph) { m.morphTargetDictionary = { [morph]: 0 }; m.morphTargetInfluences = [0]; } return m;
  };
  const meshes = [part('suit', bones.slice(0, 3), 'kolano_L'), part('ski_L_base', bones.slice(3))], { geometry: g, skeleton, names } = castGeometry(meshes, [2, 3], true);
  assert.deepEqual(names, ['kolano_L']); assert.deepEqual(skeleton.bones, bones); assert.ok(g.attributes.position.count < meshes[0].geometry.attributes.position.count / 2);
  for (const [k, l] of [2, 3].entries()) {
    const [from, count] = g.userData.levels[k]; let i = from;
    for (const m of meshes) { const { attributes: a, index, userData } = m.geometry, [start, long] = userData.levels[l];
      for (let j = start; j < start + long; j += 7) { const was = index.array[j], now = g.index.array[i + j - start], at = (t, v) => [0, 1, 2].map((c) => t.getComponent(v, c)); assert.deepEqual(at(g.attributes.position, now), at(a.position, was)); assert.deepEqual(at(g.attributes.normal, now), at(a.normal, was));
        assert.equal(skeleton.bones[g.attributes.skinIndex.getX(now)], m.skeleton.bones[a.skinIndex.getX(was)]); assert.deepEqual(at(g.morphAttributes.position[0], now), m === meshes[0] ? at(m.geometry.morphAttributes.position[0], was) : [0, 0, 0]); }
      i += long; }
    assert.equal(i, from + count);
  }
});
