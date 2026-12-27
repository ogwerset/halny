// Ladowanie plikow z public/assets. Kazdy plik pobiera sie raz; modul sam prosi o swoje.
import * as THREE from 'three';
import { unpackJumper } from './jumper/paczka.js';

// w wersji jednoplikowej (tools/jeden-plik.mjs) pliki siedza w stronie, bo z dysku przegladarka ich nie pobierze
const url = (path) => window.__PLIKI?.[path] ?? `${import.meta.env.BASE_URL}assets/${path}`;
const cache = new Map();
/** Rozmiary plikow w bajtach (vite.config.js) i ile z kazdego juz przyszlo, 0-1. Dzwieki doczytuja sie w tle i nikt na nie nie czeka. */
const SIZE = typeof __ROZMIARY__ === 'undefined' ? {} : __ROZMIARY__, came = new Map();
const quiet = new Set(), note = (path, part) => { if (!path.startsWith('dzwiek/') && !quiet.has(path)) came.set(path, part); }; // quiet: dociagane w tle
/** Zamowione pliki: { all, got } w bajtach i open: foldery, z ktorych jeszcze cos idzie. */
export function filesNow() { let all = 0, got = 0; const open = new Set(); for (const [path, part] of came) { const size = SIZE[path] ?? 1e5; all += size; got += size * part; if (part < 1) open.add(path.split('/')[0]); } return { all, got, open: [...open] }; }
/** Pobiera plik po kawalku, zeby bylo wiadomo, ile go juz jest. */
const AGAIN = 1200; // ms do drugiej proby: siec w telefonie potrafi zgubic jeden plik z trzydziestu
const grab = (path) => take(path).catch(async () => { await new Promise((r) => setTimeout(r, AGAIN)); return take(path); });
async function take(path) {
  const r = await fetch(url(path)); if (!r.ok) throw new Error(`HTTP ${r.status}`);
  if (!r.body || !SIZE[path]) return r.arrayBuffer();
  const reader = r.body.getReader(), parts = []; let size = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); size += value.length; note(path, Math.min(0.99, size / SIZE[path])); }
  const all = new Uint8Array(size); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
  return all.buffer;
}
const once = (key, make) => {
  const path = key.split('|')[0];
  if (!cache.has(key)) { if (!came.has(path)) note(path, 0); cache.set(key, make().then((v) => { note(path, 1); return v; }, (e) => { note(path, 1); cache.delete(key); throw new Error(`Nie wczytano ${key}`, { cause: e }); })); }
  return cache.get(key);
};

/** Plik zaszyty w stronie, bez fetch(): strona z wlasna polityka bezpieczenstwa potrafi go zablokowac nawet dla danych, ktore ma w sobie. */
function unpack(path) {
  const packed = window.__PLIKI?.[path]; if (!packed) return null;
  const text = atob(packed.slice(packed.indexOf(',') + 1)), bytes = new Uint8Array(text.length); for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes.buffer;
}
let gltf = null;
async function gltfLoader() {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  return new GLTFLoader();
}

/** Skoczek z paczki (jumper/paczka.js) -> { scene, lods }. Wynik jest wspolny: kto go zmienia, najpierw robi kopie. */
export const loadJumper = (path) => once(path, async () => {
  const [loader, packed] = await Promise.all([gltf ??= gltfLoader(), unpack(path) ?? grab(path)]), { glb, lods } = await unpackJumper(packed);
  return { ...(await loader.parseAsync(glb, '')), lods };
});

/** Obraz z pliku. Kilka tekstur z tego samego pliku ma jeden wspolny obraz, wiec plik pobiera sie raz. */
const picture = (path) => once(path, async () => {
  const own = !window.__PLIKI && URL.createObjectURL(new Blob([await grab(path)])); try { return await new THREE.ImageLoader().loadAsync(own || url(path)); } finally { if (own) URL.revokeObjectURL(own); }
});
/**
 * Najciezsze atlasy (tools/male.py) maja druga wersje, dwa razy mniejsza w kazda strone. Z niej rusza menu, a pelna dochodzi w tle i podmienia obraz w tej samej teksturze.
 * Gdy pliki sa pod reka (aplikacja na Maca, gra w jednym pliku), od razu idzie pelna.
 */
const lighter = (path) => path.replace('.webp', '-maly.webp'), local = () => window.__PLIKI || window.__APLIKACJA, rough = new Map(); // plik -> { textures, image, asked }
/** srgb: true dla kolorow, false dla normalnych i szorstkosci. repeat: ile razy powtorzyc w osi x i y. */
export function loadTexture(path, { srgb = true, repeat = null } = {}) {
  const small = !local() && SIZE[lighter(path)] ? lighter(path) : null, key = `${path}|${srgb}|${repeat}`; if (made.has(key)) return made.get(key);
  const work = picture(!small || rough.get(path)?.done ? path : small).then((image) => {
    const late = rough.get(path), t = new THREE.Texture(late?.done ?? image);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.shared = true; t.needsUpdate = true;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...[repeat, repeat].flat().slice(0, 2)); }
    if (small && !late?.done) { if (!late) rough.set(path, { textures: [t] }); else late.textures.push(t); }
    return t;
  });
  made.set(key, work); work.catch(() => made.delete(key)); return work;
}
const made = new Map();
/** Pobiera pelne wersje, po jednej, zeby nie zabierac lacza temu, na co gracz czeka. Bez sieci zostaja mniejsze, a proba powtarza sie po chwili. */
let fetching = null; const RETRY = 15000;
function fetchFull() {
  const next = [...rough].find(([, r]) => !r.image && !r.done && !(r.wait > performance.now())); if (fetching || !next) return; const [path, r] = next; quiet.add(path);
  fetching = picture(path).then(async (image) => { await image.decode?.().catch(() => {}); r.image = image; }, () => { r.wait = performance.now() + RETRY; }).then(() => { fetching = null; });
}
/** Raz na klatke. now: wlasnie teraz nikt nie zobaczy zmiany (menu, plansza, ciecie na belke), wiec obraz mozna podmienic: all od razu wszystkie, inaczej jeden na klatke. */
export function finish(now, all = false) {
  fetchFull(); if (!now) return;
  for (const [path, r] of rough) if (r.image) { for (const t of r.textures) { t.dispose(); t.image = r.image; t.needsUpdate = true; } r.done = r.image; r.image = null; r.textures = []; cache.delete(lighter(path)); if (!all) return; }
}
/** Wszystko pelne, teraz: dla narzedzi, ktore porownuja kadry. */
export async function finest() { for (let i = 0; i < 9 && [...rough.values()].some((r) => !r.done); i++) { for (const r of rough.values()) r.wait = 0; finish(true, true); await fetching; } finish(true, true); }

/** Surowe bajty. */
export const loadBytes = (path) => once(path, async () => {
  return unpack(path) ?? grab(path);
});
/** Na dzwiek zamienia bajty modul audio, bo tylko on ma AudioContext. */
export const loadSound = loadBytes;
