// Maskotka Serowiny: czlowiek w stroju z gabki, trojkat sera w czerwonym wosku. Do tego dmuchany ser obok wybiegu. Co i kiedy robi, mowi game/maskotka.js.
import * as THREE from 'three';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { brand } from '../../pismo.js';
import { TUNING } from '../../../core/tuning.js';
import { CHLUST, STOI, SPOTKANIE, spotkanie, stanie } from '../../maskotka.js';
import { DOM, ILE, KANALY as K, NUMERY, RAZEM, pozaMaskotki, punkt, trzyma } from '../../ruch-maskotki.js';
import { okolicaOf } from '../../okolice.js';
import { siteOf } from '../../sites.js';
import { disposeTree } from '../kit.js';
import { canvasTexture } from './build.js';
import { createCiecz, createPowierzchnia, zWiadra } from './ciecz.js';
import { createGejzer } from './gejzer.js';
import { lit } from './lit.js';
import { GLAB, SER, WOSK } from './ser.js';
import { createSmaczki } from './smaczki.js';

const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, wave = (t, hz, p = 0) => Math.sin(6.283 * hz * t + p);

// --- stroj ---
const UPPER = 0.31, FORE = 0.4, THIGH = 0.3, SHIN = 0.29; // m: ramie, przedramie z dlonia, udo i lydka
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

/**
 * Gabka: czubek stroju zostaje z tylu i dobuja sie, a wszystko, co sie o nia opiera (tulow i rece skoczka, jej wlasne rece), wgniata w niej rowek i lezy na wierzchu, zamiast przez nia przechodzic.
 * uWgniot: os i promien ciala skoczka i jak mocno; uRowki: konce kapsul rak, w czwartej liczbie promien i sila.
 */
const ROWKI = 8, FOAM = {
  attrs: `uniform vec2 uGabka; uniform vec4 uWgniot, uRowki[${ROWKI * 2}];
    vec3 press(vec3 p){
      float y = max(0., p.y); vec2 off = p.xz - uWgniot.xy; float far = length(off), deep = log(1. + exp((uWgniot.z - far) / .045)) * .045 * uWgniot.w * smoothstep(.1, .3, y) * smoothstep(1.25, 1., y); p.xz += off / max(far, .05) * min(deep, .13);
      float wide = length(p.xz); vec3 o = vec3(p.xz / max(wide, .02), 0.).xzy; float move = 0.;
      for (int i = 0; i < ${ROWKI}; i++) { vec4 a = uRowki[i * 2], b = uRowki[i * 2 + 1]; if (b.w < .01) continue; vec3 ab = b.xyz - a.xyz, d = p - a.xyz; d -= ab * clamp(dot(d, ab) / dot(ab, ab), 0., 1.);
        float u = dot(d, o), s = sqrt(max(0., dot(d, d) - u * u)), r = a.w; move = max(move, (u + sqrt(max(0., r * r - s * s))) * smoothstep(2.4 * r, .9 * r, s) * smoothstep(.3, .2, u) * b.w); }
      p -= o * min(move, max(0., wide - .04)); p.xz += uGabka * y * y; return p; }\n`,
  // kierunek powierzchni z dwoch sasiednich punktow, zeby rowek lapal swiatlo i cien
  shape: `{ vec3 n_ = objectNormal, t_ = normalize(abs(n_.y) < .9 ? cross(n_, vec3(0., 1., 0.)) : cross(n_, vec3(1., 0., 0.))), b_ = cross(n_, t_), p_ = transformed; transformed = press(p_); n_ = cross(press(p_ + t_ * .012) - transformed, press(p_ + b_ * .012) - transformed); if (dot(n_, n_) > 1e-12) { transformedNormal = normalize(normalMatrix * normalize(n_)); vNormal = transformedNormal; } }\n`,
};
/** Gestsza siatka: na duzych trojkatach gabka nie mialaby sie czym wgniesc. */
const dense = (g, edge = 0.05) => new TessellateModifier(edge, 7).modify(g);

function costume(masts) {
  const uniforms = { uGabka: { value: new THREE.Vector2() }, uWgniot: { value: new THREE.Vector4(9, 9, 0.2, 0) }, uRowki: { value: Array.from({ length: ROWKI * 2 }, () => new THREE.Vector4()) } }, foam = { ...FOAM, uniforms };
  const skin = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), masts, { ...FELT, ...foam, soft: true }), plush = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), masts, { ...FELT, soft: true }), shiny = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28 }), masts, { ...foam, soft: true });
  const root = new THREE.Group(), torso = new THREE.Group(); root.name = 'maskotka'; root.add(torso); torso.position.y = HIP;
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
  const tongue = new THREE.Shape(); tongue.absellipse(0, 0.684, 0.056, 0.022, 0, Math.PI * 2); const cut = (s, x) => new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 14 }).rotateY(Math.PI / 2).translate(x, 0, 0); const gasp = new THREE.Shape(); gasp.absellipse(0, 0.725, 0.058, 0.074, 0, Math.PI * 2);
  // czapka z pomponem i szalik
  const cap = new THREE.LatheGeometry([[0.262, -0.005], [0.272, 0.03], [0.262, 0.075], [0.232, 0.08], [0.2, 0.17], [0.13, 0.265], [0, 0.31]].map((p) => new THREE.Vector2(...p)), 28).scale(1, 1, 0.8).translate(0, 1.17, 0), rim = new THREE.LatheGeometry([[0.255, -0.02], [0.292, 0], [0.292, 0.075], [0.25, 0.09]].map((p) => new THREE.Vector2(...p)), 28).scale(1, 1, 0.8).translate(0, 1.165, 0);
  torso.add(piece([[dense(slab(flesh, 0.5, 0.055)), SER], [dense(core, 0.08), GLAB], [dense(slab(wax, 0.55, 0.05)), WOSK], [cap, WOSK], [rim, '#f3e9d2'], [ball(0.075, 0, 1.53, 0), '#f6c750'], ...face], skin), piece(gloss, shiny));
  const lids = piece([-1, 1].map((s) => [ball(0.09, X - 0.004, 0.965, s * 0.092, 0.46, 1.22, 1.02), '#e2a024']), skin); lids.castShadow = false; torso.add(lids); // zmruzone oczy
  const mouths = [piece([[cut(smile, X - 0.012), '#5c100d'], [cut(tongue, X), '#e0564b']], skin), piece([[cut(gasp, X - 0.012), '#5c100d']], skin)]; torso.add(...mouths); // usmiech i przestrach po upadku
  // napis sponsora naszyty na wosku, z przodu i z tylu
  const patch = lit(new THREE.MeshStandardMaterial({ map: canvasTexture(512, 96, (g, w, h) => { g.clearRect(0, 0, w, h); brand(g, 'serowina', w / 2, h / 2, w * 0.94, h * 0.8, { ink: '#ffd84a', squeeze: 1 }); }, { written: true }), alphaTest: 0.4, roughness: 0.8 }), masts, { ...foam, soft: true });
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(0.84, 0.158, 26, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [a] = [p.getX(i) / 1.24]; p.setXYZ(i, Math.sin(a) * (1.25 - p.getY(i)), TALL - Math.cos(a) * (1.25 - p.getY(i)), 0.281); } g.computeVertexNormals(); const o = new THREE.Mesh(g.rotateY(s * Math.PI / 2), patch); torso.add(o); }
  // rece i nogi: czlony leza luzem, a dloniom i stopom mowi sie, gdzie maja byc (reach)
  const glove = (s) => piece([[ball(0.086, 0, -0.03, 0, 0.72, 1.05, 1), '#f7f5ef'], ...[-0.052, 0, 0.052].map((z) => [ball(0.036, 0.004, -0.115, z, 1, 1.75, 1, 12), '#f7f5ef']), [ball(0.034, 0.05, -0.03, -s * 0.045, 1, 1.6, 1, 12), '#f7f5ef']], plush);
  const arms = [-1, 1].map((s) => {
    const upper = piece([[limb(0.078, UPPER, 0.072), SER]], plush), fore = new THREE.Group(), hand = glove(s); hand.position.y = -0.3; fore.add(piece([[limb(0.072, 0.25, 0.066), SER], [new THREE.TorusGeometry(0.07, 0.026, 10, 20).rotateX(Math.PI / 2).translate(0, -0.235, 0), WOSK]], plush), hand); torso.add(upper, fore); return { s, upper, fore, palm: new THREE.Vector3() };
  });
  const legs = [-1, 1].map((s) => { const thigh = piece([[limb(0.098, THIGH, 0.084), WOSK]], plush), shin = piece([[limb(0.084, SHIN, 0.076), WOSK]], plush), boot = piece([[ball(0.13, 0.055, 0.075, 0, 1.5, 0.72, 0.92), '#5d3319'], [new THREE.CylinderGeometry(0.128, 0.132, 0.045, 24).scale(1.5, 1, 0.92).translate(0.055, 0.022, 0), '#f3e9d2'], [new THREE.TorusGeometry(0.085, 0.03, 8, 18).rotateX(Math.PI / 2).translate(0, 0.15, 0), '#7a4726']], plush); boot.rotation.order = 'YZX'; root.add(thigh, shin, boot); return { s, thigh, shin, boot }; });
  // wiadro: ocynkowane, z plynnym serem
  const pail = new THREE.Group(), steel = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.65, side: THREE.DoubleSide }), masts, { soft: true }), wet = lit(new THREE.MeshStandardMaterial({ color: '#f4ae20', roughness: 0.17 }), masts, { soft: true });
  pail.add(piece([[new THREE.CylinderGeometry(0.165, 0.12, 0.27, 28, 1, true).translate(0, -0.31, 0), '#c2c8cc'], [new THREE.CylinderGeometry(0.12, 0.12, 0.012, 28).translate(0, -0.44, 0), '#a4abb0'], [new THREE.TorusGeometry(0.165, 0.009, 8, 32).rotateX(Math.PI / 2).translate(0, -0.176, 0), '#d5dadd'], [new THREE.TorusGeometry(0.165, 0.007, 6, 24, Math.PI).translate(0, -0.176, 0), '#8f979c']], steel)); const full = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.15, 0.03, 28).translate(0, -0.215, 0), wet); pail.add(full); root.add(pail); torso.rotation.order = 'YXZ';
  return { root, torso, arms, legs, lids, mouths, pail, full, wet, plush, uniforms };
}

// --- staw ---
const DOWN = new THREE.Vector3(0, -1, 0), aim_ = new THREE.Vector3(), side_ = new THREE.Vector3(), knee_ = new THREE.Vector3(), end_ = new THREE.Vector3();
/** Dwa czlony od from do to: pierwszy dlugi na a, drugi na b, zgiecie w strone pole. Ustawia obie bryly i zwraca koniec, do ktorego naprawde siega. */
function reach(one, two, from, to, a, b, pole) {
  aim_.subVectors(to, from); const d = Math.min((a + b) * 0.998, Math.max(Math.abs(a - b) + 0.03, aim_.length())); aim_.normalize(); side_.copy(pole).addScaledVector(aim_, -pole.dot(aim_)).normalize();
  const along = (a * a - b * b + d * d) / (2 * d), out = Math.sqrt(Math.max(0, a * a - along * along)); knee_.copy(from).addScaledVector(aim_, along).addScaledVector(side_, out); end_.copy(from).addScaledVector(aim_, d);
  one.position.copy(from); one.quaternion.setFromUnitVectors(DOWN, side_.subVectors(knee_, from).normalize()); two.position.copy(knee_); two.quaternion.setFromUnitVectors(DOWN, side_.subVectors(end_, knee_).normalize()); return end_;
}

// --- chlust ---
const MANY = 1100, FROM = -0.02, LONG = 3.4, BOX = [3.6, 2.5, 5], CORNER = [-1.8, -0.12, -2.1]; // czastki, s po chluscie: od kiedy i jak dlugo ser zyje, pudlo, w ktorym sie miesci (m, w ukladzie skoczka)
/** Cialo skoczka jako kapsuly miedzy stawami: [od, do, promien, polozenia w pozie, w ktorej dostaje serem]. */
const BODY = [['hips', 'chest', 0.15, [0, 0.93, 0], [-0.03, 1.36, 0.02]], ['chest', 'head', 0.125, [-0.03, 1.36, 0.02], [0, 1.62, 0.02]], ['head', 'top', 0.135, [0.02, 1.66, 0.02], [0.02, 1.75, 0.02]], ...['L', 'R'].flatMap((s) => { const z = s === 'L' ? -1 : 1; return [[`upperarm_${s}`, `forearm_${s}`, 0.055, [0, 1.42, 0.2 * z], [0.2, 1.36, 0.34 * z - 0.08]], [`forearm_${s}`, `hand_${s}`, 0.048, [0.2, 1.36, 0.34 * z - 0.08], [0.33, 1.58, -0.3 + 0.1 * z]], [`thigh_${s}`, `shin_${s}`, 0.088, [0, 0.9, 0.1 * z], [0.05, 0.5, 0.11 * z]], [`shin_${s}`, `foot_${s}`, 0.066, [0.05, 0.5, 0.11 * z], [0, 0.12, 0.11 * z]]]; })];
/** Ser z wiadra: ruch liczy ciecz.js raz, porcjami, gdy maskotka jeszcze biegnie. Czastki, ktore zlapaly cialo, ida potem za prawdziwymi stawami skoczka, wiec ser splywa z niego takze wtedy, gdy sie rusza. */
function splash(material) {
  const skin = createPowierzchnia({ size: BOX, cell: 0.026, most: 30000 }), g = new THREE.BufferGeometry(), marks = ['position', 'normal'].map((n) => new THREE.BufferAttribute(skin[n], 3).setUsage(THREE.DynamicDrawUsage)), index = new THREE.BufferAttribute(skin.index, 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', marks[0]); g.setAttribute('normal', marks[1]); g.setIndex(index);
  const object = new THREE.Mesh(g, material); object.castShadow = object.receiveShadow = true; object.frustumCulled = false; object.visible = false;
  const frames = Math.ceil(LONG * 60) + 1, path = new Float32Array(frames * MANY * 3), held = new Int8Array(frames * MANY), balls = new Float32Array(MANY * 24), flat = new Float32Array(MANY * 6), mate = new Int16Array(MANY), caps = BODY.map(([, , r, a, b]) => [...a, ...b, r]), hit = new Float32Array(5); const spots = new Float32Array(MANY * 3); let sim = null, done = 0, shown = -1, many = 0;
  const ball = (x, y, z, r, sq = 1) => { if (many >= flat.length) return; flat[many] = sq; const o = many++ * 4; balls[o] = x; balls[o + 1] = y; balls[o + 2] = z; balls[o + 3] = r; };
  const save = () => { path.set(sim.x, done * MANY * 3); held.set(sim.on, done * MANY); done++; };
  function start() { const P = pozaMaskotki('oblewa', CHLUST, new Float32Array(ILE)), [x, y, z] = punkt(P, [P[K.handRx] + 0.12, P[K.handRy] + 0.02, P[K.handRz] - 0.12]), way = [0.02 - x, 1.36 - y, 0.03 - z], l = Math.hypot(...way); sim = createCiecz({ ...zWiadra({ many: MANY, mouth: [x, y, z], way: way.map((v, i) => v / l + (i === 1 ? 0.06 : 0)), fast: 4.9 }), body: caps, stick: 22, thick: 16 }); save();
    for (let n = 0; n < MANY; n++) { let best = 1e9; mate[n] = -1; for (let k = 0; k < n; k++) { const d = Math.hypot(sim.x[n * 3] - sim.x[k * 3], sim.x[n * 3 + 1] - sim.x[k * 3 + 1], sim.x[n * 3 + 2] - sim.x[k * 3 + 2]); if (d < best) { best = d; mate[n] = k; } } } } // para, z ktora czastke laczy nitka sera
  /** Liczy dalej, najwyzej ms milisekund albo co najmniej do klatki need. */
  function bake(ms, need = 0) { if (done >= frames) return; if (!sim) start(); const end = performance.now() + ms; while (done < frames && (done <= need || performance.now() < end)) { sim.step(1 / 120); sim.step(1 / 120); save(); } if (done >= frames) sim = null; }
  const A = new THREE.Vector3(), B = new THREE.Vector3(), U = new THREE.Vector3(), N = new THREE.Vector3(), W = new THREE.Vector3(), basis = (a, b, out) => { U.subVectors(b, a); const l = U.length() || 1e-6; U.divideScalar(l); N.set(1, 0, 0).addScaledVector(U, -U.x); if (N.lengthSq() < 0.05) N.set(0, 0, 1).addScaledVector(U, -U.z); N.normalize(); W.crossVectors(U, N); [a.x, a.y, a.z, U.x, U.y, U.z, N.x, N.y, N.z, W.x, W.y, W.z, l].forEach((v, i) => { out[i] = v; }); return out; };
  const rest = BODY.map(([, , , a, b]) => basis(A.set(...a), B.set(...b), new Float32Array(13))), real = BODY.map(() => new Float32Array(13));
  return {
    object, bake,
    /** t: s od chlusniecia, body: cialo z jumper/body.js */
    set(t, body) {
      object.visible = t > FROM; if (!object.visible) { shown = -1; return; }
      const at = Math.min(frames - 1.001, Math.max(0, t * 60)), i = Math.floor(at), k = at - i, tick = t > 1.6 ? Math.round(t * 30) : t; if (tick === shown) return; shown = tick; bake(0, i + 1);
      if (body) BODY.forEach(([a, b], n) => { body.joint(a, A); if (b === 'top') { body.point('head', B.set(0.02, 1.8, 0), B); } else body.joint(b, B); basis(A, B, real[n]); });
      const p = i * MANY * 3, q = p + MANY * 3, fade = 1 - smooth((t - LONG - 1) / 2); many = 0;
      for (let n = 0; n < MANY; n++) {
        let x = mix(path[p + n * 3], path[q + n * 3], k), y = mix(path[p + n * 3 + 1], path[q + n * 3 + 1], k), z = mix(path[p + n * 3 + 2], path[q + n * 3 + 2], k), c = held[(i + 1) * MANY + n], r = 0.027 + 0.012 * ((n * 0.618) % 1);
        if (c >= 0 && body) { const o = rest[c], w = real[c], dx = x - o[0], dy = y - o[1], dz = z - o[2], u = ((dx * o[3] + dy * o[4] + dz * o[5]) / o[12]) * w[12], a = dx * o[6] + dy * o[7] + dz * o[8], b = dx * o[9] + dy * o[10] + dz * o[11]; x = w[0] + w[3] * u + w[6] * a + w[9] * b; y = w[1] + w[4] * u + w[7] * a + w[10] * b; z = w[2] + w[5] * u + w[8] * a + w[11] * b; r *= 0.86; } // na ciele ser tez wsiaka w plame z cloth.js
        if (c >= 0) r *= mix(0.4, 1, fade); spots[n * 3] = x; spots[n * 3 + 1] = y; spots[n * 3 + 2] = z;
        if (c === -2) { ball(x, y, z, r * 1.75, 2.1); continue; } // na sniegu rozlewa sie w plaska, wspolna plame
        ball(x, y, z, r); if (c === -1) { const vx = path[q + n * 3] - path[p + n * 3], vy = path[q + n * 3 + 1] - path[p + n * 3 + 1], vz = path[q + n * 3 + 2] - path[p + n * 3 + 2], v = Math.hypot(vx, vy, vz), l = Math.min(0.09, v * 0.62) / (v || 1); if (v > 0.02) { ball(x - vx * l, y - vy * l, z - vz * l, r * 0.86); ball(x + vx * l * 0.8, y + vy * l * 0.8, z + vz * l * 0.8, r * 0.76); } } // w locie ciagnie sie we wstegi
      }
      // gesty ser nie rozpada sie na krople: czastki, ktore wylecialy obok siebie, laczy nitka, ktora cienieje, az peknie
      for (let n = 1; n < MANY; n++) { const k = mate[n], c = held[(i + 1) * MANY + n]; if (k < 0 || c >= 0 || (c === -2 && held[(i + 1) * MANY + k] === -2)) continue; const a = n * 3, b = k * 3, d = Math.hypot(spots[a] - spots[b], spots[a + 1] - spots[b + 1], spots[a + 2] - spots[b + 2]); if (d < 0.05 || d > 0.5) continue; const r = 0.032 * Math.sqrt(0.05 / d) + 0.006, m = Math.min(9, Math.floor(d / 0.034)); for (let u = 1; u <= m; u++) { const w = u / (m + 1); ball(mix(spots[a], spots[b], w), mix(spots[a + 1], spots[b + 1], w) - 0.12 * d * Math.sin(Math.PI * w), mix(spots[a + 2], spots[b + 2], w), r * (1 - 0.35 * Math.sin(Math.PI * w))); } }
      g.setDrawRange(0, skin.build(balls, many, CORNER, flat)); marks.forEach((m) => { m.clearUpdateRanges(); m.addUpdateRange(0, skin.vertices * 3); m.needsUpdate = true; }); index.clearUpdateRanges(); index.addUpdateRange(0, g.drawRange.count); index.needsUpdate = true;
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

const PLACE = 56.8, TURN = TUNING.stopTurn; // m od konca luku zeskoku, gdzie zwykle staje skoczek, i o ile rad ma wtedy obrocone narty
/** Co robi, gdy na nikogo nie czeka: rozglada sie, macha, tupie z zimna, tanczy, miesza ser w wiadrze, klaszcze. Lot skoczka sledzi z dlonia nad oczami, a po upadku lapie sie za glowe. out: kanaly z ruch-maskotki.js */
const CYCLE = 26, on = (t, a, b, e = 0.45) => smooth((t - a) / e) * (1 - smooth((t - b + e) / e));
function zyje(out, { time, f, joy, sad, wow }) {
  out.fill(0); const set = (n, v) => { out[K[n]] = v; }, add = (n, v) => { out[K[n]] += v; }, t = time % CYCLE, calm = 1 - Math.max(joy, sad), fly = f.phase === 'flight' && !f.fall ? smooth((f.air ?? 1) / 0.5) : f.phase === 'inrun' ? smooth((f.t ?? 0) / 0.8) * 0.8 : 0, own = calm * (1 - fly), breath = wave(time, 0.33);
  const L = [0.12, 0.92 + 0.012 * breath, 0.5], R = [0.12, 0.92 + 0.012 * breath, 0.5], to = (h, v, k) => { for (let i = 0; i < 3; i++) h[i] = mix(h[i], v[i], k); };
  set('x', DOM[0]); set('z', DOM[1]); set('free', 1); let yaw = 4.49 + 0.12 * wave(time, 0.05), lift = [0, 0], hop = 0; set('lean', 0.02 + 0.014 * breath); set('roll', 0.035 * wave(time, 0.13)); set('squash', 0.012 * breath);
  { const k = own * on(t, 3, 6.4), w = wave(t, 1.5); to(R, [0.14, 1.96, 0.46 + 0.16 * w], k); add('roll', 0.05 * k * w); yaw -= 0.9 * k; } // macha do trybun
  { const k = own * on(t, 7, 10.8), b = wave(t, 1.7); lift = [Math.max(0, b) * 0.12 * k, Math.max(0, -b) * 0.12 * k]; add('roll', 0.09 * b * k); to(L, [0.4, 1.12 + 0.025 * wave(t, 5), 0.06], k); to(R, [0.4, 1.12 - 0.025 * wave(t, 5), 0.06], k); } // tupie i rozciera rece
  { const k = own * on(t, 11.4, 15.6), b = wave(t, 1.05); add('roll', 0.14 * b * k); add('twist', 0.22 * b * k); add('squash', -0.05 * Math.abs(b) * k); to(L, [0.34, 1.2 + 0.24 * b, 0.4], k); to(R, [0.34, 1.2 - 0.24 * b, 0.4], k); } // tanczy
  { const k = own * on(t, 16.4, 20.2), a = t * 5.2; add('lean', -0.42 * k); add('twist', -0.5 * k); to(R, [0.44 + 0.09 * Math.cos(a), 0.62, 0.42 + 0.09 * Math.sin(a)], k * (1 - on(t, 18.9, 20))); to(R, [0.36, 1.32, 0.1], own * on(t, 18.9, 20.1, 0.3)); } // miesza w wiadrze i oblizuje rekawice
  { const k = own * on(t, 21, 24.6), c = Math.abs(wave(t, 1.35)); to(L, [0.44, 1.24, 0.05 + 0.16 * c], k); to(R, [0.44, 1.24, 0.05 + 0.16 * c], k); add('squash', -0.03 * (1 - c) * k); } // klaszcze
  if (fly > 0) { const k = fly * calm, high = Math.min(1, Math.max(0, (f.y - f.floorY) / 40)); to(R, [0.4, 1.66, 0.12], k); to(L, [0.14, 0.95, 0.42], k); add('lean', (0.08 + 0.14 * high) * k); add('roll', 0.05 * wave(time, 0.6) * k); hop += Math.abs(wave(time, 1.1)) * 0.03 * k * high; }
  if (joy > 0) { const b = wave(time, 1.55), up = Math.max(0, b); hop += up * 0.17 * joy; add('squash', (up > 0 ? 0.05 : -0.07 * -b) * joy); to(L, [0.14, 1.96 + 0.05 * b, 0.4 + 0.1 * wave(time, 0.9)], joy); to(R, [0.14, 1.96 - 0.05 * b, 0.4 - 0.1 * wave(time, 0.9)], joy); add('roll', 0.05 * wave(time, 0.78) * joy); }
  if (sad > 0) { const k = sad * (1 - wow), b = wave(time, 0.55); to(L, [0.24, 1.66, 0.27], k); to(R, [0.24, 1.66, 0.27], k); add('twist', 0.22 * b * k); add('lean', -0.1 * k); add('roll', 0.05 * wave(time, 0.3) * k); const j = Math.max(0, wave(time, 1.7)); hop += j * 0.22 * wow; to(L, [0.12, 1.98, 0.5 + 0.12 * wave(time, 1.7)], wow); to(R, [0.12, 1.98, 0.5 - 0.12 * wave(time, 1.7)], wow); }
  set('yaw', yaw); set('y', hop); const c = Math.cos(yaw), s = Math.sin(yaw); [['L', -1, L], ['R', 1, R]].forEach(([n, sgn, h], i) => { ['x', 'y', 'z'].forEach((a, q) => set(`hand${n}${a}`, h[q])); set(`foot${n}x`, DOM[0] + s * 0.19 * sgn); set(`foot${n}z`, DOM[1] - c * 0.19 * sgn); set(`foot${n}y`, lift[i] + hop * 0.92); set(`foot${n}yaw`, yaw); set(`foot${n}free`, 1); });
  return out;
}

export function createNightMascot({ hill, masts, ground }) {
  const object = new THREE.Group(), blown = okolicaOf(hill).blown; if (!siteOf(hill).mascot) return { object, update() { spotkanie(null, hill); }, dispose() {} };
  for (const what of Object.keys(NUMERY)) pozaMaskotki(what, 0, new Float32Array(ILE)); // liczone raz przy wczytywaniu, zeby nie szarpnelo w chwili spotkania
  const uniforms = { uSway: { value: 0 } }, on = (x, z) => ground.groundHeight(hill, x, z), one = costume(masts), rain = splash(one.wet), stage = new THREE.Group(), geyser = createGejzer({ hill, material: one.wet, on }), extras = createSmaczki({ masts, on, piece, ball, plush: one.plush, stageX: stanie }); object.add(extras.object); stage.rotation.order = 'YXZ'; stage.add(one.root, rain.object); object.add(stage, geyser.object); for (const b of blown) object.add(inflatable(masts, uniforms, { ...b, y: on(b.x, b.z) - 0.15 }));
  const blot = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x1b2430, alphaMap: canvasTexture(64, 64, (g) => { const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, '#9a9a9a'); k.addColorStop(0.5, '#4c4c4c'); k.addColorStop(1, '#000'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); }, { colorSpace: THREE.NoColorSpace }) })); stage.add(blot);
  const typical = hill.flatX + PLACE, fwd = [Math.cos(TURN), Math.sin(TURN)], left = [Math.sin(TURN), -Math.cos(TURN)], P = new Float32Array(ILE), idle = new Float32Array(ILE), to = new THREE.Vector3(), from = new THREE.Vector3(), pole = new THREE.Vector3(), other = new THREE.Vector3(), inTorso = new THREE.Matrix4(), palm = new THREE.Vector3(), base = new THREE.Vector3(), bucket = new THREE.Quaternion(), joints = Array.from({ length: 5 }, () => new THREE.Vector3()), Z = new THREE.Vector3(0, 0, 1); let joy = 0, sad = 0, wow = 0, X = typical;
  const { root, torso, arms, legs, lids, pail, full } = one, v = (n) => P[K[n]];
  /** Wysokosc sniegu w punkcie [przod, lewo] sceny spotkania, liczona od jej srodka. */
  const floor = (a, b) => on(X + fwd[0] * a + left[0] * b, fwd[1] * a + left[1] * b) - stage.position.y;
  /** Czego dotyka dlon s na skoczku, w ukladzie sceny. */
  function touch(s, what, body, t) {
    if (what === 'piatka') return to.set(...RAZEM.piatka).add(other.set(0.01, 0, -0.045)); if (what === 'reka') return to.set(...RAZEM.reka).add(other.set(0, 0.02 + 0.03 * wave(t, 1.4), -0.03));
    if (!body) return null; const pat = Math.max(0, wave(t, 2.1)) * 0.05; if (what === 'ramie') return body.point('chest', to.set(-0.13, 1.44, 0.13), to);
    return body.point('chest', s < 0 ? to.set(0.155, 1.3, 0.06) : to.set(-0.15 - pat, 1.34, 0.05), to);
  }
  /** Rowki w gabce od rak skoczka: bark, lokiec, nadgarstek i dlon, w ukladzie stroju. */
  function groove(body, clip) {
    const list = one.uniforms.uRowki.value; let n = 0; const add = (a, b, r) => { list[n * 2].set(a.x, a.y, a.z, r); list[n * 2 + 1].set(b.x, b.y, b.z, 1); n++; };
    if (body && clip) for (const s of ['L', 'R']) { const [a, b, c] = ['upperarm', 'forearm', 'hand'].map((k, i) => body.joint(`${k}_${s}`, joints[i]).applyMatrix4(inTorso)), d = joints[3].copy(c).addScaledVector(joints[4].subVectors(c, b).normalize(), 0.13); if (Math.min(a.length(), c.length()) > 2) continue; add(a, b, 0.062); add(b, c, 0.052); add(c, d, 0.048); }
    for (; n < ROWKI; n++) list[n * 2 + 1].w = 0;
  }
  function show(what, t, time, dt) {
    const body = SPOTKANIE.cialo, clip = what && what !== 'martwi' && t > 0, hug = SPOTKANIE.hug, free = v('free'), ex = (typical - X) * fwd[0] * free, ez = (typical - X) * left[0] * free, x = v('x') + ex, z = v('z') + ez;
    root.position.set(x, floor(x, z) + v('y') - v('sit'), -z); root.rotation.y = v('yaw'); const sq = v('squash'); torso.rotation.set(v('roll'), v('twist'), v('lean')); torso.scale.set(1 - sq * 0.55, 1 + sq, 1 - sq * 0.55); torso.position.y = HIP + 0.4 * Math.min(0, sq) * 0.3; root.updateMatrix(); torso.updateMatrix(); one.uniforms.uGabka.value.set(v('bendX'), v('bendZ'));
    inTorso.multiplyMatrices(root.matrix, torso.matrix).invert(); one.uniforms.uWgniot.value.w = hug; if (body && hug > 0) { body.point('chest', other.set(0, 1.25, 0), other).applyMatrix4(inTorso); one.uniforms.uWgniot.value.set(other.x, other.z, 0.2, hug); }
    groove(body, clip); const what_ = clip ? trzyma(what, t) : 'cialo'; for (const arm of arms) {
      const n = arm.s < 0 ? 'L' : 'R', hold = v(`hold${n}`); palm.set(v(`hand${n}x`), v(`hand${n}y`), v(`hand${n}z`) * arm.s).applyMatrix4(root.matrix);
      if (hold > 0.001) { const spot = touch(arm.s, what_, body, t); if (spot) palm.lerp(spot, hold); }
      to.copy(palm).applyMatrix4(inTorso); from.set(0.03 + v('bendX') * 0.55, 0.75, arm.s * 0.325 + v('bendZ') * 0.55); pole.set(-0.35 + 0.3 * smooth((to.y - 0.7) / 0.6), -0.65 + 0.5 * smooth((to.y - 0.8) / 0.6), arm.s * 0.9); arm.palm.copy(reach(arm.upper, arm.fore, from, to, UPPER, FORE, pole)).applyMatrix4(torso.matrix); // dlon w ukladzie maskotki
    }
    inTorso.copy(root.matrix).invert(); for (const l of legs) {
      const n = l.s < 0 ? 'L' : 'R', w = v(`foot${n}free`), a = v(`foot${n}x`) + (typical - X) * fwd[0] * w, b = v(`foot${n}z`) + (typical - X) * left[0] * w, tip = v(`foot${n}tip`), yaw = v(`foot${n}yaw`) - v('yaw');
      to.set(a, floor(a, b) + v(`foot${n}y`), -b).applyMatrix4(inTorso); l.boot.position.copy(to); l.boot.rotation.set(0, yaw, -tip); other.set(0, 0.1, 0).applyEuler(l.boot.rotation).add(to); const flat = clip ? smooth(v('sit') / 0.35) : 0; from.set(-0.02 + Math.sin(v('lean')) * 0.02 + 0.15 * flat, HIP + 0.05 - 0.05 * flat, l.s * 0.17); // gdy siedzi, nogi wychodza spod przedniej krawedzi, a nie przez wosk
       reach(l.thigh, l.shin, from, other, THIGH, SHIN, pole.set(1, 0.15, l.s * 0.25));
    }
    // mruga co kilka sekund, a w uscisku i przy smiechu mruzy oczy
    const blink = Math.max(0, 1 - Math.abs(((time + 0.4 * Math.sin(time * 0.7)) % 3.7) - 0.1) / 0.09), squint = Math.max(blink, hug, clip && what === 'oblewa' ? smooth((t - 6.3) / 0.3) * (1 - smooth((t - 9.4) / 0.3)) : 0, clip && what === 'poslizg' ? on_(t, 3.05, 4.3) : 0); lids.visible = squint > 0.02; lids.scale.y = Math.max(0.02, squint); lids.position.y = 0.965 * (1 - squint) + 0.09 * (1 - squint);
    const scared = smooth((sad - wow - 0.25) / 0.5); one.mouths.forEach((o, i) => { const k = i ? scared * 2 - 1 : 1 - scared * 2; o.visible = k > 0.02; o.scale.set(1, Math.max(0.02, k), i ? 1 : 1 - 0.4 * (1 - k)); o.position.y = 0.725 * (1 - o.scale.y); });
    // wiadro: stoi obok niej na sniegu, a gdy ma oblac, zabiera je w biegu
    const take = clip && what === 'oblewa' ? smooth((t - 0.1) / 0.35) : 0; base.set(DOM[0] + ex, 0, -(DOM[1] + ez)); other.set(0.46, 0, 0.44).applyAxisAngle(to.set(0, 1, 0), 4.49).add(base); other.y = floor(other.x, -other.z) + 0.445; other.applyMatrix4(inTorso);
    pail.position.copy(other).lerp(arms[1].palm, take); pail.quaternion.setFromAxisAngle(Z, -v('pail') * take - (v('lean') * 0.25 - v('bendX') * 1.2) * take); if (take && v('pail') > 0.2) pail.position.addScaledVector(other.set(0.1, 0.02, -0.06), smooth(v('pail') / 1.5)); full.visible = !(clip && what === 'oblewa' && t > CHLUST);
    blot.position.set(x, floor(x, z) + 0.03, -z); blot.scale.setScalar(1 - v('y') * 1.5);
  }
  const on_ = (t, a, b, e = 0.25) => smooth((t - a) / e) * (1 - smooth((t - b + e) / e));
  return {
    object,
    update(dt, { time, frame: f, excitement = 0 }) {
      uniforms.uSway.value = time; const g = geyser.update(dt, f); SPOTKANIE.wytryski = geyser.burst; const { what, t } = spotkanie(f, hill, g.wet), clip = what && what !== 'martwi' && t > 0, late = f.phase === 'outrun' && !f.fall && !clip;
      X = clip ? stanie(f) : typical; stage.position.set(X, on(X, 0), 0); stage.rotation.y = -TURN; const near = (a, b, r) => a + (b - a) * Math.min(1, dt * r); joy = near(joy, late ? 0.55 + 0.45 * excitement : 0, 4); sad = near(sad, what === 'martwi' ? 1 : 0, 5); wow = near(wow, g.on ? 1 : 0, 4);
      if (clip && what === 'oblewa' && t < CHLUST) rain.bake(t < STOI ? 5 : 3);
      const k = clip ? smooth(t / 0.4) : 0; if (k < 1) zyje(idle, { time, f: { ...f, floorY: on(typical, 0) }, joy, sad, wow }); if (clip) { pozaMaskotki(what, t, P); if (k < 1) { let d = (P[K.yaw] - idle[K.yaw]) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; const yaw = idle[K.yaw] + d * k; for (let i = 0; i < ILE; i++) P[i] = mix(idle[i], P[i], k); P[K.yaw] = yaw; P[K.footLyaw] = P[K.footRyaw] = yaw; } } else P.set(idle);
      extras.update(f, what, t, time); show(what, t, time, dt); rain.set(clip && what === 'oblewa' ? t - CHLUST : -1, SPOTKANIE.cialo);
    },
    get geyser() { return geyser; },
    dispose() { spotkanie(null, hill); disposeTree(object); },
  };
}
