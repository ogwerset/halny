// Mapa cieni z gory: drzewa, ludzie i konstrukcja rozbiegu rzucaja na snieg cien policzony raz, przy wczytywaniu.
// W dzien to dlugie cienie od slonca, w nocy tylko przyciemnienie pod korona. Snieg czyta jedna teksture.
import * as THREE from 'three';

const PORTION = 250; // ile drzew na krok budowania
const WIDE = 215, SIDE = 1024, MOST = 4096; // m w bok od osi, piksele

/** Korona widziana z boku: waski czubek, szeroki dol, postrzepiony brzeg. Podstawa u gory obrazka, czubek na dole. */
function crown() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d'); g.filter = 'blur(2px)'; g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(32, 124);
  for (const s of [1, -1]) for (let i = 0; i <= 14; i++) { const k = s > 0 ? 1 - i / 14 : i / 14; g.lineTo(32 + s * (4 + 25 * (1 - k)) * (i % 2 ? 1 : 0.72), 4 + 118 * k); }
  g.closePath(); g.fill();
  return c;
}
function blob() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), k = g.createRadialGradient(16, 16, 1, 16, 16, 15); k.addColorStop(0, 'rgba(255,255,255,.95)'); k.addColorStop(0.55, 'rgba(255,255,255,.55)'); k.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = k; g.fillRect(0, 0, 32, 32);
  return c;
}

export function createShade({ hill, masts, look, ground }) {
  const x0 = hill.inrunAt(hill.maxU).x - 90, long = hill.endX + 440 - x0, W = Math.min(MOST, Math.ceil(long / (2 * WIDE)) * SIDE), H = SIDE, sx = W / long, sz = H / (2 * WIDE);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const px = (x) => (x - x0) * sx, pz = (z) => (z + WIDE) * sz, sun = masts.sun, shadow = crown(), spot = blob();
  // stok opada w strone skoku, wiec cien rzucony w dol stoku jest dluzszy, a w gore krotszy
  const reach = sun ? 1 / Math.max(0.16, sun.y) : 0, dx = sun ? -sun.x * reach : 0, dz = sun ? -sun.z * reach : 0;
  const uniforms = { tShade: { value: null }, uShade: { value: new THREE.Vector4(x0, -WIDE, 1 / long, 1 / (2 * WIDE)) } };
  let map = null;
  const under = (x, z, r, a) => { g.globalAlpha = a; g.drawImage(spot, px(x) - r * sx, pz(z) - r * sz, 2 * r * sx, 2 * r * sz); };
  /** Cien wysokiego na h i szerokiego na w przedmiotu, ktory stoi w (x, z). */
  const cast = (x, z, h, w, a) => {
    const ex = dx * h * sx, ez = dz * h * sz, len = Math.hypot(ex, ez), wide = w * Math.hypot((sx * ez) / len, (sz * ex) / len);
    g.globalAlpha = a; g.setTransform(ex / len, ez / len, -ez / len, ex / len, px(x), pz(z)); g.rotate(-Math.PI / 2); g.drawImage(shadow, -wide / 2, 0, wide, len); g.setTransform(1, 0, 0, 1, 0, 0);
  };
  return {
    uniforms,
    /** Bryla na ziemi: dlugosc, szerokosc i wysokosc, obrocona o yaw. Wolac przed trees. */
    solid(x, z, yaw, l, w, h) {
      const c = Math.cos(yaw), s = Math.sin(yaw), at = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + (a * l * c + b * w * s) / 2, z + (b * w * c - a * l * s) / 2]), ex = dx * h, ez = dz * h;
      const face = (q) => { q.forEach(([u, v], j) => g[j ? 'lineTo' : 'moveTo'](px(u), pz(v))); g.closePath(); }; g.fillStyle = '#fff'; g.globalAlpha = sun ? 0.85 : 0.6; g.beginPath(); face(at);
      if (sun) at.forEach(([ax, az], i) => { const [bx, bz] = at[(i + 1) % 4]; if ((bx - ax) * ez - (bz - az) * ex < 0) face([[ax, az], [bx, bz], [bx + ex, bz + ez], [ax + ex, az + ez]].reverse()); }); // cien ciagnie sie od scian po zacienionej stronie
      g.fill();
    },
    /** Tylko ludzie na sniegu. Wolac przed trees, ktore zamyka mape. */
    people({ list, workers }) { for (const { spot: [x, , z] } of list.slice(0, workers)) { under(x, z, 0.65, 0.7); if (sun) cast(x, z, 1.8, 0.95, 0.9); } },
    /** Praca w krokach: plotno zbiera polecenia i maluje je dopiero, gdy ktos z niego czyta, wiec kazda porcja konczy sie odczytem. Bez tego caly las malowal sie w jednej klatce. */
    *trees(spots, kinds, sizes) {
      if (sun) for (const u of [0.5]) { // pomost rozbiegu na slupach
        g.globalAlpha = 0.9; g.strokeStyle = '#fff'; g.lineWidth = 3.6 * sz; g.beginPath();
        for (let v = 0; v <= hill.maxU; v += 4) { const p = hill.inrunAt(v), high = Math.max(0, p.y - ground.groundHeight(hill, p.x, 0)); g.lineTo(px(p.x + dx * high * u * 2), pz(dz * high * u * 2)); }
        g.stroke();
      }
      for (let i = 0; i < spots.length / 4; i++) {
        const { width, height } = sizes[kinds[i * 4]], scale = kinds[i * 4 + 1], x = spots[i * 4], z = spots[i * 4 + 2];
        under(x, z, width * scale * 0.62, sun ? 0.5 : 0.75);
        if (sun) cast(x, z, height * scale, width * scale, 0.85);
        if (i % PORTION === PORTION - 1) { g.getImageData(0, 0, 1, 1); yield; }
      }
      const one = new Uint8Array(W * H), rows = H / 8; for (let y = 0; y < H; y += rows) { const { data } = g.getImageData(0, y, W, rows); for (let i = 0; i < W * rows; i++) one[y * W + i] = data[i * 4]; yield; }
      map = new THREE.DataTexture(one, W, H, THREE.RedFormat); map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
      uniforms.tShade.value = map; canvas.width = canvas.height = 1;
    },
    dispose() { map?.dispose(); },
  };
}
