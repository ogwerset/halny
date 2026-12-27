// Wysokosc terenu: jedyne zrodlo dla swiata, kamer i efektow. Bez Three.js, wiec dziala tez w testach.
import { clamp, lerp } from '../../core/hill.js';
import { halfWidth } from '../../core/wreck.js';
import { flatten, okolicaOf } from '../okolice.js';
import { siteOf } from '../sites.js';

export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Zleby i zebra na stromych zboczach, 0-1,75. */
const gullies = (x, z) => Math.abs(Math.sin(x * 0.041 + z * 0.012)) + 0.5 * Math.abs(Math.sin(x * 0.103 + 1.3 - z * 0.027)) + 0.25 * Math.abs(Math.sin(x * 0.23 + z * 0.05));
const bumps = (x, z) => Math.sin(x * 0.031 + z * 0.047) * 2.2 + Math.sin(x * 0.083 - z * 0.061) * 1.1 + Math.sin(z * 0.13 + x * 0.017) * 0.8;

/** Polowa szerokosci wyrownanego pasa: na rozbiegu stala, na zeskoku rosnie ku dolowi. */
export { halfWidth as slopeHalfWidth } from '../../core/wreck.js';
const slopeHalfWidth = halfWidth;

/** Przecinka: ile m od osi stoi pierwszy pien. Po stronie kamery, ktora jedzie wzdluz rozbiegu (+z), jest szersza, zeby miala gdzie sie cofnac. */
const EDGE = 5, LANE = { left: 13, right: 21 };
export const CLEAR = 1.5; // m od pierwszego pnia, najdalej tam cofa sie kamera
export const woodsFrom = (hill, x, side = 1) => (x < 2 ? (side > 0 ? LANE.right : LANE.left) : slopeHalfWidth(hill, x) + EDGE);

const lines = new WeakMap();
/** Grunt pod osia rozbiegu co metr od progu w tyl: prosty stok, a gdzie siegnalby toru, biegnie tuz pod nim. */
function behind(hill, i) {
  let line = lines.get(hill);
  if (!line) {
    const { lean, under } = siteOf(hill), long = Math.ceil(-hill.inrunAt(hill.maxU).x);
    line = Array.from({ length: long + 1 }, (_, k) => { const open = -hill.tableHeight - 1.5 * smooth(0, 14, k) + Math.max(0, k - 8) * lean; return k < 2 ? open : Math.min(open, hill.floor(-k) - under); });
    lines.set(hill, line);
  }
  const end = line.length - 1; if (i >= end) return line[end] + (i - end) * siteOf(hill).back;
  const k = Math.floor(i); return lerp(line[k], line[k + 1], i - k);
}

export function groundHeight(hill, x, z) {
  const site = siteOf(hill), side = Math.abs(z), edge = z < 0 ? site.left : site.right, base = x >= 0 ? hill.surface(Math.min(x, hill.endX)) : behind(hill, -x);
  const half = slopeHalfWidth(hill, x), far = side - half - edge.off;
  let y = base + smooth(0, edge.span, far) * (edge.rise + bumps(x, z) * site.bumps) + Math.max(0, far - 20) * edge.grow + (site.crag ? site.crag * (site.raw ? 1 - 0.8 * smooth(0, hill.endX, x) : 1) * smooth(4, 40, far) * (gullies(x, z) - 0.8) : 0);
  // stok, ktory z boku spada do doliny
  if (edge.drop) { const low = hill.flatY + (site.water ?? 0) - 4; if (y > low) y = lerp(y, low, edge.drop * smooth(0, edge.reach, far)); }
  // za wybiegiem srodek doliny zostaje plaski, bo z mocnym wiatrem da sie tam doleciec
  y += x > hill.flatX ? smooth(hill.endX - 26, hill.endX + 60, x) * smooth(half + 6, half + 50, side) * site.bowl : 0;
  return flatten(okolicaOf(hill).zones, hill.flatY, x, z, y); // place pod budynki i drogi
}
