// Obiekt skoczni: rozbieg, prog, wieze, linie odleglosci, bandy i rekawy wiatrowe.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, lerp } from '../../core/hill.js';
import { box, disposeTree, ribbon, scatter, std, strip } from './kit.js';
import { createStartBar } from './start-bar.js';

/** Wszystkie tablice w jednym obrazie i jednej siatce: na Koncu Swiata jest ich ponad sto. signs: [{ text, bg, mesh }] */
function hang(signs) {
  const W = 128, H = 64, keys = [...new Set(signs.map((s) => s.text))], cols = 8, rows = Math.ceil(keys.length / cols), c = document.createElement('canvas');
  c.width = W * cols; c.height = H * rows;
  const k = c.getContext('2d');
  k.font = '800 46px "Avenir Next", "Segoe UI", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
  for (const { text, bg } of signs) {
    const n = keys.indexOf(text), x = (n % cols) * W, y = Math.floor(n / cols) * H;
    k.fillStyle = bg; k.fillRect(x, y, W, H); k.fillStyle = '#ffffff'; k.fillText(text, x + W / 2, y + 35);
  }
  const parts = signs.map(({ text, mesh }) => {
    const n = keys.indexOf(text), uv = mesh.geometry.attributes.uv;
    // pol piksela od brzegu, zeby sasiednia tablica nie przeswitywala
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ((n % cols) + 0.02 + uv.getX(i) * 0.96) / cols, 1 - (Math.floor(n / cols) + 0.98 - uv.getY(i) * 0.96) / rows);
    mesh.updateMatrix(); return mesh.geometry.applyMatrix4(mesh.matrix);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
}

export function createHillBuild({ hill, theme: th, anchors, ground }) {
  const object = new THREE.Group(), { groundHeight, smooth } = ground;
  const accent = std(th.accent), dark = std(0x27303a), pale = std(0xdfe6ea), ice = std(th.snow, { roughness: 0.35 });
  // odleglosc od osi zeskoku: przy buli `near`, na wybiegu `far`
  const aside = (near, far, x) => lerp(near, far, smooth(0, hill.flatX, x));

  function inrun() {
    const run = [];
    for (let u = 0; u <= hill.maxU; u += 1) { const p = hill.inrunAt(u); run.push([p.x, p.y]); }
    object.add(strip(run, -1.7, 1.7, -0.03, ice));
    const track = std(th.shade, { roughness: 0.2 });
    for (const z of [-0.13, 0.13]) object.add(strip(run, z - 0.065, z + 0.065, -0.015, track)); // tam, gdzie stoja narty (`stance` w poses.js)
    for (const z of [-1.75, 1.75]) {
      object.add(strip(run, z, z + Math.sign(z) * 0.18, 0.55, accent));
      object.add(ribbon(run.map(([x, y]) => [x, y + 0.55, z, x, y - 0.9, z]), pale));
    }
    const legs = [];
    for (let u = 9; u < hill.maxU; u += 13) {
      const p = hill.inrunAt(u), base = groundHeight(hill, p.x, 0), h = p.y - 0.8 - base;
      if (h > 0.5) for (const z of [-1.3, 1.3]) legs.push({ x: p.x, y: base + h / 2, z, s: 1, h });
    }
    const posts = scatter(legs.length, new THREE.BoxGeometry(0.5, 1, 0.4), dark, (i) => legs[i]);
    posts.castShadow = true; object.add(posts);
    box(object, [0.5, hill.tableHeight, 3.5], dark, -0.45, -hill.tableHeight / 2 - 0.08, 0);
  }

  function towers() {
    const top = hill.inrunAt(hill.maxU), base = groundHeight(hill, top.x - 4, 0);
    box(object, [7, top.y + 5 - base, 6], pale, top.x - 4, (top.y + 5 + base) / 2, 0);
    box(object, [8.4, 0.7, 7.4], accent, top.x - 4, top.y + 5.3, 0);
    box(object, [0.15, 1.8, 5], std(0xffe9b0, { emissive: 0xffd27a, emissiveIntensity: 0.9 }), top.x - 0.45, top.y + 3.2, 0);
    const { x, y, z } = anchors.judges;
    box(object, [5, 13, 6], pale, x, y + 6.5, z);
    box(object, [5.6, 0.6, 7], accent, x, y + 13.2, z);
    box(object, [5.1, 1.3, 6.1], std(0x20303c, { roughness: 0.15 }), x, y + 10.8, z + 0.1);
  }

  const lines = new Map(), signs = [];
  function line(dist, color, width) {
    const x = hill.xAt(dist), half = aside(7, 13, x);
    const pts = [0, 1, 2].map((i) => { const q = x - width / 2 + (width * i) / 2; return [q, hill.surface(q)]; });
    if (!lines.has(color)) lines.set(color, []);
    lines.get(color).push(strip(pts, -half, half, 0.05).geometry);
    return { x, half };
  }
  function boards({ x, half }, off, up, yaw, w, text, bg) {
    for (const z of [-half - off, half + off]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2));
      m.position.set(x, groundHeight(hill, x, z) + up, z); m.rotation.y = z < 0 ? yaw : Math.PI - yaw;
      signs.push({ text, bg, mesh: m });
    }
  }
  function distances() {
    for (let d = Math.ceil((hill.K * 0.5) / 10) * 10; d <= hill.HS + 10; d += 10) boards(line(d, th.shade, 0.22), 1.2, 1.3, 0.5, 2.4, String(d), '#18222c');
    boards(line(hill.K, 0xe23b4e, 0.6), 2.6, 3.4, 0.4, 4, 'K', '#e23b4e');
    boards(line(hill.HS, 0x1fa97a, 0.6), 2.6, 3.4, 0.4, 4, 'HS', '#1fa97a');
    for (const [color, parts] of lines) { const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); m.receiveShadow = true; object.add(m); }
    object.add(hang(signs));
  }

  function fences() {
    for (const side of [-1, 1]) {
      const rows = [];
      for (let x = 4; x <= hill.endX; x += 3) { const y = hill.surface(x), z = side * aside(8.6, 17.5, x); rows.push([x, y - 0.3, z, x, y + 0.9, z]); }
      object.add(ribbon(rows, side < 0 ? accent : pale));
    }
  }

  function windsocks() {
    const socks = [];
    for (const d of [8, hill.K * 0.45, hill.K * 0.9]) for (const side of [-1, 1]) {
      const x = hill.xAt(d), z = side * aside(9.6, 18.5, x), y = groundHeight(hill, x, z);
      box(object, [0.08, 4.4, 0.08], dark, x, y + 2.2, z);
      const sock = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.1, 8, 1, true).rotateZ(-Math.PI / 2).translate(1.05, 0, 0), accent);
      sock.position.set(x, y + 4.3, z);
      object.add(sock); socks.push(sock);
    }
    return socks;
  }

  inrun(); towers(); distances(); fences();
  const socks = windsocks(), start = createStartBar({ hill, half: 1.75, sign: 0.36, material: (params) => new THREE.MeshStandardMaterial(params) });
  object.add(start.bar, start.fixed);
  return {
    object,
    update(dt, { time, frame }) {
      const w = clamp(Math.abs(frame.wind) / 3, 0, 1);
      start.place(anchors.gate);
      socks.forEach((k, i) => {
        k.rotation.set(0, (frame.wind > 0 ? Math.PI : 0) + Math.sin(time * 2.1 + i) * 0.25, 0);
        k.rotation.z = -1.35 * (1 - w) + Math.sin(time * 7 + i) * 0.06 * w;
      });
    },
    dispose() { disposeTree(object); },
  };
}
