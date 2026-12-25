// Rozbieg: tory w lodzie, betonowe scianki z listwa swietlna, porecze, schody i konstrukcja. Na gorze domek startowy.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';
import { createStartBar } from '../start-bar.js';
import { batch, canvasTexture, extrude, later, relief, runPoints, scanned, fuse } from './build.js';
import { lit, UNDER, UNDER_HEAD } from './lit.js';
import { NOISE } from './snow.js';
import { createSemaphore } from './semaphore.js';
import { HOUSES, RUNS } from './towers.js';
import { siteOf } from '../../sites.js';

const HALF = 1.62, LED = { z: -1.8, up: 1.32 }; // listwa po lewej: z boku widac ja za skoczkiem, a nie na nim
export const TRACK = { at: 0.155, half: 0.067 }; // ICR 417.1: osie torow 30-33 cm od siebie, tor 13-13,5 cm; os i polowa szerokosci rowka; tak stoja narty na rozbiegu

const GLOW = /* glsl */`
  { // listwa swieci wzdluz calego rozbiegu, wiec natezenie maleje jak 1/odleglosc
    vec2 d = vec2(vWorld.z - (${LED.z.toFixed(2)}), LEDUP); float r = length(d) + .05;
    float facing = max(dot(normalize(vWorldN), normalize(vec3(0., d.y, -d.x))), 0.);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1.05, .95, .87) * .25 * facing / r;
  }`;

export function createNightInrun({ hill, anchors, ground, masts, assets, look }) {
  const object = new THREE.Group(), jobs = [], line = runPoints(hill), site = siteOf(hill), { run } = site, glowAt = (up) => (look.led ? GLOW.replace('LEDUP', up).replace('* .25 *', `* ${(0.25 * look.led).toFixed(3)} *`) : '');
  const concrete = lit(scanned(assets, 'beton', 2.6, jobs, { color: run.tint, bump: 0.9 }), masts, {
    // stropodachy lane w plytach co 2,5 m: spoina i lekko inny odcien kazdej
    head: `${NOISE}\n#ifdef USE_MAP\n#define PLATE vMapUv\n#else\n#define PLATE vWorld.xy\n#endif`,
    color: 'float plate = PLATE.x * 1.04; diffuseColor.rgb *= .9 + .2 * hash(vec2(floor(plate), 3.)); diffuseColor.rgb *= 1. - .55 * smoothstep(.012, .004, abs(fract(plate) - .5));',
    glow: glowAt('.75'),
  });
  const wood = lit(scanned(assets, 'deski', 1.6, jobs, { color: run.wall === 'wood' ? run.tint : '#c9b9a6', bare: true }), masts), paint = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide }), masts, { glow: glowAt('.5'), front: true });

  // snieg na rozbiegu: ubity, przy sciankach nawiany, miedzy torami grzbiet
  // odrobine chlodniejszy niz na zeskoku, bo cieple lampy rozbiegu robily z niego beton
  const snow = lit(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.93, 0.965, 1.03), roughness: 0.78, side: THREE.DoubleSide }), masts, {
    uniforms: { tRun: relief(assets, 'slady', [4, 4], 16, jobs), tGrain: later(assets.loadTexture('snieg/gladki-normal.webp', { srgb: false, repeat: 1 }), [128, 128, 255], jobs), uUnder: UNDER }, soft: true,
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
  const ice = lit(new THREE.MeshStandardMaterial({ color: run.wall === 'ice' ? new THREE.Color(0.42, 0.62, 0.74) : new THREE.Color(0.36, 0.5, 0.62), roughness: 0.2, side: THREE.DoubleSide, envMapIntensity: 1.6 }), masts, {
    uniforms: { uUnder: UNDER }, head: `${NOISE}\n${UNDER_HEAD}`, color: 'float rime = smoothstep(.52, .95, noise(vec2(vWorld.x * 3.1, vWorld.z * 22.))) * .55 + .3 * noise(vec2(vWorld.x * .6, vWorld.z * 150.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .92, .98), rime * .6) * under(vWorld);', rough: 'roughnessFactor = .1 + .35 * rime;', glow: glowAt(LED.up.toFixed(2)), soft: true,
  });
  const groove = (z) => extrude(line, [[z - h, top - 0.006], [z - h + 0.012, 0.002], [z + h - 0.012, 0.002], [z + h, top - 0.006]], ice);
  const ices = batch().put(groove(-a), groove(a));

  // wszystko, co stoi, trafia do kilku zbiorow wedlug materialu; paint ma barwe w wierzcholkach
  const W = HALF, T = 0.16, k = { concrete: batch(), wood: batch(), paint: batch(run.steel), ice: ices, window: batch() }, lamps = batch(), wall = k[run.wall], tint = () => run.wall === 'paint' && k.paint.ink(run.tint);
  const at = (u, up, z) => { const p = hill.inrunAt(u); return [p.x + Math.sin(p.angle) * up, p.y + Math.cos(p.angle) * up, z]; }, tilt = (u) => hill.inrunAt(u).angle, max = hill.maxU;
  // scianki: lewa wyzsza, prawa niska, zeby z boku bylo widac narty. Na nich oblodzony wierzch
  tint(); wall.put(extrude(line, [[-W - T, -run.skirt], [-W - T, run.left], [-W, run.left], [-W, 0]], snow), extrude(line, [[W, 0], [W, run.right], [W + T, run.right], [W + T, -run.skirt]], snow));
  k.paint.ink('#eef2f6'); for (const [s, up] of [[-1, run.left], [1, run.right]]) { const p = [[-W - T - 0.02, up], [-W - T - 0.01, up + 0.045], [-W, up + 0.05], [-W + 0.03, up]]; k.paint.put(extrude(line, s < 0 ? p : [...p].reverse().map(([z, y]) => [-z, y]), snow)); }
  k.paint.ink('#15181c').put(extrude(line, [[W + T, -run.skirt], [-W - T, -run.skirt]], snow));

  // listwa swietlna po lewej: kawalek 2,3 m, przerwa 0,3 m
  const lights = look.led > 0.3;
  if (lights) for (let u = 0.6; u < max - 3; u += 2.6) {
    const [x, y] = at(u + 1.15, LED.up, 0), turn = -tilt(u + 1.15);
    lamps.box([2.3, 0.1, 0.05], x, y, LED.z + 0.045, turn); k.paint.ink('#15181c').box([2.42, 0.17, 0.05], x, y, LED.z, turn).tube(at(u - 0.12, run.left, LED.z), at(u - 0.12, LED.up + 0.12, LED.z), 0.025, 6);
  }
  // schody i porecze po lewej, tam gdzie chodza ludzie
  const rail = run.wall === 'wood' ? k.wood : k.paint.ink(run.steel);
  for (let u = 0; u < max; u += 2) for (const [z, up, r] of [[-W - 0.34, 1.02, 0.05], [-W - 1.62, 0.78, 0.028], [-W - 1.62, 0.36, 0.02]]) rail.tube(at(u, up, z), at(Math.min(u + 2, max), up, z), r, 6);
  for (let u = 1; u < max; u += 2) for (const [z, up] of [[-W - 0.34, 1.02], [-W - 1.62, 0.78]]) rail.tube(at(u, -0.4, z), at(u, up, z), 0.024, 5);
  k.paint.ink('#2a2f35'); for (let u = 0.3; u < max; u += 0.42) { const [x, y] = at(u, -0.22, 0); (run.wall === 'wood' ? k.wood : k.paint).box([0.4, 0.05, 1.2], x, y, -W - 1.0); }
  k.wood.put(extrude(line, [[-W - 1.66, -0.7], [-W - 1.66, -0.25]], snow));

  const floor = (u) => ground.groundHeight(hill, hill.inrunAt(u).x, 0), high = (u) => hill.inrunAt(u).y - 0.7 - floor(u);
  RUNS[run.style](k, { hill, at, high, floor, W: W + T, max, steel: run.steel });
  // czolo progu i domek
  const t = hill.tableHeight, crown = hill.inrunAt(max), bx = crown.x - 4.4; (run.wall === 'paint' ? k.paint.ink(run.tint) : wall).box([1.2, t + 1.4, 2 * (W + T)], -0.62, -t / 2 - 0.75, 0);
  HOUSES[site.house](k, { x: bx, y: crown.y, floor: ground.groundHeight(hill, bx, 0) - 2 });

  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(8.5, 7.9, 7.1).multiplyScalar(Math.max(0.09, look.led)), toneMapped: false });
  const glass = look.window.map((v) => v * 1.58), window = new THREE.MeshBasicMaterial({ toneMapped: false, color: new THREE.Color(...glass), map: canvasTexture(256, 128, (g, w, hh) => { const c = g.createLinearGradient(0, 0, 0, hh); c.addColorStop(0, '#fff3dc'); c.addColorStop(1, '#8a6a44'); g.fillStyle = c; g.fillRect(0, 0, w, hh); g.fillStyle = 'rgba(20,12,6,.55)'; for (const [x, wd, y] of [[30, 22, 50], [84, 26, 40], [150, 20, 58], [205, 30, 46]]) { g.beginPath(); g.ellipse(x, y, wd * 0.36, wd * 0.42, 0, 0, 7); g.fill(); g.fillRect(x - wd / 2, y + 8, wd, hh); } }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: new THREE.Vector2(0.28, 0.5) }) });
  for (const [set, material] of [[k.concrete, concrete], [k.wood, wood], [k.paint, paint], [k.ice, ice], [k.window, window], [lamps, lamp]]) if (!set.empty) object.add(set.mesh(material));

  // belka startowa: jedyna ruchoma czesc
  const start = createStartBar({ hill, half: W, left: run.left, right: run.right, material: (params) => lit(new THREE.MeshStandardMaterial(params), masts) });
  const light = createSemaphore({ material: paint });
  object.add(start.bar, start.fixed, light.object);
  return { object, ready: Promise.all(jobs), update(dt, state) { start.place(anchors.gate); light.place(anchors.gate); light.show(state.light); }, dispose() { disposeTree(object); } };
}
