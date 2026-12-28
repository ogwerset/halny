// Koparki, ladowarki, wywrotki i betoniarki na budowie: prawdziwe modele z teksturami (tools/maszyny.mjs, zrodla w public/assets/budowa/ZRODLA.json). Swiatlo licza jak reszta okolicy, tym samym shaderem z okolica.js.
import * as THREE from 'three';
import { inflate } from '../../jumper/paczka.js';
import { later } from './build.js';
import { kopie, poza, TRZYMA, WIELKA } from './koparka.js';

/** Rzecz z okolice.js -> siatki, z ktorych sie sklada. Koparki maja przeguby, wiec kazda jest osobna; reszta to jedna siatka na wszystkie sztuki. */
const SKLAD = { ladowarka: ['ladowarka'], wywrotka: ['podwozie', 'skrzynia'], betoniarka: ['podwozie', 'nadbudowa', 'gruszka'], koparka: ['koparka'], gigant: ['koparka'] };
export const MASZYNY = new Set(Object.keys(SKLAD));
const GRUSZKA = [0.55, 2.35, 0.2]; // srodek gruszki przy kabinie: x, y, pochylenie

async function read(assets) {
  const raw = await inflate(await assets.loadBytes('budowa/maszyny.bin')), long = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), from = raw.byteOffset + 4 + long, { siatki } = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + long)));
  const list = (T, at, n) => new T(raw.buffer.slice(from + at, from + at + n * T.BYTES_PER_ELEMENT));
  return (name) => { const h = siatki[name], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(list(Int16Array, h.P, h.n * 3), 3, true)); g.setAttribute('normal', new THREE.BufferAttribute(list(Int8Array, h.N, h.n * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(list(Uint16Array, h.T, h.n * 2), 2, true)); g.setAttribute('part', new THREE.BufferAttribute(list(Uint8Array, h.C, h.n), 1)); g.setIndex(new THREE.BufferAttribute(list(Uint16Array, h.I, h.full + h.light), 1)); g.userData = { full: h.full, light: h.light, reach: h.reach }; return g; };
}

/** items: rzeczy z okolice.js z polem y (grunt), shader: { uniforms, vertexShader, fragmentShader } okolicy, jobs: na co czeka ekran wczytywania. */
export function createMaszyny({ items, assets, shader, jobs }) {
  const object = new THREE.Group(), own = items.filter((i) => MASZYNY.has(i.kind)), arms = [], drums = [], all = []; let low = false, last = 0;
  const place = (i, size = 1) => new THREE.Matrix4().makeRotationY(i.yaw).scale(new THREE.Vector3(size, size, size)).setPosition(i.x, i.y - 0.06 * size, i.z); // gasienice i kola wgniataja sie w snieg
  const paint = (g, more = {}, defines = {}) => new THREE.ShaderMaterial({ ...shader, side: THREE.DoubleSide, defines: { MASZYNA: 1, ...defines }, uniforms: { ...shader.uniforms, tMap: map, uReach: { value: g.userData.reach }, ...more } });
  const cut = () => { for (const m of all) { const { full, light } = m.geometry.userData; m.geometry.setDrawRange(low ? full : 0, low ? light : full); } };
  const spin = new THREE.Matrix4(), tilt = new THREE.Matrix4(), m4 = new THREE.Matrix4();
  const work = (t) => {
    for (const { i, bones, turn } of arms) { const [yaw, ...angles] = i.kind === 'gigant' ? [0, ...TRZYMA] : kopie(t, i.seed); turn.value.set(Math.cos(yaw), Math.sin(yaw)); poza(...angles).czesci.forEach((v, n) => bones[n].set(...v)); }
    for (const { m, list } of drums) { list.forEach((i, n) => m.setMatrixAt(n, m4.copy(i.at).multiply(tilt.makeRotationZ(GRUSZKA[2]).setPosition(GRUSZKA[0], GRUSZKA[1], 0)).multiply(spin.makeRotationX(t * 0.9 + i.x)))); m.instanceMatrix.needsUpdate = true; }
  };
  if (!own.length) return { object, setQuality() {}, update() {} };
  const map = later(assets.loadTexture('budowa/maszyny.webp'), [120, 60, 25], jobs);
  jobs.push(read(assets).then((shape) => {
    for (const i of own) i.at = place(i, i.kind === 'gigant' ? WIELKA : 1);
    const names = [...new Set(own.flatMap((i) => SKLAD[i.kind]))].filter((n) => n !== 'koparka');
    for (const name of names) { const list = own.filter((i) => SKLAD[i.kind].includes(name)), g = shape(name), m = new THREE.InstancedMesh(g, paint(g), list.length); m.frustumCulled = false; list.forEach((i, n) => m.setMatrixAt(n, i.at)); if (name === 'gruszka') drums.push({ m, list }); all.push(m); object.add(m); }
    const arm = own.some((i) => SKLAD[i.kind].includes('koparka')) && shape('koparka');
    for (const i of own) if (SKLAD[i.kind][0] === 'koparka') { const bones = poza(0, 0, 0).czesci.map((v) => new THREE.Vector4(...v)), turn = { value: new THREE.Vector2(1, 0) }, m = new THREE.Mesh(arm, paint(arm, { uBone: { value: bones }, uTurn: turn }, { PRZEGUBY: bones.length })); m.matrixAutoUpdate = false; m.matrix.copy(i.at); m.frustumCulled = false; arms.push({ i, bones, turn }); all.push(m); object.add(m); }
    cut(); work(last);
  }));
  return { object, setQuality(q) { low = q === 'low'; cut(); }, update(t) { last = t; if (!low) work(t); } };
}
