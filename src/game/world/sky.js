// Niebo: kopula z gradientem, gwiazdami i zorza, zawsze wokol kamery.
import * as THREE from 'three';
import { disposeTree } from './kit.js';

export function createSky({ theme: th }) {
  const uniforms = { top: { value: new THREE.Color(th.top) }, low: { value: new THREE.Color(th.horizon) }, time: { value: 0 }, stars: { value: th.stars }, aurora: { value: th.aurora ?? 0 } };
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, low; uniform float time, stars, aurora;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.98,78.23,37.71))) * 43758.54); }
      void main(){
        float y = max(d.y, 0.);
        vec3 c = mix(low, top, pow(smoothstep(0., .75, y), .6));
        c += stars * step(.9975, h(floor(d * 190.))) * smoothstep(.1, .4, y);
        float a = d.x * 3. + sin(d.z * 5. + time * .12) * .6;
        float band = exp(-pow((y - .38 - .09 * sin(a * 2.3 + time * .2)) * 9., 2.));
        c += aurora * band * (.45 + .35 * sin(a * 24. + time)) * mix(vec3(.1,.95,.6), vec3(.45,.3,.9), smoothstep(.3,.55,y));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const object = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 20), material);
  return {
    object,
    update(dt, { time, camera }) { object.position.copy(camera.position); uniforms.time.value = time; },
    dispose() { disposeTree(object); },
  };
}
