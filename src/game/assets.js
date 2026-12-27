// Ladowanie plikow z public/assets. Kazdy plik pobiera sie raz; modul sam prosi o swoje.
import * as THREE from 'three';

// w wersji jednoplikowej (tools/jeden-plik.mjs) pliki siedza w stronie, bo z dysku przegladarka ich nie pobierze
const url = (path) => window.__PLIKI?.[path] ?? `${import.meta.env.BASE_URL}assets/${path}`;
const cache = new Map();
/** Rozmiary plikow w bajtach (vite.config.js) i ile z kazdego juz przyszlo, 0-1. Dzwieki doczytuja sie w tle i nikt na nie nie czeka. */
const SIZE = typeof __ROZMIARY__ === 'undefined' ? {} : __ROZMIARY__, came = new Map();
const note = (path, part) => { if (!path.startsWith('dzwiek/')) came.set(path, part); };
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

/** -> { scene, animations }. Wynik jest wspolny: kto go zmienia, najpierw robi kopie. */
export const loadModel = (path) => once(path, async () => {
  const loader = await (gltf ??= gltfLoader()), packed = unpack(path);
  return loader.parseAsync(packed ?? await grab(path), '');
});

/** srgb: true dla kolorow, false dla normalnych i szorstkosci. repeat: ile razy powtorzyc w osi x i y. */
export function loadTexture(path, { srgb = true, repeat = null } = {}) {
  return once(`${path}|${srgb}|${repeat}`, async () => {
    const own = !window.__PLIKI && URL.createObjectURL(new Blob([await grab(path)])), t = await new THREE.TextureLoader().loadAsync(own || url(path)); if (own) URL.revokeObjectURL(own);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.shared = true;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...[repeat, repeat].flat().slice(0, 2)); }
    return t;
  });
}

/** Surowe bajty. */
export const loadBytes = (path) => once(path, async () => {
  return unpack(path) ?? grab(path);
});
/** Na dzwiek zamienia bajty modul audio, bo tylko on ma AudioContext. */
export const loadSound = loadBytes;
