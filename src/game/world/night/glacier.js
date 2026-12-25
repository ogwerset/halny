// Lod: wycieta tafla z peknieciami i pecherzykami w glebi oraz zaslony z kolumn i sopli. Tekstury liczy tools/lod.py.
import * as THREE from 'three';
import { later } from './build.js';
import { lit } from './lit.js';
import { NOISE } from './snow.js';

const FALL = 1040; // uv.x powyzej polowy tej liczby: zaslona z sopli, ponizej: gladka tafla. Dalej uv w metrach
const wild = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
const wave = (x) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return wild(i) + (wild(i + 1) - wild(i)) * k; };

const COLOR = /* glsl */`
  vec3 iceV = normalize(cameraPosition - vWorld), iceN = normalize(vWorldN); if (dot(iceN, iceV) < 0.) iceN = -iceN;
  vec3 dp1 = dFdx(vWorld), dp2 = dFdy(vWorld); vec2 du1 = dFdx(vSkin), du2 = dFdy(vSkin); float turn_ = du1.x * du2.y - du2.x * du1.y; turn_ = abs(turn_) < 1e-12 ? 1. : sign(turn_);
  vec3 iceT = normalize((dp1 * du2.y - dp2 * du1.y) * turn_ + 1e-9), iceB = normalize((dp2 * du1.x - dp1 * du2.x) * turn_ + 1e-9); vec2 iceCut = vec2(0.); float iceRough = .2, inner = 0.;
  if (vSkin.x > ${(FALL / 2).toFixed(1)}) {
    vec2 q = vec2(vSkin.x - ${FALL.toFixed(1)}, vSkin.y); vec3 a = texture2D(tFall, q / 4.6).rgb, b = texture2D(tFall, q / 13. + .41).rgb;
    float body = .7 * a.b + .3 * b.b; iceCut = (a.xy - .5) * 2.6 + (b.xy - .5) * 1.1; iceCut.y = -iceCut.y;
    diffuseColor.rgb = mix(vec3(.045, .15, .21), vec3(.42, .68, .78), smoothstep(.18, .72, body)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .92, .96), smoothstep(.58, .86, body) * .85);
    iceRough = mix(.14, .6, smoothstep(.5, .85, body)); inner = 1. - smoothstep(.3, .7, body);
  } else {
    // tafla: te same pekniecia na trzech glebokosciach, przesuniete zaleznie od tego, skad patrzy kamera
    vec2 w = vec2(vSkin.x, vSkin.y), into = -vec2(dot(iceV, iceT), dot(iceV, iceB)) / max(abs(dot(iceV, iceN)), .22);
    vec3 a = texture2D(tPane, w / vec2(4.1, 2.05)).rgb, b = texture2D(tPane, (w + into * .11) / vec2(5.3, 2.65) + .37).rgb, c = texture2D(tPane, (w + into * .32) / vec2(7.9, 3.95) + .71).rgb;
    float fog = .46 * a.g + .32 * b.g + .3 * c.g, cloudy = smoothstep(.2, .72, fog);
    diffuseColor.rgb = mix(vec3(.05, .19, .26), vec3(.40, .66, .76), cloudy);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .91, .96), clamp(.75 * a.r + .5 * b.r * (1. - .4 * cloudy) + .35 * c.r * (1. - .7 * cloudy) + .4 * a.b + .3 * b.b, 0., .9));
    // bloki po 2,4 m: spoina zalana woda, wiec zmatowiala
    float at = abs(fract(w.x / 2.4 + .5) - .5) * 2.4, far = fwidth(w.x); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .85, .91), smoothstep(.05 + far, .012, at + .02 * noise(w * vec2(3., 9.))) * .55 * min(1., .05 / max(far, .02)));
    // szron schodzi od gory, a od dolu lezy nawiany snieg
    float hoar = smoothstep(.34, .0, w.y + .30 * noise(vec2(w.x * 1.7, 4.)) * noise(vec2(w.x * 7., 1.)) - .04);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.88, .93, .97), hoar * .8);
    iceCut = vec2(noise(w * 5.) - .5, noise(w * vec2(2., 6.) + 7.) - .5) * .16; iceRough = mix(.1, .42, cloudy) + .3 * a.r + .3 * hoar; inner = 1. - cloudy;
  }
`;

/** Material na scianki, bryly i zaslony. glow: kod swiatla z listwy rozbiegu. */
export function createGlacier({ assets, masts, jobs, glow = '' }) {
  const load = (name) => later(assets.loadTexture(`skocznia/${name}.webp`, { srgb: false, repeat: 1 }).then((t) => { t.anisotropy = 8; return t; }), [128, 128, 128], jobs);
  return lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, side: THREE.DoubleSide, envMapIntensity: 1.5 }), masts, {
    uniforms: { tFall: load('naciek'), tPane: load('tafla') }, attrs: '', pass: 'varying vec2 vSkin;\n', vertex: 'vSkin = uv;',
    head: `${NOISE}\nuniform sampler2D tFall, tPane;`, color: COLOR, rough: 'roughnessFactor = iceRough;',
    normal: 'normal = normalize((viewMatrix * vec4(normalize(iceN - iceT * iceCut.x - iceB * iceCut.y), 0.)).xyz);',
    glow: `${glow}\n totalEmissiveRadiance += vec3(.010, .034, .045) * inner;`, // ksiezyc wchodzi w lod i wraca niebieski
  });
}

/**
 * Zaslona z lodu: kolumny i sople zwisajace od gornej krawedzi. spots: [[x, y, z, wx, wz, s], ...], gdzie w to kierunek od sciany, a s to metry wzdluz krawedzi.
 * long(s): ile metrow w dol, deep: jak daleko wystaje, rows: ile rzedow w pionie.
 */
export function icefall(spots, { long, deep = 0.3, rows = 8, seed = 0 }) {
  const pos = [], uv = [], idx = [], w = rows + 1;
  spots.forEach(([x, y, z, wx, wz, s], i) => {
    // szerokie kolumny, a na nich wezsze; miedzy nimi szczelina az do sciany
    const a = s * 0.9 + seed, fat = Math.abs(Math.sin(a * 1.31 + 2 * wave(a * 0.6))) ** 0.7, thin = Math.abs(Math.sin(a * 4.7 + 3 * wave(a * 1.9))) ** 0.8, tail = long(s) * (0.42 + 0.4 * fat * wave(a * 0.8 + 9) + 0.3 * thin * wave(a * 2.7));
    for (let j = 0; j <= rows; j++) {
      const t = j / rows, v = tail * t, out = deep * (0.18 + 0.62 * fat + 0.34 * thin + 0.22 * wave(a * 3 + v * 2.3)) * Math.sqrt(Math.min(1, t * 5)) * (1 - t ** 2.6);
      pos.push(x + wx * out, y - v, z + wz * out); uv.push(FALL + s, y - v);
      if (i && j) { const q = i * w + j; idx.push(q - w - 1, q - w, q - 1, q - w, q, q - 1); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g);
}
/** Zaslona dookola: kolumna albo okap. */
export const ring = (x, y, z, rx, rz, options, n = 84) => icefall(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [x + c * rx, y, z + s * rz, c, s, (i / n) * Math.round(6.283 * rx)]; }), options);
