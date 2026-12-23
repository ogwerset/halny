// Snieg pod masztami: ratrakowany zeskok z linia K i HS, slady nart, a poza bandami nieruszony snieg i sciolka w lesie.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';
import { later } from './build.js';
import { lit } from './lit.js';

const OUTSIDE = [0.35, 0.8, 1.4, 2.2, 3.4, 5, 7, 9.5, 12.5, 16, 20, 25, 31, 38, 46, 56, 68, 82, 98, 118, 142, 170];

/** Wspolne dla sniegu na zeskoku i na rozbiegu. */
export const NOISE = /* glsl */`
  float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  float wide(float size, float w){ return 1. - smoothstep(.22, .6, w / size); } // wygasza szczegol mniejszy od piksela
`;

const HEAD = /* glsl */`
  uniform sampler2D tFine, tSteps, tField; uniform vec4 uHill; uniform vec3 uLines;
  ${NOISE}
  vec2 gSlope = vec2(0.); float gTone = 1., gRough = .8, gGroom = 0., gHalf = 8.;
  /** Wysokosc drobnych nierownosci zeskoku. p.x = wzdluz spadku, p.y = w poprzek. */
  float ridge(vec2 p, float w){
    float lane = p.y + .5 * noise(vec2(p.x * .018, 3.1));
    float pass = abs(fract(lane / 4.3) - .5) * 4.3;                         // styk dwoch przejazdow ratraka
    float s = .035 * exp(-pass * pass * 90.) * wide(.3, w);
    s += .0065 * sin(lane * 96.7) * wide(.065, w);                          // sztruks
    s += .020 * noise(vec2(p.x * .09, lane * 5.)) * wide(.4, w);            // smugi
    s += .055 * noise(vec2(p.x * .035, lane * 1.3)) * wide(1.5, w);
    s += .05 * noise(p * vec2(.22, .3)) + .012 * noise(p * vec2(1.6, 2.4)) * wide(.7, w);
    // pary sladow po nartach, najgesciej na srodku i na wybiegu
    float path = lane + .02 * p.x * (hash(vec2(floor(lane * .8), 5.)) - .5);
    float t = noise(vec2(p.x * .012, path * 8.5));
    s -= .03 * smoothstep(.70, .80, t) * exp(-p.y * p.y / 30.) * smoothstep(uHill.x * .55, uHill.x * .9, p.x) * wide(.2, w);
    return s;
  }
`;
const COLOR = /* glsl */`
  vec2 p = vWorld.xz; float w = max(length(dFdx(p)), length(dFdy(p))) * .7;
  gHalf = mix(8., 17., smoothstep(0., uHill.y, p.x));
  float out_ = abs(p.y) - gHalf;
  gGroom = (1. - smoothstep(-.3, .25, out_)) * step(0., p.x);
  vec2 gA = texture2D(tFine, p / 3.1).xy * 2. - 1., gB = texture2D(tSteps, p / 4.7).xy * 2. - 1., gC = texture2D(tFine, p.yx / 11.3).xy * 2. - 1.;
  float field = texture2D(tField, p / 46.).r, field2 = texture2D(tField, p.yx / 13.).r;
  // zeskok
  float e = max(.012, w); float h0 = ridge(p, w);
  vec2 slope = vec2(ridge(p + vec2(e, 0.), w) - h0, ridge(p + vec2(0., e), w) - h0) / e;
  float land = smoothstep(uHill.x * .62, uHill.x * .9, p.x) * (1. - smoothstep(uHill.x * 1.2, uHill.x * 1.45, p.x)) * (1. - smoothstep(3., 9., abs(p.y)));
  float churn = land * smoothstep(.35, .7, noise(p * .35)) * .8;            // zryty snieg tam, gdzie sie laduje
  slope = slope * (1. - churn * .6) + gA * .10 + gB * (.05 + .5 * churn);
  // poza bandami: nieruszony, falisty snieg
  vec2 wild = gC * .35 + gB * .45 * smoothstep(1.5, .2, out_) + (vec2(noise(p * .5 + 3.), noise(p * .5 + 9.)) - .5) * .5;
  gSlope = mix(wild, slope, gGroom);
  float streak = noise(vec2(p.x * .03, p.y * 2.2)) * .5 + noise(vec2(p.x * .1, p.y * 7.)) * .5 * wide(.3, w) + .25 * (1. - wide(.3, w));
  gTone = mix(.92 + .12 * (field - .6), .90 + .13 * (streak - .5) + .10 * (field - .62) + .06 * (field2 - .62), gGroom);
  gTone = mix(gTone, gTone * (1. + 1.7 * (h0 - .062)), gGroom);              // zaglebienia sa ciemniejsze, bo swiatlo idzie z obu stron naraz
  gTone *= 1. - .10 * churn;
  // krawedzie gasienic ratraka: waskie jasne walki wzdluz spadku, a miedzy nimi pasy o roznym odcieniu
  float lane = p.y + .5 * noise(vec2(p.x * .018, 3.1)), pass = fract(lane / 1.43), rim = abs(pass - .5) * 1.43;
  gTone += gGroom * (1. - churn) * (.10 * smoothstep(.075 + w, .02, rim) * (.25 + .75 * noise(vec2(p.x * .12, floor(lane / 1.43) * 3.7))) * wide(.5, w) + .07 * (hash(vec2(floor(lane / 1.43 + .5), 7.)) - .5));
  gTone *= 1. - .35 * exp(-max(out_, 0.) * 1.6) * (1. - gGroom) * step(0., p.x) * .6;
  // w lesie spod sniegu wychodzi sciolka
  float woods = smoothstep(7., 20., out_ + 5. * noise(p * .13)) * smoothstep(.32, .62, field2 * .45 + noise(p * .8) * .6);
  vec3 snowColor = mix(vec3(.93, .945, .96), vec3(.975, .985, 1.), noise(p * .07)) * gTone;
  snowColor = mix(snowColor, vec3(.10, .095, .085), woods * .55);
  // linie z barwnika: K czerwona, HS zielona, co 10 m cienka niebieska przy brzegach
  float line = 0.; vec3 dye = vec3(0.);
  float grainy = .62 + .38 * noise(p * vec2(9., 5.));
  float edge = gGroom * smoothstep(gHalf - .4, gHalf - .9, abs(p.y));
  float k = smoothstep(.24 + w, .24 - w * .5, abs(p.x - uLines.x)), hs = smoothstep(.24 + w, .24 - w * .5, abs(p.x - uLines.y));
  snowColor = mix(snowColor, vec3(.55, .035, .045), k * edge * grainy * .86);
  snowColor = mix(snowColor, vec3(.03, .30, .12), hs * edge * grainy * .86);
  // za bandami swiatlo masztow odcinaja oslony i las
  float veil = p.x > 0. ? smoothstep(.0, 1.8, out_) : smoothstep(-3., 1.5, out_ + 5.);
  snowColor *= mix(1., .1, veil * (1. - smoothstep(uHill.y + 20., uHill.z + 10., p.x) * .4) * (1. - smoothstep(uHill.z, uHill.z + 40., p.x) * .75));
  gRough = mix(.92, mix(.62, .8, field2), gGroom);
  diffuseColor.rgb *= snowColor;
`;
const NORMAL = /* glsl */`
  { vec3 N = normalize(vWorldN), T = normalize(vec3(N.y, -N.x, 0.)), B = cross(T, N);
    normal = normalize((viewMatrix * vec4(normalize(N - T * gSlope.x - B * gSlope.y), 0.)).xyz); }
`;
// cien bandy na sniegu: czy promien w strone masztow przechodzi nad jej krawedzia
const SHADE = /* glsl */`
  if (vWorld.x > 0.) {
    float g = vWorldN.x / max(vWorldN.y, .2), z = vWorld.z;
    float fL = (z > -gHalf ? -gHalf : 1e4), tL = (fL - z) / min(dL.z, -1e-3), hL = tL * (dL.y + g * dL.x);
    float fR = (z < gHalf ? gHalf : -1e4), tR = (fR - z) / max(dR.z, 1e-3), hR = tR * (dR.y + g * dR.x);
    if (tL > 0.) shadeL *= .12 + .88 * smoothstep(.72, 1.25, hL);
    if (tR > 0.) shadeR *= .12 + .88 * smoothstep(.72, 1.25, hR);
    if (z < -gHalf) { float t = (-gHalf - z) / max(dR.z, 1e-3); shadeR *= .15 + .85 * smoothstep(.7, 1.3, t * (dR.y + g * dR.x)); }
    if (z > gHalf) { float t = (gHalf - z) / min(dL.z, -1e-3); shadeL *= .15 + .85 * smoothstep(.7, 1.3, t * (dL.y + g * dL.x)); }
  }
`;

export function createNightSnow({ hill, ground, masts, assets }) {
  const x0 = hill.inrunAt(hill.maxU).x - 90, x1 = hill.endX + 60, xs = [], jobs = [];
  for (let x = x0; x < -1.5; x += 3) xs.push(x);
  for (let x = 0; x < x1; x += 1.5) xs.push(x);
  for (let x = x1, gap = 1.5; x < hill.xAt(hill.HS * 2.2 + 250); x += gap = Math.min(40, gap * 1.2)) xs.push(x);
  const cols = [];
  for (const o of [...OUTSIDE].reverse()) cols.push([-1, o]);
  for (let i = -8; i <= 8; i++) cols.push([i / 8, 0]);
  for (const o of OUTSIDE) cols.push([1, o]);
  const pos = [], idx = [], w = cols.length;
  for (const x of xs) {
    const half = ground.slopeHalfWidth(hill, Math.max(x, 0.01));
    for (const [k, o] of cols) { const z = k * half + Math.sign(k) * o * (o > 0 ? 1 : 0); pos.push(x, ground.groundHeight(hill, x, z), z); }
  }
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const load = (name, srgb = false) => assets.loadTexture(`snieg/${name}.webp`, { srgb, repeat: 1 }).then((t) => { t.anisotropy = 8; return t; });
  const material = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, envMapIntensity: 0.55 }), masts, {
    uniforms: {
      tFine: later(load('gladki-normal'), [128, 128, 255], jobs), tSteps: later(load('udeptany-normal'), [128, 128, 255], jobs), tField: later(load('pole'), [158, 158, 158], jobs),
      uHill: { value: new THREE.Vector4(hill.n, hill.flatX, hill.endX, 0) }, uLines: { value: new THREE.Vector3(hill.xAt(hill.K), hill.xAt(hill.HS), 0) },
    },
    head: HEAD, color: COLOR, rough: 'roughnessFactor = gRough;', normal: NORMAL, shade: SHADE,
  });
  const object = new THREE.Mesh(g, material);
  object.receiveShadow = true;
  return { object, ready: Promise.all(jobs), dispose() { disposeTree(object); } };
}
