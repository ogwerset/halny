// Wywrotka: przewracanie sie calej figury, dopilnowanie, zeby nic nie wchodzilo pod snieg, i narty, ktore wypinaja sie i jada dalej same.
import * as THREE from 'three';
import { SKI } from './body.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const TURN = 2 * Math.PI;
const CENTRE = 0.86; // m, wysokosc srodka ciezkosci stojacego skoczka: po torze z fizyki leci srodek ciala, nie stopy
const FREE = 0.12;   // s od uderzenia do wypiecia nart
// Punkty ciala z pozy stojacej i ich promienie
const TOUCH = [['head', V(-0.01, 1.74, 0), 0.13], ['chest', V(0, 1.4, 0), 0.13], ['hips', V(-0.03, 0.98, 0), 0.13],
  ...['L', 'R'].flatMap((s) => { const z = s === 'L' ? -1 : 1; return [[`upperarm_${s}`, V(-0.014, 1.493, 0.198 * z), 0.07], [`forearm_${s}`, V(-0.014, 1.256, 0.362 * z), 0.05], [`hand_${s}`, V(0.02, 0.96, 0.55 * z), 0.05],
    [`shin_${s}`, V(0.012, 0.552, 0.108 * z), 0.07], [`foot_${s}`, V(-0.06, 0.09, 0.12 * z), 0.04], [`toe_${s}`, V(0.2, 0.09, 0.12 * z), 0.04]]; })];

export function createTumble() {
  const q = new THREE.Quaternion(), at = V(), com = V(), loose = { L: null, R: null };
  let hill = null, turned = null, carry = 0, bank = 0; // carry: obrot, z ktorym cialo uderzylo w snieg; fizyka liczy na sniegu od zera
  /** Najglebszy punkt figury pod stokiem w okolicy; minus = ile brakuje do sniegu. */
  function deepest(root, body, f, skis) {
    const fall = Math.tan(f.slope), ground = f.y - (f.phase === 'flight' ? f.height : 0);
    let deep = -9;
    const test = (p, r) => { p.applyQuaternion(root.quaternion).add(root.position); deep = Math.max(deep, (ground - fall * (p.x - f.x) - p.y) * Math.cos(f.slope) + r); };
    for (const [bone, rest, r] of TOUCH) test(body.point(bone, rest, at), r);
    if (skis) for (const l of body.legs) for (const x of [SKI.tail, SKI.tip]) test(at.set(x, 0, 0).applyQuaternion(l.q.ski).add(l.under), 0);
    return deep;
  }
  return {
    setHill(h) { hill = h; },
    reset() { loose.L = loose.R = null; turned = null; carry = 0; bank = 0; },
    /** Obrot i przechyl z ostatniej chwili lotu: od nich zaczyna sie wywrotka. */
    from(f, roll) { turned = f.pitch + f.turn; bank = Math.atan2(Math.sin(roll), Math.cos(roll)); },
    get loose() { return loose; },
    place(root, body, f, dt) {
      const { dir, t } = f.fall, crash = f.phase === 'crash', since = crash ? f.landedT : 0, down = -f.slope;
      if (!crash) turned = f.pitch;
      else if (turned !== null) { carry = (turned - f.pitch) % TURN; if (carry * dir < 0) carry += dir * TURN; turned = null; }
      const rest = carry ? carry + (dir * TURN - carry) * smooth(since / 0.9) : 0;
      // na sniegu kladzie sie w strone upadku, a potem obraca bokiem do stoku
      const lie = crash ? smooth(since / 0.7) * dir * 1.5 : 0, yaw = crash ? smooth(since / 2.4) * 0.95 : 0, over = Math.sin(Math.min(t, 1.6) * 2) * 0.5;
      root.quaternion.setFromAxisAngle(Z, down).multiply(q.setFromAxisAngle(Y, yaw)).multiply(q.setFromAxisAngle(X, over * (crash ? 1 : 0.4) + bank * (1 - smooth((crash ? since : t) / 0.9)))).multiply(q.setFromAxisAngle(Z, lie + rest - down));
      // srodek ciala trzyma sie toru z fizyki
      com.copy(body.com).applyQuaternion(root.quaternion);
      const k = smooth(t / 0.35), up = crash ? 0 : CENTRE;
      root.position.set(f.x - com.x * k, f.y + (up - com.y) * k, -com.z * k);
      const attached = !loose.L, deep = deepest(root, body, f, attached && since < 0.05);
      if (crash) root.position.y += Math.max(deep, since > 0.15 ? deep : 0) / Math.cos(f.slope); else if (deep > 0) root.position.y += deep;
      if (crash && since > FREE && hill && dt > 0) this.release(root, body, f);
      if (loose.L && dt > 0) for (const s of Object.values(loose)) slide(s, dt);
    },
    release(root, body, f) {
      if (loose.L) return;
      for (const l of body.legs) {
        const p = l.under.clone().applyQuaternion(root.quaternion).add(root.position), dir = at.set(1, 0, 0).applyQuaternion(l.q.ski).applyQuaternion(root.quaternion);
        const yaw = Math.atan2(-dir.z, dir.x);
        loose[l.side] = { x: p.x, z: p.z, v: f.speed * (l.s > 0 ? 0.97 : 0.86), vz: l.s * 1.6 + 0.4, yaw, turn: l.s * (1.5 + Math.abs(yaw)), up: Math.max(0.02, p.y - hill.floor(p.x)), vy: 1.4 + 0.5 * l.s, tilt: Math.asin(Math.max(-1, Math.min(1, dir.y))) + f.slope, roll: 0 };
      }
    },
    /** Polozenie wolnej narty: srodek wiazania i obrot. */
    ski(side, position, rotation) {
      const s = loose[side], slope = hill.floorSlope(s.x);
      position.set(s.x, hill.floor(s.x) + s.up, s.z);
      return rotation.setFromAxisAngle(Z, -slope).multiply(q.setFromAxisAngle(Y, s.yaw)).multiply(q.setFromAxisAngle(Z, s.tilt)).multiply(q.setFromAxisAngle(X, s.roll));
    },
  };
  function slide(s, dt) {
    const slope = hill.floorSlope(s.x), across = Math.abs(Math.sin(s.yaw)), air = s.up > 0.01;
    s.vy -= 9.81 * dt; s.up += s.vy * dt;
    if (s.up <= 0.005) { s.up = 0.005; s.vy = Math.abs(s.vy) > 0.8 ? -s.vy * 0.3 : 0; }
    const drag = air ? 0 : 9.81 * (0.12 + 0.5 * across + (slope < 0.05 ? 0.25 : 0)) * Math.cos(slope);
    s.v = Math.max(0, s.v + (9.81 * Math.sin(slope) - drag) * dt); s.vz *= Math.exp(-dt * 0.9);
    s.x = Math.min(hill.endX - 2, s.x + s.v * Math.cos(slope) * dt); s.z += s.vz * dt * Math.min(1, s.v / 4);
    s.turn *= Math.exp(-dt * 0.8); s.yaw += s.turn * dt * Math.min(1, s.v / 6); s.tilt *= Math.exp(-dt * 7);
  }
}
