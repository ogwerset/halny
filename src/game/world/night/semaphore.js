// Semafor startowy przy belce, jak na prawdziwej skoczni: czarna skrzynka z trzema lampami, pod nia zegar z sekundami zielonego.
import * as THREE from 'three';
import { batch, canvasTexture } from './build.js';

const W = 128, H = 384, CELL = 104; // px tarczy; na lampe
const SPOT = { along: 1.7, up: 2.1, z: -1.6, turn: -0.5 }; // m od skoczka w dol rozbiegu, nad torem, za lewa scianka; obrot tak, zeby widzial i skoczek, i kamera z boku
const LAMPS = { red: ['#ff3a26', '#2a0a08'], yellow: ['#ffd21c', '#2a2208'], green: ['#3dff6e', '#08260f'] };
// cyfra z siedmiu kresek: gora, prawa gorna, prawa dolna, dol, lewa dolna, lewa gorna, srodek
const BARS = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];

function digit(g, n, x, y, w, h) {
  const t = 7, m = h / 2, at = [[t, 0, w - 2 * t, t], [w - t, t, t, m - 1.5 * t], [w - t, m + t / 2, t, m - 1.5 * t], [t, h - t, w - 2 * t, t], [0, m + t / 2, t, m - 1.5 * t], [0, t, t, m - 1.5 * t], [t, m - t / 2, w - 2 * t, t]];
  at.forEach(([a, b, c, d], i) => { g.fillStyle = BARS[n][i] === '1' ? '#ffb524' : '#1c1408'; g.fillRect(x + a, y + b, c, d); });
}
function draw(g, on, left) {
  g.fillStyle = '#050607'; g.fillRect(0, 0, W, H);
  Object.entries(LAMPS).forEach(([name, [bright, dark]], i) => {
    const x = W / 2, y = 8 + CELL * (i + 0.5) - 6, r = 40, lit = name === on, fill = g.createRadialGradient(x - 8, y - 10, 4, x, y, r);
    fill.addColorStop(0, lit ? '#ffffff' : '#3b3b3b'); fill.addColorStop(lit ? 0.4 : 0.15, lit ? bright : dark); fill.addColorStop(1, lit ? bright : dark);
    g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  });
  const n = left === null ? null : String(left).padStart(2, '0');
  [0, 1].forEach((i) => { if (n) digit(g, +n[i], 24 + i * 44, 320, 34, 54); else { g.fillStyle = '#1c1408'; g.fillRect(28 + i * 44, 344, 26, 7); } });
}

export function createSemaphore({ material }) {
  const object = new THREE.Group(), box = batch('#14171b'), high = 0.99, wide = 0.33;
  box.box([wide + 0.05, high + 0.06, 0.12], 0, 0, -0.065);
  for (let i = 0; i < 3; i++) box.box([wide - 0.05, 0.012, 0.13], 0, high / 2 - 0.035 - (CELL / H) * high * i, 0.06); // daszki nad lampami
  box.ink('#8d969e').tube([0, -0.4, -0.13], [0, -1.35, -0.13], 0.03, 8);
  const face = canvasTexture(W, H, (g) => draw(g, 'red', null)), glow = new THREE.MeshBasicMaterial({ map: face, toneMapped: false, color: new THREE.Color(2.6, 2.6, 2.6) });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), glow); front.position.z = 0.001;
  object.add(box.mesh(material), front);
  let shown = 'red';
  return {
    object,
    show({ on, left }) {
      if (`${on}${left}` === shown) return;
      shown = `${on}${left}`; draw(face.image.getContext('2d'), on, left); face.needsUpdate = true;
    },
    /** Stoi przy belce, wiec jedzie razem z nia. gate: { x, y, tilt } */
    place({ x, y, tilt }) { const c = Math.cos(tilt), s = Math.sin(tilt); object.position.set(x + c * SPOT.along, y - s * SPOT.along + SPOT.up, SPOT.z); object.rotation.y = SPOT.turn; },
  };
}
