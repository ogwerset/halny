// Flagi panstw nad trybunami. Jedno wywolanie rysowania, powiewaja mocniej, gdy ludzie sie ciesza.
import * as THREE from 'three';
import { drawFlag } from '../../flagi.js';
import { canvasTexture } from './build.js';

const LONG = 1.25, TALL = 0.8, POLE = 2.1, HAND = 1.55; // m
/** Komu kibicuja: skoki maja publicznosc w kilku krajach, a u nas najwiecej jest swoich. */
const CODES = ['POL', 'SLO', 'AUT', 'GER', 'NOR', 'JPN', 'FIN', 'SUI', 'ITA', 'CZE', 'SWE', 'USA'], CROWD = [0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 7, 8, 9, 10, 11], COLS = 4, ROWS = 3;
const sheet = () => canvasTexture(768, 384, (g, w, h) => CODES.forEach((code, i) => drawFlag(g, code, ((i % COLS) * w) / COLS, (Math.floor(i / COLS) * h) / ROWS, w / COLS, h / ROWS)));

const VERTEX = (masts) => /* glsl */`
  attribute vec4 spot; attribute float cell, stick; // spot = x, y, z, faza
  uniform float uTime, uWind; uniform vec4 uBefore, uAfter;
  varying vec2 vAt; varying vec3 vL, vR, vCL, vCR, vN; varying float vCell, vStick;
  ${masts.glsl}
  void main(){
    float joy = max(uBefore.x, uAfter.x), t = uTime * (1.7 + fract(spot.w * 3.3)) + spot.w * 6.3, swing = sin(t) * (.12 + .5 * joy);
    vec3 pole = normalize(vec3(swing, 1., .25 * cos(t * .7) * joy)), hand = spot.xyz + vec3(0., ${HAND}, 0.);
    // plotno idzie za wiatrem i zostaje w tyle za machnieciem
    vec3 along = normalize(vec3(uWind * .6 - cos(t) * (.4 + joy), -.12, .55 * sin(spot.w * 9.) + .2)), n = normalize(cross(along, pole));
    float x = position.x, wave = sin(x * 6.5 - uTime * 8. - spot.w * 9.) * .1 * x;
    vec3 cloth = hand + pole * (${(POLE - TALL).toFixed(2)} + position.y * ${TALL}) + along * x * ${LONG} + n * wave - vec3(0., .16 * x * x * (1.4 - min(1., abs(uWind))), 0.);
    vec3 side = normalize(cross(cameraPosition - hand, pole)), rod = hand + pole * position.y * ${POLE} + side * (position.x - .5) * .035;
    vec3 p = mix(cloth, rod, stick);
    mastLight(p, vL, vCL, vR, vCR);
    vN = normalize(n + along * cos(x * 6.5 - uTime * 8. - spot.w * 9.) * -.5); vAt = position.xy; vCell = cell; vStick = stick;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
const FRAGMENT = /* glsl */`
  uniform vec3 uAmbient; uniform sampler2D uSheet; varying vec2 vAt; varying vec3 vL, vR, vCL, vCR, vN; varying float vCell, vStick;
  void main(){
    // brzegi pola o wlos do srodka, zeby nie wchodzila sasiednia flaga
    vec2 at = clamp(vAt, .012, .988), cell = vec2(mod(vCell, ${COLS}.), floor(vCell / ${COLS}.));
    vec3 c = mix(texture2D(uSheet, vec2((cell.x + at.x) / ${COLS}., 1. - (cell.y + 1. - at.y) / ${ROWS}.)).rgb, vec3(.25, .22, .18), vStick);
    // cienkie plotno: swiatlo z tylu tez przez nie przechodzi
    float l = .3 + .7 * abs(dot(vN, vL)), r = .3 + .7 * abs(dot(vN, vR));
    gl_FragColor = vec4(mix(vec3(dot(c, vec3(.3, .55, .15))), c, .82) * .85 * (vCL * l + vCR * r + uAmbient) * .3183, 1.);
  }`;

/** spots: [x, y, z, faza] na flage. uniforms: wspolne z tlumem. */
export function flags({ masts, spots, uniforms, rng }) {
  const g = new THREE.InstancedBufferGeometry(), pos = [], stick = [], idx = [], N = 6;
  for (let i = 0; i <= N; i++) for (const y of [0, 1]) { pos.push(i / N, y, 0); stick.push(0); if (i) { const a = i * 2 - 2 + y; if (!y) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const o = pos.length / 3; for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { pos.push(x, y, 0); stick.push(1); } idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('stick', new THREE.Float32BufferAttribute(stick, 1)); g.setIndex(idx);
  const each = (name, size, make) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(make)), size));
  each('spot', 4, (s) => s); each('cell', 1, () => CROWD[rng.int(0, CROWD.length - 1)]);
  g.instanceCount = spots.length;
  const own = { ...uniforms, uWind: { value: 0 }, uSheet: { value: sheet() } };
  const object = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERTEX(masts), fragmentShader: FRAGMENT, uniforms: own, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  object.frustumCulled = false;
  return { object, update(frame) { own.uWind.value = THREE.MathUtils.clamp(frame.wind / 3, -1.5, 1.5); } };
}
