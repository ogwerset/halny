// Kamery to czyste funkcje: migawka skoku -> pozycja, cel, kat widzenia. Wygladzanie jest wspolne.
import * as THREE from 'three';
import { clamp, lerp } from '../core/hill.js';
import { groundHeight } from './world/ground.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const dirOf = (f) => { const v = Math.hypot(f.vx, f.vy) || 1; return v > 2 ? [f.vx / v, f.vy / v] : [0.85, -0.5]; };

export const CAMERAS = [
  { id: 'chase', name: 'Za skoczkiem', stiff: 9, view(f) {
    const [dx, dy] = dirOf(f), air = f.phase === 'flight' ? 1 : 0;
    return { pos: V(f.x - dx * 6.4, f.y - dy * (6.4 - air * 1.8) + 2.5 + air * 0.2, 0.9 + air * 0.6), look: V(f.x + dx * 7, f.y + dy * 7 + 0.6, 0), fov: 62 + clamp(Math.hypot(f.vx, f.vy) - 15, 0, 18) * 0.7 };
  } },
  { id: 'tower', name: 'Wieża TV', stiff: 7, view(f, h, { tv }) {
    const i = clamp(Math.floor((f.x / h.n) * tv.length), 0, tv.length - 1), pos = V(tv[i].x, tv[i].y, tv[i].z), look = V(f.x + 1, f.y + 0.6, 0);
    return { pos, look, fov: clamp(760 / pos.distanceTo(look), 9, 46), fixed: true, cut: `t${i}` };
  } },
  { id: 'visor', name: 'Oczami skoczka', stiff: 30, view(f, h, anchors, head) {
    const [dx, dy] = dirOf(f);
    return { pos: V(head.x + 0.22, head.y + 0.1, head.z), look: V(head.x + dx * 12, head.y + dy * 12 - (f.phase === 'flight' ? 1.4 : 0), 0), fov: 86 };
  } },
  { id: 'runout', name: 'Z zeskoku', stiff: 6, view(f, h, { outrun }) {
    const pos = V(outrun.x, outrun.y + 5, 11), look = V(f.x, f.y + 0.7, 0);
    return { pos, look, fov: clamp(1050 / pos.distanceTo(look), 8, 52), fixed: true };
  } },
  { id: 'drone', name: 'Dron z boku', stiff: 5, view(f, h) {
    const k = clamp(f.x / h.n, 0, 1);
    const y = Math.max(f.y + 2.4, groundHeight(h, f.x + 3, 11) + 1.6);
    return { pos: V(f.x + lerp(5, 1.5, k), y, lerp(9, 12, k)), look: V(f.x + 1.2, f.y + 0.3, 0), fov: 50 };
  } },
  { id: 'director', name: 'Reżyser', stiff: 8, view(f, h, anchors, head) {
    // chory wiatr: wysoko nad skocznia z boku i z gory, zeby bylo widac, jak daleko jest ziemia
    if (f.phase === 'flight' && f.height > Math.max(14, h.HS * 0.07)) return { pos: V(f.x - 7, f.y + 4.5, 6), look: V(f.x + 5, f.y - 2.6, 0), fov: 62, cut: 'high' };
    const cut = f.phase === 'gate' || f.x < -22 || f.x > anchors.outrun.x - 25 ? 0 : f.x < h.n * 0.3 ? 4 : f.phase === 'flight' && f.x < h.n * 0.72 ? 1 : 3;
    const v = CAMERAS[cut].view(f, h, anchors, head);
    return { ...v, cut: `${cut}${v.cut ?? ''}` };
  } },
];

export function createCameraRig(aspect) {
  const camera = new THREE.PerspectiveCamera(60, aspect, 0.08, 4000);
  const look = V(0, 0, 0), last = V(0, 0, 0);
  let index = 0, lastCut = null, shake = 0, snap = true, fell = false;
  return {
    camera,
    get index() { return index; },
    get current() { return CAMERAS[index]; },
    select(i) { index = (i + CAMERAS.length) % CAMERAS.length; snap = true; },
    snap() { snap = true; },
    kick(v) { shake = Math.max(shake, v); },
    event(ev) {
      if (ev.type === 'release') fell = false;
      if (ev.type === 'fall') fell = true;
      if (ev.type === 'touchdown') this.kick(fell ? 0.5 : 0.12 + ev.impact * 0.04);
    },
    update(dt, f, hill, anchors, head) {
      const c = CAMERAS[index], v = c.view(f, hill, anchors, head);
      if (v.cut !== lastCut) { snap = true; lastCut = v.cut; }
      const k = snap ? 1 : 1 - Math.exp(-c.stiff * dt);
      // Kamera najpierw przesuwa sie razem ze skoczkiem, wiec wygladzanie nie zostaje za nim w tyle
      if (!snap && !v.fixed) { const dx = f.x - last.x, dy = f.y - last.y; camera.position.x += dx; camera.position.y += dy; look.x += dx; look.y += dy; }
      last.set(f.x, f.y, 0);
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
