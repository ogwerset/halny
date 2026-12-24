// Nadruki rysowane w kodzie: plastron z numerem i grafika nart. Zmyslone napisy, zadnych prawdziwych marek.
import * as THREE from 'three';
import { createCloth } from './cloth.js';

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

/** Slizg: barwa klubu, wielki napis z przodu i maly z tylu, jak na zdjeciach z lotu. u = 0 to tyl narty. Rog przy zerze zostaje ciemny (boki narty i wiazanie), a pasek nad nim to metal okucia i noska wiazania. */
export const skiBaseTexture = ({ color = '#f2d21f', ink = '#1d2530' } = {}) => canvas(2048, 128, (g, w, h) => {
  const slant = (from, to, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(w * from + 24, 0); g.lineTo(w * to + 24, 0); g.lineTo(w * to - 24, h); g.lineTo(w * from - 24, h); g.fill(); };
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  slant(0.33, 0.6, '#1b1f26'); slant(0.6, 0.612, '#ffffff'); slant(0.62, 0.93, '#f4f6f7'); slant(0.93, 0.942, ink);
  g.save(); g.translate(w * 0.775, h / 2); g.scale(1.9, 1); text(g, 'HALNY', 0, 6, 122, ink, 800); g.restore();
  g.save(); g.translate(w * 0.17, h / 2); g.scale(1.6, 1); text(g, 'HALNY', 0, 5, 84, ink, 800); g.restore();
  g.fillStyle = '#70777f'; g.fillRect(0, 0, w * 0.012, h); g.fillStyle = '#1b1f26'; g.fillRect(0, 0, w * 0.012, h * 0.3);
});

export const skiTopTexture = ({ color = '#f2d21f', ink = '#1d2530' } = {}) => canvas(2048, 128, (g, w, h) => {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  g.fillStyle = ink; g.beginPath(); g.moveTo(w * 0.27, 0); g.lineTo(w * 0.53, 0); g.lineTo(w * 0.51, h); g.lineTo(w * 0.25, h); g.fill();
  g.fillStyle = '#ffffff'; for (const k of [0.545, 0.56]) { g.beginPath(); g.moveTo(w * k, 0); g.lineTo(w * (k + 0.007), 0); g.lineTo(w * (k - 0.013), h); g.lineTo(w * (k - 0.02), h); g.fill(); }
  g.save(); g.translate(w * 0.765, h / 2); g.scale(1.9, 1); text(g, 'HALNY', 0, 6, 112, ink, 800); g.restore();
  g.save(); g.translate(w * 0.13, h / 2); g.scale(1.5, 1); text(g, '240', 0, 6, 70, ink, 700); g.restore();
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
  g.save(); g.fillStyle = '#1d1f24'; g.fillRect(w * 0.41, h * 0.83, w * 0.18, h * 0.12); g.translate(w / 2, h * 0.89); g.scale(1.15, 1); text(g, 'HALNY', 0, 2, 40, '#f1f3f5', 800); g.restore();
  g.save(); g.translate(w / 2, h * 0.245); g.scale(1.5, 1); text(g, 'HALNY', 0, 0, 58, ink, 800); g.restore();
});

/**
 * Ubiera wczytany model: nadruki, materialy z cloth.js, barwy klubu i odbicia nieba. env: skyLight() z render.js, reflect: ich sila.
 * Zwraca recolor(look): barwy, numer startowy i nazwa skoczni na plastronie, bez skladania modelu od nowa.
 */
export function dress(model, { number = 47, place, suit, trim, env = null, reflect = 0.6 } = {}) {
  const maps = { bib: bibTexture({ number, place }), ski_base: skiBaseTexture(), ski_top: skiTopTexture(), helmet: helmetTexture({ color: trim }) }, cloth = createCloth(), mats = {}; // nazwa -> materialy, bo czesc z kolorem w wierzcholkach dostaje wlasna kopie
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    const m = o.material;
    const same = (mats[m.name] ??= []);
    if (same.includes(m)) return;
    same.push(m);
    if (maps[m.name]) { m.map = maps[m.name]; m.color.set('#fff'); }
    m.userData.cloth = cloth.of(m.name);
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
  return { recolor, bend: cloth.bend, blow: cloth.blow };
}
