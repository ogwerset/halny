// Nadruki rysowane w kodzie: plastron z numerem i grafika nart. Zmyslone napisy, zadnych prawdziwych marek.
import * as THREE from 'three';

const FONT = "'Fira Sans Condensed', 'Arial Narrow', Arial, sans-serif";
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
  return t;
}
const text = (g, s, x, y, size, color, weight = 700, most) => { g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, most); };

/** Gorne trzy czwarte to plastron: lewa polowa przod, prawa tyl. Na dole cztery naszywki na kombinezon. */
export const bibTexture = ({ number = 1, place = 'Krucza Grań', color = '#14679e' } = {}) => canvas(1024, 1024, (g, w, H) => {
  const h = H * 0.75, white = '#f1f3f5', ink = '#17304c', q = w / 4;
  for (const x of [0, w / 2]) {
    g.save(); g.beginPath(); g.rect(x, 0, w / 2, h); g.clip();
    const m = x + w / 4;
    g.fillStyle = color; g.fillRect(x, 0, w / 2, h);
    g.fillStyle = white; g.fillRect(x, h * 0.33, w / 2, h * 0.17);
    text(g, 'HALNY', m, h * 0.42, 84, ink, 800);
    text(g, String(number), m, h * 0.665, 205, white, 800);
    g.fillStyle = white; g.fillRect(x, h * 0.84, w / 2, h * 0.2);
    text(g, place.toUpperCase(), m, h * 0.915, 38, ink, 700, 270);
    g.restore();
  }
  const field = (i, back, draw) => { g.save(); g.beginPath(); g.rect(i * q, h, q, H - h); g.clip(); g.translate(i * q + q / 2, (h + H) / 2); g.fillStyle = back; g.fillRect(-q / 2, -q / 2, q, q); draw(); g.restore(); };
  // rekaw: napis wzdluz reki
  field(0, white, () => { g.rotate(-Math.PI / 2); g.scale(1, 2.1); text(g, 'HALNY', 0, 3, 62, ink, 800); });
  field(1, '#f2d21f', () => { g.rotate(-Math.PI / 2); g.scale(1, 2); text(g, 'REGLE', 0, 3, 62, '#1d2530', 800); });
  field(2, white, () => { g.scale(1, 1.9); text(g, 'WIERCH', 0, 3, 54, ink, 800); });
  field(3, '#b92d1c', () => { g.fillStyle = white; g.beginPath(); g.moveTo(-90, 66); g.lineTo(-22, -62); g.lineTo(12, 0); g.lineTo(34, -34); g.lineTo(90, 66); g.fill(); });
});

/** Slizg: duzy napis z przodu, dalej ciemny. u = 0 to tyl narty. Rog przy zerze zostaje ciemny, uzywaja go boki, wiazania i pasek gogli. */
export const skiBaseTexture = ({ color = '#f2d21f', ink = '#1d2530' } = {}) => canvas(2048, 128, (g, w, h) => {
  g.fillStyle = '#1b1f26'; g.fillRect(0, 0, w, h);
  g.fillStyle = color; g.beginPath(); g.moveTo(w * 0.69, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w * 0.67, h); g.fill();
  g.save(); g.translate(w * 0.835, h / 2); g.scale(1.5, 1); text(g, 'HALNY', 0, 6, 112, ink, 800); g.restore();
});

export const skiTopTexture = ({ color = '#f2d21f', ink = '#1d2530' } = {}) => canvas(2048, 128, (g, w, h) => {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  g.fillStyle = ink; g.beginPath(); g.moveTo(w * 0.3, 0); g.lineTo(w * 0.56, 0); g.lineTo(w * 0.54, h); g.lineTo(w * 0.28, h); g.fill();
  g.fillStyle = '#ffffff'; for (const k of [0.575, 0.59]) { g.beginPath(); g.moveTo(w * k, 0); g.lineTo(w * (k + 0.007), 0); g.lineTo(w * (k - 0.013), h); g.lineTo(w * (k - 0.02), h); g.fill(); }
  g.save(); g.translate(w * 0.8, h / 2); g.scale(1.5, 1); text(g, 'HALNY', 0, 6, 100, ink, 800); g.restore();
  g.save(); g.translate(w * 0.13, h / 2); g.scale(1.5, 1); text(g, '250', 0, 6, 70, ink, 700); g.restore();
});

/** Kask: obwod na szerokosc, przod w srodku, czubek na dole (uklad glTF bez odwracania). */
export const helmetTexture = ({ base = '#e9ebee', color = '#b92d1c', ink = '#17304c' } = {}) => canvas(1024, 512, (g, w, h) => {
  g.save(); g.translate(0, h); g.scale(1, -1);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (const s of [-1, 1]) {
    g.save(); g.translate(w / 2, 0); g.scale(s, 1);
    g.fillStyle = color; g.beginPath(); g.moveTo(w * 0.09, 0); g.lineTo(w * 0.5, 0); g.lineTo(w * 0.5, h * 0.5); g.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.09, 0); g.fill();
    g.fillStyle = ink; g.beginPath(); g.moveTo(w * 0.5, h * 0.54); g.quadraticCurveTo(w * 0.28, h * 0.45, w * 0.06, 0); g.lineTo(w * 0.075, 0); g.quadraticCurveTo(w * 0.29, h * 0.42, w * 0.5, h * 0.5); g.fill();
    g.restore();
  }
  g.restore();
  // pasek gogli: pole w miejscu otworu na twarz, w kasku niewidoczne
  g.save(); g.fillStyle = '#17191d'; g.fillRect(w * 0.41, h * 0.83, w * 0.18, h * 0.12); g.translate(w / 2, h * 0.89); g.scale(1.15, 1); text(g, 'HALNY', 0, 2, 40, '#f1f3f5', 800); g.restore();
  g.save(); g.translate(w / 2, h * 0.245); g.scale(1.5, 1); text(g, 'HALNY', 0, 0, 58, ink, 800); g.restore();
});

/** Faktura pianki: drobna dzianina i lekkie nierownosci, jako mapa normalnych. Jedna plytka = 12 cm. */
export function fabricTexture(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), out = g.createImageData(size, size), tau = Math.PI * 2;
  const at = (x, y) => {
    const u = x / size, v = y / size;
    return Math.sin(tau * 48 * u) * Math.sin(tau * 48 * v) * 0.3
      + Math.sin(tau * (u + v) + 2 * Math.sin(tau * (u - v))) * 1.1 + Math.sin(tau * (2 * u - v) + 1.4 * Math.sin(tau * 2 * v)) * 0.6;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 0.55, dy = (at(x, y + 1) - at(x, y - 1)) * 0.55, l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    out.data[i] = (-dx / l) * 127 + 128; out.data[i + 1] = (-dy / l) * 127 + 128; out.data[i + 2] = 127 / l + 128; out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/**
 * Ubiera wczytany model: nadruki, faktura pianki, barwy klubu i odbicia nieba. env: skyLight() z render.js, reflect: ich sila.
 * Zwraca recolor(look): barwy, numer startowy i nazwa skoczni na plastronie, bez skladania modelu od nowa.
 */
export function dress(model, { number = 47, place, suit, trim, env = null, reflect = 0.6 } = {}) {
  const maps = { bib: bibTexture({ number, place }), ski_base: skiBaseTexture(), ski_top: skiTopTexture(), helmet: helmetTexture({ color: trim }) }, fabric = fabricTexture(), mats = {}; // nazwa -> materialy, bo czesc z kolorem w wierzcholkach dostaje wlasna kopie
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    const m = o.material;
    const same = (mats[m.name] ??= []);
    if (same.includes(m)) return;
    same.push(m);
    if (maps[m.name]) { m.map = maps[m.name]; m.color.set('#fff'); }
    if (m.name === 'suit' || m.name === 'trim') { m.normalMap = fabric; m.normalScale.set(0.35, 0.35); }
    if (env) { m.envMap = env; m.envMapIntensity = reflect; }
    m.needsUpdate = true;
  });
  let helmet = trim, print = `${number}|${place}`;
  const recolor = (look) => {
    for (const key of ['suit', 'trim']) if (look[key]) for (const m of mats[key] ?? []) m.color.set(look[key]);
    const next = `${look.number ?? number}|${look.place ?? place}`;
    if (next !== print && mats.bib) {
      print = next; mats.bib[0].map.dispose();
      const map = bibTexture({ number: look.number ?? number, place: look.place ?? place });
      for (const m of mats.bib) m.map = map;
    }
    if (!look.trim || look.trim === helmet || !mats.helmet) return;
    helmet = look.trim; mats.helmet[0].map.dispose();
    const map = helmetTexture({ color: helmet });
    for (const m of mats.helmet) m.map = map;
  };
  recolor({ suit, trim, number, place });
  return { recolor };
}
