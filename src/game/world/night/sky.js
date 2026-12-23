// Nocne niebo nad oswietlona skocznia: prawie czarne, z niska chmura podswietlona od dolu i luna miasteczka w dolinie.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';

const SPAN = 13, SIDE = 256; // ile jednostek chmury i ile pikseli ma obrazek
/** Chmura policzona raz przy wczytywaniu. Liczona w kazdym pikselu nieba kosztowala wiecej niz caly las. */
function cloudMap() {
  const data = new Uint8Array(SIDE * SIDE), fr = (v) => v - Math.floor(v), h = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    let px = (x / SIDE - 0.5) * SPAN, py = (y / SIDE - 0.5) * SPAN, a = 0.5, s = 0;
    for (let k = 0; k < 5; k++) { s += a * n(px, py); px = px * 2.03 + 7.1; py = py * 2.03 + 7.1; a *= 0.5; }
    data[y * SIDE + x] = s * 255;
  }
  const t = new THREE.DataTexture(data, SIDE, SIDE, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

export function createNightSky() {
  const uniforms = { time: { value: 0 }, clouds: { value: cloudMap() } };
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    // glebokosc 1: niebo rysuje sie na koncu i tylko tam, gdzie nic go nie zaslania
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w; }',
    fragmentShader: /* glsl */`
      varying vec3 d; uniform float time; uniform sampler2D clouds;
      void main(){
        vec3 v = normalize(d); float y = max(v.y, 0.);
        vec3 c = mix(vec3(.030, .034, .041), vec3(.0105, .0125, .0175), smoothstep(0., .5, y));
        vec2 q = v.xz / (y + .16);
        float cloud = smoothstep(.42, .8, texture2D(clouds, (q * .9 + time * .004) / ${SPAN}. + .5).r);
        c += vec3(.013, .0135, .0145) * cloud * smoothstep(.02, .3, y);
        // luna nad miasteczkiem: w kierunku skoku
        c += vec3(.030, .021, .013) * pow(max(dot(normalize(vec3(v.x, 0., v.z)), vec3(.96, 0., .28)), 0.), 5.) * exp(-y * 7.);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const object = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 20), material);
  return {
    object,
    update(dt, { time, camera }) { object.position.copy(camera.position); uniforms.time.value = time; },
    dispose() { uniforms.clouds.value.dispose(); disposeTree(object); },
  };
}
