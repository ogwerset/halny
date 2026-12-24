// Wszystko wokol zeskoku: bandy ze zmyslonymi markami, siatki, tablice odleglosci, wieza sedziowska, trybuny i rekawy wiatrowe.
import * as THREE from 'three';
import { clamp } from '../../../core/hill.js';
import { disposeTree } from '../kit.js';
import { band, batch, canvasTexture, fuse, scanned } from './build.js';
import { lit } from './lit.js';
import { STAND } from './people.js';
import { screenAt } from './screen.js';

const FONT = "'Fira Sans Condensed', 'Arial Narrow', Arial, sans-serif", HEIGHT = 0.95, PRINT = 48; // m bandy na jeden pelny nadruk
const BRANDS = [['HALNY', '#e9ecee', '#14304c'], ['REGLE', '#12331f', '#e6ebe4'], ['WIERCH', '#e9ecee', '#a3231b'], ['GRAŃ', '#14304c', '#eef1f3'], ['HALNY', '#e9ecee', '#c25a1c'], [null, '#12331f', '#e6ebe4'], ['REGLE', '#e9ecee', '#1c5a38'], ['WIERCH', '#a3231b', '#f2efe9']];

const print = (place) => canvasTexture(4096, 80, (g, w, h) => {
  const n = BRANDS.length, q = w / n;
  BRANDS.forEach(([brand, back, ink], i) => {
    const name = brand ?? place;
    g.fillStyle = back; g.fillRect(i * q, 0, q, h);
    g.save(); g.translate(i * q + q / 2, h * 0.53); g.scale(0.94, 1);
    g.fillStyle = ink; g.font = `800 58px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 0, 0);
    g.restore();
    g.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k < 3; k++) g.fillRect(i * q + (k * q) / 3, 0, 1.5, h);
  });
  // brud i sol od dolu
  const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0.55, 'rgba(200,205,210,0)'); k.addColorStop(1, 'rgba(210,214,220,.55)'); g.fillStyle = k; g.fillRect(0, 0, w, h);
}, { wrapS: THREE.RepeatWrapping });

/** Wszystkie tablice na jednym obrazie, jedna pod druga. */
const signs = (list) => canvasTexture(256, 128 * list.length, (g, w) => list.forEach(({ text, back, ink }, i) => { const h = 128; g.setTransform(1, 0, 0, 1, 0, i * h); g.fillStyle = back; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = ink; g.font = `800 92px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 7); }));

export function createNightArena({ hill, anchors, ground, masts, assets, look }) {
  const object = new THREE.Group(), jobs = [], on = (x, z) => ground.groundHeight(hill, x, z);
  const steel = lit(new THREE.MeshStandardMaterial({ color: 0x4a525a, roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide }), masts), white = lit(new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.85, side: THREE.DoubleSide }), masts);
  const wood = lit(scanned(assets, 'deski', 2, jobs, { color: 0xb8a48e, bare: true }), masts), concrete = lit(scanned(assets, 'beton', 3, jobs, { color: 0xa8a6a2 }), masts), tin = lit(scanned(assets, 'blacha', 2.4, jobs, { color: 0x343a40, metalness: 0.4, roughness: 0.5 }), masts);

  // --- bandy ---
  const board = lit(new THREE.MeshStandardMaterial({ map: print(hill.name.toUpperCase()), roughness: 0.55, side: THREE.DoubleSide }), masts), net = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0x1b2026, alphaMap: canvasTexture(64, 64, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#ccc'; g.lineWidth = 2.5; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.NoColorSpace }) });
  const poles = batch(), boards = [], caps = [], nets = [];
  for (const s of [-1, 1]) {
    const inner = [], outer = [], cap = [], mesh = [], up = (x) => hill.surface(x) + HEIGHT;
    for (let x = 2.5; x <= hill.endX; x += 1.5) {
      const z = s * (ground.slopeHalfWidth(hill, x) + 0.02), y = hill.surface(x), out = z + s * 0.09;
      inner.push([x, y - 0.12, z, up(x), z]); outer.push([x, Math.min(y, on(x, out)) - 0.3, out, up(x), out]); cap.push([x, up(x) + 0.03, z - s * 0.03, up(x) + 0.03, out + s * 0.03]);
      if (x > hill.n * 0.5 && x < hill.flatX + 30) mesh.push([x, up(x), out, up(x) + 1.5, out + s * 0.1]);
    }
    for (const [rows, flip] of [[inner, s > 0], [outer, s < 0]]) { const m = band(rows, board, flip), uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) / PRINT); boards.push(m); }
    caps.push(band(cap, white));
    const fence = band(mesh, net), uv = fence.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.2, uv.getY(i) * 3.3); nets.push(fence);
    for (let x = 4; x <= hill.endX; x += 4.5) { const z = s * (ground.slopeHalfWidth(hill, x) + 0.17), y = on(x, z), tall = x > hill.n * 0.5 && x < hill.flatX + 30; poles.tube([x, y - 0.3, z], [x, up(x) + (tall ? 1.55 : 0.02), z], 0.03, 6); if (!tall) continue; poles.tube([x, y, z + s * 1.1], [x, up(x) + 0.4, z], 0.022, 5); }
  }

  object.add(fuse(boards), fuse(nets));

  // --- tablice odleglosci ---
  const plates = [];
  const plate = (text, back, ink, x, w) => plates.push({ text, back, ink, x, w });
  // kazda tablica ma dwie strony, zeby z tylu napis nie byl lustrzany
  const hang = ({ x, w }, k, list) => [-1, 1].flatMap((s) => [0, 1].map((back) => {
    const z = s * (ground.slopeHalfWidth(hill, x) + 0.45), y = hill.surface(x) + HEIGHT + 0.25 + w / 4, o = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), face), uv = o.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (list.length - 1 - k + uv.getY(i)) / list.length);
    o.rotation.y = (s < 0 ? -0.6 : -2.54) + back * Math.PI; o.position.set(x + Math.sin(o.rotation.y) * 0.012, y, z + Math.cos(o.rotation.y) * 0.012);
    if (!back) poles.tube([x + 0.04, on(x, z), z], [x + 0.04, y + w / 4, z], 0.03, 6);
    return o;
  }));
  for (let d = Math.ceil((hill.K * 0.6) / 10) * 10; d <= hill.HS + 10; d += 10) if (Math.abs(d - hill.K) > 3 && Math.abs(d - hill.HS) > 3) plate(String(d), '#e9ecee', '#14304c', hill.xAt(d), 1);
  plate('K', '#a3231b', '#f4f4f2', hill.xAt(hill.K), 1.7); plate('HS', '#12603a', '#f4f4f2', hill.xAt(hill.HS), 1.7);
  const face = lit(new THREE.MeshStandardMaterial({ map: signs(plates), roughness: 0.6 }), masts);
  object.add(fuse(plates.flatMap(hang)));

  // --- wieza sedziowska i trybuny ---
  const walls = batch(), glass = batch(), base = batch(), roof = batch(), clad = batch();
  { const { x, y, z } = anchors.judges, front = z + 3.05;
    base.box([4.6, 9, 5], x, y + 3.5, z);
    for (let k = 0; k < 2; k++) { const f = y + 8 + k * 3; walls.box([10, 0.95, 6], x, f + 0.45, z).box([10, 0.4, 6], x, f + 2.8, z); glass.box([9.8, 1.7, 5.8], x, f + 1.75, z); for (let i = 0; i <= 10; i++) poles.box([0.09, 1.75, 0.09], x - 5 + i, f + 1.75, front - 0.05); }
    roof.box([11, 0.3, 7], x, y + 14.25, z); poles.box([11.1, 0.16, 7.1], x, y + 14.05, z); }
  for (const st of anchors.stands) { const s = Math.sign(st.z);
    for (let r = 0; r < STAND.rows; r++) walls.box([st.length + 1, 0.12, STAND.depth], st.x, st.y + STAND.base - 0.06 + r * STAND.rise, st.z + s * (1 + r * STAND.depth));
    clad.box([st.length + 1.2, STAND.base + 0.9, 0.12], st.x, st.y + (STAND.base + 0.9) / 2, st.z + s * 0.4).box([st.length + 1.2, STAND.rows * STAND.rise + 2.2, 0.14], st.x, st.y + (STAND.rows * STAND.rise + 2.2) / 2, st.z + s * (1.4 + STAND.rows * STAND.depth));
    for (const e of [-1, 1]) for (let r = 0; r < STAND.rows; r += 1) clad.box([0.12, STAND.base + r * STAND.rise, STAND.depth], st.x + e * (st.length / 2 + 0.6), st.y + (STAND.base + r * STAND.rise) / 2, st.z + s * (1 + r * STAND.depth));
  }
  // schody: polstopnie z betonu i porecz posrodku
  for (const st of anchors.stands) for (let s = Math.sign(st.z), d = 0; d < st.length; d += STAND.aisle) {
    const x = st.x - st.length / 2 + d, at = (r) => [st.y + STAND.base + r * STAND.rise, st.z + s * (1 + r * STAND.depth)];
    for (let r = 0; r < STAND.rows; r++) { const [y, z] = at(r); base.box([STAND.gap, 0.05, STAND.depth], x, y + 0.02, z); if (r < STAND.rows - 1) base.box([STAND.gap, STAND.rise / 2, STAND.depth * 0.45], x, y + STAND.rise / 4, z + s * STAND.depth * 0.27); }
    for (let r = 1; r < STAND.rows; r += 3) { const [y, z] = at(r); poles.tube([x, y, z], [x, y + 0.95, z], 0.025, 4); }
    { const [y, z] = at(1), [Y, Z] = at(STAND.rows - 1); poles.tube([x, y + 0.95, z], [x, Y + 0.95, Z], 0.025, 4); }
  }
  // stelaz telebimu
  { const t = screenAt(hill, ground), c = Math.cos(t.yaw), k = Math.sin(t.yaw), put = (along, back) => [t.x + along * c + back * k, t.z - along * k + back * c], top = t.y + t.up + t.high;
    { const [x, z] = put(0, 0); clad.box([t.wide + 0.5, t.high + 0.5, 0.28], x, top - t.high / 2, z, 0, t.yaw); }
    for (const e of [-0.42, 0.42]) { const [x, z] = put(e * t.wide, -0.45), [X, Z] = put(e * t.wide, -3.2); poles.tube([x, t.y - 0.6, z], [x, top, z], 0.12, 8).tube([X, t.y - 0.6, Z], [x, top - 0.8, z], 0.08, 8).tube([X, t.y + 0.2, Z], [x, t.y + 2.4, z], 0.05, 6); } }
  // podest trenerow przy progu
  { const { x, y, z } = anchors.coach; walls.box([5, 0.14, 3], x, y + 3.2, z); for (const e of [-2.3, 2.3]) for (const k of [-1.3, 1.3]) poles.tube([x + e, y - 0.5, z + k], [x + e, y + 4.3, z + k], 0.05, 6); poles.tube([x - 2.4, y + 4.25, z - 1.4], [x + 2.4, y + 4.25, z - 1.4], 0.035, 6); }
  const pane = new THREE.MeshBasicMaterial({ color: new THREE.Color(...look.window), toneMapped: false });
  object.add(walls.mesh(wood), glass.mesh(pane), base.mesh(concrete), fuse([...caps, roof.mesh(white)]), clad.mesh(tin));

  // --- rekawy wiatrowe ---
  const socks = [], sock = new THREE.Object3D(), cloth = lit(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, map: canvasTexture(4, 64, (g) => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#eceff1' : '#c8391f'; g.fillRect(0, i * 11, 4, 11); } }) }), masts), cone = new THREE.CylinderGeometry(0.12, 0.27, 1.9, 12, 1, true).rotateZ(-Math.PI / 2).translate(0.95, 0, 0);
  for (const d of [8, hill.K * 0.45, hill.K * 0.9]) for (const s of [-1, 1]) {
    const x = hill.xAt(d), z = s * (ground.slopeHalfWidth(hill, x) + 1.4), y = on(x, z);
    poles.tube([x, y - 0.4, z], [x, y + 4.1, z], 0.04, 6);
    socks.push([x, y + 4, z]);
  }
  const flags = new THREE.InstancedMesh(cone, cloth, socks.length); flags.frustumCulled = false;
  object.add(poles.mesh(steel), flags);
  return {
    object, ready: Promise.all(jobs),
    update(dt, { time, frame }) {
      const w = clamp(Math.abs(frame.wind) / 3, 0, 1);
      socks.forEach((at, i) => {
        sock.position.set(...at); sock.rotation.set(0, (frame.wind > 0 ? Math.PI : 0) + Math.sin(time * 2.1 + i) * 0.25, -1.35 * (1 - w) + Math.sin(time * 7 + i) * 0.06 * w);
        sock.updateMatrix(); flags.setMatrixAt(i, sock.matrix);
      });
      flags.instanceMatrix.needsUpdate = true;
    },
    dispose() { disposeTree(object); },
  };
}
