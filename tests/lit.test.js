// Skoczek przechodzi ze skoczni na skocznie w tych samych materialach. Three.js nie buduje programu drugi raz, wiec swiatlo trzeba podmienic samemu.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { lit } from '../src/game/world/night/lit.js';

const light = (value) => ({ key: 'slonce', glsl: '', sun: true, uniforms: { uSun: { value } } });
test('po zmianie skoczni gotowy program czyta swiatlo nowej, a nie poprzedniej', () => {
  const m = new THREE.MeshStandardMaterial(), { vertexShader, fragmentShader } = THREE.ShaderLib.standard, shader = { uniforms: {}, vertexShader, fragmentShader };
  lit(m, light('Krucza Gran')); m.onBeforeCompile(shader); assert.equal(shader.uniforms.uSun.value, 'Krucza Gran');
  lit(m, light('Wielki Orlik')); assert.equal(shader.uniforms.uSun.value, 'Wielki Orlik');
});
