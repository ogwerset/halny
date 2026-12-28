// Od lotu do upadku na ekranie: miedzy dwiema klatkami zadna czesc ciala nie moze przeskoczyc. Raz dlon teleportowala sie o metr, choc sama fizyka byla gladka.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { frameOf } from '../src/core/frame.js';
import { hillById } from '../src/core/hills.js';
import { step } from '../src/core/physics.js';
import { chooseGate } from '../src/core/pilot.js';
import { PARTS } from '../src/core/ragdoll.js';
import { createSki, stepSki } from '../src/core/ski.js';
import { createCustomWind, createWind, wildWind } from '../src/core/wind.js';
import { DT } from '../src/core/tuning.js';
import { createMotion } from '../src/game/jumper/motion.js';
import { createTumble } from '../src/game/jumper/tumble.js';
import { playJump } from '../tools/players.mjs';
import { loadBody } from './jumper-kit.js';

const { scene, rig, body } = loadBody(), hill = hillById('krucza-gran'), NAMES = ['head', 'hand_L', 'hand_R', 'foot_L', 'foot_R', 'chest'];
for (const [name, windOf, players] of [['zwykly upadek', (i) => createWind(hill, i), [{ hold: -1 }, { hold: 1 }, { land: 0 }]], ['Kafar', (i) => createCustomWind(hill, wildWind('Kafar'), i), [{}, { hold: 1 }]], ['Pralka', (i) => createCustomWind(hill, wildWind('Pralka'), i), [{}]]]) {
  test(`${name}: cialo na ekranie nie przeskakuje miedzy klatkami`, () => {
    for (const player of players) for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const wind = windOf(seed), ski = createSki(), motion = createMotion(), tumble = createTumble(), root = new THREE.Group(); root.add(scene); motion.set({ hill });
      let n = 0, prev = null, older = null, before = null; const list = [];
      const show = (s) => { // jak w grze: 60 klatek, a poza przed upadkiem pochodzi z poprzedniej klatki
        stepSki(ski, s); if (++n % 4) return; const f = frameOf(s, ski); root.quaternion.identity();
        if (!f.fall) { if (!before) motion.snap(f); motion.update(4 * DT, f); body.solve(motion.pose, f.ski); root.position.set(f.x, f.y, 0); root.updateMatrixWorld(true); before = f; } else { if (!tumble.active) tumble.capture(root, body, before); tumble.place(root, body, f); root.updateMatrixWorld(true); }
        if (f.phase !== 'flight' && f.phase !== 'crash' && f.phase !== 'outrun') return; const now = NAMES.map((k) => { const e = rig.bones.get(k).bone.matrixWorld.elements; return [e[12], e[13], e[14]]; });
        if (older && f.fall) now.forEach((p, k) => list.push([Math.hypot(...p.map((v, c) => v - 2 * prev[k][c] + older[k][c])), NAMES[k], f.fall.t])); older = prev; prev = now; // o ile m czesc odbiega od rownego ruchu z dwoch poprzednich klatek
      };
      const s = playJump(hill, wind, { gate: chooseGate(hill, wind.gateMean ?? wind.mean), ...player, each: show, drop: show }); if (!s.fall) continue; for (let i = 0; i < 240 && !s.done; i++) { step(s, 0); show(s); }
      const [far, who, when] = list.sort((a, b) => b[0] - a[0])[0]; assert.ok(far < 0.5, `${who} przeskakuje ${far.toFixed(2)} m ${when.toFixed(2)} s po poczatku upadku, ziarno ${seed}, ${JSON.stringify(player)}`);
    }
  });
}
test('reka, ktora w chwili upadku obraca sie o ponad pol obrotu, idzie dalej ta sama strona', () => {
  const s = playJump(hill, createWind(hill, 1), { gate: 10, hold: -1 }), f = frameOf(s, createSki()), arm = PARTS.indexOf('forearm_L') * 4, tumble = createTumble(), root = new THREE.Group(), motion = createMotion(); root.add(scene);
  assert.ok(f.fall); motion.set({ hill }); motion.snap({ ...f, fall: null }); body.solve(motion.pose, f.ski); root.updateMatrixWorld(true); tumble.capture(root, body, { x: 0, y: 0 });
  const start = body.turns.forearm_L.clone(), spin = new THREE.Quaternion(), axis = new THREE.Vector3(0.3, 0.2, 1).normalize(); let prev = null;
  for (let i = 0; i <= 11; i++) {
    const turns = [...f.fall.turns]; spin.setFromAxisAngle(axis, (i / 11) * 5.2).multiply(start).toArray(turns, arm); tumble.place(root, body, { ...f, fall: { ...f.fall, t: i / 60, turns } });
    const q = rig.bones.get('forearm_L').bone.getWorldQuaternion(new THREE.Quaternion()), turn = prev ? prev.angleTo(q) : 0; prev = q; assert.ok(turn < 1.2, `przedramie obraca sie o ${(turn * 57.3).toFixed(0)}° w klatce ${i}`);
  }
});

test('cialo rywala, ktory juz lezy, da sie narysowac od razu, bez wczesniejszej pozy', () => {
  const { body } = loadBody(), hill = hillById('krucza-gran'), s = playJump(hill, createWind(hill, 1), { gate: 10, hold: -1 }), f = frameOf(s, createSki()), root = new THREE.Group();
  assert.ok(f.fall); createTumble().place(root, body, f); for (const l of body.legs) assert.ok(Number.isFinite(l.angles.ankle) && Number.isFinite(l.angles.knee), `${l.angles.ankle} ${l.angles.knee}`);
});
