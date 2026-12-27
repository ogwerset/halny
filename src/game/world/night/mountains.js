// Dal: zbocza wokol skoczni, dolina i granie az po horyzont. Jedna siatka na siatce biegunowej, oswietlona wzorem, a mgle dokladaja obrobka obrazu i odleglosc.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';
import { later } from './build.js';
import { flatten, okolicaOf } from '../../okolice.js';
import { siteOf } from '../../sites.js';
import { PLAN, planOf } from './okolica.js';

const TURN = 560, RINGS = 148, NEAR = 120, FAR = 3300, ROW = TURN + 1, SLICES = 28; // na niskiej jakosci co drugi wierzcholek; SLICES: wycinki kola, z ktorych rysuja sie tylko te przed kamera
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Szum wartosci o gladkich przejsciach, zawsze taki sam dla tego samego ziarna. */
function createNoise(seed) {
  const h = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
}
/**
 * Granie jak po erozji: ostry grzbiet, od niego zebra i zleby, a w dolinach gladko, bo na stromym drobny szum gasnie. 0-1.
 * Nachylenie zbieram z oktaw po drodze, z roznicy wartosci obok.
 */
function ridges(noise, x, y, rough) {
  const wx = noise(x * 0.8 + 5.2, y * 0.8) - 0.5, wy = noise(x * 0.8, y * 0.8 + 8.7) - 0.5; x += wx * 0.7; y += wy * 0.7;
  let sum = 0, amp = 0.56, prev = 1, dx = 0, dy = 0;
  for (let k = 0; k < 6; k++) {
    const at = (u, v) => 1.05 - Math.sqrt((noise(u + k * 17.3, v - k * 9.1) * 2 - 1) ** 2 + 0.006 * (1 + k)), n = at(x, y), e = 0.08;
    dx += (at(x + e, y) - n) / e * 0.42; dy += (at(x, y + e) - n) / e * 0.42;
    sum += (n ** 1.35 * amp * prev) / (1 + 0.55 * (dx * dx + dy * dy)); prev = 0.3 + 0.7 * n; amp *= 0.44 + 0.08 * rough;
    [x, y] = [x * 1.62 + y * 1.18, y * 1.62 - x * 1.18]; // obrot, zeby kolejne oktawy nie ukladaly sie w krate
  }
  return Math.min(1.1, sum * 1.25);
}

/**
 * Ktore wycinki kola widzi kamera: [od ktorego, ile kolejnych]. slices: [min y, max y, x, z, x, z...] obrysu kazdego wycinka, m: elementy macierzy z ukladu swiata na ekran.
 * Wycinek znika, gdy caly jego obrys lezy za jednym bokiem kadru. Przed kamera zawsze jest jeden ciagly luk, wiec wystarcza jedno rysowanie.
 */
export function seenSlices(slices, m) {
  const n = slices.length, seen = slices.map(([low, high, ...at]) => {
    let left = true, right = true, over = true, under = true, back = true;
    for (let i = 0; i < at.length; i += 2) for (const y of [low, high]) {
      const x = at[i], z = at[i + 1], w = m[3] * x + m[7] * y + m[11] * z + m[15], sx = m[0] * x + m[4] * y + m[8] * z + m[12], sy = m[1] * x + m[5] * y + m[9] * z + m[13];
      if (sx > -w) left = false; if (sx < w) right = false; if (sy > -w) under = false; if (sy < w) over = false; if (w > 0) back = false;
    }
    return !(left || right || over || under || back);
  });
  let gap = 0, end = 0; for (let from = 0; from < n; from++) { let k = 0; while (k < n && !seen[(from + k) % n]) k++; if (k > gap) { gap = k; end = (from + k) % n; } }
  return [end, n - gap];
}

/** Generator: siatka i cienie grani to najdluzsze liczenie w calej scenie, wiec co kilka pierscieni oddaje sterowanie. */
export function* createNightMountains(ctx) {
  const { hill, ground, look, masts, assets, quality } = ctx, town = okolicaOf(hill).far;
  const object = new THREE.Group(), jobs = [], { high, rough, trees, light, drop, clouds } = look.peaks, noise = createNoise(hill.K), cx = hill.n * 0.6, floor = hill.flatY, { water, valley, lumps } = siteOf(hill), sea = water === null ? null : floor + water;
  const nearEnd = hill.xAt(hill.HS * 2.2 + 250) - 30, nearTop = hill.inrunAt(hill.maxU).x - 70;
  /** Ile metrow od terenu, po ktorym da sie jezdzic. */
  const away = (x, z) => Math.hypot(Math.max(0, Math.abs(z) - 150), Math.max(0, x - nearEnd, nearTop - x));
  const height = (x, z) => {
    const side = Math.max(-420, Math.min(420, z)), d = away(x, z), beyond = smooth(0, 700, x - nearEnd), base = ground.groundHeight(hill, Math.max(x, -900), side) * (1 - beyond) + (floor + valley) * beyond;
    // przed skocznia lezy dolina, wiec granie w kierunku skoku stoja dalej i nizej
    const ahead = smooth(0.35, 0.95, (x - cx) / (Math.hypot(x - cx, z) + 1)), from = 140 + ahead * 620, rise = smooth(from, from + 1500, d);
    const y = flatten(town, floor + valley, x, z, base - 3 - drop * smooth(60, 620, d) + rise * high * (0.1 + 1.05 * ridges(noise, x / 1500, z / 1500, rough) ** 1.2) * (1 - 0.55 * ahead) + smooth(0, 240, d) * (noise(x / 95, z / 95) - 0.5) * lumps);
    if (sea !== null) return Math.max(y, sea);
    return clouds === null ? y : Math.max(y, floor + clouds + noise(x / 260 + 40, z / 260) * 46 + noise(x / 90, z / 90 + 9) * 18);
  };
  const pos = new Float32Array(ROW * (RINGS + 1) * 3), mesh = (step) => { // wycinek za wycinkiem i jeszcze raz to samo, zeby luk przez poczatek kola tez byl jednym kawalkiem listy
    const idx = [], wide = TURN / SLICES; for (let s = 0; s < SLICES; s++) for (let r = step; r <= RINGS; r += step) for (let a = s * wide + step; a <= (s + 1) * wide; a += step) { const i = r * ROW + a, j = i - step * ROW; idx.push(j - step, j, i - step, j, i, i - step); }
    const all = new Uint32Array(idx.length * 2); all.set(idx); all.set(idx, idx.length); return new THREE.BufferAttribute(all, 1);
  };
  // pierscienie zaczynaja sie pod terenem skoczni i gestnieja przy niej; srodek jest elipsa wzdluz stoku
  const half = (nearEnd - nearTop) / 2, mid = (nearEnd + nearTop) / 2;
  for (let r = 0, p = 0; r <= RINGS; r++) for (let a = 0; a <= TURN; a++, p += 3) {
    if (a === 0 && r % 14 === 13) yield;
    const t = r / RINGS, k = NEAR + (FAR - NEAR) * t ** 2.1, w = (a / TURN) * Math.PI * 2, x = mid + Math.cos(w) * (half * (1 - t) * 0.94 + k - 110 * (1 - t) ** 6), z = Math.sin(w) * k;
    pos[p] = x; pos[p + 1] = height(x, z); pos[p + 2] = z;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(mesh(1)); g.computeVertexNormals();
  { const n = g.attributes.normal; for (let r = 0; r <= RINGS; r++) { const a = r * ROW, b = a + TURN; for (const k of ['X', 'Y', 'Z']) { const v = (n[`get${k}`](a) + n[`get${k}`](b)) / 2; n[`set${k}`](a, v); n[`set${k}`](b, v); } } if (n.getY(TURN * 4) < 0) for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; }
  // x: czy slonce dochodzi (cien rzucany przez granie), y: ile nieba widac z tego miejsca. Liczone co drugi wierzcholek, reszta ze srednich
  const open = new Float32Array(ROW * (RINGS + 1) * 2).fill(1), sun = masts.sun ?? new THREE.Vector3(...look.sun.dir).normalize(), day = look.masts === false, slope = sun.y / Math.hypot(sun.x, sun.z), run = [sun.x / Math.hypot(sun.x, sun.z), sun.z / Math.hypot(sun.x, sun.z)];
  for (let r = 0; r <= RINGS; r += 2) for (let a = 0; a <= TURN; a += 2) {
    if (a === 0 && r % 20 === 18) yield;
    const i = r * ROW + a, x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let lit = 1;
    if (day && r > 8) for (let s = 40; s < 2200 && lit > 0; s *= 1.45) lit = Math.min(lit, 0.5 + (y + 8 + s * slope - height(x + run[0] * s, z + run[1] * s)) / (s * 0.09 + 10));
    open[i * 2] = Math.max(0, lit);
    if (r > 2 && r < RINGS - 2) { const wide = (o) => pos[(r + o) * ROW * 3 + a * 3 + 1] + pos[(r - o) * ROW * 3 + a * 3 + 1], turn = (o) => pos[(r * ROW + (a + o) % TURN) * 3 + 1] + pos[(r * ROW + (a - o + TURN) % TURN) * 3 + 1], d = Math.hypot(pos[((r + 2) * ROW + a) * 3] - x, pos[((r + 2) * ROW + a) * 3 + 2] - z); open[i * 2 + 1] = Math.min(1.25, Math.max(0.35, 1 - ((wide(2) + turn(4)) / 4 - y) / d * 1.6)); }
  }
  for (let r = 0; r <= RINGS; r += 2) for (let a = 1; a < TURN; a += 2) for (const k of [0, 1]) { const i = (r * ROW + a) * 2 + k; open[i] = (open[i - 2] + open[i + 2]) / 2; }
  for (let r = 1; r < RINGS; r += 2) for (let i = r * ROW * 2; i < (r + 1) * ROW * 2; i++) open[i] = (open[i - ROW * 2] + open[i + ROW * 2]) / 2;
  g.setAttribute('open', new THREE.BufferAttribute(open, 2));
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...planOf(ctx).uniforms, tField: later(assets.loadTexture('snieg/pole.webp', { srgb: false, repeat: 1 }), [158, 158, 158], jobs), uSun: { value: sun }, uSunColor: { value: new THREE.Vector3(...look.sun.color) }, uLight: { value: new THREE.Vector3(...light) }, uLine: { value: floor + trees }, uSea: { value: sea === null ? -1e5 : sea + 0.4 }, uCliff: { value: new THREE.Vector3(...siteOf(hill).cliff.map((v) => v * (siteOf(hill).ice ? 0.45 : 0.95))) }, uSky: { value: new THREE.Vector3(...look.sky.horizon) }, uCloud: { value: clouds === null ? -1e5 : floor + clouds + 52 }, uCloudColor: { value: new THREE.Vector3(...(look.peaks.sea ?? look.sky.cloud)) } },
    vertexShader: 'attribute vec2 open; varying vec3 at, n; varying vec2 vOpen; void main(){ at = position; n = normal; vOpen = open; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      varying vec3 at, n; varying vec2 vOpen; uniform sampler2D tField; uniform vec3 uSun, uSunColor, uLight, uCloudColor; uniform float uLine, uCloud, uSea; uniform vec3 uSky, uCliff; ${PLAN}
      float spread(vec3 p, vec3 w){ return texture2D(tField, p.zy).r * w.x + texture2D(tField, p.xz).r * w.y + texture2D(tField, p.xy).r * w.z - .62; }
      // smugi w dol sciany (dlugosc t) albo wzdluz niej (szerokosc s): zleby, zebra, polki
      float streak(vec3 p, vec2 w, float s, float t){ return texture2D(tField, vec2(p.z / s, p.y / t)).r * w.x + texture2D(tField, vec2(p.x / s, p.y / t)).r * w.y - .62; }
      void main(){
        vec3 N = normalize(n); if (N.y < 0.) N = -N;
        vec3 w = N * N; w *= w; w /= w.x + w.y + w.z; // rzut z trzech stron, zeby faktura nie rozciagala sie na scianach
        float big = texture2D(tField, at.xz / 610.).r - .62, mid = spread(at / 173., w), fine = spread(at.yzx / 47., w.yzx);
        // skala wychodzi na stromym; w niej zleby pelne sniegu, zebra i polki, na ktorych snieg lezy pasami
        float steep = 1. - N.y, wall = smoothstep(.14, .30, steep); vec2 f = abs(N.xz); f = f * f + .001; f /= f.x + f.y; vec3 q = at + vec3(60., 45., 60.) * mid;
        float gully = streak(q, f, 170., 900.), rib = streak(q + 31., f, 47., 260.), ledge = streak(q + 77., f, 390., 37.);
        float turned = dot(N, uSun), rock = smoothstep(.27, .42, steep - .2 * smoothstep(.25, -.5, turned) + .55 * mid + .5 * fine + .4 * big - wall * (1.1 * gully + .8 * rib + 1.1 * ledge));
        // rzezba: zebro ma strone oswietlona i strone w cieniu
        vec3 side = normalize(vec3(-N.z, 0., N.x) + 1e-4);
        float slant = (gully - streak(q + side * 12., f, 170., 900.)) * 5. + (rib - streak(q + side * 5. + 31., f, 47., 260.)) * 3.5;
        N = normalize(N + vec3(mid, 0., fine) * (.4 + .5 * rock) + side * clamp(slant, -.8, .8) * wall);
        vec3 c = mix(vec3(.90, .93, .97), mix(uCliff, vec3(.62, .65, .70), clamp(.16 + 1.2 * ledge - 1.4 * rib, 0., .5)) * clamp(1. + 2.2 * fine + 2. * rib, .5, 1.6), rock);
        // las: ciemne plamy ponizej gornej granicy, coraz rzadsze ku gorze
        float wood = smoothstep(uLine + 60. + 260. * big, uLine - 60. + 260. * big, at.y) * smoothstep(.62, .40, steep) * smoothstep(-.10, .02, mid * .7 + big * .5 + .06);
        c = mix(c, vec3(.085, .105, .095) * (1. + 1.5 * mid), wood * mix(.96, .5, smoothstep(-.02, .10, fine)));
        vec3 light = uSunColor * max(dot(N, uSun), 0.) * smoothstep(.05, .95, vOpen.x) + uLight * 3.1416 * (.5 + .45 * N.y + .3 * dot(N, vec3(-uSun.z, 0., uSun.x)) + .12 * dot(N, uSun)) * vOpen.y;
        vec3 plan_ = plan(at.xz); if (at.y < uLine) c = paved(c, plan_.r, mid);
        c *= light * .3183 + lampLight(plan_);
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
  const land = new THREE.Mesh(g, material), fineMesh = g.index, coarse = mesh(2); object.add(land);
  const slices = Array.from({ length: SLICES }, (_, s) => {
    const wide = TURN / SLICES, out = [Infinity, -Infinity]; for (let r = 0; r <= RINGS; r++) for (let a = s * wide; a <= (s + 1) * wide; a++) { const y = pos[(r * ROW + a) * 3 + 1]; out[0] = Math.min(out[0], y); out[1] = Math.max(out[1], y); }
    for (const r of [0, 20, 60, 100, RINGS]) for (const a of [s * wide, (s + 0.5) * wide, (s + 1) * wide]) out.push(pos[(r * ROW + a) * 3], pos[(r * ROW + a) * 3 + 2]); return out;
  }), screen = new THREE.Matrix4();
  land.frustumCulled = false; land.onBeforeRender = (renderer, scene, camera) => { const [from, many] = seenSlices(slices, screen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements), size = g.index.count / 2 / SLICES; g.setDrawRange(from * size, many * size); };
  const setQuality = (q) => { g.setIndex(q === 'low' ? coarse : fineMesh); g.setDrawRange(0, g.index.count / 2); }; setQuality(quality);
  return { object, ready: Promise.all(jobs), setQuality, dispose() { disposeTree(object); } };
}
