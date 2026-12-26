// Klocki sceny nocnej: wiele bryl w jednej geometrii (jedno wywolanie rysowania) i profil wyciagniety wzdluz rozbiegu.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { whenLoaded } from '../../pismo.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

/** Zbiera bryly i oddaje jedna siatke. UV sa w metrach, wiec ta sama tekstura pasuje do kazdej wielkosci. ink: barwa na start; z nia kazda bryla ma wlasny kolor w wierzcholkach. pane: to szyby, kazda pamieta swoja wysokosc (glass.js). */
export function batch(ink = null, pane = false) {
  const parts = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), color = ink && new THREE.Color(ink);
  const keep = (g) => { if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => color.toArray()).flat(), 3)); parts.push(g); };
  const tall = (g, high) => pane && g.setAttribute('high', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(high), 1));
  const add = (g, x, y, z, turn) => keep(g.applyMatrix4(m.compose(at.set(x, y, z), turn, one)));
  return {
    /** Barwa nastepnych bryl. */
    ink(hex) { color.set(hex); return this; },
    /** Gotowa siatka, na przyklad z extrude. */
    put(...meshes) { for (const o of meshes) { o.updateMatrix(); keep(o.geometry.applyMatrix4(o.matrix)); } return this; },
    /** pitch: obrot wokol osi z w radianach, yaw: wokol pionu, roll: wokol osi x. */
    box([sx, sy, sz], x, y, z, pitch = 0, yaw = 0, roll = 0) {
      const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv, size = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
      for (let i = 0; i < 24; i++) uv.setXY(i, uv.getX(i) * size[i >> 2][0], uv.getY(i) * size[i >> 2][1]);
      tall(g, sy); q.setFromAxisAngle(Z, pitch); if (roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(X, roll)); if (yaw) q.premultiply(new THREE.Quaternion().setFromAxisAngle(Y, yaw));
      add(g, x, y, z, q);
      return this;
    },
    /** Rura miedzy dwoma punktami; end: promien przy drugim z nich. */
    tube(a, b, radius, sides = 8, end = radius) {
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
      const g = new THREE.CylinderGeometry(radius, end, len, sides, 1, true).rotateZ(Math.PI / 2), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * radius * 6.28, uv.getY(i) * len);
      add(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, q.setFromUnitVectors(X, d.normalize()));
      return this;
    },
    /** Pelny walec albo scieta tarcza stojaca pionowo; y: srodek. */
    drum(top, bottom, height, x, y, z, sides = 28) {
      const g = new THREE.CylinderGeometry(top, bottom, height, sides), uv = g.attributes.uv;
      for (let i = 0; i < (sides + 1) * 2; i++) uv.setXY(i, uv.getX(i) * bottom * 6.28, uv.getY(i) * height);
      tall(g, height); add(g, x, y, z, q.identity());
      return this;
    },
    get empty() { return parts.length === 0; },
    mesh(material) { const g = mergeGeometries(parts); for (const p of parts) p.dispose(); const o = new THREE.Mesh(g, material); o.receiveShadow = true; return o; },
  };
}

/** Punkty rozbiegu od gory do progu, co `gap` metrow: polozenie i wektor w gore od toru. */
export function runPoints(hill, from = 0, to = hill.maxU, gap = 1) {
  const out = [], n = Math.ceil((to - from) / gap);
  for (let i = n; i >= 0; i--) { const u = from + ((to - from) * i) / n, p = hill.inrunAt(u); out.push({ u, x: p.x, y: p.y, nx: Math.sin(p.angle), ny: Math.cos(p.angle), angle: p.angle }); }
  return out;
}

/** Profil [[z, wysokosc nad torem], ...] wyciagniety wzdluz punktow. Kazdy odcinek ma wlasne normalne, wiec krawedzie sa ostre. */
export function extrude(points, profile, material) {
  const pos = [], uv = [], nor = [], idx = [];
  let along = 0;
  for (let k = 0; k < profile.length - 1; k++) {
    const [z0, h0] = profile[k], [z1, h1] = profile[k + 1], len = Math.hypot(z1 - z0, h1 - h0), base = pos.length / 3, nz = -(h1 - h0) / len, nh = (z1 - z0) / len;
    along = 0;
    points.forEach((p, i) => {
      if (i) along += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
      for (const [z, h, v] of [[z0, h0, 0], [z1, h1, len]]) { pos.push(p.x + p.nx * h, p.y + p.ny * h, z); uv.push(along, v); nor.push(p.nx * nh, p.ny * nh, nz); }
      if (i) { const a = base + i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const o = new THREE.Mesh(g, material); o.receiveShadow = true;
  return o;
}

/** Wstega wzdluz stoku: rows = [[x, yDol, zDol, yGora, zGora], ...], uv w metrach od poczatku. */
export function band(rows, material, flip = false) {
  const pos = [], uv = [], idx = [];
  let s = 0;
  rows.forEach(([x, y0, z0, y1, z1], i) => {
    if (i) s += Math.hypot(x - rows[i - 1][0], y0 - rows[i - 1][1]);
    pos.push(x, y0, z0, x, y1, z1); uv.push(flip ? -s : s, 0, flip ? -s : s, 1);
    if (i) { const a = i * 2 - 2; idx.push(...(flip ? [a, a + 2, a + 1, a + 1, a + 2, a + 3] : [a, a + 1, a + 2, a + 1, a + 3, a + 2])); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const o = new THREE.Mesh(g, material); o.receiveShadow = true;
  return o;
}

/** Kilka siatek o tym samym materiale jako jedna. */
export function fuse(meshes) {
  const [{ material }] = meshes, o = new THREE.Mesh(mergeGeometries(meshes.map((m) => { m.updateMatrix(); return m.geometry.applyMatrix4(m.matrix); })), material);
  for (const m of meshes) m.geometry.dispose();
  o.receiveShadow = true;
  return o;
}

/** written: jest na niej napis, wiec rysuje sie jeszcze raz, gdy wczyta sie kroj. */
export function canvasTexture(w, h, draw, { written = false, ...options } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (written) whenLoaded(() => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; });
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return Object.assign(t, options);
}

/** Tekstura widoczna od razu jako jednolity kolor, a po wczytaniu pliku podmieniona w tym samym uniformie. */
export function later(promise, [r, g, b, a = 255], jobs) {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true;
  const u = { value: t };
  jobs.push(promise.then((real) => { u.value = real; }));
  return u;
}

/**
 * Mapa wysokosci (tools/snieg.py) zamieniona raz, przy wczytaniu, na pochylenia: r = wzdluz obrazu, g = w poprzek (0,5 = plasko, zakres +-0,7), b = wypuklosc.
 * size: [m wzdluz, m w poprzek] jednego kafla, mm: ile milimetrow dzieli czern od bieli.
 */
const slopes = new Map(); // policzone raz na cala gre
export function relief(assets, name, size, mm, jobs) {
  const key = `${name}|${size}|${mm}`; if (!slopes.has(key)) slopes.set(key, sloped(assets, name, size, mm));
  return later(slopes.get(key), [128, 128, 128], jobs);
}
function sloped(assets, name, size, mm) {
  return assets.loadTexture(`snieg/${name}.webp`, { srgb: false, repeat: 1 }).then(({ image }) => {
    const { width: w, height: h } = image, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0);
    const px = g.getImageData(0, 0, w, h).data, data = new Uint8Array(w * h * 4), at = (x, y) => px[(((y + h) % h) * w + ((x + w) % w)) * 4];
    const kx = (mm / 255000) * (w / size[0]) * 0.5 / 1.4 * 255, ky = (mm / 255000) * (h / size[1]) * 0.5 / 1.4 * 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, v = at(x, y), l = at(x - 1, y), r = at(x + 1, y), u = at(x, y - 1), d = at(x, y + 1), far = (at(x - 5, y) + at(x + 5, y) + at(x, y - 5) + at(x, y + 5)) / 4;
      data[i] = 127.5 + (r - l) * kx; data[i + 1] = 127.5 + (d - u) * ky; data[i + 2] = Math.max(0, Math.min(255, 127.5 + (v - far) * 3)); data[i + 3] = 255;
    }
    const t = new THREE.DataTexture(data, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.shared = true; t.needsUpdate = true;
    return t;
  });
}

/** Material ze skanu: kolor i normalne dochodza, gdy plik sie wczyta. size: ile metrow ma jeden kafel. */
export function scanned(assets, name, size, jobs, { bump = 1, bare = false, ...rest } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide, ...rest }), load = (file, srgb) => assets.loadTexture(`skocznia/${file}.webp`, { srgb, repeat: 1 / size }).then((t) => { t.anisotropy = 8; return t; });
  jobs.push(Promise.all([load(name, true), bare ? null : load(`${name}-normal`, false)]).then(([map, normalMap]) => { m.map = map; if (normalMap) { m.normalMap = normalMap; m.normalScale.setScalar(bump); } m.needsUpdate = true; }));
  return m;
}
