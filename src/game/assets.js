// Ladowanie plikow z public/assets. Kazdy plik pobiera sie raz; modul sam prosi o swoje.
import * as THREE from 'three';

// w wersji jednoplikowej (tools/jeden-plik.mjs) pliki siedza w stronie, bo z dysku przegladarka ich nie pobierze
const url = (path) => window.__PLIKI?.[path] ?? `${import.meta.env.BASE_URL}assets/${path}`;
const cache = new Map();
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make().catch((e) => { cache.delete(key); throw new Error(`Nie wczytano ${key}`, { cause: e }); }));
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
  return packed ? loader.parseAsync(packed, '') : loader.loadAsync(url(path));
});

/** srgb: true dla kolorow, false dla normalnych i szorstkosci. repeat: ile razy powtorzyc w osi x i y. */
export function loadTexture(path, { srgb = true, repeat = null } = {}) {
  return once(`${path}|${srgb}|${repeat}`, async () => {
    const t = await new THREE.TextureLoader().loadAsync(url(path));
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.shared = true;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...[repeat, repeat].flat().slice(0, 2)); }
    return t;
  });
}

/** Surowe bajty. */
export const loadBytes = (path) => once(path, async () => {
  const packed = unpack(path); if (packed) return packed;
  const r = await fetch(url(path));
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.arrayBuffer();
});
/** Na dzwiek zamienia bajty modul audio, bo tylko on ma AudioContext. */
export const loadSound = loadBytes;
