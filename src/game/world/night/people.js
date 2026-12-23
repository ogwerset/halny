// Ludzie: publicznosc na trybunach, obsluga i trenerzy przy bandach. Rysowani w kodzie, zimowe kurtki, bez twarzy z bliska.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';
import { canvasTexture } from './build.js';
import { sprites } from './sprites.js';

const PACKED = 19; // osob na metr trybuny
const COLS = 8, W = 96, H = 224, ROWS = 2;
const COATS = ['#14161b', '#1b2230', '#23262b', '#2c1518', '#17251f', '#30343a', '#101d33', '#3a2a18', '#5a1a1c', '#1d3b5a', '#3b3f45', '#c9ccce', '#a8322a', '#0f1115', '#c77a1e', '#2f5f9e'];
const HATS = ['#0d0f12', '#8d1f22', '#d7d9db', '#1b2b4a', '#2a2d31', '#c9b13a', '#3a3d42', '#712327'];

/** Jedna postac od tylu albo bokiem: nogi, dluga kurtka, rece w kieszeniach, czapka. */
function person(g, x, y, i, rnd) {
  const cx = x + W / 2, foot = y + H - 3, coat = COATS[i % COATS.length], lean = rnd(-3, 3), wide = rnd(0.9, 1.12);
  const blob = (color, draw) => { g.fillStyle = color; g.beginPath(); draw(); g.fill(); };
  for (const s of [-1, 1]) blob(rnd(0, 1) < 0.5 ? '#111317' : '#1a1f29', () => g.roundRect(cx + s * 10 * wide - 9, foot - 92, 18, 90, 6));
  for (const s of [-1, 1]) blob('#08090b', () => g.roundRect(cx + s * 11 * wide - 11, foot - 13, 22, 13, 5));
  blob(coat, () => { g.moveTo(cx - 17 * wide + lean, foot - 176); g.quadraticCurveTo(cx - 33 * wide, foot - 168, cx - 31 * wide, foot - 120); g.lineTo(cx - 25 * wide, foot - 74); g.lineTo(cx + 25 * wide, foot - 74); g.lineTo(cx + 31 * wide, foot - 120); g.quadraticCurveTo(cx + 33 * wide, foot - 168, cx + 17 * wide + lean, foot - 176); });
  g.globalAlpha = 0.35; for (const s of [-1, 1]) blob('#000', () => g.roundRect(cx + s * 22 * wide - 2, foot - 156, 3.5, 66, 2)); g.globalAlpha = 1;
  for (let k = 0; k < 4; k++) { g.globalAlpha = 0.16; blob('#000', () => g.rect(cx - 29, foot - 158 + k * 21, 58, 3)); } g.globalAlpha = 1;
  if (i % 5 === 1) blob('#c9ced2', () => g.rect(cx - 27, foot - 112, 54, 6));
  if (i % 7 === 3) blob(HATS[(i * 3) % HATS.length], () => g.roundRect(cx - 14 + lean, foot - 184, 28, 14, 6));
  blob('#9a7460', () => g.ellipse(cx + lean, foot - 191, 11.5, 14, 0, 0, 7));
  blob(HATS[(i * 5 + 2) % HATS.length], () => { g.ellipse(cx + lean, foot - 197, 13.5, 13, 0, Math.PI, 0); g.rect(cx + lean - 13.5, foot - 198, 27, 7); });
}

export function createNightPeople({ hill, anchors, ground, rng, masts, quality, look }) {
  const rnd = (a, b) => rng.range(a, b), spots = [], kinds = [];
  const add = (x, y, z) => { spots.push(x, y, z, rnd(0, 97)); kinds.push(rng.int(0, ROWS - 1), rnd(0.93, 1.07), rng.next() < 0.5 ? -1 : 1, rnd(0.8, 1.15)); };
  // przy bandach: trenerzy przy progu, obsluga wzdluz zeskoku, wiecej ludzi nizej
  const along = (x, z, n, spread) => { for (let i = 0; i < n; i++) { const px = x + rnd(-spread, spread), pz = z + Math.sign(z) * rnd(0, 1.6); add(px, ground.groundHeight(hill, px, pz), pz); } };
  for (const s of [-1, 1]) {
    for (let x = 14; x < hill.flatX - 12; x += rnd(7, 15)) along(x, s * (ground.slopeHalfWidth(hill, x) + 1.1), rng.int(1, 4), 2.2);
  }
  const workers = spots.length / 4;
  for (const st of anchors.stands) { const s = Math.sign(st.z); for (let i = 0, n = Math.min(2600, st.length * PACKED); i < n; i++) { const row = rng.int(0, STAND.rows - 1); add(rnd(st.x - st.length / 2, st.x + st.length / 2), st.y + STAND.base + row * STAND.rise, st.z + s * (1 + row * STAND.depth)); } }

  const paint = (draw, srgb) => { const t = canvasTexture(W * COLS, H * ROWS, draw); if (!srgb) t.colorSpace = THREE.NoColorSpace; return { value: t }; };
  const color = paint((g) => { for (let i = 0; i < COLS * ROWS; i++) person(g, (i % COLS) * W, Math.floor(i / COLS) * H, i, rnd); }, true);
  // wypuklosc: srodek postaci patrzy na kamere, brzegi na boki; dol ciemniejszy
  const normal = paint((g) => { for (let i = 0; i < COLS * ROWS; i++) { const x = (i % COLS) * W, y = Math.floor(i / COLS) * H, k = g.createLinearGradient(x + 14, 0, x + W - 14, 0); k.addColorStop(0, 'rgb(20,140,215)'); k.addColorStop(0.5, 'rgb(128,140,235)'); k.addColorStop(1, 'rgb(236,140,215)'); g.fillStyle = k; g.fillRect(x, y, W, H); const d = g.createLinearGradient(0, y, 0, y + H); d.addColorStop(0.5, 'rgba(128,120,0,0)'); d.addColorStop(1, 'rgba(128,120,0,.5)'); g.fillStyle = d; g.fillRect(x, y, W, H); } }, false);
  const crowd = sprites({ masts, spots, kinds, sizes: Array.from({ length: ROWS }, () => ({ width: 1.82 * (W / H), height: 1.82 })), cols: COLS, color, normal, people: true, ambient: look.ambient });
  const setQuality = (q) => { crowd.geometry.instanceCount = q === 'high' ? spots.length / 4 : workers + (spots.length / 4 - workers) * 0.55; crowd.setQuality(q); };
  setQuality(quality);
  return {
    object: crowd.object, setQuality,
    update(dt, { time, excitement }) { crowd.uniforms.uTime.value = time; crowd.uniforms.uJump.value = excitement * 0.28; },
    dispose() { color.value.dispose(); normal.value.dispose(); disposeTree(crowd.object); },
  };
}
export const STAND = { rows: 14, rise: 0.42, depth: 0.85, base: 1.1 };
