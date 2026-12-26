// Maskotka Serowiny: czlowiek w stroju z gabki, trojkat sera w czerwonym wosku. Do tego dmuchany ser obok wybiegu. Co i kiedy robi, mowi game/maskotka.js.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { brand } from '../../pismo.js';
import { CHLUST, DOBIEGA, spotkanie } from '../../maskotka.js';
import { okolicaOf } from '../../okolice.js';
import { siteOf } from '../../sites.js';
import { disposeTree } from '../kit.js';
import { canvasTexture } from './build.js';
import { lit } from './lit.js';
import { GLAB, SER, WOSK } from './ser.js';

const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, wave = (t, hz, p = 0) => Math.sin(6.283 * hz * t + p);
const hash = (n) => { const x = Math.sin(n * 127.1 + 9.3) * 43758.5453; return x - Math.floor(x); };

// --- stroj ---
const HALF = 0.47, TALL = 1.42, HIP = 0.56, RIND = 0.34; // rad: polowa kata kawalka, m: wysokosc kawalka, bioder i wosku u dolu
const at = (a, r) => [Math.sin(a) * r, TALL - Math.cos(a) * r];
/** Obrys o zaokraglonych rogach. */
function rounded(points, r) {
  const s = new THREE.Shape(), n = points.length; points.forEach((p, i) => { const a = points[(i + n - 1) % n], b = points[(i + 1) % n], q = (o) => { const d = Math.hypot(o[0] - p[0], o[1] - p[1]), k = Math.min(0.5, (r[i] ?? 0) / d); return [p[0] + (o[0] - p[0]) * k, p[1] + (o[1] - p[1]) * k]; }, [u, v] = [q(a), q(b)]; if (i) s.lineTo(...u); else s.moveTo(...u); s.quadraticCurveTo(...p, ...v); });
  s.closePath(); return s;
}
const arc = (r, a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n, r));
const slab = (shape, deep, bevel) => toCreasedNormals(new THREE.ExtrudeGeometry(shape, { depth: deep - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 16 }).translate(0, 0, -deep / 2 + bevel).rotateY(Math.PI / 2), 0.9);
/** Kilka bryl w jednej siatce, kazda w swojej barwie. list: [[geometria, barwa], ...] */
function piece(list, material) {
  const parts = list.map(([g, hex]) => { const o = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex).toArray(), n = o.attributes.position.count; for (const name of Object.keys(o.attributes)) if (!['position', 'normal'].includes(name)) o.deleteAttribute(name); o.setAttribute('color', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => c[i % 3]), 3)); return o; });
  const o = new THREE.Mesh(mergeGeometries(parts), material); o.castShadow = o.receiveShadow = true; for (const p of parts) p.dispose(); return o;
}
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, n = 20) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).scale(sx, sy, sz).translate(x, y, z);
/** Rura od (0, 0) w dol, z zaokraglonymi koncami. */
const limb = (r, long, end = r) => mergeGeometries([new THREE.CylinderGeometry(r, end, long, 16, 3, true).translate(0, -long / 2, 0), new THREE.SphereGeometry(r, 16, 8, 0, 6.284, 0, 1.571), new THREE.SphereGeometry(end, 16, 8, 0, 6.284, 1.571, 1.571).translate(0, -long, 0)].map((g) => g.toNonIndexed()));

const FELT = {
  pass: 'varying vec3 vOwn;\n', vertex: 'vOwn = position;\n',
  head: /* glsl */`float hashF(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float felt(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(hashF(i), hashF(i + e.yxx), f.x), mix(hashF(i + e.xyx), hashF(i + e.yyx), f.x), f.y), mix(mix(hashF(i + e.xxy), hashF(i + e.yxy), f.x), mix(hashF(i + e.xyy), hashF(i + e.yyy), f.x), f.y), f.z); }\n`,
  color: 'float nap = felt(vOwn * 260.) * .6 + felt(vOwn * 70.) * .4; diffuseColor.rgb *= .8 + .34 * nap * (1. - .5 * smoothstep(.002, .01, length(fwidth(vOwn))));\n',
  glow: '{ float rim = 1. - abs(dot(normal, normalize(vViewPosition))); rim *= rim * rim; diffuseColor.rgb += rim * (diffuseColor.rgb * .7 + .04); }\n',
};

function costume(masts) {
  const plush = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), masts, { ...FELT, soft: true }), shiny = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28 }), masts, { soft: true });
  const root = new THREE.Group(), torso = new THREE.Group(); root.add(torso); torso.position.y = HIP;
  // kawalek sera: przednia i tylna gabka z dziurami na wylot, w srodku ciemniejszy rdzen, dol owiniety woskiem
  const outline = () => rounded([[0, TALL], ...arc(TALL, HALF, -HALF)], { 0: 0.2, 1: 0.11, 13: 0.11 }), flesh = outline(), wax = rounded([...arc(TALL - RIND, -HALF - 0.012, HALF + 0.012), ...arc(TALL + 0.02, HALF + 0.012, -HALF - 0.012)], { 0: 0.03, 12: 0.03, 13: 0.12, 25: 0.12 });
  for (const [x, y, r] of [[-0.29, 0.5, 0.088], [0.3, 0.47, 0.062], [0.27, 0.64, 0.043], [-0.09, 0.47, 0.045], [0.09, 0.435, 0.03], [-0.22, 0.685, 0.036]]) { const p = new THREE.Path(); p.absellipse(x, y, r, r, 0, 6.284, true); flesh.holes.push(p); }
  const core = slab(rounded([[0, TALL - 0.1], ...arc(TALL - 0.06, HALF - 0.05, -HALF + 0.05)], { 0: 0.1 }), 0.3, 0.02);
  // oczy, brwi, policzki i usmiech wypchane i naszyte na przod (x to przod)
  const X = 0.262, face = [], gloss = []; for (const s of [-1, 1]) {
    gloss.push([ball(0.082, X - 0.012, 0.965, s * 0.092, 0.42, 1.24, 1), '#fbfaf5'], [ball(0.043, X + 0.017, 0.953, s * 0.083, 0.36, 1.2, 1), '#17120f'], [ball(0.014, X + 0.031, 0.977, s * 0.083 + 0.013, 0.5, 1, 1, 10), '#ffffff']);
    face.push([ball(0.05, X - 0.008, 0.8, s * 0.2, 0.3, 0.8, 1), '#ee7d3a'], [ball(0.05, X, 1.086, s * 0.095, 0.34, 0.27, 1.15).rotateX(0), '#7a3b12']);
  }
  const smile = new THREE.Shape(); smile.moveTo(-0.135, 0.8); smile.quadraticCurveTo(0, 0.755, 0.135, 0.8); smile.quadraticCurveTo(0.1, 0.655, 0, 0.65); smile.quadraticCurveTo(-0.1, 0.655, -0.135, 0.8);
  const tongue = new THREE.Shape(); tongue.absellipse(0, 0.682, 0.062, 0.026, 0, 6.284); const cut = (s, x) => new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 14 }).rotateY(Math.PI / 2).translate(x, 0, 0); face.push([cut(smile, X - 0.012), '#5c100d'], [cut(tongue, X), '#e0564b']);
  // czapka z pomponem i szalik
  const cap = new THREE.LatheGeometry([[0.262, -0.005], [0.272, 0.03], [0.262, 0.075], [0.232, 0.08], [0.2, 0.17], [0.13, 0.265], [0, 0.31]].map((p) => new THREE.Vector2(...p)), 28).scale(1, 1, 0.8).translate(0, 1.17, 0), rim = new THREE.LatheGeometry([[0.255, -0.02], [0.292, 0], [0.292, 0.075], [0.25, 0.09]].map((p) => new THREE.Vector2(...p)), 28).scale(1, 1, 0.8).translate(0, 1.165, 0);
  torso.add(piece([[slab(flesh, 0.5, 0.055), SER], [core, GLAB], [slab(wax, 0.55, 0.05), WOSK], [cap, WOSK], [rim, '#f3e9d2'], [ball(0.075, 0, 1.53, 0), '#f6c750'], ...face], plush), piece(gloss, shiny));
  // napis sponsora naszyty na wosku, z przodu i z tylu
  const patch = lit(new THREE.MeshStandardMaterial({ map: canvasTexture(512, 96, (g, w, h) => { g.clearRect(0, 0, w, h); brand(g, 'serowina', w / 2, h / 2, w * 0.94, h * 0.8, { ink: '#ffd84a', squeeze: 1 }); }, { written: true }), alphaTest: 0.4, roughness: 0.8 }), masts, { soft: true });
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(0.84, 0.158, 12, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [a] = [p.getX(i) / 1.24]; p.setXYZ(i, Math.sin(a) * (1.25 - p.getY(i)), TALL - Math.cos(a) * (1.25 - p.getY(i)), 0.281); } g.computeVertexNormals(); const o = new THREE.Mesh(g.rotateY(s * Math.PI / 2), patch); torso.add(o); }
  // rece i nogi: dwa czlony, rekawica z czterema palcami, wielkie buty
  const arms = [-1, 1].map((s) => {
    const arm = new THREE.Group(), fore = new THREE.Group(), hand = new THREE.Group(); arm.rotation.order = 'YXZ'; arm.position.set(0.02, 0.74, s * 0.33); fore.position.y = -0.3; hand.position.y = -0.3; arm.add(piece([[limb(0.078, 0.3, 0.07), SER]], plush), fore); fore.add(piece([[limb(0.07, 0.25, 0.066), SER], [new THREE.TorusGeometry(0.07, 0.026, 10, 20).rotateX(Math.PI / 2).translate(0, -0.235, 0), WOSK]], plush), hand);
    hand.add(piece([[ball(0.086, 0, -0.03, 0, 0.72, 1.05, 1), '#f7f5ef'], ...[-0.052, 0, 0.052].map((z) => [ball(0.036, 0.004, -0.115, z, 1, 1.75, 1, 12), '#f7f5ef']), [ball(0.034, 0.05, -0.03, -s * 0.045, 1, 1.6, 1, 12), '#f7f5ef']], plush)); torso.add(arm); return { s, arm, fore, hand };
  });
  const legs = [-1, 1].map((s) => { const leg = new THREE.Group(), shin = new THREE.Group(); leg.position.set(0, HIP + 0.06, s * 0.19); shin.position.y = -0.29; leg.add(piece([[limb(0.095, 0.29, 0.082), WOSK]], plush), shin); shin.add(piece([[limb(0.08, 0.22, 0.074), WOSK], [ball(0.13, 0.055, -0.255, 0, 1.5, 0.72, 0.92), '#5d3319'], [new THREE.CylinderGeometry(0.128, 0.132, 0.045, 24).scale(1.5, 1, 0.92).translate(0.055, -0.318, 0), '#f3e9d2']], plush)); root.add(leg); return { s, leg, shin }; });
  // wiadro: ocynkowane, z plynnym serem
  const pail = new THREE.Group(), steel = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.65, side: THREE.DoubleSide }), masts, { soft: true }), wet = lit(new THREE.MeshStandardMaterial({ color: '#f2a516', roughness: 0.16 }), masts, { soft: true });
  pail.add(piece([[new THREE.CylinderGeometry(0.165, 0.12, 0.27, 28, 1, true).translate(0, -0.31, 0), '#c2c8cc'], [new THREE.CylinderGeometry(0.12, 0.12, 0.012, 28).translate(0, -0.44, 0), '#a4abb0'], [new THREE.TorusGeometry(0.165, 0.009, 8, 32).rotateX(Math.PI / 2).translate(0, -0.176, 0), '#d5dadd'], [new THREE.TorusGeometry(0.165, 0.007, 6, 24, Math.PI).translate(0, -0.176, 0), '#8f979c']], steel)); const full = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.15, 0.03, 28).translate(0, -0.215, 0), wet); pail.add(full); pail.position.set(0, -0.09, 0); arms[1].hand.add(pail);
  return { root, torso, arms, legs, pail, full, wet };
}

// --- chlust ---
const DROPS = 130, G = 9.81;
/** Kazda kropla ma tor policzony raz: wylatuje z wiadra, leci w skoczka albo obok i rozplaszcza sie na sniegu. */
function splash(material) {
  const object = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), material, DROPS), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), v = new THREE.Vector3(), size = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0); object.castShadow = object.receiveShadow = true; object.frustumCulled = false; object.visible = false;
  return {
    object,
    /** t: s od chluśnięcia, from: brzeg wiadra, to: srodek piersi skoczka, floor: wysokosc sniegu */
    set(t, from, to, floor) {
      object.visible = t > 0; if (t <= 0) return;
      const dx = to.x - from.x, dz = to.z - from.z, far = Math.hypot(dx, dz), ux = dx / far, uz = dz / far;
      for (let i = 0; i < DROPS; i++) {
        const [a, b, c, d, e] = [1, 2, 3, 4, 5].map((n) => hash(i * 7.13 + n * 3.1)), body = i < 74, late = 0.15 * (i % 74) / 74, own = t - late, fast = (5.2 + 1.5 * a) * (body ? 1 : 0.6 + 0.8 * d), side = (b - 0.5) * (body ? 0.7 : 2), up = 0.5 + 1.5 * c, r = body ? 0.04 + 0.055 * d * d : 0.014 + 0.034 * d * d; let run = own, wide = 1, flat = 1;
        if (own < 0) { object.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; }
        const hit = (far - 0.16) / fast, stuck = body && Math.abs(side) * hit < 0.3; let x = 0, y = from.y, z = 0;
        if (stuck && own > hit) { // splywa po skoczku i kapie mu pod nogi
          const wait = 0.25 + 2.6 * e, on = own - hit - wait, y0 = 0.32 + 0.75 * d; if (on < 0) { object.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; }
          const drop = Math.min(on, Math.sqrt((2 * (floor + y0 - floor)) / G)); x = to.x + (a - 0.5) * 0.5 - ux * 0.1; z = to.z + (b - 0.5) * 0.5 - uz * 0.1; y = floor + y0 - (G * drop * drop) / 2; v.set(0, -G * drop - 0.4, 0); if (drop < on) { flat = smooth((on - drop) / 0.25); wide = 1 + 1.7 * flat; y = floor + 0.004; }
          p.set(x, y, z); const s = r * 0.62; size.set(s * wide * (1 + 0.9 * (1 - flat) * (drop < on ? 0 : 1)), s * mix(1, 0.16, drop < on ? flat : 0), s * wide); q.identity(); if (drop >= on) q.setFromUnitVectors(X, v.normalize()); object.setMatrixAt(i, m.compose(p, q, size)); continue;
        }
        const h = from.y - floor, land = (up + Math.sqrt(up * up + 2 * G * h)) / G; run = Math.min(own, land); const down = own > land; flat = down ? smooth((own - land) / 0.2) : 0;
        x = from.x + (ux * fast - uz * side) * run; z = from.z + (uz * fast + ux * side) * run; y = from.y + up * run - (G * run * run) / 2; v.set(ux * fast - uz * side, up - G * run, uz * fast + ux * side); const long = 1 + 0.22 * v.length() * (0.5 + e);
        p.set(x, down ? floor + 0.004 : y, z); if (down) { q.identity(); size.set(r * mix(1, 2.3 + e, flat), r * mix(1, 0.14, flat), r * mix(1, 2.1, flat)); } else { q.setFromUnitVectors(X, v.normalize()); size.set(r * long, r, r); }
        object.setMatrixAt(i, m.compose(p, q, size));
      }
      object.instanceMatrix.needsUpdate = true;
    },
  };
}

// --- dmuchany ser ---
/** Klin z szesciu poduszek: kazda wybrzusza sie miedzy szwami, a caly kolysze sie na linach. */
function inflatable(masts, uniforms, { x, y, z, yaw, long = 9 }) {
  const N = 18, L = long / 2, high = (k) => mix(2.3, 5.1, k), half = (k) => mix(0.55, 2.9, k), corner = (a, up, s) => { const k = (a + 1) / 2; return [a * L, up ? high(k) : 0, s * half(k)]; }, pos = [], uv = [], idx = [];
  /** f(u, v): punkt poduszki, cell: pole na obrazie [x, y, w, h], puff: jak mocno wydeta (m) */
  const pillow = (f, [cx, cy, cw, ch], puff) => {
    const base = pos.length / 3, e = 0.01, n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N, p = f(u, v), pu = f(u + e, v), pv = f(u, v + e); n.crossVectors(a.set(pu[0] - p[0], pu[1] - p[1], pu[2] - p[2]), b.set(pv[0] - p[0], pv[1] - p[1], pv[2] - p[2])).normalize(); const edge = (1 - (2 * u - 1) ** 6) * (1 - (2 * v - 1) ** 6), swell = (Math.sin(Math.PI * u) * Math.sin(Math.PI * v)) ** 0.55, seam = 1 - 0.16 * Math.exp(-((((u * 4 + 0.5) % 1 - 0.5) / 0.09) ** 2)) * edge, k = puff * swell * seam; pos.push(p[0] + n.x * k, p[1] + n.y * k, p[2] + n.z * k); uv.push(cx + cw * u, cy + ch * v); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = base + j * (N + 1) + i; idx.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); }
  }, quad = (a, b, c, d) => (u, v) => [0, 1, 2].map((q) => mix(mix(a[q], b[q], u), mix(d[q], c[q], u), v));
  pillow(quad(corner(-1, 0, 1), corner(1, 0, 1), corner(1, 1, 1), corner(-1, 1, 1)), [0, 0.5, 1, 0.5], 0.42); pillow(quad(corner(1, 0, -1), corner(-1, 0, -1), corner(-1, 1, -1), corner(1, 1, -1)), [1, 0.5, -1, 0.5], 0.42);
  pillow(quad(corner(-1, 1, 1), corner(1, 1, 1), corner(1, 1, -1), corner(-1, 1, -1)), [0, 0, 0.5, 0.5], 0.5); pillow(quad(corner(1, 0, 1), corner(1, 0, -1), corner(1, 1, -1), corner(1, 1, 1)), [0.5, 0, 0.5, 0.5], 0.75); pillow(quad(corner(-1, 0, -1), corner(-1, 0, 1), corner(-1, 1, 1), corner(-1, 1, -1)), [0.1, 0.1, 0.1, 0.1], 0.2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const map = canvasTexture(1024, 1024, (c, w) => {
    const hole = (px, py, r, sx = 1) => { const k = c.createRadialGradient(px - r * 0.2, py - r * 0.25, r * 0.1, px, py, r); k.addColorStop(0, '#9c5f10'); k.addColorStop(0.75, '#c98519'); k.addColorStop(0.92, '#dd9a22'); k.addColorStop(1, '#ffd772'); c.fillStyle = k; c.beginPath(); c.ellipse(px, py, r * sx, r, 0, 0, 7); c.fill(); }, seams = (x0, y0, ww, hh, n) => { c.strokeStyle = 'rgba(110,62,6,.4)'; c.lineWidth = 2.5; for (let i = 1; i < n; i++) { c.beginPath(); c.moveTo(x0 + (ww * i) / n, y0); c.lineTo(x0 + (ww * i) / n, y0 + hh); c.stroke(); } };
    c.fillStyle = SER; c.fillRect(0, 0, w, w); // gorna polowa obrazu: bok, dolna: wierzch i skorka
    for (const [px, py, r] of [[110, 300, 52], [300, 90, 40], [505, 70, 30], [770, 105, 62], [930, 430, 44], [420, 440, 44], [660, 452, 30], [215, 455, 26], [925, 90, 26]]) hole(px, py, r, 0.66); seams(0, 0, w, 512, 4); brand(c, 'serowina', w * 0.54, 268, w * 0.66, 210, { squeeze: 0.74 });
    for (const [px, py, r] of [[90, 640, 34], [210, 880, 46], [320, 660, 58], [430, 890, 36], [150, 760, 20], [440, 740, 24]]) hole(px, py, r); seams(0, 512, 512, 512, 4);
    c.fillStyle = WOSK; c.fillRect(512, 512, 512, 512); c.strokeStyle = 'rgba(40,6,2,.45)'; c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(512 + i * 128, 512); c.lineTo(512 + i * 128, 1024); c.stroke(); } brand(c, 'serowina', 768, 760, 430, 100, { ink: '#ffd84a', squeeze: 1 });
  }, { written: true });
  const body = new THREE.Mesh(g, lit(new THREE.MeshStandardMaterial({ map, roughness: 0.42, side: THREE.DoubleSide }), masts, { uniforms, attrs: 'uniform float uSway;\n', shape: 'transformed.x += transformed.y * transformed.y * .0032 * sin(uSway * 1.1); transformed.z += transformed.y * transformed.y * .0042 * sin(uSway * .83 + 1.); transformed += objectNormal * .02 * sin(uSway * 2.3 + position.x);' })), object = new THREE.Group(), ropes = [];
  const line = (a, b, r) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), o = new THREE.CylinderGeometry(r, r, d.length(), 6, 1, true).translate(0, d.length() / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return o.translate(...a); };
  for (const a of [-0.8, 0.15, 0.95]) for (const s of [-1, 1]) { const k = (a + 1) / 2, top = [a * L, high(k) * 0.72, s * (half(k) + 0.24)]; ropes.push([line(top, [a * L + a * 0.9, -0.2, s * (half(k) + 2.4)], 0.016), '#e9e4d6'], [new THREE.CylinderGeometry(0.05, 0.03, 0.5, 8).translate(a * L + a * 0.9, 0.05, s * (half(k) + 2.4)), '#3a3f44']); }
  ropes.push([new THREE.BoxGeometry(0.8, 0.7, 0.7).translate(L + 1.9, 0.35, 0.7), '#2c5f8a'], [new THREE.CylinderGeometry(0.2, 0.26, 1.2, 14).rotateZ(Math.PI / 2).translate(L + 1.1, 0.3, 0.7), SER]);
  object.add(body, piece(ropes, lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), masts, { soft: true }))); object.position.set(x, y, z); object.rotation.y = yaw; for (const o of object.children) o.castShadow = false; return object;
}

const HOME = [65, -8.4]; // m od konca luku zeskoku i w bok: stad patrzy na skoki
/** Reka: przod, bok, do srodka, zgiecie i podwiniecie przedramienia (rad). */
const REST_ARM = [0.12, 0.34, 0, 0.35, 0];

export function createNightMascot({ hill, masts, ground }) {
  const object = new THREE.Group(), blown = okolicaOf(hill).blown; if (!siteOf(hill).mascot) return { object, update() { spotkanie(null, hill); }, dispose() {} };
  const uniforms = { uSway: { value: 0 } }, on = (x, z) => ground.groundHeight(hill, x, z), one = costume(masts), rain = splash(one.wet); object.add(one.root, rain.object); for (const b of blown) object.add(inflatable(masts, uniforms, { ...b, y: on(b.x, b.z) - 0.15 }));
  const blot = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x1b2430, alphaMap: canvasTexture(64, 64, (g) => { const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, '#9a9a9a'); k.addColorStop(0.5, '#4c4c4c'); k.addColorStop(1, '#000'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); }, { colorSpace: THREE.NoColorSpace }) })); object.add(blot);
  const home = [hill.flatX + HOME[0], HOME[1]], mouth = new THREE.Vector3(), chest = new THREE.Vector3(), arm = (o, [raise, out, inside, bend, curl]) => { o.arm.rotation.set(-o.s * out, o.s * inside, raise); o.fore.rotation.set(o.s * curl, 0, bend); };
  const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k)); let joy = 0;
  return {
    object,
    update(dt, { time, frame: f, excitement = 0 }) {
      uniforms.uSway.value = time; const { what, t } = spotkanie(f, hill), hugs = what === 'tuli', pours = what === 'oblewa' && t > 0, near = what && what !== 'martwi' ? t : 0;
      const target = hugs ? [f.x + 0.6, -0.2] : [f.x + 1.95, -0.55], go = near > 0 ? smooth(near / DOBIEGA[what]) : 0, back = hugs ? smooth((near - 7.6) / 0.9) : pours ? smooth((near - 4.3) / 0.8) * 0.35 : 0; target[0] += back * 0.62; target[1] += back * 0.3;
      const x = mix(home[0], target[0], go), z = mix(home[1], target[1], go), run = near > 0 ? 6 * (go * (1 - go)) ** 0.5 * 0.34 : 0, way = Math.hypot(target[0] - home[0], target[1] - home[1]) * go, step = way * 5.2;
      // twarz: w domu w strone skoczni, w biegu przed siebie, na koncu do skoczka, a potem do kamer
      const toward = Math.atan2(-(target[1] - home[1]), target[0] - home[0]), meet = hugs ? Math.PI + 0.55 : Math.PI + 0.5, show = -Math.PI / 2 - 0.5 + 2 * Math.PI, turnTo = (a, b, k) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
      let yaw = turnTo(Math.PI + 0.35, toward, smooth(near / 0.35)); yaw = turnTo(yaw, meet, smooth((go - 0.86) / 0.13)); yaw = turnTo(yaw, show, hugs ? back : pours ? smooth((near - 4.3) / 0.8) * 0.8 : 0);
      joy += ((f.phase === 'flight' ? 0.75 : f.phase === 'outrun' && !f.fall ? 0.5 + 0.5 * excitement : 0.12) - joy) * Math.min(1, dt * 3);
      const still = 1 - smooth(near / 0.3), hug = hugs ? smooth((near - 2.95) / 0.45) * (1 - smooth((near - 7.4) / 0.6)) : 0, after = hugs ? back : pours ? smooth((near - 4.1) / 0.5) : 0;
      let hop = Math.abs(wave(time, 1.05)) * 0.1 * joy * still + Math.abs(Math.sin(step)) * run * 0.09, lean = -0.1 * run + 0.025 * wave(time, 0.3), roll = 0.05 * wave(time, 0.52) * (still * (0.4 + joy) + hug * 0.9) + 0.09 * Math.sin(step) * run;
      const R = [...REST_ARM], L = [...REST_ARM], cheer = wave(time, 1.6), mixIn = (a, b, k) => a.splice(0, 5, ...blend(a, b, k));
      if (what === 'martwi') { const k = 1; mixIn(L, [2.35, 0.42, 0.1, 1.5, 0.75], k); mixIn(R, [2.35, 0.42, 0.1, 1.5, 0.75], k); lean -= 0.06; roll = 0.07 * wave(time, 0.45); hop = 0; } else {
        mixIn(R, [2.5 + 0.2 * cheer, 0.55 + 0.25 * cheer, 0, 0.35, 0], still * joy); mixIn(L, [2.5 - 0.2 * cheer, 0.55 - 0.25 * cheer, 0, 0.35, 0], still * joy * smooth((joy - 0.3) / 0.3));
        mixIn(R, [0.75 * Math.sin(step), 0.3, 0, 1.25, 0.2], run); mixIn(L, [-0.75 * Math.sin(step), 0.3, 0, 1.25, 0.2], run);
      }
      if (hugs) { const open = smooth((near - 1.9) / 0.8) * (1 - back); mixIn(L, [1.5, 0.12, -0.75, 0.15, 0], open); mixIn(R, [1.5, 0.12, -0.75, 0.15, 0], open); const pat = Math.max(0, wave(near, 1.9)) * 0.22; mixIn(L, [1.42, 0.05, 0.1, 0.1, 1.05 - pat], hug); mixIn(R, [1.18, 0.05, 0.16, 0.1, 1.15], hug); lean -= 0.07 * hug; hop += 0.03 * Math.abs(wave(near, 0.9)) * hug; }
      if (pours) {
        const wind = smooth((near - 2.75) / 0.5) * (1 - smooth((near - CHLUST + 0.14) / 0.16)), fling = smooth((near - CHLUST + 0.14) / 0.2) * (1 - smooth((near - 4.05) / 0.5)), carry = 1 - after; mixIn(R, [0.25 + 0.12 * Math.sin(step), 0.42, 0, 0.12, 0], carry); mixIn(R, [-0.95, 0.35, 0, 0.1, 0], wind); mixIn(R, [1.7, 0.1, -0.12, 0.05, 0], fling); mixIn(L, [1.15, 0.2, 0.75, 0.6, 0.3], fling); lean += 0.12 * wind - 0.16 * fling;
        const laugh = after * Math.abs(wave(near, 2.3)); mixIn(L, [0.75, 0.1, 0.35, 1.25, 0.9], after); hop += 0.035 * laugh; lean += after * (0.1 + 0.05 * laugh);
      }
      if (hugs && back) { mixIn(R, [2.7, 0.5 + 0.35 * cheer, 0, 0.25, 0], back); mixIn(L, [0.9, 0.2, 0.3, 0.9, 0.6], back); }
      const y = on(x, z); one.root.position.set(x, y + hop, z); one.root.rotation.y = yaw; one.torso.rotation.set(roll, 0, lean); arm(one.arms[0], L); arm(one.arms[1], R);
      for (const o of one.legs) { const k = Math.sin(step + (o.s > 0 ? Math.PI : 0)), bend = Math.max(0, -Math.cos(step + (o.s > 0 ? Math.PI : 0))); o.leg.rotation.z = k * 0.75 * run + hop * 0.6; o.shin.rotation.z = -bend * 1.1 * run - hop * 1.6; o.leg.rotation.x = -o.s * 0.06; }
      one.pail.visible = pours; one.full.visible = pours && near < CHLUST; if (pours) one.pail.rotation.z = -one.arms[1].arm.rotation.z - one.arms[1].fore.rotation.z + 1.9 * smooth((near - CHLUST + 0.12) / 0.16) * (1 - after) + 0.25 * after;
      blot.position.set(x, y + 0.03, z); blot.scale.setScalar(1 - hop * 1.5);
      const floor = on(f.x, 0); mouth.set(f.x + 1.95 - 0.72, on(f.x + 1.95, -0.4) + 1.34, -0.12); chest.set(f.x, floor + 1.2, 0); rain.set(pours ? near - CHLUST : 0, mouth, chest, floor + 0.02);
    },
    dispose() { spotkanie(null, hill); disposeTree(object); },
  };
}
