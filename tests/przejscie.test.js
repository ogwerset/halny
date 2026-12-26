// Od lotu do upadku na ekranie: miedzy dwiema klatkami zadna czesc ciala nie moze przeskoczyc. Raz dlon teleportowala sie o metr, choc sama fizyka byla gladka.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { frameOf } from '../src/core/frame.js';
import { hillById } from '../src/core/hills.js';
import { step } from '../src/core/physics.js';
import { chooseGate } from '../src/core/pilot.js';
import { createSki, stepSki } from '../src/core/ski.js';
import { createCustomWind, createWind, wildWind } from '../src/core/wind.js';
import { createMotion } from '../src/game/jumper/motion.js';
import { createTumble } from '../src/game/jumper/tumble.js';
import { playJump } from '../tools/players.mjs';
import { loadBody } from './jumper-kit.js';

const { scene, rig, body } = loadBody(), hill = hillById('krucza-gran'), NAMES = ['head', 'hand_L', 'hand_R', 'foot_L', 'foot_R', 'chest'];
for (const [name, windOf, player] of [['upadek na glowe', (i) => createWind(hill, i), { hold: -1 }], ['upadek na plecy', (i) => createWind(hill, i), { hold: 1 }], ['Kafar', (i) => createCustomWind(hill, wildWind('Kafar'), i), { hold: 1 }], ['Pralka', (i) => createCustomWind(hill, wildWind('Pralka'), i), {}]]) {
  test(`${name}: cialo na ekranie nie przeskakuje miedzy klatkami`, () => {
    for (const seed of [2, 7]) {
      const wind = windOf(seed), ski = createSki(), motion = createMotion(), tumble = createTumble(), root = new THREE.Group(); root.add(scene); motion.set({ hill });
      let n = 0, prev = null; const list = [], s = playJump(hill, wind, { gate: chooseGate(hill, wind.gateMean ?? wind.mean), ...player }); if (!s.doll) continue;
      motion.snap(frameOf(s, ski)); body.solve(motion.pose, frameOf(s, ski).ski); root.position.set(s.x, s.y, 0); root.updateMatrixWorld(true); tumble.capture(root, body, frameOf(s, ski));
      for (let i = 0; i < 240 && !s.done; i++) {
        step(s, 0); stepSki(ski, s); if (++n % 4) continue; const f = frameOf(s, ski); tumble.place(root, body, f); root.updateMatrixWorld(true);
        const now = NAMES.map((k) => { const e = rig.bones.get(k).bone.matrixWorld.elements; return [e[12] - f.x, e[13] - f.y, e[14]]; });
        if (prev) now.forEach((p, k) => list.push([Math.hypot(...p.map((v, c) => v - prev[k][c])), NAMES[k], n / 4])); prev = now;
      }
      const [far, who, when] = list.sort((a, b) => b[0] - a[0])[0]; assert.ok(far < 0.5, `${who} przeskakuje ${far.toFixed(2)} m w klatce ${when}, ziarno ${seed}`);
    }
  });
}
