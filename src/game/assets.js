// Ladowanie plikow z public/assets. Kazdy plik pobiera sie raz; modul sam prosi o swoje.
import * as THREE from 'three';

const url = (path) => `${import.meta.env.BASE_URL}assets/${path}`;
const cache = new Map();
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make().catch((e) => { cache.delete(key); throw new Error(`Nie wczytano ${key}`, { cause: e }); }));
  return cache.get(key);
};

let gltf = null;
async function gltfLoader() {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/libs/meshopt_decoder.module.js')]);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
}

/** -> { scene, animations }. Wynik jest wspolny: kto go zmienia, najpierw robi kopie. */
export const loadModel = (path) => once(path, async () => (await (gltf ??= gltfLoader())).loadAsync(url(path)));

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
