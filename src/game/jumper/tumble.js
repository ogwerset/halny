// Wywrotka na ekranie: polozenia stawow z fizyki (core/ragdoll.js) zamienione na obroty kosci. Ruchu tu nie ma, jest tylko przelozenie.
import * as THREE from 'three';
import { INDEX, RADIUS } from '../../core/ragdoll.js';
import { SIDES } from './rig.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const BLEND = 0.16;    // s przejscia z ostatniej pozy lotu albo odjazdu
const BINDING = 0.92;  // m od tylu narty do wiazania

export function createTumble() {
  const m = new THREE.Matrix4(), x = V(), z = V(), a = V(), b = V(), d = V(), tmp = Q();
  let from = null, state = null, P = null;
  const at = (name, out = V()) => out.fromArray(P, INDEX[name] * 3);
  /** Obrot, w ktorym gora czlonu to `up`, a jego prawa strona lezy najblizej `right`. */
  const frame = (up, right, out) => { const y = up.clone().normalize(); x.crossVectors(y, right).normalize(); z.crossVectors(x, y); return out.setFromRotationMatrix(m.makeBasis(x, y, z)); };
  /** Najkrotszy obrot, ktory kieruje kosc z pozy stojacej w strone `to`, liczac od obrotu rodzica. */
  const swing = (rest, parent, to, out) => out.copy(tmp.setFromUnitVectors(a.copy(rest).normalize().applyQuaternion(parent), b.copy(to).normalize())).multiply(parent);
  return {
    reset() { from = null; state = null; },
    get active() { return !!state; },
    /** Ostatnia poza przed upadkiem, w osiach swiata i wzgledem punktu (f.x, f.y). */
    capture(root, body, f) {
      const turns = {}, places = {};
      for (const [k, q] of Object.entries(body.turns)) turns[k] = root.quaternion.clone().multiply(q);
      for (const [k, p] of Object.entries(body.places)) places[k] = p.clone().applyQuaternion(root.quaternion).add(root.position).sub(d.set(f.x, f.y, 0));
      from = { turns, places };
    },
    place(root, body, f, dt) {
      P = f.fall.points; state ??= { up: { L: null, R: null }, boot: { L: null, R: null } };
      root.quaternion.identity(); root.position.set(f.x, f.y, 0);
      const { rest } = body, turns = {}, places = {};
      const pelvis = at('pelvis'), neck = at('neck'), up = V().subVectors(neck, pelvis), hipLine = at('hipR').sub(at('hipL', a)), line = at('shoulderR').sub(at('shoulderL', a));
      turns.hips = frame(up, hipLine, Q()); turns.chest = frame(up, line, Q()); turns.spine = turns.hips.clone().slerp(turns.chest, 0.5);
      turns.head = frame(at('head').sub(neck).addScaledVector(up, 0.12), line, Q()); turns.neck = turns.chest.clone().slerp(turns.head, 0.5);
      places.hips = pelvis;
      for (const [s] of SIDES) {
        const shoulder = at(`shoulder${s}`), elbow = at(`elbow${s}`), hand = at(`hand${s}`), hip = at(`hip${s}`), knee = at(`knee${s}`), ankle = at(`ankle${s}`), tail = at(`tail${s}`), tip = at(`tip${s}`);
        turns[`shoulder_${s}`] = turns.chest;
        turns[`upperarm_${s}`] = swing(rest.upperarm[s], turns.chest, d.subVectors(elbow, shoulder), Q());
        turns[`forearm_${s}`] = turns[`hand_${s}`] = swing(rest.forearm[s], turns[`upperarm_${s}`], d.subVectors(hand, elbow), Q());
        const leg = body.legFrom(s, hip, knee, ankle, V(1).applyQuaternion(turns.hips));
        turns[`thigh_${s}`] = leg.thigh; turns[`shin_${s}`] = leg.shin;
        const along = V().subVectors(tip, tail).normalize(), free = f.fall.free[s === 'L' ? 0 : 1], under = tail.clone().addScaledVector(along, BINDING);
        // wpieta narta trzyma spod w strone buta, wolna pamieta, jak lezala, i kladzie sie plasko na stoku
        const normal = V(Math.sin(f.slope), Math.cos(f.slope), 0), side = free ? (state.up[s] ??= normal.clone()) : (state.up[s] ??= V()).subVectors(ankle, under);
        if (free) side.lerp(normal, Math.min(1, dt * 6));
        side.addScaledVector(along, -side.dot(along)); if (side.lengthSq() < 1e-6) side.copy(normal); side.normalize();
        const ski = Q().setFromRotationMatrix(m.makeBasis(along, side, V().crossVectors(along, side)));
        const loose = frame(d.subVectors(knee, ankle), leg.hinge, Q()), boot = (state.boot[s] ??= ski.clone()); if (free) boot.slerp(loose, Math.min(1, dt * 14)); else boot.copy(ski);
        turns[`ski_${s}_3`] = ski; turns[`foot_${s}`] = turns[`toe_${s}`] = boot.clone();
        under.addScaledVector(side, -RADIUS[INDEX[`tail${s}`]]); places[`ski_${s}_3`] = body.skiPlace(s, ski, under);
      }
      const k = from ? smooth(f.fall.t / BLEND) : 1;
      if (k < 1) {
        for (const n in turns) if (from.turns[n]) turns[n] = from.turns[n].clone().slerp(turns[n], k);
        for (const n in places) places[n] = from.places[n].clone().lerp(places[n], k);
      } else from = null;
      body.show(turns, places);
    },
  };
}
