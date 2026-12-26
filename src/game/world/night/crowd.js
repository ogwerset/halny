// Tlum jako obrazy z atlasu tools/blender/kibic.py: szesc osob, cztery pozy, piec stron. Jedno wywolanie rysowania na wszystkich.
// Kazdy ma swoja barwe kurtki i czapki, swoj temperament i sam wybiera poze z nastroju trybun.
import * as THREE from 'three';
import { FRONT, inFront } from './lit.js';

const COLS = 16, ROWS = 8, WHO = 6; // uklad atlasu, zgodny z kibic_atlas.py
export const SIZE = [1.15, 2.3]; // m jednego kafla
export const LOOKS = { puchowka: 0, plaszcz: 1, narciarska: 2, parka: 3, dziecko: 4, klubowy: 5 };
// kurtki: glownie ciemne, jak na prawdziwych trybunach; ostatnie szesc to barwne wyjatki
export const COATS = ['#1d1f23', '#15181d', '#22304a', '#2b2e33', '#1c2a24', '#3b4046', '#43301f', '#4a1a1e', '#2a4a6b', '#6d7378', '#8e3029', '#a45f27', '#2f5a8c', '#c3c6c7', '#39654a', '#a98f3f'];
export const HATS = ['#17191c', '#8f2427', '#d9dadb', '#22365c', '#4a4d51', '#c4a63c', '#2f5a45', '#b8552a'];
/** Na skoczni z serem trybuna nosi czapki sponsora: zolte i czerwone, a co czwarta wlasna. */
export const SEROWE = ['#d99a1c', '#8f2427', '#e8b437', '#22365c', '#d99a1c', '#c4a63c', '#a32a1c', '#e8b437'];

const VERTEX = (masts) => /* glsl */`
  attribute vec4 spot, kind; // spot = x, y, z, kierunek twarzy; kind = osoba, skala, barwa kurtki + czapki / 16, spokoj 0..1
  uniform float uTime; uniform vec3 uWave; // skad idzie fala i jak daleko doszla
  uniform vec4 uBefore, uAfter; // nastroj przed fala i za nia: rece w gorze, brawa, za glowe, podskoki
  uniform vec4 uFront; uniform vec3 uCoats[${COATS.length}], uHats[${HATS.length}];
  varying vec4 vUv; varying vec3 vPos, vL, vR, vCL, vCR, vSide, vCoat, vHat; varying float vMix;
  ${masts.glsl}
  float hash(float n) { return fract(sin(n * 91.7) * 4375.85); }
  void main(){
    float id = spot.x * 3.1 + spot.z * 7.7, own = hash(id), late = hash(id + 4.);
    // fala: im dalej od miejsca ladowania, tym pozniej; kazdy ma tez swoj refleks
    float reached = smoothstep(0., 6., uWave.y - abs(spot.x - uWave.x) - late * 14.);
    vec4 mood = mix(uBefore, uAfter, reached) * vec4(vec3(1. - kind.w), 1.);
    // co pare sekund kazdy zmienia zdanie: raz klaszcze, raz podnosi rece, raz tylko stoi
    float turn = uTime * .42 + own * 9., choice = hash(id + floor(turn)), beat = uTime * (5.6 + own * 2.2) + late * 6.3;
    float pose = 0.;
    if (choice < mood.z) pose = 4.; else if (choice < mood.z + mood.x) pose = 3.; else if (choice < mood.z + mood.x + mood.y) pose = sin(beat * 3.1) > 0. ? 1. : 2.;
    vec3 away = cameraPosition - spot.xyz, side = normalize(vec3(away.z, 0., -away.x));
    float rel = mod(atan(away.z, away.x) - spot.w + 9.42478, 6.28318) - 3.14159, flip = rel > 0. ? -1. : 1., deg = abs(rel) * 57.2958;
    float view = deg < 70. ? deg / 35. : deg < 110. ? 2. + (deg - 70.) / 40. : 3. + (deg - 110.) / 70.;
    view = min(view, 3.999); float who = kind.x, first = floor(view), base = who * 20. + pose * 5. + first;
    vMix = smoothstep(.35, .65, view - first);
    if (pose > 3.5) { base = ${WHO * 20}. + who; vMix = 0.; }
    vec2 cell = clamp(vec2(position.x * flip + .5, position.y), .006, .994), grid = vec2(${COLS}., ${ROWS}.);
    vec2 a = vec2(mod(base, ${COLS}.), ${ROWS - 1}. - floor(base / ${COLS}.)), b = vec2(mod(base + 1., ${COLS}.), ${ROWS - 1}. - floor((base + 1.) / ${COLS}.));
    vUv = vec4((a + cell) / grid, (b + cell) / grid);
    vec2 size = vec2(${SIZE[0]}, ${SIZE[1]}) * kind.y;
    // przestepowanie z nogi na noge, a przy radosci podskoki i kolysanie
    float joy = pose > 2.5 && pose < 3.5 ? 1. : 0., sway = sin(uTime * (.5 + own * .5) + own * 40.) * .018 + joy * sin(beat * .9) * .07 * mood.w;
    vec3 lift = vec3(0., -.03 * size.y / ${SIZE[1]} + joy * abs(sin(beat)) * .16 * mood.w * step(.3, late), 0.);
    vec3 p = spot.xyz + side * (position.x * size.x + sway * position.y * size.y) + vec3(0., position.y * size.y, 0.) + lift;
    mastLight(p, vL, vCL, vR, vCR);
    float paint = floor(kind.z); vCoat = uCoats[int(paint)]; vHat = uHats[int(fract(kind.z) * 16. + .5)];
    vSide = side * flip; vPos = p;
    gl_Position = ${inFront('spot')} ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
const FRAGMENT = /* glsl */`
  uniform sampler2D tColor, tNormal; uniform vec3 uAmbient, uSnow;
  varying vec4 vUv; varying vec3 vPos, vL, vR, vCL, vCR, vSide, vCoat, vHat; varying float vMix;
  void main(){
    vec4 c = texture2D(tColor, vUv.xy); c.rgb *= c.a;
    if (vMix > .002) { vec4 k = texture2D(tColor, vUv.zw); k.rgb *= k.a; c = mix(c, k, vMix); }
    c.rgb /= max(c.a, 1e-3);
    float a = c.a * 1.2;
    #ifdef SOFT
      a = clamp((a - .42) / max(fwidth(a), .08) + .5, 0., 1.); if (a < .03) discard;
    #else
      if (a < .5) discard;
    #endif
    vec4 n = texture2D(tNormal, vMix < .5 ? vUv.xy : vUv.zw); n.xy = n.xy * 2. - 1.;
    float coat = n.a, hat = n.z * (1. - coat);
    c.rgb *= mix(vec3(1.), 1.7 * vCoat, coat) * mix(vec3(1.), 1.7 * vHat, hat);
    vec3 face = normalize(cross(vSide, vec3(0., 1., 0.))), toEye = cameraPosition - vPos; if (dot(face, toEye) < 0.) face = -face;
    vec3 N = normalize(vSide * n.x + vec3(0., n.y, 0.) + face * sqrt(max(.02, 1. - dot(n.xy, n.xy))));
    float wL = max((dot(N, vL) + .2) / 1.2, 0.), wR = max((dot(N, vR) + .2) / 1.2, 0.);
    // zeskok lezy tuz przed trybuna i swieci na ludzi od dolu i od przodu
    vec3 snow = uSnow * (.5 - .4 * N.y) * (.5 - .5 * N.z * sign(vPos.z));
    gl_FragColor = vec4(c.rgb * (vCL * wL + vCR * wR + uAmbient * (.65 + .35 * N.y) + snow) * .3183, a);
  }`;

const tints = (list) => ({ value: list.map((c) => new THREE.Color(c)) });

/** spots i kinds po cztery liczby na osobe, opis w VERTEX. color i normal: { value: tekstura }. */
export function crowd({ masts, spots, kinds, color, normal, ambient, snow, hats = HATS }) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
  g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(spots), 4)); g.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(kinds), 4));
  g.instanceCount = spots.length / 4;
  const uniforms = { ...masts.uniforms, uFront: FRONT, uTime: { value: 0 }, uWave: { value: new THREE.Vector3() }, uBefore: { value: new THREE.Vector4() }, uAfter: { value: new THREE.Vector4() },
    uCoats: tints(COATS), uHats: tints(hats), uAmbient: { value: new THREE.Vector3(...ambient) }, uSnow: { value: new THREE.Vector3(...snow).multiplyScalar(1.9) }, tColor: color, tNormal: normal };
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX(masts), fragmentShader: FRAGMENT, side: THREE.DoubleSide, uniforms,
    // kanal alfa jest maska skoczka (post.js), wiec obrazy go nie ruszaja
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const object = new THREE.Mesh(g, material); object.frustumCulled = false;
  return {
    object, uniforms,
    /** low nie ma wygladzania krawedzi, wiec polprzezroczyste piksele trzeba odciac. share: jaka czesc ludzi rysowac. */
    setQuality(q, count) { g.instanceCount = count; material.alphaToCoverage = q !== 'low'; if (q === 'low') delete material.defines.SOFT; else material.defines.SOFT = 1; material.needsUpdate = true; },
  };
}
