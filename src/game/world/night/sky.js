// Niebo z opisu skoczni (looks.js): przejscie od horyzontu do zenitu, chmury, a gdzie trzeba slonce, gwiazdy i zorza.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';

const SPAN = 13, SIDE = 256; // ile jednostek chmury i ile pikseli ma obrazek
/** Chmura policzona raz przy wczytywaniu. Liczona w kazdym pikselu nieba kosztowala wiecej niz caly las. */
let clouds = null; // wspolna dla wszystkich skoczni
function cloudMap() {
  const data = new Uint8Array(SIDE * SIDE), fr = (v) => v - Math.floor(v), h = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    let px = (x / SIDE - 0.5) * SPAN, py = (y / SIDE - 0.5) * SPAN, a = 0.5, s = 0;
    for (let k = 0; k < 5; k++) { s += a * n(px, py); px = px * 2.03 + 7.1; py = py * 2.03 + 7.1; a *= 0.5; }
    data[y * SIDE + x] = s * 255;
  }
  const t = Object.assign(new THREE.DataTexture(data, SIDE, SIDE, THREE.RedFormat), { shared: true }); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

export function createNightSky({ look }) {
  const { zenith, horizon, cloud, cover, glow, glowDir, stars, aurora, disk } = look.sky, v = (a) => ({ value: new THREE.Vector3(...a) });
  const uniforms = { time: { value: 0 }, clouds: { value: clouds ??= cloudMap() }, uZenith: v(zenith), uHorizon: v(horizon), uCloud: v(cloud), uCover: { value: cover }, uGlow: v(glow), uGlowDir: v(glowDir), uStars: { value: stars }, uAurora: { value: aurora } };
  uniforms.uGlowDir.value.normalize();
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms, defines: { ...(stars && { STARS: 1 }), ...(aurora && { AURORA: 1 }), ...(disk && { DISK: 1 }) },
    // glebokosc 1: niebo rysuje sie na koncu i tylko tam, gdzie nic go nie zaslania
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w; }',
    fragmentShader: /* glsl */`
      varying vec3 d; uniform float time, uCover, uStars, uAurora; uniform sampler2D clouds; uniform vec3 uZenith, uHorizon, uCloud, uGlow, uGlowDir;
      float cl(vec2 p){ return texture2D(clouds, p / ${SPAN}. + .5).r; }
      void main(){
        vec3 v = normalize(d); float y = max(v.y, 0.);
        vec3 c = mix(uHorizon, uZenith, 1. - pow(1. - smoothstep(0., .62, y), 1.6));
        #ifdef STARS
          vec3 q0 = floor(v * 260.), k = fract(q0 * .1031); k += dot(k, k.yzx + 33.33); float s = fract((k.x + k.y) * k.z);
          c += vec3(.8, .9, 1.) * step(.9972, s) * smoothstep(.55, .15, length(fract(v * 260.) - .5)) * (s - .997) * 260. * smoothstep(.03, .3, y) * uStars;
        #endif
        #ifdef AURORA
          // trzy zaslony: ostry dol, dlugie promienie w gore, powoli faluja
          float az = abs(atan(v.z, v.x)) + .8 * v.z / max(length(v.xz), 1e-4); // bez szwu za skocznia: kat wraca plynnie, a sinus psuje symetrie
          for (int i = 0; i < 3; i++) {
            float f = float(i), wave = sin(az * (1.7 + f * .6) + time * .05 + f * 2.1) * .5 + sin(az * 4.3 - time * .08 + f) * .22;
            float low = .16 + .13 * f + .10 * wave, up = (y - low) / (.26 + .08 * f), ray = cl(vec2(az * 3.4 + f * 3. + wave * .8, 1.3 + f * 1.7 + time * .01)), fold = cl(vec2(az * .9 + f * 2., 4. + time * .006));
            float a = smoothstep(-.06, .05, up) * exp(-max(up, 0.) * 2.6) * smoothstep(.34, .72, ray) * smoothstep(.30, .62, fold);
            c += a * uAurora * mix(vec3(.05, .62, .30), vec3(.24, .12, .50), smoothstep(.1, 1.1, up)) * (.55 - .12 * f);
          }
        #endif
        vec2 q = v.xz / (y + .16);
        float cloud = smoothstep(.42, .8, cl(q * .9 + time * .004)) * smoothstep(.02, .3, y), at = max(dot(v, uGlowDir), 0.);
        c = mix(c, uCloud * (.75 + .6 * pow(at, 3.)), cloud * uCover);
        #ifdef DISK
          c += uGlow * (pow(at, 4.) * .35 + pow(at, 90.) * 1.3 + smoothstep(.99955, .9998, at) * 26.);
        #else
          // luna nad miasteczkiem albo resztka zachodu: tuz nad horyzontem
          c += uGlow * pow(max(dot(normalize(vec3(v.x, 1e-4, v.z)), normalize(vec3(uGlowDir.x, 0., uGlowDir.z))), 0.), 5.) * exp(-y * 7.);
        #endif
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const object = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 20), material);
  return {
    object,
    update(dt, { time, camera }) { object.position.copy(camera.position); uniforms.time.value = time; },
    dispose() { disposeTree(object); },
  };
}
