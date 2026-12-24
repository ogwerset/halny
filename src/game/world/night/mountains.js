// Dal: zbocza wokol skoczni, dolina i granie az po horyzont. Jedna siatka na siatce biegunowej, oswietlona wzorem, a mgle dokladaja obrobka obrazu i odleglosc.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';
import { later } from './build.js';
import { siteOf } from '../../sites.js';

const TURN = 416, RINGS = 60, NEAR = 120, FAR = 3300;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Szum wartosci o gladkich przejsciach, zawsze taki sam dla tego samego ziarna. */
function createNoise(seed) {
  const h = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
}
/** Granie: szum zlamany w ostre grzbiety, drobniejszy tam, gdzie juz jest wysoko. 0-1. */
function ridges(noise, x, y, rough) {
  const wx = noise(x * 0.9 + 5.2, y * 0.9) - 0.5, wy = noise(x * 0.9, y * 0.9 + 8.7) - 0.5; x += wx * 0.9; y += wy * 0.9;
  let sum = 0, amp = 0.62, prev = 1, f = 1;
  for (let k = 0; k < 6; k++) { const n = 1 - Math.abs(noise(x * f + k * 17.3, y * f - k * 9.1) * 2 - 1); sum += n ** 1.7 * amp * prev; prev = 0.35 + 0.65 * n; f *= 2.11; amp *= 0.4 + 0.1 * rough; }
  return Math.min(1.1, sum);
}

export function createNightMountains({ hill, rng, ground, look, masts, assets }) {
  const object = new THREE.Group(), jobs = [], { high, rough, trees, light, drop, clouds } = look.peaks, noise = createNoise(hill.K), cx = hill.n * 0.6, floor = hill.flatY, { water, valley } = siteOf(hill), sea = water === null ? null : floor + water;
  const nearEnd = hill.xAt(hill.HS * 2.2 + 250) - 30, nearTop = hill.inrunAt(hill.maxU).x - 70;
  /** Ile metrow od terenu, po ktorym da sie jezdzic. */
  const away = (x, z) => Math.hypot(Math.max(0, Math.abs(z) - 150), Math.max(0, x - nearEnd, nearTop - x));
  const height = (x, z) => {
    const side = Math.max(-420, Math.min(420, z)), d = away(x, z), beyond = smooth(0, 700, x - nearEnd), base = ground.groundHeight(hill, Math.max(x, -900), side) * (1 - beyond) + (floor + valley) * beyond;
    // przed skocznia lezy dolina, wiec granie w kierunku skoku stoja dalej i nizej
    const ahead = smooth(0.35, 0.95, (x - cx) / (Math.hypot(x - cx, z) + 1)), from = 140 + ahead * 620, rise = smooth(from, from + 1500, d);
    const y = base - 3 - drop * smooth(60, 620, d) + rise * high * (0.1 + 1.05 * ridges(noise, x / 1150, z / 1150, rough) ** 1.5) * (1 - 0.55 * ahead) + smooth(0, 240, d) * (noise(x / 95, z / 95) * 16 - 8);
    if (sea !== null) return Math.max(y, sea);
    return clouds === null ? y : Math.max(y, floor + clouds + noise(x / 260 + 40, z / 260) * 46 + noise(x / 90, z / 90 + 9) * 18);
  };
  const pos = new Float32Array((TURN + 1) * (RINGS + 1) * 3), idx = [];
  // pierscienie zaczynaja sie pod terenem skoczni i gestnieja przy niej; srodek jest elipsa wzdluz stoku
  const half = (nearEnd - nearTop) / 2, mid = (nearEnd + nearTop) / 2;
  for (let r = 0, p = 0; r <= RINGS; r++) for (let a = 0; a <= TURN; a++, p += 3) {
    const t = r / RINGS, k = NEAR + (FAR - NEAR) * t ** 2.1, w = (a / TURN) * Math.PI * 2, x = mid + Math.cos(w) * (half * (1 - t) * 0.94 + k), z = Math.sin(w) * k;
    pos[p] = x; pos[p + 1] = height(x, z); pos[p + 2] = z;
    if (r && a) { const i = r * (TURN + 1) + a, j = i - TURN - 1; idx.push(j - 1, j, i - 1, j, i, i - 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  { const n = g.attributes.normal; for (let r = 0; r <= RINGS; r++) { const a = r * (TURN + 1), b = a + TURN; for (const k of ['X', 'Y', 'Z']) { const v = (n[`get${k}`](a) + n[`get${k}`](b)) / 2; n[`set${k}`](a, v); n[`set${k}`](b, v); } } if (n.getY(TURN * 4) < 0) for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; }
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { tField: later(assets.loadTexture('snieg/pole.webp', { srgb: false, repeat: 1 }), [158, 158, 158], jobs), uSun: { value: masts.sun ?? new THREE.Vector3(...look.sun.dir).normalize() }, uSunColor: { value: new THREE.Vector3(...look.sun.color) }, uLight: { value: new THREE.Vector3(...light) }, uLine: { value: floor + trees }, uSea: { value: sea === null ? -1e5 : sea + 0.4 }, uCliff: { value: new THREE.Vector3(...siteOf(hill).cliff.map((v) => v * (siteOf(hill).ice ? 0.45 : 0.95))) }, uSky: { value: new THREE.Vector3(...look.sky.horizon) }, uCloud: { value: clouds === null ? -1e5 : floor + clouds + 52 }, uCloudColor: { value: new THREE.Vector3(...(look.peaks.sea ?? look.sky.cloud)) } },
    vertexShader: 'varying vec3 at, n; void main(){ at = position; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      varying vec3 at, n; uniform sampler2D tField; uniform vec3 uSun, uSunColor, uLight, uCloudColor; uniform float uLine, uCloud, uSea; uniform vec3 uSky, uCliff;
      float spread(vec3 p, vec3 w){ return texture2D(tField, p.zy).r * w.x + texture2D(tField, p.xz).r * w.y + texture2D(tField, p.xy).r * w.z - .62; }
      void main(){
        vec3 N = normalize(n); if (N.y < 0.) N = -N;
        vec3 w = N * N; w *= w; w /= w.x + w.y + w.z; // rzut z trzech stron, zeby faktura nie rozciagala sie na scianach
        float big = texture2D(tField, at.xz / 610.).r - .62, mid = spread(at / 173., w), fine = spread(at.yzx / 47., w.yzx);
        // skala wychodzi na stromym, snieg trzyma sie polek i zlebow
        float steep = 1. - N.y, rock = smoothstep(.30, .50, steep + .8 * mid + .6 * fine);
        N = normalize(N + vec3(mid, 0., fine) * (.5 + rock));
        vec3 c = mix(vec3(.90, .93, .97), uCliff * mix(.65, 1.35, .5 + fine * 2.), rock);
        // las: ciemne plamy ponizej gornej granicy, coraz rzadsze ku gorze
        float wood = smoothstep(uLine + 60. + 260. * big, uLine - 60. + 260. * big, at.y) * smoothstep(.62, .40, steep) * smoothstep(-.10, .02, mid * .7 + big * .5 + .06);
        c = mix(c, vec3(.085, .105, .095) * (1. + 1.5 * mid), wood * mix(.96, .5, smoothstep(-.02, .10, fine)));
        vec3 light = uSunColor * max(dot(N, uSun), 0.) + uLight * 3.1416 * (.55 + .45 * N.y);
        c *= light * .3183;
        // morze chmur: miekka gora, jasniejsza od strony slonca
        float sea = smoothstep(uCloud + 16., uCloud - 14., at.y + 30. * mid);
        c = mix(c, uCloudColor * (.62 + .5 * max(dot(normalize(normalize(n) + vec3(big, 0., mid) * 1.3), uSun), 0.) + .5 * mid), sea);
        // zamarznieta zatoka: ciemny lod, na nim plamy nawianego sniegu i odbite niebo
        if (at.y < uSea) {
          float drift = smoothstep(-.02, .12, texture2D(tField, at.xz / 230.).r - .62 + .6 * (texture2D(tField, at.zx / 61.).r - .62)), far = pow(1. - clamp(normalize(cameraPosition - at).y, 0., 1.), 4.);
          vec3 ice = vec3(.05, .085, .11) * (uLight * 3.1416 + uSunColor * max(uSun.y, 0.)) * .3183 + uSky * (.12 + .75 * far);
          c = mix(ice, vec3(.80, .86, .92) * (uLight * 3.1416 + uSunColor * max(uSun.y, 0.)) * .3183, drift * .75);
        }
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const land = new THREE.Mesh(g, material); object.add(land);

  // miasteczko w dolinie, w kierunku skoku
  if (look.town) {
    const at = [], tint = [];
    for (let i = 0; i < 170; i++) {
      const a = 0.29 + (rng.next() + rng.next() - 1) * 0.55, d = rng.range(560, 860), warm = rng.next() < 0.8, x = hill.n + Math.cos(a) * d, z = Math.sin(a) * d;
      at.push(x, height(x, z) + 3 + rng.next() * 5, z);
      const k = rng.range(0.5, 2.4) * look.town; tint.push(k, k * (warm ? 0.72 : 0.95), k * (warm ? 0.4 : 0.9));
    }
    const p = new THREE.BufferGeometry(); p.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); p.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    object.add(new THREE.Points(p, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, toneMapped: false })));
  }
  return { object, ready: Promise.all(jobs), dispose() { disposeTree(object); } };
}
