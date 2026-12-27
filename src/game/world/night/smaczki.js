// Serowe drobiazgi na wybiegu Hali Serowina: gomolka w wosku, ktora toczy sie za skoczkiem i na koniec kladzie sie jak moneta, oraz mysz, ktora przemyka z kawalkiem sera. Przy jednym skoku jest najwyzej jedno z nich (smaczek w game/maskotka.js). Wszystko wynika z klatki skoku, wiec w powtorce i w pokoju jest tak samo.
import * as THREE from 'three';
import { kolo, smaczek } from '../../maskotka.js';
import { brand } from '../../pismo.js';
import { canvasTexture } from './build.js';
import { lit } from './lit.js';
import { GLAB, MIAZSZ, SER, WOSK } from './ser.js';

const R = 0.52, THICK = 0.36, smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const LIE = [3.0, 5.4]; // s na zegarze spotkania: kiedy gomolka traci rownowage i kiedy juz lezy

/** Gomolka: gdzie jest i jak lezy. -> { x, z, roll, tilt, turn }: m, rad obrotu wokol osi, rad pochylenia (PI/2: lezy), rad kierunku */
export function toczy(f, t) {
  const back = 2.5 + 13 * (1 - smooth((f.landedT - 0.3) / 4.4)), x = f.x - back, z = -3.4 - 1.5 * smooth(back / 14) + 0.16 * Math.sin(f.landedT * 2.1) * smooth((back - 2.5) / 3), k = Math.min(1, Math.max(0, (t - LIE[0]) / (LIE[1] - LIE[0])));
  // jak moneta: im nizej lezy, tym szybciej obiega ja punkt styku
  const spin = k ? 9 * (1 - (1 - k) ** 0.45) : 0; return { x, z, roll: x / R, tilt: (Math.PI / 2) * k ** 1.7, turn: spin };
}

export function createSmaczki({ masts, on, piece, ball, plush, stageX }) {
  const object = new THREE.Group(), wax = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }), masts, { soft: true }), h = THICK / 2;
  // gomolka z wycietym klinem i napisem sponsora na wosku
  const wheel = new THREE.Group(), round = [[0, -h], [R - 0.09, -h], [R - 0.025, -h + 0.03], [R, -h + 0.1], [R, h - 0.1], [R - 0.025, h - 0.03], [R - 0.09, h], [0, h]].map((p) => new THREE.Vector2(...p)), open = 0.62, side = (a) => new THREE.PlaneGeometry(R - 0.02, THICK - 0.02).translate(R / 2 - 0.01, 0, 0).rotateY(a);
  const holes = [[0.16, 0.05, 0.045], [0.3, -0.07, 0.06], [0.4, 0.08, 0.035], [0.22, -0.1, 0.028]], dots = (a, s) => holes.map(([u, v, r]) => [new THREE.CircleGeometry(r, 16).rotateY(s < 0 ? Math.PI : 0).translate(u, v, s * 0.004).rotateY(a), GLAB]);
  const back = (g) => { const i = g.index.array; for (let n = 0; n < i.length; n += 3) [i[n], i[n + 1]] = [i[n + 1], i[n]]; g.computeVertexNormals(); return g; }, edge = -Math.PI / 2; // klin otwiera sie od osi x
  wheel.add(piece([[new THREE.LatheGeometry(round, 48, open, Math.PI * 2 - open), WOSK], [side(edge + open), MIAZSZ], [back(side(edge + open)), MIAZSZ], [side(edge), MIAZSZ], [back(side(edge)), MIAZSZ], ...dots(edge + open, -1), ...dots(edge + open, 1), ...dots(edge, 1), ...dots(edge, -1)], wax));
  const label = lit(new THREE.MeshStandardMaterial({ map: canvasTexture(256, 256, (g) => { g.clearRect(0, 0, 256, 256); brand(g, 'serowina', 128, 176, 190, 60, { ink: '#ffd84a', squeeze: 1 }); g.strokeStyle = '#ffd84a'; g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 118, 1.0, 5.9); g.stroke(); }, { written: true }), alphaTest: 0.4, roughness: 0.5 }), masts, { soft: true }); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8).rotateX(-Math.PI / 2 * s).translate(0, s * (h + 0.004), 0), label); wheel.add(o); }
  const lean = new THREE.Group(), heading = new THREE.Group(); lean.add(wheel); heading.add(lean); heading.visible = false; object.add(heading);
  // mysz z kawalkiem sera na grzbiecie
  const mouse = new THREE.Group(), body = piece([[ball(0.09, 0, 0.085, 0, 1.55, 0.95, 0.9), '#8d857b'], [ball(0.058, 0.145, 0.115, 0, 1.35, 0.95, 0.9), '#978f85'], [ball(0.012, 0.222, 0.112, 0, 1, 1, 1, 8), '#3a2320'], ...[-1, 1].flatMap((s) => [[ball(0.036, 0.112, 0.178, s * 0.048, 0.4, 1, 1, 12), '#c9988c'], [ball(0.0095, 0.186, 0.137, s * 0.033, 1, 1, 1, 8), '#120d0c']])], plush), tail = piece([[new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.12, 0.07, 0], [-0.22, 0.05, 0.02], [-0.32, 0.07, -0.02], [-0.42, 0.12, 0.01]].map((p) => new THREE.Vector3(...p))), 14, 0.0085, 6), '#c49a8e']], plush);
  const wedge = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.1, 0], [0.13, 0], [-0.1, 0.13]].map((p) => new THREE.Vector2(...p))), { depth: 0.1, bevelEnabled: false }).translate(0, 0.155, -0.05), feet = [-1, 1].flatMap((s) => [-1, 1].map((e) => { const o = piece([[ball(0.022, 0, 0, 0, 1.5, 0.7, 1, 8), '#c49a8e']], plush); o.userData = [e * 0.085, s * 0.05, e * s]; mouse.add(o); return o; }));
  mouse.add(body, tail, piece([[wedge, SER], [ball(0.018, 0.02, 0.19, 0.05, 1, 1, 0.25, 10), GLAB], [ball(0.024, -0.06, 0.21, 0.05, 1, 1, 0.25, 10), GLAB], [ball(0.02, -0.03, 0.18, -0.05, 1, 1, 0.25, 10), GLAB]], wax)); mouse.visible = false; object.add(mouse);
  /** Droga myszy: biegnie, staje slupka, rozglada sie i ucieka. -> [m od poczatku, jak bardzo biegnie] */
  const run = (t) => (t < 2 ? [2.4 * t, 1] : t < 3.7 ? [4.8, 0] : [4.8 + 3 * (t - 3.7), 1]);
  return {
    object,
    /** what, t: numer i zegar spotkania. */
    update(f, what, t, time) {
      heading.visible = kolo(f, what); if (heading.visible) {
        const { x, z, roll, tilt, turn } = toczy(f, t), y = on(x, z), slope = Math.atan2(on(x - 0.5, z) - on(x + 0.5, z), 1); heading.position.set(x, y, z); heading.rotation.set(0, turn, -slope * (1 - tilt / 1.571)); lean.rotation.set(tilt, 0, 0); // pochyla sie wokol krawedzi, na ktorej stoi
        wheel.position.set(0, R, 0); wheel.quaternion.setFromAxisAngle(AXLE, -roll).multiply(FLAT); lean.position.y = h * Math.sin(tilt);
      }
      const go = smaczek(f, what) === 'mysz' ? t - 5.2 : -1; mouse.visible = go > 0 && go < 7.4; if (mouse.visible) {
        const [d, fast] = run(go), x = stageX(f) + 6.4 - d, z = -6.9 + 0.5 * Math.sin(d * 0.8), sit = fast ? 0 : smooth((go - 2) / 0.18) * smooth((3.7 - go) / 0.18), hop = Math.abs(Math.sin(d * 9)) * 0.035 * fast; mouse.position.set(x, on(x, z) + hop, z); mouse.scale.setScalar(1.55); mouse.rotation.set(0, Math.PI + 0.35 * Math.cos(d * 0.8) + sit * 0.7 * Math.sin(go * 7), 0.75 * sit + 0.12 * Math.sin(d * 18) * fast); tail.rotation.y = 0.35 * Math.sin(time * (fast ? 14 : 3));
        for (const o of feet) { const [a, b, s] = o.userData; o.position.set(a + 0.045 * Math.sin(d * 18 + s) * fast, 0.015 + 0.02 * Math.max(0, Math.cos(d * 18 + s)) * fast, b); }
      }
    },
  };
}
const AXLE = new THREE.Vector3(0, 0, 1), FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
