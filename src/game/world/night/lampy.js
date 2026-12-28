// Lampy ostrzegawcze na bandach Budowy Dzokerek, takie jak na objazdach: swiatlo biegnie nimi w dol zeskoku, a po skoku za punkt K migaja na zmiane obie strony.
import * as THREE from 'three';
import { lit } from './lit.js';

const GAP = 6, WAVE = 30; // m miedzy lampami i miedzy dwoma swiatlami, ktore biegna
/** Jak mocno swieci lampa: x: m od pierwszej, s: strona (-1, 1). party: skok byl za punkt K. Najwyzej 1,2 blysku na sekunde, zeby nie razilo. */
export function blask(x, s, t, party) {
  if (party) return Math.max(0, Math.sin(t * 7.5 + (s > 0 ? Math.PI : 0))) ** 0.6;
  const p = (((x / WAVE - t * 0.9) % 1) + 1) % 1; return 0.08 + 0.92 * Math.exp(-((1 - p) * 7)); // przod swiatla ostry, ogon gasnie
}

/** poles: zbior farb sceny, do ktorego trafiaja obudowy; up: wysokosc bandy. */
export function createLampy({ hill, ground, masts, poles, up }) {
  const spots = [], from = hill.xAt(hill.K * 0.5); for (let x = from; x < hill.endX; x += GAP) for (const s of [-1, 1]) spots.push([x, hill.surface(x) + up, s * (ground.slopeHalfWidth(hill, x) + 0.07), s]);
  poles.ink('#1a1b1d'); for (const [x, y, z] of spots) poles.box([0.2, 0.12, 0.11], x, y + 0.08, z);
  const g = new THREE.SphereGeometry(0.16, 10, 8).scale(1, 1, 0.55), light = new THREE.InstancedBufferAttribute(new Float32Array(spots.length), 1); g.setAttribute('shine', light);
  const lens = lit(new THREE.MeshStandardMaterial({ color: '#c63c00', roughness: 0.3 }), masts, { attrs: 'attribute float shine;\n', pass: 'varying float vShine;\n', vertex: 'vShine = shine;', glow: 'totalEmissiveRadiance += vec3(7., 1.25, .03) * vShine;', front: true, torn: true });
  const object = new THREE.InstancedMesh(g, lens, spots.length), m = new THREE.Matrix4(); spots.forEach(([x, y, z], i) => object.setMatrixAt(i, m.makeTranslation(x, y + 0.27, z))); object.frustumCulled = false;
  return { object, update(time, f) { const party = f.phase === 'outrun' && f.distance >= hill.K; spots.forEach(([x, , , s], i) => { light.array[i] = blask(x - from, s, time, party); }); light.needsUpdate = true; } };
}
