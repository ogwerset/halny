// Lej po uderzeniu z ogromnej wysokosci: misa z walem wypchnietego sniegu i bryly, ktore z niego wylecialy. Ksztalt i czas daje core/wreck.js.
// Siatka zeskoku zostaje cala. Otwor robi niewidoczna tarcza: zapisuje glebokosc rowno z powierzchnia po narysowaniu misy, a przed sniegiem, wiec snieg jej nie przykrywa.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../../../core/tuning.js';
import { bowl, shapeOf } from '../../../core/wreck.js';
import { disposeTree } from '../kit.js';
import { later } from './build.js';
import { lit } from './lit.js';

const RINGS = [0, 0.12, 0.24, 0.36, 0.47, 0.57, 0.66, 0.74, 0.81, 0.87, 0.92, 0.96, 1, 1.05, 1.1, 1.16, 1.23, 1.32, 1.44, 1.6], ROUND = 72, LUMPS = 260;
const hash = (n) => { const x = Math.sin(n * 91.7 + 4.3) * 43758.5453; return x - Math.floor(x); }, smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// faktura z trzech stron: na stromej scianie rzut z gory rozciagal ja w smugi
const HEAD = `uniform sampler2D tGrain, tLump; vec2 gDent;
vec2 dent(sampler2D t, vec3 p, vec3 w){ return (texture2D(t, p.xz).xy * w.y + texture2D(t, p.xy).xy * w.z + texture2D(t, p.zy).xy * w.x) * 2. - 1.; }\n`;
const COLOR = /* glsl */`
  { vec3 w = pow(abs(normalize(vWorldN)), vec3(3.)); w /= w.x + w.y + w.z; vec2 a = dent(tLump, vWorld / 1.7, w), b = dent(tLump, vWorld.zxy / .52, w.zxy), c = dent(tGrain, vWorld / .31, w);
    gDent = a * .75 + b * .5 + c * .22;
    float open_ = exp(-vDeep * 1.15); vec3 snow = mix(vec3(.56, .69, .82), vec3(.95, .97, .985), open_) * (.93 + .1 * a.x + .07 * b.y); // w glebi swiatlo przechodzi przez snieg i zostaje z niego sam blekit
    diffuseColor.rgb *= snow * mix(.5, 1., open_); }
`;
const NORMAL = `{ vec3 N = normalize(vWorldN), T = normalize(vec3(N.y, -N.x, 0.) + vec3(1e-4)), B = cross(T, N); normal = normalize((viewMatrix * vec4(normalize(N - T * gDent.x - B * gDent.y), 0.)).xyz); }`;

export function createNightCrater({ hill, masts, assets, quality }) {
  const object = new THREE.Group(), jobs = [], rows = RINGS.length, cols = ROUND + 1, pos = new Float32Array(rows * cols * 3), deep = new Float32Array(rows * cols), index = [];
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < ROUND; j++) { const a = i * cols + j, b = a + cols; index.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('deep', new THREE.BufferAttribute(deep, 1)); g.setIndex(index);
  const grain = { tGrain: later(assets.loadTexture('snieg/gladki-normal.webp', { srgb: false, repeat: 1 }), [128, 128, 255], jobs), tLump: later(assets.loadTexture('snieg/udeptany-normal.webp', { srgb: false, repeat: 1 }), [128, 128, 255], jobs) };
  const snow = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, envMapIntensity: 0.55 }), masts, { uniforms: grain, attrs: 'attribute float deep;\n', pass: 'varying float vDeep;\n', vertex: 'vDeep = deep;\n', head: HEAD, color: COLOR, normal: NORMAL, matte: true });
  const crumb = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, envMapIntensity: 0.9 }), masts, { uniforms: grain, attrs: 'attribute float deep;\n', pass: 'varying float vDeep;\n', vertex: 'vDeep = 0.;\n', head: HEAD, color: COLOR, normal: NORMAL.replace('normalize(vWorldN)', 'normalize(normalize(vWorldN) + vec3(0., .95, 0.))'), matte: true }); // snieg ze wszystkich stron oswietla bryle od spodu, bez tego wygladala jak kamien
  const pit = new THREE.Mesh(g, snow); pit.receiveShadow = true; pit.frustumCulled = false;
  // tarcza na powierzchni, tylko glebokosc
  const lid = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })), rim = 13, flat = new Float32Array(rim * cols * 3); // pierwsze 13 pierscieni: do brzegu
  lid.geometry.setAttribute('position', new THREE.BufferAttribute(flat, 3)); lid.geometry.setIndex(index.filter((_, i) => i < (rim - 1) * ROUND * 6)); lid.frustumCulled = false; lid.userData.place = -3;
  // bryly ubitego sniegu: od okruchow po kawalki wielkosci glowy, obtluczone, bez ostrych scian
  const chunk = (detail) => { const ball = new THREE.IcosahedronGeometry(1, detail); ball.deleteAttribute('uv'); ball.deleteAttribute('normal'); const rock = mergeVertices(ball), rp = rock.attributes.position; ball.dispose(); for (let i = 0; i < rp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(rp, i), k = 0.8 + 0.16 * Math.sin(v.x * 3.1 + 1) * Math.sin(v.y * 2.7 + v.z * 2) + 0.1 * Math.sin(v.x * 7 + v.z * 5) * Math.sin(v.y * 8) + 0.14 * hash(i); rp.setXYZ(i, v.x * k, v.y * k, v.z * k); } rock.computeVertexNormals(); rock.setAttribute('deep', new THREE.Float32BufferAttribute(new Float32Array(rp.count), 1)); return rock; };
  const fine = chunk(3), coarse = chunk(1); // na niskiej jakosci 80 trojkatow na bryle zamiast 320 i bez cienia
  const lumps = new THREE.InstancedMesh(fine, crumb, LUMPS); lumps.castShadow = lumps.receiveShadow = true; lumps.frustumCulled = false; lumps.count = 0;
  object.add(pit, lid, lumps); object.visible = false; const setQuality = (q) => { lumps.geometry = q === 'low' ? coarse : fine; lumps.castShadow = q !== 'low'; }; setQuality(quality);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), axis = new THREE.Vector3(), size = new THREE.Vector3(), at = new THREE.Vector3(); let shown = '', settled = -1, flights = [], rest = 0;
  const height = (x) => hill.floor(x), lean = (x) => Math.cos(hill.floorSlope(x));
  /** Wal: snieg wypchniety na boki i przed cialo, nierowny. */
  const bank = (h, r, turn) => { const n = 0.62 + 0.55 * Math.sin(turn * 3 + h.x) * Math.sin(turn * 7 + 1.3 * h.x) + 0.35 * Math.sin(turn * 17 + h.x * 3) + 0.2 * Math.sin(turn * 31 + r * 19); return Math.max(0.12, n) * (0.2 + 0.1 * Math.cos(turn)) * h.deep ** 0.7 * Math.exp(-(((r - 1.1) / (r < 1.1 ? 0.1 : 0.19)) ** 2)) - (r > 1.4 ? 0.06 * smooth(1.4, 1.6, r) : 0); };
  function dig(h) {
    const now = 1 - (1 - Math.min(1, h.age / h.time)) ** 2;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const r = RINGS[i], turn = ((j % ROUND) / ROUND) * Math.PI * 2, c = Math.cos(turn), x = h.x + r * c * (c > 0 ? h.ahead : h.back), z = h.z + r * Math.sin(turn) * h.across, k = i * cols + j, y = height(x), torn = shapeOf(h, x, z);
      const lump = torn > 0.02 ? 0.1 * h.deep * Math.min(1, torn * 3) * (Math.sin(x * 5.1 + z * 3.7) * Math.sin(z * 6.3 - x * 2.9) + 0.5 * Math.sin(x * 13 + 1) * Math.sin(z * 11)) : 0;
      const low = bowl(h, x, z) + lump * now; pos.set([x, y - low / lean(x) + bank(h, r, turn) * now, z], k * 3); deep[k] = Math.max(0, low); if (i < rim) flat.set([x, y + 0.012, z], k * 3);
    }
    g.attributes.position.needsUpdate = g.attributes.deep.needsUpdate = lid.geometry.attributes.position.needsUpdate = true; g.computeVertexNormals();
    const n = g.attributes.normal; for (let i = 0; i < rows; i++) { const a = i * cols, b = a + ROUND; n.setXYZ(b, n.getX(a), n.getY(a), n.getZ(a)); }
  }
  /** Tor kazdej bryly liczy sie raz: skad, dokad i jak dlugo leci. */
  function launch(h) {
    const many = Math.round(LUMPS * Math.min(1, 0.2 + h.deep * 0.8)); flights = [];
    for (let i = 0; i < many; i++) {
      const [a, b, c, d, e, f] = [1, 2, 3, 4, 5, 6].map((k) => hash(i * 7.13 + k * 1.7 + (h.x % 17))), turn = a * Math.PI * 2, cos = Math.cos(turn), sin = Math.sin(turn), big = 0.012 + 0.032 * b * b + 0.1 * b ** 14 * Math.min(1.4, h.deep + 0.4), r = 0.55 + 0.5 * c, x = h.x + r * cos * (cos > 0 ? h.ahead : h.back), z = h.z + r * sin * h.across;
      const out = h.vn * (0.05 + 0.3 * d ** 2), s = hill.floorSlope(x), v = [Math.cos(s) * h.vt * (0.04 + 0.22 * e) + cos * out * 0.7, h.vn * (0.08 + 0.42 * f * f) - Math.sin(s) * h.vt * 0.1, sin * out], y = height(x) - 0.4 * bowl({ ...h, age: 9 }, x, z);
      let t = 0; const dt = 0.02; while (t < 4) { t += dt; const px = x + v[0] * t; if (y + v[1] * t - (G * t * t) / 2 < height(px) - bowl({ ...h, age: 9 }, px, z + v[2] * t) + big * 0.3) break; }
      flights.push({ x, y, z, v, t, big, axis: [d - 0.5, e - 0.5, f - 0.5], spin: 4 + 14 * e, wide: [0.8 + 0.6 * d, 0.6 + 0.3 * e, 0.8 + 0.5 * f] });
    }
    rest = Math.max(0, ...flights.map((o) => o.t)); lumps.count = many;
  }
  function fly(h) {
    flights.forEach((o, i) => {
      const t = Math.min(h.age, o.t); at.set(o.x + o.v[0] * t, o.y + o.v[1] * t - (G * t * t) / 2, o.z + o.v[2] * t); q.setFromAxisAngle(axis.set(...o.axis).normalize(), o.spin * t);
      lumps.setMatrixAt(i, m.compose(at, q, size.set(...o.wide).multiplyScalar(o.big * Math.min(1, 0.3 + h.age * 12))));
    }); lumps.instanceMatrix.needsUpdate = true;
  }
  return {
    object, setQuality, ready: Promise.all(jobs),
    update(dt, { frame }) {
      const h = frame.hole; object.visible = !!h; if (!h) { shown = ''; return; }
      const key = `${h.x.toFixed(3)}|${h.deep.toFixed(3)}`, fresh = key !== shown; if (fresh) { shown = key; settled = -1; launch(h); }
      const age = Math.min(h.age, Math.max(h.time, rest)); if (age === settled) return;
      if (fresh || Math.min(settled, h.age) < h.time) dig(h); fly(h); settled = age;
    },
    dispose() { fine.dispose(); coarse.dispose(); disposeTree(object); },
  };
}
