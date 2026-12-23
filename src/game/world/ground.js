// Wysokosc terenu: jedyne zrodlo dla swiata, kamer i efektow. Bez Three.js, wiec dziala tez w testach.
import { clamp, lerp } from '../../core/hill.js';

export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bumps = (x, z) => Math.sin(x * 0.031 + z * 0.047) * 2.2 + Math.sin(x * 0.083 - z * 0.061) * 1.1 + Math.sin(z * 0.13 + x * 0.017) * 0.8;

/** Polowa szerokosci wyrownanego pasa: na rozbiegu stala, na zeskoku rosnie ku dolowi. */
export const slopeHalfWidth = (hill, x) => (x > 0 ? lerp(8, 17, smooth(0, hill.flatX, x)) : 5);

export function groundHeight(hill, x, z) {
  const side = Math.abs(z);
  let base;
  if (x >= 0) base = hill.surface(Math.min(x, hill.endX));
  else base = -hill.tableHeight - 1.5 * smooth(0, 14, -x) + Math.max(0, -x - 8) * 0.36;
  const half = slopeHalfWidth(hill, x);
  const out = smooth(half, half + 26, side);
  const bank = out * (4 + bumps(x, z)) + Math.max(0, side - half - 20) * 0.2;
  // za wybiegiem srodek doliny zostaje plaski, bo z chorym wiatrem da sie tam doleciec
  const bowl = x > hill.flatX ? smooth(hill.endX - 26, hill.endX + 60, x) * smooth(half + 6, half + 50, side) * 16 : 0;
  return base + bank + bowl;
}
