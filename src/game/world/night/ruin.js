// Co zostaje z bandy, przez ktora przelecialo cialo: kawalki desek z nadrukiem, listwy i slupki. Wyrwe w samej bandzie wycina lit.js (BREACH), a miejsce i sile daje core/ragdoll.js.
// Kazdy kawalek ma tor policzony raz, z miejsca, z ktorego odpadl, wiec w powtorce wstecz deski wracaja na swoje miejsce.
import * as THREE from 'three';
import { G } from '../../../core/tuning.js';
import { halfWidth } from '../../../core/wreck.js';
import { disposeTree } from '../kit.js';
import { BREACH, lit } from './lit.js';

const PIECES = 90, PER_METRE = 7;
const hash = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

/** print: nadruk band, high: wysokosc bandy (m), long: m bandy na caly nadruk, share: jaka czesc obrazu w pionie zajmuje. */
export function createRuin({ hill, ground, masts, print, high, long, share }) {
  // jeden nierowny szesciokat, dla kazdego kawalka inaczej rozciagniety; cut mowi, z ktorego miejsca nadruku go wyrwano
  const shape = new THREE.Shape(); [[-0.5, -0.32], [-0.18, -0.5], [0.5, -0.38], [0.36, 0.06], [0.48, 0.5], [-0.3, 0.42]].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, steps: 1 }).translate(0, 0, -0.5), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 0.5, p.getY(i) + 0.5);
  const cut = new THREE.InstancedBufferAttribute(new Float32Array(PIECES * 4), 4); g.setAttribute('cut', cut);
  const material = lit(new THREE.MeshStandardMaterial({ map: print, roughness: 0.6 }), masts, { attrs: 'attribute vec4 cut;\n', shape: 'vMapUv = cut.xy + uv * cut.zw;' });
  const object = new THREE.InstancedMesh(g, material, PIECES); object.frustumCulled = false; object.castShadow = object.receiveShadow = true; object.count = 0; object.visible = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), flat = new THREE.Quaternion(), turn = new THREE.Quaternion(), axis = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), size = new THREE.Vector3(), start = new THREE.Quaternion();
  let shown = '', list = [];
  /** Ile metrow bandy jest od progu do x: tak samo liczy ja nadruk. */
  const along = (x) => { let s = 0; for (let a = 2.5; a < x; a += 1.5) s += Math.hypot(1.5, hill.surface(a + 1.5) - hill.surface(a)); return s; };
  function bear(b) {
    list = []; const from = along(b.x);
    for (let i = 0; i < PIECES; i++) {
      const [c, d, e, f, h, k, l] = [1, 2, 3, 4, 5, 6, 7].map((n) => hash(i * 3.17 + n * 11.3 + (b.x % 23))), x = b.x + (i / PER_METRE) * (b.going < 0 ? -1 : 1) - 0.8 + 0.5 * c, rail = i % 9 === 8, w = rail ? 0.8 + 0.9 * d : 0.22 + 0.75 * d * d, tall = rail ? 0.05 : 0.16 + 0.42 * e, y = rail ? high : tall / 2 + (high - tall) * f, z = b.side * halfWidth(hill, x);
      const push = b.v * (0.35 + 0.6 * h), ahead = b.speed * (0.12 + 0.4 * k), v = [ahead + (c - 0.5) * 3, 1 + b.v * (0.1 + 0.28 * l), b.side * push * (rail ? 0.5 : 1) * (d > 0.86 ? -0.35 : 1)], base = hill.surface(x) + y;
      let t = 0; while (t < 5) { t += 0.02; const X = x + v[0] * t, Z = z + v[2] * t; if (base + v[1] * t - (G * t * t) / 2 < ground.groundHeight(hill, X, Z) + 0.03) break; }
      const u = (from + (x - b.x) - w / 2) / long; cut.setXYZW(i, b.side > 0 ? -u : u, 1 - share + (share * (y - tall / 2)) / high, (b.side > 0 ? -w : w) / long, (share * tall) / high);
      list.push({ x, y: base, z, v, t, w, tall, thick: rail ? 0.05 : 0.018, axis: [d - 0.5, e - 0.5, f - 0.5], spin: (3 + 11 * h) * (c < 0.5 ? -1 : 1), yaw: c * 6.283, late: Math.abs(x - b.x) / Math.max(5, b.speed) });
    }
    cut.needsUpdate = true;
  }
  return {
    object, ready: null,
    update(dt, { frame: { fall } }) {
      const b = fall?.breach; object.visible = !!b;
      if (!b) { shown = ''; BREACH.value.x = 0; return; }
      BREACH.value.set(b.side, b.from, b.to, halfWidth(hill, b.x));
      const key = b.x.toFixed(3); if (key !== shown) { shown = key; bear(b); }
      let n = 0;
      for (const o of list) {
        if (o.x < b.from || o.x > b.to) { m.makeScale(0, 0, 0); object.setMatrixAt(n++, m); continue; }
        const t = Math.max(0, Math.min(o.t, b.age - o.late)), lay = Math.max(0, Math.min(1, (t - o.t + 0.12) / 0.12)), a = hill.floorSlope(o.x);
        at.set(o.x + o.v[0] * t, o.y + o.v[1] * t - (G * t * t) / 2, o.z + o.v[2] * t); start.setFromAxisAngle(up, 0); q.setFromAxisAngle(axis.set(...o.axis).normalize(), o.spin * t).multiply(start);
        if (lay) { flat.setFromAxisAngle(axis.set(0, 0, 1), -a).multiply(turn.setFromAxisAngle(up, o.yaw)).multiply(turn.setFromAxisAngle(axis.set(1, 0, 0), -Math.PI / 2)); q.slerp(flat, lay); at.y = Math.max(at.y, ground.groundHeight(hill, at.x, at.z) + 0.02); }
        object.setMatrixAt(n++, m.compose(at, q, size.set(o.w, o.tall, o.thick)));
      }
      object.count = n; object.instanceMatrix.needsUpdate = true;
    },
    dispose() { disposeTree(object); BREACH.value.x = 0; },
  };
}
