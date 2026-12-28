// Nadruki rysowane w kodzie: plastron z numerem, naszywki, kask i narty. Sponsorzy sa zmysleni (marki.js), prawdziwe sa tylko flagi panstw.
import * as THREE from 'three';
import { drawFlag } from '../flagi.js';
import { GOGLE, drawGogle, drawSzyba, gogleOf, gogleRywala } from '../gogle.js';
import { KASKI, drawKask, kaskOf, kaskRywala } from '../kaski.js';
import { strojKraju } from '../kombinezony.js';
import { MARKI } from '../marki.js';
import { NARTY, drawSki, nartyOf, nartyRywala } from '../narty.js';
import { brand, logo, text, whenLoaded } from '../pismo.js';
import { shellOf } from '../kolory.js';
import { createCloth } from './cloth.js';

const RED = '#c8102e', WHITE = '#f3f5f7', INK = '#14263f';
/** Sponsor tytularny zawodow: jest na kazdym plastronie. */
const TITLE = 'termavik', PRIVATE = ['helvard', 'nordrak', 'kvikla', 'bankvara', 'dachovar', 'enelvo', 'telvika', 'paczkora', 'kafetora', 'oknovar', 'wodalia', 'granvolt', 'lumirra', 'serowina', 'pigsqueal', 'dzokerek', 'lakukaracza'];
/** Trzej sponsorzy zawodnika: rekaw i czolo kasku, bok, udo. id: r0..r48 albo gracz. */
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
const bibTexture = ({ number = 1, place = 'Krucza Grań', yellow = false, country = 'POL', sponsors = sponsorsOf(), title: main = TITLE, ground = yellow ? '#ffd21c' : WHITE, color = yellow ? '#ffb400' : '#1d6fb0', deep = yellow ? '#f39a00' : '#12325c' } = {}) => canvas(1024, 1024, (g, w, H) => {
  const h = H * 0.75, q = w / 4, mm = [w / 2 / 560, h / 560];
  for (const back of [0, 1]) {
    g.save(); g.beginPath(); g.rect((back * w) / 2, 0, w / 2, h); g.clip(); g.translate((back * w) / 2 + w / 4, 0); g.scale(...mm);
    g.fillStyle = ground; g.fillRect(-280, 0, 560, 560);
    // barki w barwie zawodow, pod nimi szeroki pas sponsora tytularnego przez cala piers, pod pasem numer
    const fade = g.createLinearGradient(0, 40, 0, 176); fade.addColorStop(0, deep); fade.addColorStop(1, color); g.fillStyle = fade; g.fillRect(-280, 0, 560, 176);
    logo(g, 0, back ? 118 : 134, back ? 104 : 84, WHITE);
    const title = MARKI[main]; g.fillStyle = WHITE; g.fillRect(-280, 162, 560, 78); g.fillStyle = title.back; g.fillRect(-280, 166, 560, 70);
    brand(g, main, 0, 201, back ? 226 : 236, 44, { squeeze: 1.7 });
    text(g, String(number), 0, 332, back ? 184 : 172, INK, { track: -4 });
    text(g, place.toUpperCase(), 0, 428, 25, INK, { weight: 700, most: 210, track: 1.5 });
    g.fillStyle = color; g.fillRect(-280, 458, 560, 102); g.fillStyle = WHITE; g.fillRect(-280, 452, 560, 4);
    g.restore();
  }
  const field = (i, back, draw) => { g.save(); g.beginPath(); g.rect(i * q, h, q, H - h); g.clip(); g.translate(i * q + q / 2, (h + H) / 2); g.fillStyle = back; g.fillRect(-q / 2, -q / 2, q, q); draw(); g.restore(); };
  // 0: rekaw, napis wzdluz reki; 1 i 2: sponsorzy zawodnika; 3: flaga i skrot kraju
  const [sleeve, first, second] = sponsors, on = (i, id, turned, most, tall) => field(i, MARKI[id].back, () => { if (turned) g.rotate(-Math.PI / 2); brand(g, id, 0, 0, most, tall, { squeeze: turned || 2 }); }); // squeeze: ile razy naszywka jest dluzsza niz szersza (skoczek.py)
  on(0, sleeve, 2.67, 222, 128); on(1, first, 2.5, 218, 128); on(2, second, 0, 226, 128);
  field(3, WHITE, () => { drawFlag(g, country, -q / 2 + 10, -96, q - 20, 136); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(-q / 2 + 10, -96, q - 20, 136); g.save(); g.translate(0, 74); g.scale(1.25, 1); text(g, country, 0, 0, 62, INK, { track: 4 }); g.restore(); });
});

/** Slizg wedlug modelu z narty.js. Rog przy zerze zostaje ciemny (boki narty i wiazanie), a pasek nad nim to metal okucia i noska wiazania. */
const skiBaseTexture = (model = NARTY[0]) => canvas(2048, 128, (g, w, h) => {
  drawSki(g, w, h, model); g.fillStyle = '#70777f'; g.fillRect(0, 0, w * 0.012, h); g.fillStyle = '#1b1f26'; g.fillRect(0, 0, w * 0.012, h * 0.3);
});
const skiTopTexture = (model = NARTY[0]) => canvas(2048, 128, (g, w, h) => drawSki(g, w, h, model, true));

/** Kask i gogle na jednej teksturze: skorupa wedlug wzoru z kaski.js, a w miejscu otworu na twarz pola paska i ramki z gogle.js. top: barwa kasku, color: jego druga barwa. */
const helmetTexture = ({ art = KASKI[0], goggles = GOGLE[0], color = '#b92d1c', top = '#d9532f', country, front = null, mark = null } = {}) => canvas(1024, 512, (g, w, h) => { drawKask(g, w, h, art, { top, trim: color, country, front, mark }); drawGogle(g, w, h, goggles); });

/** Szyba gogli: w czerwieni ile swiatla zostaje przy brzegu, w zieleni nadruk producenta. To liczby dla shadera, nie barwy. */
const lensTexture = (goggles = GOGLE[0]) => { const t = canvas(512, 256, (g, w, h) => drawSzyba(g, w, h, goggles)); t.colorSpace = THREE.NoColorSpace; return t; };

/**
 * Ubiera wczytany model: nadruki, materialy z cloth.js, barwy kraju i odbicia nieba. env: skyLight() z render.js, reflect: ich sila. sheets: mapy zagniecen.
 * Zwraca recolor(look): barwy, numer startowy i nazwa skoczni na plastronie, bez skladania modelu od nowa.
 */
export function dress(model, { number = 47, place, title, suit, trim, env = null, reflect = 0.6 } = {}, sheets) {
  let torso; model.traverse((o) => { if (o.isSkinnedMesh) torso ??= ['hips', 'spine', 'chest'].map((n) => o.skeleton.bones.findIndex((b) => b.name === n)); });
  const maps = { bib: bibTexture({ number, place, title }), ski_base: skiBaseTexture(), ski_top: skiTopTexture(), helmet: helmetTexture(), visor: lensTexture() }, cloth = createCloth(sheets, torso), mats = {}; // nazwa -> materialy, bo czesc z kolorem w wierzcholkach dostaje wlasna kopie
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    const m = o.material;
    const same = (mats[m.name] ??= []);
    if (same.includes(m)) return;
    same.push(m);
    if (maps[m.name]) { m.map = maps[m.name]; m.color.set('#fff'); }
    m.userData.cloth = cloth.of(m.name);
    if (m.name === 'suit') { m.metalness = 0.04; m.color.set('#fff'); } // barwe daje cloth.dye, polysk bierze troche barwy tkaniny
    if (m.name === 'visor') Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ConstantColorFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor, blendColor: new THREE.Color(0, 0, 0) }); // szyba dodaje swoje odbicie, a blendColor mowi, ile twarzy za nia zostaje: 0 to lustro. Alfa skoczka to maska, wiec zwykla przezroczystosc nie dziala
    if (env) { m.envMap = env; m.envMapIntensity = reflect; }
    m.needsUpdate = true;
  });
  const pairs = {}, lenses = { [GOGLE[0].id]: maps.visor }; let worn = GOGLE[0], helmet = '', skis = NARTY[0].id, print = `${number}|${place}|POL|player`;
  const recolor = (look) => {
    cloth.dye(look.suit, (look.id ?? 'player') === 'player' ? look.suitArt : strojKraju(look.country ?? 'POL').id, look.trim);
    const country = look.country ?? 'POL', id = look.id ?? 'player', next = `${look.number ?? number}|${look.place ?? place}|${country}|${id}${look.yellow ? '|lider' : ''}`;
    if (next !== print && mats.bib) {
      print = next; mats.bib[0].map.dispose();
      const map = bibTexture({ number: look.number ?? number, place: look.place ?? place, yellow: look.yellow, country, title: look.title, sponsors: sponsorsOf(id) });
      for (const m of mats.bib) m.map = map;
    }
    cloth.face(id === 'player' ? -1 : Number(id.slice(1)), country);
    const model = id === 'player' ? nartyOf(look.skis) : nartyRywala(Number(id.slice(1)));
    if (model.id !== skis && mats.ski_base && mats.ski_top) {
      pairs[skis] ??= [mats.ski_base[0].map, mats.ski_top[0].map]; skis = model.id; pairs[skis] ??= [skiBaseTexture(model), skiTopTexture(model)];
      for (const m of mats.ski_base) m.map = pairs[skis][0]; for (const m of mats.ski_top) m.map = pairs[skis][1];
    }
    const own = id === 'player', n = own ? -1 : Number(id.slice(1)), art = own ? kaskOf(look.helmetArt) : kaskRywala(n, sponsorsOf(id)[0]), goggles = own ? gogleOf(look.goggles) : gogleRywala(n); cloth.shell(art.finish); cloth.lens(goggles); worn = goggles; if (mats.visor) for (const m of mats.visor) { m.map = lenses[goggles.id] ??= lensTexture(goggles); m.blendColor.setScalar((goggles.clear ?? 0) * 0.72); }
    const top = look.helmet ?? (look.suit && look.trim && shellOf(look.suit, look.trim)), shell = `${top}|${look.trim}|${id}|${art.id}|${goggles.id}|${country}`; if (!look.suit || !look.trim || shell === helmet || !mats.helmet) return;
    helmet = shell; mats.helmet[0].map.dispose(); const [front, mark] = own ? [null, null] : sponsorsOf(id);
    const map = helmetTexture({ art, goggles, color: look.trim, top, country, front, mark });
    for (const m of mats.helmet) m.map = map;
  };
  recolor({ suit, trim, number, place });
  return { recolor, goggles: () => worn, bend: cloth.bend, press: cloth.styk.set, blow(f) { cloth.blow(f); cloth.harm(f); } };
}
