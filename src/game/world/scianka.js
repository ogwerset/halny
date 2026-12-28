// Scianka sponsorow za belka startowa: stoi w poprzek rozbiegu za plecami skoczka i jezdzi razem z belka. Wzor ze zdjec z zawodow: biala tablica w ramie, u gory nazwa skoczni, nizej siatka logotypow.
import * as THREE from 'three';
import { MARKI } from '../marki.js';
import { brand, logo, text } from '../pismo.js';
import { siteOf } from '../sites.js';
import { batch, canvasTexture } from './night/build.js';

const BEHIND = 0.92, LOW = 0.34, TALL = 2.06, W = 1536, HEAD = 0.2; // m za belka, m od lodu do dolu tablicy, m, px, jaka czesc wysokosci zajmuje nazwa
const TITLE = 'termavik'; // sponsor tytularny zawodow, ten sam co na plastronach

function print(g, w, h, hill, brands, [back, ink], { title = TITLE, tones }) {
  const top = h * HEAD, cols = 4, rows = 4, cw = w / cols, ch = (h - top) / rows;
  g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h); g.fillStyle = back; g.fillRect(0, 0, w, top);
  text(g, hill.name.toUpperCase(), w * 0.5, top * 0.52, top * 0.62, ink, { most: w * 0.5, track: 5 });
  logo(g, w * 0.115, top * 0.52, w * 0.15, ink); text(g, `HS ${hill.HS}`, w * 0.89, top * 0.52, top * 0.46, ink, { track: 2 });
  // co drugi rzad przesuniety o pol pola, jak na prawdziwych sciankach: za skoczkiem nigdy nie stoi pusta kolumna. Sponsor tytularny jest w co drugim polu
  for (let r = 0; r < rows; r++) for (let c = -1; c < cols; c++) {
    const x = (c + (r % 2 ? 1 : 0.5)) * cw, y = top + (r + 0.5) * ch, k = r * cols + c + 1, id = (c + r) % 2 ? brands[(k >> 1) % brands.length] : title, m = MARKI[id], [field, one, mark] = tones?.[(c + 1 + r) % tones.length] ?? [m.back];
    if (x < cw * 0.4 || x > w - cw * 0.4) continue;
    g.fillStyle = field; g.fillRect(x - cw * 0.44, y - ch * 0.35, cw * 0.88, ch * 0.7); brand(g, id, x, y, cw * 0.74, ch * 0.4, { ink: one && one !== m.ink ? one : undefined, accent: mark });
  }
}

/** glow: ile wlasnego swiatla dorzuca tablicy reflektor kamery (w nocy stoi w cieniu masztow), half: od osi rozbiegu do bandy (m), material(parametry) -> material sceny. */
export function createWall({ hill, half, material, glow }) {
  const wide = 2 * half - 0.1, { boards } = siteOf(hill), inks = boards.inks[0], H = Math.round((W * TALL) / wide), frame = batch('#8d969e'), object = new THREE.Group(), brands = boards.brands.filter((b) => b !== TITLE), mid = LOW + TALL / 2;
  const strong = inks.find((c) => parseInt(c.slice(1, 3), 16) * 0.3 + parseInt(c.slice(3, 5), 16) * 0.6 + parseInt(c.slice(5), 16) * 0.1 < 120) ?? '#14304c'; // ciemniejsza z dwoch barw skoczni
  // rama z rury, dwie nogi na plozach i zastrzaly z tylu, zeby wiatr jej nie polozyl
  frame.ink(strong).box([0.05, 0.07, wide + 0.07], 0, LOW + TALL, 0).box([0.05, 0.07, wide + 0.07], 0, LOW, 0); for (const s of [-1, 1]) frame.box([0.05, TALL, 0.07], 0, mid, (s * wide) / 2);
  frame.ink('#dfe3e6').box([0.02, TALL, wide], -0.012, mid, 0); // blacha od tylu
  for (const z of [-wide * 0.36, wide * 0.36]) frame.ink('#8d969e').tube([-0.04, 0.02, z], [-0.04, LOW + 0.1, z], 0.028, 8).tube([-0.05, LOW + TALL * 0.62, z], [-0.72, 0.52, z], 0.022, 8).box([0.95, 0.045, 0.09], -0.34, 0.24, z, -0.5);
  const map = canvasTexture(W, H, (g, w, h) => print(g, w, h, hill, brands, [strong, boards.title ? inks.find((c) => c !== strong) : '#ffffff'], boards), { written: true });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(wide, TALL).rotateY(Math.PI / 2).translate(0.004, mid, 0), material({ map, roughness: 0.72, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow }));
  object.add(frame.mesh(material({ vertexColors: true, roughness: 0.5, metalness: 0.3 })), face); for (const o of object.children) o.castShadow = o.receiveShadow = true;
  return {
    object,
    /** Stoi pionowo na lodzie za belka. gate: { x, y, tilt } to miejsce stop skoczka. Widac ja w ujeciu z przodu, gdzie jest calym tlem, i z boku (wall w cameras.js). */
    place({ x, y, tilt }, camera) {
      const back = BEHIND + 0.51; object.position.set(x - back * Math.cos(tilt), y + back * Math.sin(tilt), 0);
      object.visible = !!camera?.userData.wall;
    },
  };
}
