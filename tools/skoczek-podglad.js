// Podglad modelu dla Adama: jeden plik HTML z modelem w srodku. Sklada go tools/podglad.mjs.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { dress } from '../src/game/jumper/graphics.js';
import { createBody } from '../src/game/jumper/body.js';
import { POSES } from '../src/game/jumper/poses.js';
import { createRig } from '../src/game/jumper/rig.js';
import { createRender, skyLight } from '../src/game/render.js';

const NAMES = { stoi: 'Stoi', luz: 'Po skoku', dojazd: 'Dojazd', wybicie: 'Wybicie', lot: 'Lot', dwieNogi: 'Dwie nogi', telemark: 'Telemark' };
const canvas = document.querySelector('#c'), nav = document.querySelector('nav'), view = createRender(canvas);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.05, 100), controls = new OrbitControls(camera, canvas);
scene.background = new THREE.Color('#9fb0c4');
const sun = new THREE.DirectionalLight('#fff2e0', 2.2), floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#e9eef4', roughness: 0.95 }));
sun.position.set(3, 4.4, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01;
Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.1, far: 14 });
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
scene.add(new THREE.HemisphereLight('#dfeaff', '#b9c0cc', 0.15), sun, floor);
scene.environment = skyLight(view.renderer); scene.environmentIntensity = 0.6;
camera.position.set(4.2, 1.7, 3.4); controls.target.set(0.1, 0.95, 0); controls.enableDamping = true; controls.minDistance = 0.8; controls.maxDistance = 12;

const bytes = Uint8Array.from(atob(__GLB__), (c) => c.charCodeAt(0));
new GLTFLoader().parseAsync(bytes.buffer, '').then(({ scene: model }) => {
  dress(model, { number: 47 });
  const body = createBody(createRig(model));
  scene.add(model);
  const show = (name) => { body.pose(POSES[name], name === 'lot' ? 6 : 0); model.position.y = name === 'lot' ? 0.6 : 0; controls.target.y = name === 'dojazd' ? 0.65 : name === 'lot' ? 1.2 : 0.95; for (const b of nav.children) b.setAttribute('aria-pressed', b.dataset.pose === name); };
  for (const [key, label] of Object.entries(NAMES)) { const b = document.createElement('button'); b.textContent = label; b.dataset.pose = key; b.onclick = () => show(key); nav.append(b); }
  show('stoi'); window.__ready = true;
});
const fit = () => { view.resize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', fit); fit();
(function loop() { requestAnimationFrame(loop); controls.update(); view.renderer.render(scene, camera); })();
