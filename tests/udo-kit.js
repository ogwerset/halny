// Czy udo nie wchodzi w brzuch: prawdziwa siatka skoczka po ugieciu koscmi i faldami, bez przegladarki.
// Udo to rura o promieniu zmierzonym na nogawce (wzdluz i dookola), a glebokosc to najdalej wsuniety w nia punkt brzucha i klatki.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createBody } from '../src/game/jumper/body.js';
import { createFolds } from '../src/game/jumper/folds.js';
import { createRig } from '../src/game/jumper/rig.js';
import { createStyk } from '../src/game/jumper/styk.js';

const ALONG = 14, AROUND = 24, FROM = 0.3, TO = 1.1; // rura od 30% uda (wyzej jest jeszcze faldem pachwiny) za kolano
export async function loadSkin() {
  globalThis.self ??= globalThis;
  const file = readFileSync(new URL('../public/assets/skoczek/skoczek.glb', import.meta.url)), say = console.error; console.error = () => {}; // tekstur w Node nie da sie wczytac i nie sa potrzebne
  const { scene } = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), ''); console.error = say;
  const rig = createRig(scene), body = createBody(rig), styk = createStyk(), folds = createFolds(scene, rig, body), meshes = []; scene.traverse((o) => { if (o.isSkinnedMesh && /^(suit_1|bib)$/.test(o.name)) meshes.push(o); });
  const names = meshes[0].skeleton.bones.map((b) => b.name), v = new THREE.Vector3();
  // ktore wierzcholki sa udem, a ktore przodem tulowia
  const pick = (o, want) => { const p = o.geometry.attributes.position, { skinIndex: a, skinWeight: w } = o.geometry.attributes, out = []; for (let i = 0; i < p.count; i++) { const share = {}; for (let c = 0; c < 4; c++) { const n = o.skeleton.bones[a.getComponent(i, c)].name; share[n] = (share[n] ?? 0) + w.getComponent(i, c); } if (want(share, p.getX(i), p.getY(i), p.getZ(i))) out.push(i); } return out; };
  const suit = meshes.find((o) => o.name === 'suit_1'), thigh = Object.fromEntries(['L', 'R'].map((s) => [s, pick(suit, (w, x, y, z) => y < 0.88 && y > 0.4 && z * (s === 'L' ? -1 : 1) > 0.005 && (w[`thigh_${s}`] ?? 0) + (w[`shin_${s}`] ?? 0) > 0.6)]));
  const belly = meshes.map((o) => [o, pick(o, (w, x, y) => y > 1.0 && y < 1.5 && x > 0.02 && (w.hips ?? 0) + (w.spine ?? 0) + (w.chest ?? 0) > 0.75)]);
  const hip = new THREE.Vector3(), axis = new THREE.Vector3(), front = new THREE.Vector3(), side = new THREE.Vector3(), knee = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), joint = (n, out) => rig.bones.get(n).bone.getWorldPosition(out);
  return {
    scene, rig, body, folds, meshes, names,
    /** Po ustawieniu ciala. raw: samo ugiecie koscmi, bez ustepowania stroju (styk.js). -> { deep: m, na jaka glebokosc tulow siedzi w udzie, side, at: w ktorym miejscu uda (0-1) } */
    measure(raw = false) {
      folds.update(); styk.set(body); scene.updateMatrixWorld(true); let worst = { deep: -1 }; const chest = belly.map(([o, list]) => list.map((i) => { const p = o.localToWorld(o.getVertexPosition(i, new THREE.Vector3())); return raw ? p : styk.push(p); }));
      for (const [i, s] of ['L', 'R'].entries()) {
        if (!styk.uniforms.uTulow.value[i].w) continue; // noga wyprostowana w biodrze przechodzi w brzuch bez zagiecia, wiec nie ma tu styku
        joint(`thigh_${s}`, hip); joint(`shin_${s}`, knee); axis.subVectors(knee, hip); const long = axis.length(); axis.divideScalar(long); side.copy(Z).addScaledVector(axis, -Z.dot(axis)).normalize(); front.crossVectors(side, axis);
        const sum = new Float32Array(ALONG * AROUND), many = new Uint16Array(ALONG * AROUND), spot = (p) => { v.copy(p).sub(hip); const t = v.dot(axis) / long, a = v.dot(front), b = v.dot(side), k = Math.floor(((t - FROM) / (TO - FROM)) * ALONG), c = Math.floor(((Math.atan2(b, a) + Math.PI) / (2 * Math.PI)) * AROUND) % AROUND; return k < 0 || k >= ALONG ? null : [k * AROUND + c, Math.hypot(a, b), t]; };
        for (const i of thigh[s]) { const q = spot(suit.localToWorld(suit.getVertexPosition(i, new THREE.Vector3()))); if (q) { sum[q[0]] += q[1]; many[q[0]]++; } }
        for (const list of chest) for (const p of list) { const q = spot(p); if (!q || !many[q[0]]) continue; const deep = sum[q[0]] / many[q[0]] - q[1]; if (deep > worst.deep) worst = { deep, side: s, at: q[2] }; }
      }
      return worst;
    },
  };
}
