// Rozbieg: tory w lodzie, betonowe scianki z listwa swietlna, porecze, schody i konstrukcja. Na gorze domek startowy.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';
import { batch, canvasTexture, extrude, runPoints, scanned } from './build.js';
import { lit } from './lit.js';
import { NOISE } from './snow.js';

const HALF = 1.62, WALL = 0.86, LED = { z: 1.8, up: 1.32 };
export const TRACK = { at: 0.135, half: 0.068 }; // os i polowa szerokosci rowka; tak stoja narty na rozbiegu

const GLOW = /* glsl */`
  { // listwa swieci wzdluz calego rozbiegu, wiec natezenie maleje jak 1/odleglosc
    vec2 d = vec2(${LED.z.toFixed(2)} - vWorld.z, LEDUP); float r = length(d) + .05;
    float facing = max(dot(normalize(vWorldN), normalize(vec3(0., d.y, d.x))), 0.);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1.12, .9, .79) * .27 * facing / r;
  }`;

export function createNightInrun({ hill, anchors, ground, masts, assets }) {
  const object = new THREE.Group(), jobs = [], run = runPoints(hill), glowAt = (up) => GLOW.replace('LEDUP', up);
  const concrete = lit(scanned(assets, 'beton', 2.6, jobs, { color: 0xe2dcd4, bump: 0.9 }), masts, {
    // stropodachy lane w plytach co 2,5 m: spoina i lekko inny odcien kazdej
    head: `${NOISE}\n#ifdef USE_MAP\n#define PLATE vMapUv\n#else\n#define PLATE vWorld.xy\n#endif`,
    color: 'float plate = PLATE.x * 1.04; diffuseColor.rgb *= .9 + .2 * hash(vec2(floor(plate), 3.)); diffuseColor.rgb *= 1. - .55 * smoothstep(.012, .004, abs(fract(plate) - .5));',
    glow: glowAt('.75'),
  });
  const wood = lit(scanned(assets, 'deski', 1.6, jobs, { color: 0xc9b9a6, bare: true }), masts), steel = lit(new THREE.MeshStandardMaterial({ color: 0x5c6670, roughness: 0.42, metalness: 0.75, side: THREE.DoubleSide }), masts), dark = lit(new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide }), masts);
  const white = lit(new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.85, side: THREE.DoubleSide }), masts, { glow: glowAt('.4') });

  // snieg na rozbiegu: ubity, przy sciankach nawiany, miedzy torami grzbiet
  const snow = lit(new THREE.MeshStandardMaterial({ color: 0xf8f4f0, roughness: 0.78, side: THREE.DoubleSide }), masts, {
    head: `${NOISE}
      float bump(vec2 p, float w){ return .010 * noise(vec2(p.x * .5, p.y * 7.)) * wide(.2, w) + .006 * noise(p * vec2(6., 16.)) * wide(.1, w) + .016 * noise(p * vec2(.4, 2.2)); }`,
    color: `vec2 ip = vWorld.xz; float iw = max(length(dFdx(ip)), length(dFdy(ip))); float ie = max(.006, iw); float b0 = bump(ip, iw);
      vec2 is = vec2(bump(ip + vec2(ie, 0.), iw) - b0, bump(ip + vec2(0., ie), iw) - b0) / ie;
      diffuseColor.rgb *= .93 + .1 * noise(vec2(ip.x * .3, ip.y * 5.)) - .05 * noise(ip * vec2(3., 11.));
      // slady przy torach: ziarnisty, ciemniejszy lod
      diffuseColor.rgb *= 1. - .10 * smoothstep(.34, .2, abs(ip.y));`,
    normal: `{ vec3 N = normalize(vWorldN), T = normalize(vec3(N.y, -N.x, 0.)); normal = normalize((viewMatrix * vec4(normalize(N - T * is.x - vec3(0., 0., 1.) * is.y), 0.)).xyz); }`,
    glow: glowAt(LED.up.toFixed(2)),
    shade: `{ float up = .9; float tl = (${HALF} + vWorld.z) / max(-dL.z, 1e-3), tr = (${HALF} - vWorld.z) / max(dR.z, 1e-3); shadeL *= .25 + .75 * smoothstep(.7, 1.15, tl * (dL.y + dL.x * vWorldN.x / vWorldN.y)); shadeR *= .25 + .75 * smoothstep(.7, 1.15, tr * (dR.y + dR.x * vWorldN.x / vWorldN.y)); }`,
  });
  const a = TRACK.at, h = TRACK.half, top = 0.03, mound = [[-HALF, 0.16], [-HALF + 0.12, 0.1], [-HALF + 0.4, 0.055], [-0.9, 0.035], [-0.42, top], [-a - h - 0.035, top], [-a - h, top - 0.006]];
  const bank = extrude(run, mound, snow), bankR = extrude(run, [...mound].reverse().map(([z, y]) => [-z, y]), snow), ridge = extrude(run, [[-a + h, top - 0.006], [-a + h + 0.02, top], [a - h - 0.02, top], [a - h, top - 0.006]], snow);
  // rowki: lod z polyskiem, dno ponizej sniegu
  const ice = lit(new THREE.MeshStandardMaterial({ color: 0xe9f1f7, roughness: 0.2, side: THREE.DoubleSide, envMapIntensity: 1.6 }), masts, {
    head: NOISE, color: 'diffuseColor.rgb *= .84 + .2 * noise(vec2(vWorld.x * 2., vWorld.z * 60.));', rough: 'roughnessFactor = .16 + .25 * noise(vec2(vWorld.x * 1.3, vWorld.z * 40.));', glow: glowAt(LED.up.toFixed(2)),
  });
  const groove = (z) => extrude(run, [[z - h, top - 0.006], [z - h + 0.012, 0.002], [z + h - 0.012, 0.002], [z + h, top - 0.006]], ice);
  object.add(bank, bankR, ridge, groove(-a), groove(a));

  // scianki, oblodzony wierzch, spod
  const W = HALF, T = 0.16;
  object.add(extrude(run, [[-W - T, -0.7], [-W - T, WALL], [-W, WALL], [-W, 0]], concrete), extrude(run, [[W, 0], [W, WALL], [W + T, WALL], [W + T, -0.7]], concrete));
  for (const s of [-1, 1]) { const p = [[-W - T - 0.02, WALL], [-W - T - 0.01, WALL + 0.045], [-W + 0.0, WALL + 0.05], [-W + 0.03, WALL]]; object.add(extrude(run, s < 0 ? p : [...p].reverse().map(([z, y]) => [-z, y]), white)); }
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
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(8.5, 7.9, 7.1), toneMapped: false });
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
  for (const z of [-1.5, 1.5]) object.add(extrude(run, [[z - 0.12, -1.35], [z - 0.12, -0.7], [z + 0.12, -0.7], [z + 0.12, -1.35]], steel));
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
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 2 * W + 0.3), lit(new THREE.MeshStandardMaterial({ color: 0xd9b13a, roughness: 0.5 }), masts));
  object.add(bar);
  return { object, ready: Promise.all(jobs), update() { const { gate } = anchors; bar.position.set(gate.x - 0.25, gate.y + 0.42, gate.z); }, dispose() { disposeTree(object); } };
}
