// Ladowanie plikow z public/assets. Kazdy plik pobiera sie raz; modul sam prosi o swoje.
import * as THREE from 'three';

// w wersji jednoplikowej (tools/jeden-plik.mjs) pliki siedza w stronie, bo z dysku przegladarka ich nie pobierze
const url = (path) => window.__PLIKI?.[path] ?? `${import.meta.env.BASE_URL}assets/${path}`;
const cache = new Map();
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make().catch((e) => { cache.delete(key); throw new Error(`Nie wczytano ${key}`, { cause: e }); }));
  return cache.get(key);
};

let gltf = null;
async function gltfLoader() {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  return new GLTFLoader();
}

/** -> { scene, animations }. Wynik jest wspolny: kto go zmienia, najpierw robi kopie. */
export const loadModel = (path) => once(path, async () => {
  const loader = await (gltf ??= gltfLoader()), packed = window.__PLIKI?.[path];
  if (!packed) return loader.loadAsync(url(path));
  // bez fetch(): strona z wlasna polityka bezpieczenstwa potrafi go zablokowac nawet dla danych, ktore ma w sobie
  const text = atob(packed.slice(packed.indexOf(',') + 1)), bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return loader.parseAsync(bytes.buffer, '');
});

/** srgb: true dla kolorow, false dla normalnych i szorstkosci. repeat: ile razy powtorzyc w osi x i y. */
export function loadTexture(path, { srgb = true, repeat = null } = {}) {
  return once(`${path}|${srgb}|${repeat}`, async () => {
    const t = await new THREE.TextureLoader().loadAsync(url(path));
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...[repeat, repeat].flat().slice(0, 2)); }
    return t;
  });
}

/** Surowe bajty; na dzwiek zamienia je modul audio, bo tylko on ma AudioContext. */
export const loadSound = (path) => once(path, async () => {
  const r = await fetch(url(path));
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.arrayBuffer();
});
