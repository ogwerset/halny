// Flagi nad trybunami w barwach zmyslonych klubow. Jedno wywolanie rysowania, powiewaja mocniej, gdy ludzie sie ciesza.
import * as THREE from 'three';

const LONG = 1.25, TALL = 0.8, POLE = 2.1, HAND = 1.55; // m

const VERTEX = (masts) => /* glsl */`
  attribute vec4 spot; attribute vec3 inkA, inkB; attribute float cut, stick; // spot = x, y, z, faza
  uniform float uTime, uWind; uniform vec4 uBefore, uAfter;
  varying vec2 vAt; varying vec3 vA, vB, vL, vR, vCL, vCR, vN; varying float vCut, vStick;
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
    vN = normalize(n + along * cos(x * 6.5 - uTime * 8. - spot.w * 9.) * -.5); vAt = position.xy; vA = inkA; vB = inkB; vCut = cut; vStick = stick;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
const FRAGMENT = /* glsl */`
  uniform vec3 uAmbient; varying vec2 vAt; varying vec3 vA, vB, vL, vR, vCL, vCR, vN; varying float vCut, vStick;
  void main(){
    // skos, szarfa albo kolo: poziome pasy ukladaly sie w flagi prawdziwych panstw
    float k = vCut < 1. ? step(vAt.x, vAt.y) : vCut < 2. ? step(abs(vAt.x - vAt.y), .2) : step(length((vAt - .5) * vec2(${(LONG / TALL).toFixed(2)}, 1.)), .3);
    vec3 c = mix(mix(vA, vB, k), vec3(.25, .22, .18), vStick);
    // cienkie plotno: swiatlo z tylu tez przez nie przechodzi
    float l = .3 + .7 * abs(dot(vN, vL)), r = .3 + .7 * abs(dot(vN, vR));
    gl_FragColor = vec4(mix(vec3(dot(c, vec3(.3, .55, .15))), c, .82) * .85 * (vCL * l + vCR * r + uAmbient) * .3183, 1.);
  }`;

/** spots: [x, y, z, faza] na flage, inks: [[barwa, barwa], ...] do losowania. uniforms: wspolne z tlumem. */
export function flags({ masts, spots, inks, uniforms, rng }) {
  const g = new THREE.InstancedBufferGeometry(), pos = [], stick = [], idx = [], N = 6;
  for (let i = 0; i <= N; i++) for (const y of [0, 1]) { pos.push(i / N, y, 0); stick.push(0); if (i) { const a = i * 2 - 2 + y; if (!y) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const o = pos.length / 3; for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { pos.push(x, y, 0); stick.push(1); } idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('stick', new THREE.Float32BufferAttribute(stick, 1)); g.setIndex(idx);
  const each = (name, size, make) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(make)), size));
  const pairs = spots.map(() => inks[rng.int(0, inks.length - 1)].map((c) => new THREE.Color(c)));
  each('spot', 4, (s) => s); each('inkA', 3, (_, i) => pairs[i][0].toArray()); each('inkB', 3, (_, i) => pairs[i][1].toArray()); each('cut', 1, () => rng.range(0, 3));
  g.instanceCount = spots.length;
  const own = { ...uniforms, uWind: { value: 0 } };
  const object = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERTEX(masts), fragmentShader: FRAGMENT, uniforms: own, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  object.frustumCulled = false;
  return { object, update(frame) { own.uWind.value = THREE.MathUtils.clamp(frame.wind / 3, -1.5, 1.5); } };
}
