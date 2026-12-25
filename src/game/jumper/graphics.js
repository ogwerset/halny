// Nadruki rysowane w kodzie: plastron z numerem, naszywki, kask i narty. Sponsorzy sa zmysleni (marki.js), prawdziwe sa tylko flagi panstw.
import * as THREE from 'three';
import { drawFlag } from '../flagi.js';
import { MARKI } from '../marki.js';
import { brand, logo, text, whenLoaded } from '../pismo.js';
import { createCloth } from './cloth.js';

const RED = '#c8102e', WHITE = '#f3f5f7', INK = '#14263f';
/** Sponsor tytularny zawodow: jest na kazdym plastronie. */
const TITLE = 'termavik', PRIVATE = ['helvard', 'nordrak', 'kvikla', 'bankvara', 'dachovar', 'enelvo'];
/** Trzej sponsorzy zawodnika: rekaw i czolo kasku, bok, udo. id: r0..r22 albo gracz. */
export const sponsorsOf = (id = 'player') => { const at = id === 'player' ? 0 : 1 + Number(id.slice(1)); return [0, 1, 3].map((step) => PRIVATE[(at + step * (1 + (at % 2) * 4)) % PRIVATE.length]); };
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
export const bibTexture = ({ number = 1, place = 'Krucza Grań', yellow = false, country = 'POL', sponsors = sponsorsOf(), ground = yellow ? '#ffd21c' : WHITE, color = yellow ? '#ffb400' : '#1d6fb0', deep = yellow ? '#f39a00' : '#12325c' } = {}) => canvas(1024, 1024, (g, w, H) => {
  const h = H * 0.75, q = w / 4, mm = [w / 2 / 560, h / 560];
  for (const back of [0, 1]) {
    g.save(); g.beginPath(); g.rect((back * w) / 2, 0, w / 2, h); g.clip(); g.translate((back * w) / 2 + w / 4, 0); g.scale(...mm);
    g.fillStyle = ground; g.fillRect(-280, 0, 560, 560);
    // barki w barwie zawodow, pod nimi szeroki pas sponsora tytularnego przez cala piers, pod pasem numer
    const fade = g.createLinearGradient(0, 40, 0, 176); fade.addColorStop(0, deep); fade.addColorStop(1, color); g.fillStyle = fade; g.fillRect(-280, 0, 560, 176);
    logo(g, 0, back ? 118 : 134, back ? 104 : 84, WHITE);
    const title = MARKI[TITLE]; g.fillStyle = WHITE; g.fillRect(-280, 162, 560, 78); g.fillStyle = title.back; g.fillRect(-280, 166, 560, 70);
    brand(g, TITLE, 0, 201, back ? 226 : 236, 44, { squeeze: 1.7 });
    text(g, String(number), 0, 332, back ? 184 : 172, INK, { track: -4 });
    text(g, place.toUpperCase(), 0, 428, 25, INK, { weight: 700, most: 210, track: 1.5 });
    g.fillStyle = color; g.fillRect(-280, 458, 560, 102); g.fillStyle = WHITE; g.fillRect(-280, 452, 560, 4);
    g.restore();
  }
  const field = (i, back, draw) => { g.save(); g.beginPath(); g.rect(i * q, h, q, H - h); g.clip(); g.translate(i * q + q / 2, (h + H) / 2); g.fillStyle = back; g.fillRect(-q / 2, -q / 2, q, q); draw(); g.restore(); };
  // 0: rekaw, napis wzdluz reki; 1 i 2: sponsorzy zawodnika; 3: flaga i skrot kraju
  const [sleeve, first, second] = sponsors, on = (i, id, turned, most, tall) => field(i, MARKI[id].back, () => { if (turned) g.rotate(-Math.PI / 2); brand(g, id, 0, 0, most, tall, { squeeze: turned ? 2.1 : 1.9 }); });
  on(0, sleeve, true, 218, 130); on(1, first, true, 214, 130); on(2, second, false, 226, 130);
  field(3, WHITE, () => { drawFlag(g, country, -q / 2 + 10, -96, q - 20, 136); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(-q / 2 + 10, -96, q - 20, 136); g.save(); g.translate(0, 74); g.scale(1.25, 1); text(g, country, 0, 0, 62, INK, { track: 4 }); g.restore(); });
});

/** Slizg: barwa producenta nart, wielki napis z przodu i maly z tylu, jak na zdjeciach z lotu. u = 0 to tyl narty. Rog przy zerze zostaje ciemny (boki narty i wiazanie), a pasek nad nim to metal okucia i noska wiazania. */
export const skiBaseTexture = ({ color = '#f2d21f', ink = '#1d2530' } = {}) => canvas(2048, 128, (g, w, h) => {
  const slant = (from, to, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(w * from + 24, 0); g.lineTo(w * to + 24, 0); g.lineTo(w * to - 24, h); g.lineTo(w * from - 24, h); g.fill(); };
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  slant(0.33, 0.6, '#1b1f26'); slant(0.6, 0.612, '#ffffff'); slant(0.62, 0.93, '#f4f6f7'); slant(0.93, 0.942, ink);
  brand(g, 'fluvik', w * 0.775, h / 2, w * 0.27, h * 0.72, { ink });
  brand(g, 'fluvik', w * 0.17, h / 2, w * 0.17, h * 0.55, { ink });
  g.fillStyle = '#70777f'; g.fillRect(0, 0, w * 0.012, h); g.fillStyle = '#1b1f26'; g.fillRect(0, 0, w * 0.012, h * 0.3);
});

/** Barwy nart w stawce; pierwsza jest gracza. */
const SKIS = [{ color: '#f2d21f', ink: '#1d2530' }, { color: '#eceff1', ink: '#c4161c' }, { color: '#b9e23a', ink: '#15181c' }, { color: '#e8612c', ink: '#fbf7ef' }, { color: '#2b62b8', ink: '#f4f6f8' }];

export const skiTopTexture = ({ color = '#f2d21f', ink = '#1d2530' } = {}) => canvas(2048, 128, (g, w, h) => {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  g.fillStyle = ink; g.beginPath(); g.moveTo(w * 0.27, 0); g.lineTo(w * 0.53, 0); g.lineTo(w * 0.51, h); g.lineTo(w * 0.25, h); g.fill();
  g.fillStyle = '#ffffff'; for (const k of [0.545, 0.56]) { g.beginPath(); g.moveTo(w * k, 0); g.lineTo(w * (k + 0.007), 0); g.lineTo(w * (k - 0.013), h); g.lineTo(w * (k - 0.02), h); g.fill(); }
  brand(g, 'fluvik', w * 0.765, h / 2, w * 0.27, h * 0.72, { ink });
  g.save(); g.translate(w * 0.13, h / 2); g.scale(1.5, 1); text(g, '240', 0, 0, 74, ink, { weight: 700 }); g.restore();
});

/** Jasny kolor znika na sniegu, wiec czubek kasku bierze wtedy druga barwe stroju. */
const bright = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255 > 0.8; };
/** Kask: obwod na szerokosc, przod w srodku, czubek na dole (uklad glTF bez odwracania). color: tyl przy szyi, top: czubek i potylica. */
export const helmetTexture = ({ base = '#e9ebee', color = '#b92d1c', top = '#d9532f', ink = '#17304c', front = null } = {}) => canvas(1024, 512, (g, w, h) => {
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
  g.save(); g.fillStyle = '#1d1f24'; g.fillRect(w * 0.41, h * 0.83, w * 0.18, h * 0.12); g.restore(); brand(g, 'glacivo', w / 2, h * 0.89, 124, 30, { ink: '#f1f3f5' });
  // czolo: gracz nosi znak gry, rywal swojego sponsora na jego barwie
  if (!front) return logo(g, w / 2, h * 0.245, 168, RED);
  g.fillStyle = MARKI[front].back; g.beginPath(); g.roundRect(w / 2 - 98, h * 0.245 - 25, 196, 50, 8); g.fill(); brand(g, front, w / 2, h * 0.245, 172, 34, { squeeze: 1.2 });
});

/**
 * Ubiera wczytany model: nadruki, materialy z cloth.js, barwy kraju i odbicia nieba. env: skyLight() z render.js, reflect: ich sila. sheets: mapy zagniecen.
 * Zwraca recolor(look): barwy, numer startowy i nazwa skoczni na plastronie, bez skladania modelu od nowa.
 */
export function dress(model, { number = 47, place, suit, trim, env = null, reflect = 0.6 } = {}, sheets) {
  const maps = { bib: bibTexture({ number, place }), ski_base: skiBaseTexture(), ski_top: skiTopTexture(), helmet: helmetTexture() }, cloth = createCloth(sheets), mats = {}; // nazwa -> materialy, bo czesc z kolorem w wierzcholkach dostaje wlasna kopie
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    const m = o.material;
    const same = (mats[m.name] ??= []);
    if (same.includes(m)) return;
    same.push(m);
    if (maps[m.name]) { m.map = maps[m.name]; m.color.set('#fff'); }
    m.userData.cloth = cloth.of(m.name);
    if (m.name === 'suit' || m.name === 'trim') m.metalness = 0.04; // polysk bierze troche barwy tkaniny
    if (env) { m.envMap = env; m.envMapIntensity = reflect; }
    m.needsUpdate = true;
  });
  const pairs = {}; let helmet = '', skis = 0, print = `${number}|${place}|POL|player`;
  const recolor = (look) => {
    for (const key of ['suit', 'trim']) if (look[key]) for (const m of mats[key] ?? []) m.color.set(look[key]);
    const country = look.country ?? 'POL', id = look.id ?? 'player', next = `${look.number ?? number}|${look.place ?? place}|${country}|${id}${look.yellow ? '|lider' : ''}`;
    if (next !== print && mats.bib) {
      print = next; mats.bib[0].map.dispose();
      const map = bibTexture({ number: look.number ?? number, place: look.place ?? place, yellow: look.yellow, country, sponsors: sponsorsOf(id) });
      for (const m of mats.bib) m.map = map;
    }
    cloth.face(id === 'player' ? -1 : Number(id.slice(1)), country); const kind = id === 'player' ? 0 : Number(id.slice(1)) % SKIS.length;
    if (kind !== skis && mats.ski_base && mats.ski_top) {
      pairs[skis] ??= [mats.ski_base[0].map, mats.ski_top[0].map]; skis = kind; pairs[kind] ??= [skiBaseTexture(SKIS[kind]), skiTopTexture(SKIS[kind])];
      for (const m of mats.ski_base) m.map = pairs[kind][0]; for (const m of mats.ski_top) m.map = pairs[kind][1];
    }
    const shell = `${look.suit}|${look.trim}|${id}`; if (!look.suit || !look.trim || shell === helmet || !mats.helmet) return;
    helmet = shell; mats.helmet[0].map.dispose();
    const map = helmetTexture({ color: look.trim, top: bright(look.suit) ? look.trim : look.suit, front: id === 'player' ? null : sponsorsOf(id)[0] });
    for (const m of mats.helmet) m.map = map;
  };
  recolor({ suit, trim, number, place });
  return { recolor, bend: cloth.bend, blow: cloth.blow };
}
