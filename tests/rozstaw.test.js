// Rozstaw nog jak u czlowieka: miednica ma swoja szerokosc, a noga w wyproscie jest jedna prosta od biodra do kostki.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createBody } from '../src/game/jumper/body.js';
import { flightPose, POSES } from '../src/game/jumper/poses.js';
import { createRig } from '../src/game/jumper/rig.js';

globalThis.self ??= globalThis;
const file = readFileSync(new URL('../public/assets/skoczek/skoczek.glb', import.meta.url));
const { scene } = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), '');
const rig = createRig(scene), body = createBody(rig);
/** Odleglosci srodkow stawow w bok (cm) i to, o ile kolano wystaje na zewnatrz prostej biodro-kostka. */
function legs(pose, air) {
  body.pose(pose, air); scene.updateMatrixWorld(true);
  const wide = ['thigh', 'shin', 'foot'].map((n) => ['L', 'R'].map((s) => rig.bones.get(`${n}_${s}`).bone.getWorldPosition(new Vector3())));
  const [hip, knee, ankle] = wide.map(([a, b]) => Math.abs(b.z - a.z) * 100), t = wide[0][1].distanceTo(wide[1][1]) / (wide[0][1].distanceTo(wide[1][1]) + wide[1][1].distanceTo(wide[2][1]));
  return { hip, knee, ankle, out: (knee - (hip + (ankle - hip) * t)) / 2 };
}

test('w locie noga jest prosta takze z przodu: kolana nie ida na zewnatrz', () => {
  for (const [name, p] of [['lot', POSES.lot], ['wysoki', flightPose(24, 1)], ['niski', flightPose(6, 1)]]) {
    const l = legs(p, 6); assert.ok(Math.abs(l.out) < 1.5, `${name}: kolano ${l.out.toFixed(1)} cm od prostej`); assert.ok(l.ankle < 58, `${name}: kostki ${l.ankle.toFixed(0)} cm`);
  }
});

test('na ziemi stopy stoja pod biodrami, a nie w rozkroku', () => {
  for (const [name, most] of [['stoi', 24], ['luz', 24], ['dwieNogi', 28], ['hamowanie', 36], ['dojazd', 33], ['belka', 33]]) {
    const l = legs(POSES[name], 0); assert.ok(l.ankle < most && l.knee < l.ankle + 2, `${name}: kolana ${l.knee.toFixed(0)}, kostki ${l.ankle.toFixed(0)} cm`);
  }
});
