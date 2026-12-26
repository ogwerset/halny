// Jodelki: czubki swierkowych galazek wbite w snieg rzedami w poprzek zeskoku, po jednym rzedzie na kazde 10 m (na malych skoczniach 5, na gigantach 50).
// Tak znaczy sie odleglosc na prawdziwych skoczniach. K i HS sa malowane, a linia prowadzenia to laser (snow.js).
import * as THREE from 'three';
import { createRng } from '../../../core/rng.js';
import { shapeOf } from '../../../core/wreck.js';
import { disposeTree } from '../kit.js';
import { canvasTexture } from './build.js';
import { lit } from './lit.js';
import { metreSpan, metreStep, OPEN, signScale } from './snow.js';

const KINDS = 4, CELLS = 8, CELL = 256; // w atlasie: cztery galazki i miekki cien, kazde w kwadracie; reszta pusta, bo wymiary maja byc potega dwojki
const GAP = 0.72, ROW = 0.26, LONG = [0.44, 0.66], ARMS = [[-0.5, 0.9], [0.55, 0.84], [-0.42, 0.62], [0.46, 0.55], [-0.36, 0.36], [0.36, 0.3]]; // GAP: co ile m w rzedzie, ROW: dwa rzedy na przemian, po tyle m przed i za linia; ARMS: kat bocznej odnogi (rad) i gdzie odchodzi od lodygi

/** Swierkowy czubek narysowany iglami: lodyga, odnogi coraz krotsze ku gorze i igly z dwoch stron kazdej z nich. */
function draw(g) {
  const rng = createRng(4177), pick = ['#1c3020', '#26402c', '#2f4d33', '#3c5a35', '#182a1d', '#4f6a38'];
  const needles = (x, y, angle, long) => {
    for (let s = 0; s < long; s += 1.7) for (const side of [-1, 1]) {
      const t = s / long, a = angle + side * rng.range(0.55, 1.05), l = rng.range(15, 25) * (1 - 0.4 * t), px = x + Math.sin(angle) * s, py = y - Math.cos(angle) * s;
      g.strokeStyle = pick[rng.int(0, pick.length - 1)]; g.lineWidth = rng.range(1.7, 3); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(a) * l, py - Math.cos(a) * l); g.stroke();
    }
  };
  const bark = (x, y, angle, long, wide) => { g.strokeStyle = '#3a2c20'; g.lineWidth = wide; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(angle) * long, y - Math.cos(angle) * long); g.stroke(); };
  g.lineCap = 'round';
  for (let k = 0; k < KINDS; k++) {
    g.save(); g.beginPath(); g.rect(k * CELL + 2, 0, CELL - 4, CELL); g.clip(); g.translate(k * CELL + CELL / 2, CELL - 6);
    const lean = rng.range(-0.09, 0.09), high = CELL - 34, on = (t) => [Math.sin(lean) * high * t, -Math.cos(lean) * high * t];
    const arms = ARMS.filter((_, i) => i < 2 || rng.next() > 0.22).map(([a, t]) => [a * rng.range(1.2, 1.9), t, high * (0.62 - 0.42 * (1 - t)) * rng.range(0.75, 1.05)]);
    for (const [a, t, l] of arms) { const [x, y] = on(1 - t); bark(x, y, lean + a, l, 3); needles(x, y, lean + a, l); }
    bark(0, 0, lean, high, 4.5); needles(...on(0.12), lean, high * 0.88); g.restore();
  }
  const x = (KINDS + 0.5) * CELL, y = CELL / 2, soft = g.createRadialGradient(x, y, 4, x, y, CELL / 2 - 6); soft.addColorStop(0, 'rgba(34,50,78,.5)'); soft.addColorStop(0.45, 'rgba(38,56,86,.26)'); soft.addColorStop(1, 'rgba(40,60,90,0)');
  g.fillStyle = soft; g.fillRect(KINDS * CELL, 0, CELL, CELL);
}

/** Gdzie leza: [odleglosc na x, z] kazdej galazki. K i HS sa malowane, wiec tam rzedu nie ma. */
export function rows(hill, ground, rng) {
  const by = metreStep(hill), [from, to] = metreSpan(hill), big = signScale(hill), out = [];
  for (let d = from; d <= to; d += by) {
    if (Math.abs(d - hill.K) < 2 * big || Math.abs(d - hill.HS) < 2 * big) continue;
    const x = hill.xAt(d), half = ground.slopeHalfWidth(hill, x) - 1.1;
    // na srodku, gdzie laduja, narty wyrywaja co ktoras
    for (const s of [-1, 1]) for (let z = -half + (s > 0 ? GAP * big * 0.5 : 0); z <= half; z += GAP * big * rng.range(0.85, 1.15)) if (Math.abs(z) > 2.6 * big || rng.next() > 0.15) out.push([x + (s * ROW + rng.range(-0.08, 0.08)) * big, z]);
  }
  return out;
}

export function createJodelki(ctx) {
  const { hill, ground, masts } = ctx, rng = createRng(hill.K * 31 + 7), big = signScale(hill), spots = rows(hill, ground, rng);
  const pos = [], nor = [], uv = [], tint = [], parts = []; // parts[i]: indeksy trojkatow i-tej galazki
  /** Pas od nasady do czubka: across to bok pasa, lift: o ile m czubek odstaje od sniegu. */
  function strip(list, cell, x, z, turn, long, wide, roll, lift, tone) {
    const s = hill.floorSlope(x), n = [-s, 1], len = Math.hypot(s, 1), up = [n[0] / len, n[1] / len], down = [up[1], -up[0]], c = Math.cos(turn), t = Math.sin(turn), at = pos.length / 3, ROWS = lift ? 2 : 1;
    for (let i = 0; i <= ROWS; i++) for (const side of [-0.5, 0.5]) {
      const v = i / ROWS, a = (v - 0.5) * long, b = side * wide * Math.cos(roll), high = 0.012 * big + lift * v ** 1.6 + (roll > 0 ? 0.5 + side : 0.5 - side) * wide * Math.abs(Math.sin(roll)) * (0.35 + v), along = a * c - b * t, across = a * t + b * c, px = x + down[0] * along + up[0] * high, pz = z + across;
      pos.push(px, ground.groundHeight(hill, x + down[0] * along, pz) + up[1] * high, pz); nor.push(up[0], up[1], 0); uv.push((cell + 0.5 + side) / CELLS, v); tint.push(tone, tone, tone);
    }
    for (let i = 0; i < ROWS; i++) { const a = at + i * 2; list.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  for (const [x, z] of spots) {
    const list = [], long = rng.range(...LONG) * big, wide = long * rng.range(0.72, 0.95), turn = rng.range(-1.25, 1.25) + (rng.next() < 0.3 ? Math.PI : 0), tone = rng.range(0.75, 1.15), k = rng.int(0, KINDS - 1), lift = rng.range(0.2, 0.42) * long;
    strip(list, KINDS, x, z, turn, long * 1.35, wide * 1.35, 0, 0, 1);
    strip(list, k, x, z, turn, long, wide, 0.42, lift, tone); strip(list, (k + 1) % KINDS, x, z, turn + 0.35, long * 0.86, wide * 0.8, -0.6, lift * 1.25, tone * 0.9);
    parts.push(list);
  }
  const g = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', tint, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  const index = new THREE.BufferAttribute(new Uint32Array(parts.flat()), 1); g.setIndex(index);
  const material = lit(new THREE.MeshStandardMaterial({ map: canvasTexture(CELL * CELLS, CELL, draw), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.95, envMapIntensity: 0.6 }), masts, {
    uniforms: OPEN.uniforms(ctx), head: OPEN.head, color: 'gHalf = halfAt(vWorld.x); gShade = treeShade(vWorld.xz); diffuseColor.rgb *= 1. - gShade * .3; diffuseColor.a = min(1., diffuseColor.a * (1. + 1.5 * smoothstep(8., 60., length(vWorld - cameraPosition)))); if (diffuseColor.a < .01) discard;', shade: OPEN.shade('vWorldN.x / max(vWorldN.y, .2)'), soft: true, matte: true,
  });
  const object = new THREE.Mesh(g, material); object.receiveShadow = true; let shown = '';
  return {
    object,
    /** W leju po upadku galazek juz nie ma. */
    update(dt, { frame: { hole } }) {
      const key = hole ? `${hole.x.toFixed(2)}|${hole.z.toFixed(2)}` : ''; if (key === shown) return; shown = key;
      const list = parts.filter((_, i) => !hole || shapeOf(hole, ...spots[i]) < 0.01).flat(); index.array.set(list); index.needsUpdate = true; g.setDrawRange(0, list.length);
    },
    dispose() { disposeTree(object); },
  };
}
