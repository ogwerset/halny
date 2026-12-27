// Jodelki: male czubki swierkowych galazek wbite pionowo w snieg, jeden rowny rzad w poprzek zeskoku na kazde 10 m (na malych skoczniach 5).
// Tak znaczy sie odleglosc na prawdziwych skoczniach: z daleka to cienka przerywana linia, z bliska rzad choinek po kolana nart. K i HS sa malowane, a linia prowadzenia to laser (snow.js).
import * as THREE from 'three';
import { createRng } from '../../../core/rng.js';
import { shapeOf } from '../../../core/wreck.js';
import { disposeTree } from '../kit.js';
import { canvasTexture } from './build.js';
import { lit } from './lit.js';
import { metreSpan, OPEN, signScale } from './snow.js';

const KINDS = 6, CELLS = 8, CELL = 128, TALL = 256; // w atlasie: szesc galazek i miekki cien; reszta pusta, bo wymiary maja byc potega dwojki
const GAP = 0.52, HIGH = [0.2, 0.32]; // m: co ile stoi galazka i jak wystaje ze sniegu. Na kazdej skoczni tyle samo, bo to prawdziwe galazki
const PIXEL = 1.3; // z daleka rysunek nie jest wezszy niz tyle pikseli, bo inaczej rzad migocze. O ile go przez to przybywa, o tyle blednie, wiec galazka zajmuje w obrazie tyle, ile naprawde

/** Swierkowy czubek narysowany iglami: pion, pedy boczne w gore i igly z dwoch stron kazdego z nich. */
function draw(g) {
  const rng = createRng(4177), pick = ['#17271b', '#1f3423', '#28412c', '#33502f', '#141f17', '#43602f'];
  const shoot = (x, y, angle, long, wide, thick) => {
    g.strokeStyle = '#33271c'; g.lineWidth = thick; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(angle) * long, y - Math.cos(angle) * long); g.stroke();
    for (let s = 0; s < long; s += 1.9) for (const side of [-1, 1]) {
      const a = angle + side * rng.range(0.5, 1), l = rng.range(0.7, 1.1) * wide * (1 - 0.35 * (s / long)), px = x + Math.sin(angle) * s, py = y - Math.cos(angle) * s;
      g.strokeStyle = pick[rng.int(0, pick.length - 1)]; g.lineWidth = rng.range(1.8, 3); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(a) * l, py - Math.cos(a) * l); g.stroke();
    }
  };
  g.lineCap = 'round';
  for (let k = 0; k < KINDS; k++) {
    g.save(); g.beginPath(); g.rect(k * CELL + 2, 0, CELL - 4, TALL); g.clip(); g.translate(k * CELL + CELL / 2, TALL - 2);
    const lean = rng.range(-0.08, 0.08), high = rng.range(0.78, 0.94) * TALL, arms = rng.int(3, 7);
    for (let i = 0; i < arms; i++) { const t = 0.12 + (0.62 * (i + rng.range(0, 0.5))) / arms, a = (i % 2 ? 1 : -1) * rng.range(0.45, 1.1); shoot(Math.sin(lean) * high * t, -Math.cos(lean) * high * t, lean + a, high * (0.44 - 0.3 * t) * rng.range(0.75, 1.25), 19, 3.5); }
    shoot(0, 0, lean, high * 0.92, 20, 5); g.restore();
  }
  const x = (KINDS + 0.5) * CELL, y = TALL / 2; g.save(); g.translate(x, y); g.scale(1, TALL / CELL);
  const soft = g.createRadialGradient(0, 0, 2, 0, 0, CELL / 2 - 4); soft.addColorStop(0, 'rgba(34,50,78,.62)'); soft.addColorStop(0.4, 'rgba(38,56,86,.3)'); soft.addColorStop(1, 'rgba(40,60,90,0)');
  g.fillStyle = soft; g.fillRect(-CELL / 2, -CELL / 2, CELL, CELL); g.restore();
}

/** Gdzie stoja: [x, z] kazdej galazki. K i HS sa malowane, wiec tam rzedu nie ma. */
export const rowStep = (hill) => (hill.K < 80 ? 5 : 10);
export function rows(hill, ground, rng) {
  const by = rowStep(hill), [from, to] = metreSpan(hill), clear = Math.max(1.6, 1.3 * signScale(hill)), out = [];
  for (let d = from; d <= to; d += by) {
    if (Math.abs(d - hill.K) < clear || Math.abs(d - hill.HS) < clear) continue;
    const x = hill.xAt(d), half = ground.slopeHalfWidth(hill, x) - 1.1, n = Math.round((2 * half) / GAP);
    for (let i = 0; i <= n; i++) { const z = -half + (2 * half * i) / n; if (Math.abs(z) > 2.6 || rng.next() > 0.18) out.push([x + rng.range(-0.05, 0.05), z + rng.range(-0.08, 0.08)]); } // na srodku, gdzie laduja, narty wyrywaja co ktoras
  }
  return out;
}

export function createJodelki(ctx) {
  const { hill, ground, masts } = ctx, rng = createRng(hill.K * 31 + 7), spots = rows(hill, ground, rng), n = spots.length;
  const g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4), way = new Float32Array(n * 4), box = new THREE.Box3(), p = new THREE.Vector3();
  // dwie skrzyzowane tarcze i cien: x w bok, y w gore, z ktora czesc (2: cien)
  const pos = [], uv = [], index = [];
  for (const part of [2, 0, 1]) { const k = pos.length / 3; for (const y of [0, 1]) for (const x of [-0.5, 0.5]) { pos.push(x, part === 2 ? y - 0.5 : y, part); uv.push(x + 0.5, y); } index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  spots.forEach(([x, z], i) => {
    p.set(x, ground.groundHeight(hill, x, z), z); box.expandByPoint(p); at.set([p.x, p.y, p.z, rng.range(...HIGH)], i * 4);
    way.set([rng.range(0, Math.PI), hill.floorSlope(x), rng.int(0, KINDS - 1) + rng.range(0.02, 0.98), rng.range(-1, 1)], i * 4); // obrot, spadek stoku, ktora galazka i w ulamku jej odcien, przechyl
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  const live = new THREE.InstancedBufferAttribute(at.slice(), 4); g.setAttribute('aAt', live); g.setAttribute('aWay', new THREE.InstancedBufferAttribute(way, 4)); g.instanceCount = n;
  g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 1; g.boundingBox = box;
  const tall = { value: 900 }, material = lit(new THREE.MeshStandardMaterial({ map: canvasTexture(CELL * CELLS, TALL, draw), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.95, envMapIntensity: 0.55 }), masts, {
    uniforms: { ...OPEN.uniforms(ctx), uTall: tall }, head: OPEN.head, attrs: 'attribute vec4 aAt, aWay; uniform float uTall;\n', pass: 'varying vec2 vTwig;\n',
    shape: /* glsl */`
      vec3 up = vec3(sin(aWay.y), cos(aWay.y), 0.), down = vec3(up.y, -up.x, 0.);
      float far = length(cameraPosition - aAt.xyz), grow = clamp(${PIXEL.toFixed(1)} * far / (projectionMatrix[1][1] * .5 * uTall * max(aAt.w, .01) * .72), 1., 12.), high = aAt.w * grow * step(.01, aAt.w);
      if (position.z > 1.5) transformed = aAt.xyz + up * .012 + (down * position.y * 1.1 + vec3(0., 0., position.x * .9)) * high;
      else { float turn = aWay.x + position.z * 1.5708; vec3 stand = normalize(vec3(0., 1., 0.) + up * .6 + vec3(sin(aWay.w * 9.), 0., aWay.w) * .34);
        transformed = aAt.xyz - up * .015 + vec3(cos(turn), 0., sin(turn)) * position.x * high * .72 + stand * position.y * high; }\n`,
    vertex: 'vWorldN = vec3(sin(aWay.y), cos(aWay.y), 0.); vMapUv.x = ((position.z > 1.5 ? 6. : floor(aWay.z)) + uv.x) / 8.; vTwig = vec2(1. / (grow * grow), position.z > 1.5 ? 1. : .7 + .6 * fract(aWay.z));\n',
    color: 'gHalf = halfAt(vWorld.x); gShade = treeShade(vWorld.xz); diffuseColor.rgb *= vTwig.y * (1. - gShade * .3); diffuseColor.a = min(1., diffuseColor.a * 1.25) * vTwig.x; if (diffuseColor.a < .004) discard;',
    shade: OPEN.shade('vWorldN.x / max(vWorldN.y, .2)'), soft: true, matte: true,
  });
  const object = new THREE.Mesh(g, material); object.receiveShadow = true; object.onBeforeRender = (renderer) => { tall.value = renderer.getRenderTarget()?.height ?? renderer.domElement.height; }; let shown = '';
  return {
    object,
    /** W leju po upadku galazek juz nie ma. */
    update(dt, { frame: { hole } }) {
      const key = hole ? `${hole.x.toFixed(2)}|${hole.z.toFixed(2)}` : ''; if (key === shown) return; shown = key;
      for (let i = 0; i < n; i++) live.array[i * 4 + 3] = hole && shapeOf(hole, ...spots[i]) >= 0.01 ? 0 : at[i * 4 + 3];
      live.needsUpdate = true;
    },
    dispose() { disposeTree(object); },
  };
}
