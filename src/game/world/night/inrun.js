// Rozbieg: tory w lodzie, betonowe scianki z listwa swietlna, porecze, schody i konstrukcja. Na gorze domek startowy.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';
import { createGlass } from './glass.js';
import { createWall } from '../scianka.js';
import { createStartBar } from '../start-bar.js';
import { batch, canvasTexture, extrude, later, relief, runPoints, scanned, fuse } from './build.js';
import { lit, UNDER, UNDER_HEAD, UNDER_TURN } from './lit.js';
import { logo, text } from '../../pismo.js';
import { NOISE } from './snow.js';
import { createGlacier } from './glacier.js';
import { createSemaphore } from './semaphore.js';
import { HOUSES, RUNS } from './towers.js';
import { napisy } from './napisy.js';
import { siteOf } from '../../sites.js';

const HALF = 1.62, LED = { z: -1.8, up: 1.32 }; // listwa po lewej: z boku widac ja za skoczkiem, a nie na nim
export const TRACK = { at: 0.155, half: 0.067 }; // ICR 417.1: osie torow 30-33 cm od siebie, tor 13-13,5 cm; os i polowa szerokosci rowka; tak stoja narty na rozbiegu

const GLOW = /* glsl */`
  { // listwa swieci wzdluz calego rozbiegu, wiec natezenie maleje jak 1/odleglosc
    vec2 d = vec2(vWorld.z - (${LED.z.toFixed(2)}), LEDUP); float r = length(d) + .05;
    float facing = max(dot(normalize(vWorldN), normalize(vec3(0., d.y, -d.x))), 0.);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1.05, .95, .87) * .25 * facing / r;
  }`;

// Boki rozbiegu z bliska: spoiny arkuszy ze srubami, zacieki od gory, szron pod obladzona krawedzia i snieg nawiany od dolu.
// Tylko scianki maja uv przesuniete o SHEET metrow, reszta bryl w tym samym zbiorze zostaje gladka. x: metry wzdluz, y: metry od gornej krawedzi
const SHEET = 520;
const SKIN = { attrs: '', pass: 'varying vec2 vSkin;\n', vertex: 'vSkin = uv;' };
const skin = ({ sheets = 0, dirt = 0.5, rime = 1 }) => /* glsl */`
  if (vSkin.x > ${(SHEET / 2).toFixed(1)}) {
    vec2 w = vec2(vSkin.x - ${SHEET.toFixed(1)}, vSkin.y); float far = fwidth(w.x);
    ${sheets ? `float leaf = floor(w.x / ${sheets.toFixed(2)}), at = fract(w.x / ${sheets.toFixed(2)}) * ${sheets.toFixed(2)}, seam = min(at, ${sheets.toFixed(2)} - at);
    diffuseColor.rgb *= .93 + .1 * hash(vec2(leaf, 7.));
    diffuseColor.rgb *= 1. - .5 * smoothstep(.014 + far, .004, seam) * min(1., .03 / max(far, .012));
    vec2 bolt = vec2(seam - .06, fract(w.y / .24) * .24 - .12); diffuseColor.rgb *= 1. - .4 * smoothstep(.016, .009, length(bolt)) * smoothstep(.02, .006, far);` : ''}
    float drip = noise(vec2(w.x * 5.3, w.y * .7)) * .6 + noise(vec2(w.x * 19., w.y * 1.3 + 4.)) * .4, low = noise(vec2(w.x * .45, 2.));
    diffuseColor.rgb *= 1. - ${dirt.toFixed(2)} * smoothstep(.46, .82, drip) * (.35 + .65 * low) * exp(-w.y * 1.1);
    float hoar = smoothstep(.03 + .2 * noise(vec2(w.x * 2.1, 9.)) * noise(vec2(w.x * 11., 1.)) + .05, .0, w.y) * ${rime.toFixed(2)};
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .95), hoar * .85);
  }`;

export function createNightInrun({ hill, anchors, ground, masts, assets, look }) {
  const object = new THREE.Group(), jobs = [], line = runPoints(hill), site = siteOf(hill), { run } = site, glowAt = (up) => (look.led ? GLOW.replace('LEDUP', up).replace('* .25 *', `* ${(0.25 * look.led).toFixed(3)} *`) : '');
  const concrete = lit(scanned(assets, 'beton', 2.6, jobs, { color: run.tint, bump: 0.9 }), masts, {
    // stropodachy lane w plytach co 2,5 m: spoina i lekko inny odcien kazdej
    head: `${NOISE}\n#ifdef USE_MAP\n#define PLATE vMapUv\n#else\n#define PLATE vWorld.xy\n#endif`,
    ...SKIN,
    color: `${skin({ dirt: 0.55 })}float plate = PLATE.x * 1.04; diffuseColor.rgb *= .9 + .2 * hash(vec2(floor(plate), 3.)); diffuseColor.rgb *= 1. - .55 * smoothstep(.012, .004, abs(fract(plate) - .5));
    if (vSkin.x > ${(SHEET / 2).toFixed(1)}) { // slad szalunku: deski w poziomie, otwory po sciagach, jasne wykwity i mokre plamy
      vec2 f = vec2(vSkin.x - ${SHEET.toFixed(1)}, vSkin.y); float thin = fwidth(f.y), deck = f.y / .16; diffuseColor.rgb *= .94 + .12 * hash(vec2(floor(deck), floor(f.x / 3.1 + hash(vec2(floor(deck), 1.)))));
      diffuseColor.rgb *= 1. - .3 * smoothstep(.1, .02, min(fract(deck), 1. - fract(deck))) * smoothstep(.05, .01, thin);
      vec2 tie = vec2(fract(f.x / 1.2) * 1.2 - .6, fract((f.y - .2) / .64) * .64 - .32); diffuseColor.rgb *= 1. - .6 * smoothstep(.026, .016, length(tie)) * smoothstep(.03, .008, thin);
      float wet = noise(vec2(f.x * .7, f.y * .9 + 3.)) * .6 + noise(f * 2.9) * .4; diffuseColor.rgb *= 1. - .28 * smoothstep(.5, .72, wet); diffuseColor.rgb += .06 * smoothstep(.62, .8, noise(vec2(f.x * 3.7, f.y * .55 + 11.)));
    }`,
    glow: glowAt('.75'),
  });
  const wood = lit(scanned(assets, 'deski', 1.6, jobs, { color: run.wall === 'wood' ? run.tint : '#c9b9a6', bare: true }), masts, { ...SKIN, head: NOISE, color: skin({ dirt: 0.3 }) }), paint = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide }), masts, { ...SKIN, head: NOISE, color: skin({ sheets: 2.5 }), glow: glowAt('.5'), front: true });

  // snieg na rozbiegu: ubity, przy sciankach nawiany, miedzy torami grzbiet
  // odrobine chlodniejszy niz na zeskoku, bo cieple lampy rozbiegu robily z niego beton
  const snow = lit(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.93, 0.965, 1.03), roughness: 0.78, side: THREE.DoubleSide }), masts, {
    uniforms: { tRun: relief(assets, 'slady', [4, 4], 16, jobs), tGrain: later(assets.loadTexture('snieg/gladki-normal.webp', { srgb: false, repeat: 1 }), [128, 128, 255], jobs), uUnder: UNDER, uUnderTurn: UNDER_TURN }, soft: true,
    head: `uniform sampler2D tRun, tGrain;\n${UNDER_HEAD}`,
    color: `vec2 ip = vWorld.xz; vec4 run = texture2D(tRun, ip / vec2(9., 4.)); vec2 fine = texture2D(tGrain, ip / 1.7).xy * 2. - 1.;
      vec2 is = (run.xy - .5) * .6 + fine * .16;
      diffuseColor.rgb *= (.97 + .32 * (run.z - .5) + .05 * fine.x) * under(vWorld);`,
    normal: `{ vec3 N = normalize(vWorldN), T = normalize(vec3(N.y, -N.x, 0.)); normal = normalize((viewMatrix * vec4(normalize(N - T * is.x - vec3(0., 0., 1.) * is.y), 0.)).xyz); }`,
    glow: glowAt(LED.up.toFixed(2)),
    shade: `{ float up = .9; float tl = (${HALF} + vWorld.z) / max(-dL.z, 1e-3), tr = (${HALF} - vWorld.z) / max(dR.z, 1e-3); shadeL *= .25 + .75 * smoothstep(.7, 1.15, tl * (dL.y + dL.x * vWorldN.x / vWorldN.y)); shadeR *= .25 + .75 * smoothstep(.7, 1.15, tr * (dR.y + dR.x * vWorldN.x / vWorldN.y)); }`,
  });
  const a = TRACK.at, h = TRACK.half, top = 0.03, mound = [[-HALF, 0.16], [-HALF + 0.12, 0.1], [-HALF + 0.4, 0.055], [-0.9, 0.035], [-0.42, top], [-a - h - 0.035, top], [-a - h, top - 0.006]];
  object.add(fuse([extrude(line, mound, snow), extrude(line, [...mound].reverse().map(([z, y]) => [-z, y]), snow), extrude(line, [[-a + h, top - 0.006], [-a + h + 0.02, top], [a - h - 0.02, top], [a - h, top - 0.006]], snow)]));
  // rowki: szaroniebieski lod z polyskiem, dno ponizej sniegu; szron w cetkach i podluzne rysy od nart
  const ice = lit(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.36, 0.5, 0.62), roughness: 0.2, side: THREE.DoubleSide, envMapIntensity: 1.6 }), masts, {
    uniforms: { uUnder: UNDER, uUnderTurn: UNDER_TURN }, head: `${NOISE}\n${UNDER_HEAD}`, color: 'float rime = smoothstep(.52, .95, noise(vec2(vWorld.x * 3.1, vWorld.z * 22.))) * .55 + .3 * noise(vec2(vWorld.x * .6, vWorld.z * 150.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .92, .98), rime * .6) * under(vWorld);', rough: 'roughnessFactor = .1 + .35 * rime;', glow: glowAt(LED.up.toFixed(2)), soft: true,
  });
  const groove = (z) => extrude(line, [[z - h, top - 0.006], [z - h + 0.012, 0.002], [z + h - 0.012, 0.002], [z + h, top - 0.006]], ice);
  const grooves = fuse([groove(-a), groove(a)]); object.add(grooves);

  // wszystko, co stoi, trafia do kilku zbiorow wedlug materialu; paint ma barwe w wierzcholkach
  const W = HALF, T = 0.16, k = { concrete: batch(), wood: batch(), paint: batch(run.steel), ice: batch(), window: batch(null, true), napisy: [], snieg: [], ruch: [] }, lamps = batch(), wall = k[run.wall], tint = () => run.wall === 'paint' && k.paint.ink(run.tint);
  const at = (u, up, z) => { const p = hill.inrunAt(u); return [p.x + Math.sin(p.angle) * up, p.y + Math.cos(p.angle) * up, z]; }, tilt = (u) => hill.inrunAt(u).angle, max = hill.maxU;
  // scianki: lewa wyzsza, prawa niska, zeby z boku bylo widac narty. Na nich oblodzony wierzch
  // jedna plaszczyzna scianki; down: czy profil idzie od gory
  const face = (z, from, to) => { const o = extrude(line, [[z, from], [z, to]], snow), uv = o.geometry.attributes.uv, high = Math.abs(to - from); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + (run.wall === 'ice' ? 0 : SHEET), from > to ? uv.getY(i) : high - uv.getY(i)); return o; };
  tint(); wall.put(face(-W - T, -run.skirt, run.left), extrude(line, [[-W - T, run.left], [-W, run.left]], snow), face(-W, run.left, 0), face(W, 0, run.right), extrude(line, [[W, run.right], [W + T, run.right]], snow), face(W + T, run.right, -run.skirt));
  k.paint.ink('#eef2f6'); for (const [s, up] of [[-1, run.left], [1, run.right]]) { const p = [[-W - T - 0.02, up], [-W - T - 0.01, up + 0.045], [-W, up + 0.05], [-W + 0.03, up]]; k.paint.put(extrude(line, s < 0 ? p : [...p].reverse().map(([z, y]) => [-z, y]), snow)); }
  k.paint.ink('#15181c').put(extrude(line, [[W + T, -run.skirt], [-W - T, -run.skirt]], snow));

  // nazwa skoczni i znak na prawym boku, malowane od szablonu co 13 m, a na czole progu tablica z nazwa; dolna polowa plotna to ta tablica
  if (run.print) {
    const tall = run.right + run.skirt, h = Math.min(0.62, tall * 0.56), mid = run.right - 0.06 - tall * 0.47, wide = h * 8, z = W + T + 0.02, strips = [];
    const map = canvasTexture(1024, 512, (g) => {
      g.clearRect(0, 0, 1024, 512); text(g, hill.name.toUpperCase(), 512, 64, 112, run.print, { most: 1000, track: 8 }); logo(g, 512, 192, 590, run.print);
      const [back, ink] = site.boards.inks[0]; g.fillStyle = back; g.fillRect(0, 256, 1024, 256); text(g, hill.name.toUpperCase(), 512, 384, 150, ink, { most: 940, track: 6 });
    }, { written: true });
    for (let u = 6, i = 0; u + wide < max - 4; u += 13, i++) {
      const o = extrude(runPoints(hill, u, u + wide, 0.5), [[z, mid + h / 2], [z, mid - h / 2]], snow), uv = o.geometry.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) / wide, (i % 2 ? 0.75 : 1) - (uv.getY(j) / h) * 0.25);
      strips.push(o);
    }
    { const o = new THREE.Mesh(new THREE.PlaneGeometry(2 * (W + T) - 0.1, 0.86).rotateY(Math.PI / 2).translate(0.004, -0.62, 0), snow), uv = o.geometry.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setY(j, uv.getY(j) * 0.5); strips.push(o); }
    if (strips.length) { const m = fuse(strips); m.material = lit(new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, roughness: 0.6, side: THREE.DoubleSide }), masts, { head: NOISE, color: 'if (vMapUv.y > .5) diffuseColor.a *= .93 * smoothstep(.02, .3, noise(vWorld.xy * vec2(3.1, 7.)) * .6 + noise(vWorld.xy * 17.) * .4);', front: true }); object.add(m); }
  }
  // listwa swietlna po lewej: kawalek 2,3 m, przerwa 0,3 m
  const lights = look.led > 0.3;
  if (lights) for (let u = 0.6; u < max - 3; u += 2.6) {
    const [x, y] = at(u + 1.15, LED.up, 0), turn = -tilt(u + 1.15);
    lamps.box([2.3, 0.1, 0.05], x, y, LED.z + 0.045, turn); k.paint.ink('#15181c').box([2.42, 0.17, 0.05], x, y, LED.z, turn).tube(at(u - 0.12, run.left, LED.z), at(u - 0.12, LED.up + 0.12, LED.z), 0.025, 6);
  }
  // schody i porecze po lewej, tam gdzie chodza ludzie
  if (!site.raw) { // na skoczni ze sniegu nikt nie buduje schodow
  const rail = run.wall === 'wood' ? k.wood : k.paint.ink(run.steel);
  for (let u = 0; u < max; u += 2) for (const [z, up, r] of [[-W - 0.34, 1.02, 0.05], [-W - 1.62, 0.78, 0.028], [-W - 1.62, 0.36, 0.02]]) rail.tube(at(u, up, z), at(Math.min(u + 2, max), up, z), r, 6);
  for (let u = 1; u < max; u += 2) for (const [z, up] of [[-W - 0.34, 1.02], [-W - 1.62, 0.78]]) rail.tube(at(u, -0.4, z), at(u, up, z), 0.024, 5);
  k.paint.ink('#2a2f35'); for (let u = 0.3; u < max; u += 0.42) { const [x, y] = at(u, -0.22, 0); (run.wall === 'wood' ? k.wood : k.paint).box([0.4, 0.05, 1.2], x, y, -W - 1.0); }
  k.wood.put(extrude(line, [[-W - 1.66, -0.7], [-W - 1.66, -0.25]], snow));
  }

  const floor = (u) => ground.groundHeight(hill, hill.inrunAt(u).x, 0), high = (u) => hill.inrunAt(u).y - 0.7 - floor(u);
  RUNS[run.style](k, { hill, at, high, floor, W: W + T, max, steel: run.steel, extrude, line, raw: snow, under: (x, z) => ground.groundHeight(hill, x, z) });
  if (k.snieg.length) object.add(fuse(k.snieg));
  // czolo progu i domek
  const t = hill.tableHeight, crown = hill.inrunAt(max), bx = crown.x - 4.4; (run.wall === 'paint' ? k.paint.ink(run.tint) : wall).box([1.2, t + 1.4, 2 * (W + T)], -0.62, -t / 2 - 0.75, 0);
  { // z przodu te same arkusze co na bokach, a na krawedzi ubity snieg
    const o = new THREE.Mesh(new THREE.PlaneGeometry(2 * (W + T), t + 1.4).rotateY(Math.PI / 2).translate(-0.012, -t / 2 - 0.75, 0), snow), { uv, position } = o.geometry.attributes; for (let i = 0; i < uv.count; i++) uv.setXY(i, (run.wall === 'ice' ? 0 : SHEET) + 3.1 - position.getZ(i), -0.05 - position.getY(i));
    tint(); wall.put(o); k.paint.ink('#eef2f6').box([0.2, 0.09, 2 * (W + T)], -0.09, -0.022, 0).ink('#15181c').box([0.05, 0.05, 2 * (W + T) + 0.02], -0.005, -0.11, 0);
  }
  HOUSES[site.house](k, { x: bx, y: crown.y, floor: ground.groundHeight(hill, bx, 0) - 2 });
  const prints = k.napisy.length ? napisy(k.napisy, site.boards.title, (params) => lit(new THREE.MeshStandardMaterial(params), masts), k.ruch.map((r) => r.napisy)) : null; if (prints) object.add(prints);
  // co sie rusza, ma wlasna grupe zaczepiona w pivot; move(grupa, dt, stan) ustawia ja co klatke
  const moving = k.ruch.map(({ paint: own, pivot, move }, i) => { const o = new THREE.Group(); o.position.set(...pivot); o.add(own.mesh(paint)); if (prints?.loose[i]) o.add(prints.loose[i]); object.add(o); return (dt, state) => move(o, dt, state); });

  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(8.5, 7.9, 7.1).multiplyScalar(Math.max(0.09, look.led)), toneMapped: false });
  for (const [set, material] of [[k.concrete, concrete], [k.wood, wood], [k.paint, paint], ...(k.ice.empty ? [] : [[k.ice, createGlacier({ assets, masts, jobs, glow: glowAt('.75') })]]), [k.window, createGlass(look, 1.4)], [lamps, lamp]]) if (!set.empty) object.add(set.mesh(material));

  // belka startowa ze scianka sponsorow i semaforem: jedyna ruchoma czesc
  const plain = (params) => lit(new THREE.MeshStandardMaterial(params), masts), start = createStartBar({ hill, half: W, left: run.left, right: run.right, material: plain }), back = createWall({ hill, half: W, material: plain, glow: lights ? 0.34 : 0 });
  const light = createSemaphore({ material: paint });
  object.add(start.bar, start.fixed); if (!site.raw) object.add(light.object, back.object);
  return { object, ready: Promise.all(jobs), update(dt, state) { for (const m of moving) m(dt, state); start.place(anchors.gate); light.place(anchors.gate); back.place(anchors.gate, state.camera); light.show(state.light); }, dispose() { disposeTree(object); } };
}
