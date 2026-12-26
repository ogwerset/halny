// Wywrotka na ekranie: polozenia i obroty czesci ciala z fizyki (core/ragdoll.js) przelozone na kosci. Ruchu tu nie ma.
import * as THREE from 'three';
import { INDEX, PARTS } from '../../core/ragdoll.js';
import { SIDES } from './rig.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const NONE = Q(); const BLEND = 0.18;    // s przejscia z ostatniej pozy lotu albo odjazdu
const AT = Object.fromEntries(PARTS.map((n, i) => [n, i * 4]));

export function createTumble() {
  const d = V(); let from = null, active = false;
  return {
    reset() { from = null; active = false; },
    get active() { return active; },
    /** Ostatnia poza przed upadkiem, w osiach swiata i wzgledem punktu (f.x, f.y). */
    capture(root, body, f) {
      const turns = {}, places = {};
      for (const [k, q] of Object.entries(body.turns)) turns[k] = root.quaternion.clone().multiply(q);
      for (const [k, p] of Object.entries(body.places)) places[k] = p.clone().applyQuaternion(root.quaternion).add(root.position).sub(d.set(f.x, f.y, 0));
      from = { turns, places };
    },
    place(root, body, f) {
      active = true; root.quaternion.identity(); root.position.set(f.x, f.y, 0);
      const part = (name) => Q().fromArray(f.fall.turns, AT[name]).normalize(), at = (name) => V().fromArray(f.fall.points, INDEX[name] * 3);
      const turns = { hips: part('hips'), chest: part('chest'), head: part('head') }, places = { hips: at('pelvis') };
      turns.spine = turns.hips.clone().slerp(turns.chest, 0.5); turns.neck = turns.chest.clone().slerp(turns.head, 0.5);
      for (const [s, k] of SIDES) {
        const ski = part(`ski_${s}`), under = at(`ski${s}`), tied = !f.fall.free[k < 0 ? 0 : 1];
        turns[`upperarm_${s}`] = part(`upperarm_${s}`); turns[`forearm_${s}`] = turns[`hand_${s}`] = part(`forearm_${s}`);
        turns[`thigh_${s}`] = part(`thigh_${s}`); turns[`shin_${s}`] = part(`shin_${s}`); turns[`foot_${s}`] = part(`foot_${s}`); turns[`toe_${s}`] = tied ? ski : turns[`foot_${s}`]; turns[`ski_${s}_3`] = ski;
        places[`ski_${s}_3`] = body.skiPlace(s, ski, under); body.bent(s, at(`hip${s}`), at(`knee${s}`), at(`ankle${s}`));
      }
      const k = from ? smooth(f.fall.t / BLEND) : 1;
      if (k < 1) { // gasnie roznica miedzy ostatnia poza a cialem z pierwszej klatki upadku; mieszanie samych poz przeskakiwalo na druga strone, gdy reka obrocila sie o ponad pol obrotu
        if (!from.off) { from.off = {}; from.gap = {}; for (const n in turns) if (from.turns[n]) from.off[n] = from.turns[n].clone().multiply(turns[n].clone().invert()); for (const n in places) if (from.places[n]) from.gap[n] = from.places[n].clone().sub(places[n]); }
        for (const n in from.off) turns[n] = NONE.clone().slerp(from.off[n], 1 - k).multiply(turns[n]);
        for (const n in from.gap) places[n].addScaledVector(from.gap[n], 1 - k);
      } else from = null;
      body.show(turns, places, f.ski);
    },
  };
}
