// Kamery to czyste funkcje: stan skoczka -> pozycja, cel, kat widzenia. Wygladzanie jest wspolne.
import * as THREE from 'three';
import { clamp, lerp } from '../core/hill.js';
import { groundHeight } from './world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const dirOf = (f) => { const v = Math.hypot(f.vx, f.vy) || 1; return v > 2 ? [f.vx / v, f.vy / v] : [0.85, -0.5]; };

export const CAMERAS = [
  { id: 'chase', name: 'Za skoczkiem', stiff: 9, view(f) {
    const [dx, dy] = dirOf(f), air = f.phase === 'flight' ? 1 : 0;
    return { pos: V(f.x - dx * 6.4, f.y - dy * (6.4 - air * 1.8) + 2.5 + air * 0.2, 0.9 + air * 0.6), look: V(f.x + dx * 7, f.y + dy * 7 + 0.6, 0), fov: 62 + clamp(Math.hypot(f.vx, f.vy) - 15, 0, 18) * 0.7 };
  } },
  { id: 'tower', name: 'Wieża TV', stiff: 7, view(f, h) {
    // na gigantach stoi kilka wiez, realizator przelacza na najblizsza
    const count = Math.max(1, Math.round(h.n / 170)), gap = h.n / count, i = clamp(Math.floor(f.x / gap), 0, count - 1);
    const x = gap * (i + 0.55), pos = V(x, groundHeight(h, x, 40) + 13, 40), look = V(f.x + 1, f.y + 0.6, 0);
    return { pos, look, fov: clamp(760 / pos.distanceTo(look), 9, 46), fixed: true, cut: `t${i}` };
  } },
  { id: 'visor', name: 'Oczami skoczka', stiff: 30, view(f, h, head) {
    const [dx, dy] = dirOf(f);
    return { pos: V(head.x + 0.22, head.y + 0.1, head.z), look: V(head.x + dx * 12, head.y + dy * 12 - (f.phase === 'flight' ? 1.4 : 0), 0), fov: 86 };
  } },
  { id: 'runout', name: 'Z zeskoku', stiff: 6, view(f, h) {
    const x = h.flatX + 24, pos = V(x, h.flatY + 5, 11), look = V(f.x, f.y + 0.7, 0);
    return { pos, look, fov: clamp(1050 / pos.distanceTo(look), 8, 52), fixed: true };
  } },
  { id: 'drone', name: 'Dron z boku', stiff: 5, view(f, h) {
    const k = clamp(f.x / h.n, 0, 1);
    const y = Math.max(f.y + 2.4, groundHeight(h, f.x + 3, 11) + 1.6);
    return { pos: V(f.x + lerp(5, 1.5, k), y, lerp(9, 12, k)), look: V(f.x + 1.2, f.y + 0.3, 0), fov: 50 };
  } },
  { id: 'director', name: 'Reżyser', stiff: 8, view(f, h, head) {
    const cut = f.phase === 'gate' || f.x < -22 ? 0 : f.x < h.n * 0.3 ? 4 : f.phase === 'flight' && f.x < h.n * 0.72 ? 1 : 3;
    const v = CAMERAS[cut].view(f, h, head);
    return { ...v, cut: `${cut}${v.cut ?? ''}` };
  } },
];

export function createCameraRig(aspect) {
  const camera = new THREE.PerspectiveCamera(60, aspect, 0.08, 4000);
  const look = V(0, 0, 0);
  let index = 0, lastCut = null, shake = 0, snap = true;
  return {
    camera,
    get index() { return index; },
    get current() { return CAMERAS[index]; },
    select(i) { index = (i + CAMERAS.length) % CAMERAS.length; snap = true; },
    snap() { snap = true; },
    kick(v) { shake = Math.max(shake, v); },
    update(dt, f, hill, head) {
      const c = CAMERAS[index], v = c.view(f, hill, head);
      if (v.cut !== lastCut) { snap = true; lastCut = v.cut; }
      // Podazamy z wyprzedzeniem o predkosc, wiec wygladzanie nie zostaje w tyle za skoczkiem
      const k = snap ? 1 : 1 - Math.exp(-c.stiff * dt), lead = v.fixed ? 0 : 1;
      if (!snap && lead && !f.paused) { camera.position.x += f.vx * f.rate * dt; camera.position.y += f.vy * f.rate * dt; look.x += f.vx * f.rate * dt; look.y += f.vy * f.rate * dt; }
      camera.position.lerp(v.pos, v.fixed ? 1 : k);
      look.lerp(v.look, k);
      camera.fov += (v.fov - camera.fov) * (snap ? 1 : 1 - Math.exp(-5 * dt));
      const floor = groundHeight(hill, camera.position.x, camera.position.z) + 0.5;
      if (c.id !== 'visor' && f.x > 0 && camera.position.y < floor) camera.position.y = floor;
      shake *= Math.exp(-5 * dt);
      const t = performance.now() / 1000, buzz = shake + (c.id === 'visor' && f.phase === 'inrun' ? 0.012 : 0);
      camera.position.y += Math.sin(t * 61) * buzz; camera.position.z += Math.sin(t * 47) * buzz;
      camera.lookAt(look);
      camera.updateProjectionMatrix();
      snap = false;
    },
  };
}
