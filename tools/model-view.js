// Podglad modelu w tym samym rendererze, co gra. Uruchamia go tools/model.mjs.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { loadTexture } from '../src/game/assets.js';
import { createRender, skyLight } from '../src/game/render.js';
import { createBody } from '../src/game/jumper/body.js';
import { POSES } from '../src/game/jumper/poses.js';
import { createFolds } from '../src/game/jumper/folds.js';
import { createRig } from '../src/game/jumper/rig.js';
import { dress } from '../src/game/jumper/graphics.js';

const canvas = document.querySelector('#c'), view = createRender(canvas);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.05, 100);
scene.background = new THREE.Color('#9fb0c4');
const sky = new THREE.HemisphereLight('#dfeaff', '#b9c0cc', 0.15), sun = new THREE.DirectionalLight('#fff2e0', 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01;
Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.1, far: 12 });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#e9eef4', roughness: 0.95 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
scene.add(sky, sun, sun.target, floor); scene.environment = skyLight(view.renderer); scene.environmentIntensity = 0.6;
let model = null, body = null, folds = null;
window.__model = {
  /** clay: cala figura z szarej gliny, do porownania samej bryly */
  async load(url, clay = false) {
    if (model) scene.remove(model);
    ({ scene: model } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url));
    const sheets = await Promise.all(['lot', 'dojazd', 'telemark'].map(async (n) => [n, await loadTexture(`skoczek/faldy-${n}.webp`, { srgb: false })]));
    dress(model, { number: 47 }, Object.fromEntries(sheets));
    if (clay) { const m = new THREE.MeshStandardMaterial({ color: '#a9adb3', roughness: 0.75 }); model.traverse((o) => { if (o.isMesh) o.material = m; }); }
    const rig = createRig(model); body = createBody(rig); folds = createFolds(model, rig, body); body.pose(POSES.stoi); folds.update(); scene.add(model);
    return model;
  },
  get model() { return model; }, scene, THREE,
  /** az: kat kamery (0 = z przodu, 90 = z prawej strony skoczka), el: w gore, at: cel, r: odleglosc */
  shot({ pose: name = null, w = 500, h = 900, az = 0, el = 6, r = 4.4, at = [0, 0.95, 0], fov = 26, light = 40, ground = true }) {
    if (name) { body.pose(POSES[name], name === 'lot' ? 6 : 0); folds.update(); }
    view.resize(w, h); camera.aspect = w / h; camera.fov = fov;
    const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180, t = new THREE.Vector3(...at);
    camera.position.set(t.x + r * Math.cos(e) * Math.cos(a), t.y + r * Math.sin(e), t.z + r * Math.cos(e) * Math.sin(a));
    camera.lookAt(t); camera.updateProjectionMatrix();
    const b = ((az + light) * Math.PI) / 180;
    sun.target.position.copy(t); sun.position.set(t.x + 4 * Math.cos(b), t.y + 4.4, t.z + 4 * Math.sin(b)); floor.visible = ground;
    view.renderer.render(scene, camera);
  },
};
window.__ready = true;
