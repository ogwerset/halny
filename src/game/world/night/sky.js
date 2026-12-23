// Nocne niebo nad oswietlona skocznia: prawie czarne, z niska chmura podswietlona od dolu i luna miasteczka w dolinie.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';

export function createNightSky() {
  const uniforms = { time: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      varying vec3 d; uniform float time;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
      void main(){
        vec3 v = normalize(d); float y = max(v.y, 0.);
        vec3 c = mix(vec3(.030, .034, .041), vec3(.0105, .0125, .0175), smoothstep(0., .5, y));
        vec2 q = v.xz / (y + .16);
        float cloud = smoothstep(.42, .8, fbm(q * .9 + time * .004));
        c += vec3(.013, .0135, .0145) * cloud * smoothstep(.02, .3, y);
        // luna nad miasteczkiem: w kierunku skoku
        c += vec3(.030, .021, .013) * pow(max(dot(normalize(vec3(v.x, 0., v.z)), vec3(.96, 0., .28)), 0.), 5.) * exp(-y * 7.);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const object = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 20), material);
  object.renderOrder = -1;
  return {
    object,
    update(dt, { time, camera }) { object.position.copy(camera.position); uniforms.time.value = time; },
    dispose() { disposeTree(object); },
  };
}
