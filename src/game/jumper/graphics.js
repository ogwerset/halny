// Nadruki rysowane w kodzie: plastron z numerem i grafika nart. Zmyslone napisy, zadnych prawdziwych marek.
import * as THREE from 'three';
import { logo, text, whenLoaded } from '../pismo.js';
import { createCloth } from './cloth.js';

const RED = '#c8102e', WHITE = '#f3f5f7', INK = '#14263f';
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 16;
  whenLoaded(() => { g.setTransform(1, 0, 0, 1, 0, 0); draw(g, w, h); t.needsUpdate = true; });
  return t;
}

/**
 * Gorne trzy czwarte to plastron: lewa polowa przod, prawa tyl. Rysowany w milimetrach materialu (560 x 560, y od karku w dol, brzeg dolny przy 555),
 * wiec litery maja na ciele te same proporcje co tutaj. Na dole cztery naszywki na kombinezon.
 * yellow: zolty plastron lidera pucharu.
 */
export const bibTexture = ({ number = 1, place = 'Krucza Grań', yellow = false, ground = yellow ? '#ffd21c' : WHITE, color = yellow ? '#ffb400' : '#1d6fb0', deep = yellow ? '#f39a00' : '#12325c' } = {}) => canvas(1024, 1024, (g, w, H) => {
  const h = H * 0.75, q = w / 4, mm = [w / 2 / 560, h / 560];
  for (const back of [0, 1]) {
    g.save(); g.beginPath(); g.rect((back * w) / 2, 0, w / 2, h); g.clip(); g.translate((back * w) / 2 + w / 4, 0); g.scale(...mm);
    g.fillStyle = ground; g.fillRect(-280, 0, 560, 560);
    // barki w barwie zawodow, a w dol rozwiewaja sie smugami jak snieg z grani
    const fade = g.createLinearGradient(0, 40, 0, 190); fade.addColorStop(0, deep); fade.addColorStop(0.55, color); fade.addColorStop(1, color);
    g.fillStyle = fade; g.beginPath(); g.moveTo(-280, 0); g.lineTo(280, 0); g.lineTo(280, 128); g.bezierCurveTo(120, 118, 40, 196, -280, 176); g.fill();
    for (const [y, tall, left, right] of [[190, 7, -280, 60], [172, 6, 10, 280], [204, 4, -280, -60], [158, 3.5, 90, 280]]) { g.beginPath(); g.moveTo(left, y); g.quadraticCurveTo((left + right) / 2, y - 16, right, y - 30); g.quadraticCurveTo((left + right) / 2, y - 16 + tall, left, y + tall); g.fill(); }
    logo(g, 0, 207, back ? 150 : 168, RED);
    text(g, String(number), 0, 330, back ? 205 : 192, INK, { track: -4 });
    text(g, place.toUpperCase(), 0, 431, 25, INK, { weight: 700, most: 210, track: 1.5 });
    g.fillStyle = color; g.fillRect(-280, 458, 560, 5); g.fillStyle = RED; g.fillRect(-280, 466, 560, 2.5);
    g.restore();
  }
  const field = (i, back, draw) => { g.save(); g.beginPath(); g.rect(i * q, h, q, H - h); g.clip(); g.translate(i * q + q / 2, (h + H) / 2); g.fillStyle = back; g.fillRect(-q / 2, -q / 2, q, q); draw(); g.restore(); };
  // rekaw: napis wzdluz reki
  field(0, WHITE, () => { g.rotate(-Math.PI / 2); logo(g, 0, 0, 212, RED, 2.1); });
  field(1, '#f2d21f', () => { g.rotate(-Math.PI / 2); g.scale(1, 2); text(g, 'REGLE', 0, 0, 60, '#1d2530'); });
  field(2, WHITE, () => { g.scale(1, 1.9); text(g, 'WIERCH', 0, 0, 56, INK); });
  field(3, '#b92d1c', () => { g.fillStyle = WHITE; g.beginPath(); g.moveTo(-90, 66); g.lineTo(-22, -62); g.lineTo(12, 0); g.lineTo(34, -34); g.lineTo(90, 66); g.fill(); });
});

/** Slizg: barwa klubu, wielki napis z przodu i maly z tylu, jak na zdjeciach z lotu. u = 0 to tyl narty. Rog przy zerze zostaje ciemny (boki narty i wiazanie), a pasek nad nim to metal okucia i noska wiazania. */
export const skiBaseTexture = ({ color = '#f2d21f', ink = '#1d2530' } = {}) => canvas(2048, 128, (g, w, h) => {
  const slant = (from, to, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(w * from + 24, 0); g.lineTo(w * to + 24, 0); g.lineTo(w * to - 24, h); g.lineTo(w * from - 24, h); g.fill(); };
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  slant(0.33, 0.6, '#1b1f26'); slant(0.6, 0.612, '#ffffff'); slant(0.62, 0.93, '#f4f6f7'); slant(0.93, 0.942, ink);
  logo(g, w * 0.775, h / 2, w * 0.27, ink, 0.86);
  logo(g, w * 0.17, h / 2, w * 0.16, ink, 0.9);
  g.fillStyle = '#70777f'; g.fillRect(0, 0, w * 0.012, h); g.fillStyle = '#1b1f26'; g.fillRect(0, 0, w * 0.012, h * 0.3);
});

export const skiTopTexture = ({ color = '#f2d21f', ink = '#1d2530' } = {}) => canvas(2048, 128, (g, w, h) => {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  g.fillStyle = ink; g.beginPath(); g.moveTo(w * 0.27, 0); g.lineTo(w * 0.53, 0); g.lineTo(w * 0.51, h); g.lineTo(w * 0.25, h); g.fill();
  g.fillStyle = '#ffffff'; for (const k of [0.545, 0.56]) { g.beginPath(); g.moveTo(w * k, 0); g.lineTo(w * (k + 0.007), 0); g.lineTo(w * (k - 0.013), h); g.lineTo(w * (k - 0.02), h); g.fill(); }
  logo(g, w * 0.765, h / 2, w * 0.26, ink, 0.86);
  g.save(); g.translate(w * 0.13, h / 2); g.scale(1.5, 1); text(g, '240', 0, 0, 74, ink, { weight: 700 }); g.restore();
});

/** Jasny kolor znika na sniegu, wiec czubek kasku bierze wtedy druga barwe klubu. */
const bright = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255 > 0.8; };
/** Kask: obwod na szerokosc, przod w srodku, czubek na dole (uklad glTF bez odwracania). color: tyl przy szyi, top: czubek i potylica. */
export const helmetTexture = ({ base = '#e9ebee', color = '#b92d1c', top = '#d9532f', ink = '#17304c' } = {}) => canvas(1024, 512, (g, w, h) => {
  g.save(); g.translate(0, h); g.scale(1, -1);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (const s of [-1, 1]) {
    g.save(); g.translate(w / 2, 0); g.scale(s, 1);
    g.fillStyle = color; g.beginPath(); g.moveTo(w * 0.09, 0); g.lineTo(w * 0.5, 0); g.lineTo(w * 0.5, h * 0.5); g.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.09, 0); g.fill();
    g.fillStyle = ink; g.beginPath(); g.moveTo(w * 0.5, h * 0.54); g.quadraticCurveTo(w * 0.28, h * 0.45, w * 0.06, 0); g.lineTo(w * 0.075, 0); g.quadraticCurveTo(w * 0.29, h * 0.42, w * 0.5, h * 0.5); g.fill();
    const crown = (low) => { g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * (0.93 - low)); g.bezierCurveTo(w * 0.12, h * (0.92 - low), w * 0.2, h * (0.66 - low), w * 0.5, h * (0.6 - low)); g.lineTo(w * 0.5, h); g.fill(); };
    g.fillStyle = ink; crown(0.022); g.fillStyle = base; crown(0.01); g.fillStyle = top; crown(0);
    g.restore();
  }
  g.restore();
  // pasek gogli: pole w miejscu otworu na twarz, w kasku niewidoczne
  g.save(); g.fillStyle = '#1d1f24'; g.fillRect(w * 0.41, h * 0.83, w * 0.18, h * 0.12); g.restore(); logo(g, w / 2, h * 0.89, 128, '#f1f3f5');
  logo(g, w / 2, h * 0.245, 168, RED);
});

/**
 * Ubiera wczytany model: nadruki, materialy z cloth.js, barwy klubu i odbicia nieba. env: skyLight() z render.js, reflect: ich sila.
 * Zwraca recolor(look): barwy, numer startowy i nazwa skoczni na plastronie, bez skladania modelu od nowa.
 */
export function dress(model, { number = 47, place, suit, trim, env = null, reflect = 0.6 } = {}) {
  const maps = { bib: bibTexture({ number, place }), ski_base: skiBaseTexture(), ski_top: skiTopTexture(), helmet: helmetTexture() }, cloth = createCloth(), mats = {}; // nazwa -> materialy, bo czesc z kolorem w wierzcholkach dostaje wlasna kopie
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    const m = o.material;
    const same = (mats[m.name] ??= []);
    if (same.includes(m)) return;
    same.push(m);
    if (maps[m.name]) { m.map = maps[m.name]; m.color.set('#fff'); }
    m.userData.cloth = cloth.of(m.name);
    if (m.name === 'suit' || m.name === 'trim') m.metalness = 0.16; // satyna: polysk bierze troche barwy tkaniny
    if (env) { m.envMap = env; m.envMapIntensity = reflect; }
    m.needsUpdate = true;
  });
  let helmet = '', print = `${number}|${place}`;
  const recolor = (look) => {
    for (const key of ['suit', 'trim']) if (look[key]) for (const m of mats[key] ?? []) m.color.set(look[key]);
    const next = `${look.number ?? number}|${look.place ?? place}${look.yellow ? '|lider' : ''}`;
    if (next !== print && mats.bib) {
      print = next; mats.bib[0].map.dispose();
      const map = bibTexture({ number: look.number ?? number, place: look.place ?? place, yellow: look.yellow });
      for (const m of mats.bib) m.map = map;
    }
    const shell = `${look.suit}|${look.trim}`; if (!look.suit || !look.trim || shell === helmet || !mats.helmet) return;
    helmet = shell; mats.helmet[0].map.dispose();
    const map = helmetTexture({ color: look.trim, top: bright(look.suit) ? look.trim : look.suit });
    for (const m of mats.helmet) m.map = map;
  };
  recolor({ suit, trim, number, place });
  return { recolor, bend: cloth.bend, blow: cloth.blow };
}
