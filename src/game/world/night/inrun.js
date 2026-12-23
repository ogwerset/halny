// Rozbieg: tory w lodzie, betonowe scianki z listwa swietlna, porecze, schody i konstrukcja. Na gorze domek startowy.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';
import { createStartBar } from '../start-bar.js';
import { batch, canvasTexture, extrude, later, relief, runPoints, scanned, fuse } from './build.js';
import { lit } from './lit.js';
import { NOISE } from './snow.js';

const HALF = 1.62, WALL = 0.62, LED = { z: 1.8, up: 1.32 };
export const TRACK = { at: 0.135, half: 0.068 }; // os i polowa szerokosci rowka; tak stoja narty na rozbiegu

const GLOW = /* glsl */`
  { // listwa swieci wzdluz calego rozbiegu, wiec natezenie maleje jak 1/odleglosc
    vec2 d = vec2(${LED.z.toFixed(2)} - vWorld.z, LEDUP); float r = length(d) + .05;
    float facing = max(dot(normalize(vWorldN), normalize(vec3(0., d.y, d.x))), 0.);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1.05, .95, .87) * .25 * facing / r;
  }`;

export function createNightInrun({ hill, anchors, ground, masts, assets, look }) {
  const object = new THREE.Group(), jobs = [], run = runPoints(hill), glowAt = (up) => (look.led ? GLOW.replace('LEDUP', up).replace('* .25 *', `* ${(0.25 * look.led).toFixed(3)} *`) : '');
  const concrete = lit(scanned(assets, 'beton', 2.6, jobs, { color: 0xe2dcd4, bump: 0.9 }), masts, {
    // stropodachy lane w plytach co 2,5 m: spoina i lekko inny odcien kazdej
    head: `${NOISE}\n#ifdef USE_MAP\n#define PLATE vMapUv\n#else\n#define PLATE vWorld.xy\n#endif`,
    color: 'float plate = PLATE.x * 1.04; diffuseColor.rgb *= .9 + .2 * hash(vec2(floor(plate), 3.)); diffuseColor.rgb *= 1. - .55 * smoothstep(.012, .004, abs(fract(plate) - .5));',
    glow: glowAt('.75'),
  });
  const wood = lit(scanned(assets, 'deski', 1.6, jobs, { color: 0xc9b9a6, bare: true }), masts), steel = lit(new THREE.MeshStandardMaterial({ color: 0x5c6670, roughness: 0.42, metalness: 0.75, side: THREE.DoubleSide }), masts), dark = lit(new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide }), masts);
  const white = lit(new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.85, side: THREE.DoubleSide }), masts, { glow: glowAt('.4'), soft: true });

  // snieg na rozbiegu: ubity, przy sciankach nawiany, miedzy torami grzbiet
  // odrobine chlodniejszy niz na zeskoku, bo cieple lampy rozbiegu robily z niego beton
  const snow = lit(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.93, 0.965, 1.03), roughness: 0.78, side: THREE.DoubleSide }), masts, {
    uniforms: { tRun: relief(assets, 'slady', [4, 4], 16, jobs), tGrain: later(assets.loadTexture('snieg/gladki-normal.webp', { srgb: false, repeat: 1 }), [128, 128, 255], jobs) }, soft: true,
    head: 'uniform sampler2D tRun, tGrain;',
    color: `vec2 ip = vWorld.xz; vec4 run = texture2D(tRun, ip / vec2(9., 4.)); vec2 fine = texture2D(tGrain, ip / 1.7).xy * 2. - 1.;
      vec2 is = (run.xy - .5) * .6 + fine * .16;
      diffuseColor.rgb *= .97 + .32 * (run.z - .5) + .05 * fine.x;`,
    normal: `{ vec3 N = normalize(vWorldN), T = normalize(vec3(N.y, -N.x, 0.)); normal = normalize((viewMatrix * vec4(normalize(N - T * is.x - vec3(0., 0., 1.) * is.y), 0.)).xyz); }`,
    glow: glowAt(LED.up.toFixed(2)),
    shade: `{ float up = .9; float tl = (${HALF} + vWorld.z) / max(-dL.z, 1e-3), tr = (${HALF} - vWorld.z) / max(dR.z, 1e-3); shadeL *= .25 + .75 * smoothstep(.7, 1.15, tl * (dL.y + dL.x * vWorldN.x / vWorldN.y)); shadeR *= .25 + .75 * smoothstep(.7, 1.15, tr * (dR.y + dR.x * vWorldN.x / vWorldN.y)); }`,
  });
  const a = TRACK.at, h = TRACK.half, top = 0.03, mound = [[-HALF, 0.16], [-HALF + 0.12, 0.1], [-HALF + 0.4, 0.055], [-0.9, 0.035], [-0.42, top], [-a - h - 0.035, top], [-a - h, top - 0.006]];
  const bank = extrude(run, mound, snow), bankR = extrude(run, [...mound].reverse().map(([z, y]) => [-z, y]), snow), ridge = extrude(run, [[-a + h, top - 0.006], [-a + h + 0.02, top], [a - h - 0.02, top], [a - h, top - 0.006]], snow);
  // rowki: szaroniebieski lod z polyskiem, dno ponizej sniegu; szron w cetkach i podluzne rysy od nart
  const ice = lit(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.36, 0.5, 0.62), roughness: 0.2, side: THREE.DoubleSide, envMapIntensity: 1.6 }), masts, {
    head: NOISE, color: 'float rime = smoothstep(.52, .95, noise(vec2(vWorld.x * 3.1, vWorld.z * 22.))) * .55 + .3 * noise(vec2(vWorld.x * .6, vWorld.z * 150.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .92, .98), rime * .6);', rough: 'roughnessFactor = .1 + .35 * rime;', glow: glowAt(LED.up.toFixed(2)), soft: true,
  });
  const groove = (z) => extrude(run, [[z - h, top - 0.006], [z - h + 0.012, 0.002], [z + h - 0.012, 0.002], [z + h, top - 0.006]], ice);
  object.add(bank, bankR, ridge, groove(-a), groove(a));

  // scianki, oblodzony wierzch, spod
  const W = HALF, T = 0.16;
  object.add(fuse([extrude(run, [[-W - T, -0.7], [-W - T, WALL], [-W, WALL], [-W, 0]], concrete), extrude(run, [[W, 0], [W, WALL], [W + T, WALL], [W + T, -0.7]], concrete)]));
  object.add(fuse([-1, 1].map((s) => { const p = [[-W - T - 0.02, WALL], [-W - T - 0.01, WALL + 0.045], [-W + 0.0, WALL + 0.05], [-W + 0.03, WALL]]; return extrude(run, s < 0 ? p : [...p].reverse().map(([z, y]) => [-z, y]), white); })));
  object.add(extrude(run, [[W + T, -0.7], [-W - T, -0.7]], dark));

  // listwa swietlna po prawej: kawalek 2,3 m, przerwa 0,3 m
  const lamps = batch(), rails = batch(), frame = batch(), posts = batch();
  const at = (u, up, z) => { const p = hill.inrunAt(u); return [p.x + Math.sin(p.angle) * up, p.y + Math.cos(p.angle) * up, z]; };
  for (let u = 0.6; u < hill.maxU - 3; u += 2.6) {
    const p = hill.inrunAt(u + 1.15), [x, y] = at(u + 1.15, LED.up, 0);
    lamps.box([2.3, 0.1, 0.05], x, y, LED.z - 0.045, -p.angle);
    posts.box([2.42, 0.17, 0.05], x, y, LED.z, -p.angle);
    posts.tube(at(u - 0.12, WALL, LED.z), at(u - 0.12, LED.up + 0.12, LED.z), 0.025, 6);
  }
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(8.5, 7.9, 7.1).multiplyScalar(Math.max(0.09, look.led)), toneMapped: false });
  // porecz i schody po lewej, tam gdzie chodza ludzie
  for (let u = 0; u < hill.maxU; u += 2) for (const [z, up, r] of [[-W - 0.34, 1.02, 0.055], [-W - 1.62, 0.78, 0.028], [-W - 1.62, 0.36, 0.02], [W + 0.5, 1.02, 0.03]]) rails.tube(at(u, up, z), at(Math.min(u + 2, hill.maxU), up, z), r, r > 0.05 ? 12 : 6);
  for (let u = 1; u < hill.maxU; u += 2) for (const [z, up] of [[-W - 0.34, 1.02], [-W - 1.62, 0.78], [W + 0.5, 1.02]]) rails.tube(at(u, -0.4, z), at(u, up, z), 0.024, 6);
  for (let u = 0.3; u < hill.maxU; u += 0.42) { const [x, y] = at(u, -0.22, 0); frame.box([0.4, 0.05, 1.2], x, y, -W - 1.0); }
  object.add(extrude(run, [[-W - 1.66, -0.7], [-W - 1.66, -0.25]], wood));
  // slupy, kratownica i belki pod spodem
  const legs = batch(), braces = batch();
  for (let u = 7; u < hill.maxU; u += 11) {
    const p = hill.inrunAt(u), floor = ground.groundHeight(hill, p.x, 0), high = p.y - 0.7 - floor;
    braces.box([0.3, 0.4, 2 * W + 1.9], p.x, p.y - 0.95, -0.55, -p.angle);
    if (high < 0.8) continue;
    for (const z of [-1.5, 1.5]) legs.box([0.55, high + 1, 0.42], p.x, floor + high / 2 - 0.5, z);
    if (high > 3) { braces.tube([p.x, floor + 0.4, -1.5], [p.x, p.y - 1.1, 1.5], 0.06, 6); braces.tube([p.x, floor + 0.4, 1.5], [p.x, p.y - 1.1, -1.5], 0.06, 6); }
  }
  object.add(fuse([-1.5, 1.5].map((z) => extrude(run, [[z - 0.12, -1.35], [z - 0.12, -0.7], [z + 0.12, -0.7], [z + 0.12, -1.35]], steel))));
  // czolo progu
  const t = hill.tableHeight;
  legs.box([1.2, t + 1.4, 2 * (W + T)], -0.62, -t / 2 - 0.75, 0);

  // domek startowy: betonowy trzon, drewniana gora z pasem okien, nawis i snieg na dachu
  const topRun = hill.inrunAt(hill.maxU), bx = topRun.x - 4.4, by = topRun.y, floor = ground.groundHeight(hill, bx, 0) - 2, planks = batch(), windows = batch(), roof = batch();
  legs.box([6.4, by - 0.2 - floor, 6.2], bx, (by - 0.2 + floor) / 2, 0);
  planks.box([6.8, 1.1, 7.2], bx, by + 0.45, 0).box([6.8, 0.9, 7.2], bx, by + 3.35, 0);
  windows.box([6.5, 1.9, 6.9], bx, by + 1.95, 0);
  for (let k = -3; k <= 3; k++) frame.box([0.1, 1.95, 0.1], bx + 3.32, by + 1.95, k * 1.13).box([0.1, 1.95, 0.1], bx + k * 1.06, by + 1.95, 3.5).box([0.1, 1.95, 0.1], bx + k * 1.06, by + 1.95, -3.5);
  frame.box([8.2, 0.18, 8.6], bx + 0.3, by + 3.9, 0);
  roof.box([8.1, 0.34, 8.5], bx + 0.3, by + 4.16, 0);
  const window = new THREE.MeshBasicMaterial({ toneMapped: false, color: new THREE.Color(1.5, 1.05, 0.62), map: canvasTexture(256, 128, (g, w, hh) => { const k = g.createLinearGradient(0, 0, 0, hh); k.addColorStop(0, '#fff3dc'); k.addColorStop(1, '#8a6a44'); g.fillStyle = k; g.fillRect(0, 0, w, hh); g.fillStyle = 'rgba(20,12,6,.55)'; for (const [x, wd, y] of [[30, 22, 50], [84, 26, 40], [150, 20, 58], [205, 30, 46]]) { g.beginPath(); g.ellipse(x, y, wd * 0.36, wd * 0.42, 0, 0, 7); g.fill(); g.fillRect(x - wd / 2, y + 8, wd, hh); } }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: new THREE.Vector2(0.28, 0.5) }) });

  object.add(lamps.mesh(lamp), posts.mesh(dark), rails.mesh(steel), frame.mesh(dark), legs.mesh(concrete), braces.mesh(steel), planks.mesh(wood), windows.mesh(window), roof.mesh(white));

  // belka startowa: jedyna ruchoma czesc
  const start = createStartBar({ hill, half: W, sign: WALL - 0.25, material: (params) => lit(new THREE.MeshStandardMaterial(params), masts) });
  object.add(start.bar, start.fixed);
  return { object, ready: Promise.all(jobs), update() { start.place(anchors.gate); }, dispose() { disposeTree(object); } };
}
