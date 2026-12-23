// Proceduralny skoczek z kapsul. Poza = zestaw katow, animacja = plynne przejscie miedzy pozami.
import * as THREE from 'three';

const RAD = Math.PI / 180;
// shin/thigh/torso/arm: katy w stopniach (0 = przod, 90 = gora); v: rozwarcie nart; split: wykrok; wide: rozlozenie rak
export const POSES = {
  sit:      { shin: 76, thigh: 172, torso: 62, arm: -60, v: 0, split: 0, wide: 0.1 },
  crouch:   { shin: 58, thigh: 158, torso: 6, arm: 184, v: 0, split: 0, wide: 0.04 },
  push:     { shin: 62, thigh: 72, torso: 38, arm: 205, v: 2, split: 0, wide: 0.08 },
  flight:   { shin: 34, thigh: 27, torso: 17, arm: 196, v: 15, split: 0, wide: 0.17 },
  reach:    { shin: 62, thigh: 78, torso: 58, arm: 20, v: 7, split: 0.12, wide: 0.55 },
  telemark: { shin: 74, thigh: 112, torso: 80, arm: 8, v: 0, split: 0.62, wide: 0.75 },
  parallel: { shin: 60, thigh: 138, torso: 50, arm: 5, v: 1, split: 0, wide: 0.6 },
  stand:    { shin: 84, thigh: 97, torso: 84, arm: -75, v: 4, split: 0, wide: 0.12 },
  cheer:    { shin: 84, thigh: 96, torso: 92, arm: 80, v: 4, split: 0, wide: 0.45 },
  sprawl:   { shin: 12, thigh: 25, torso: 5, arm: 30, v: 28, split: 0.5, wide: 0.7 },
};
const KEYS = Object.keys(POSES.sit);

export function createJumper({ suit = '#ff6a3d', trim = '#16324f' } = {}) {
  const root = new THREE.Group();
  const mat = (color, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });
  const mats = { suit: mat(suit), trim: mat(trim), ski: mat('#f7d94c', 0.3), skin: mat('#e2b08c'), visor: mat('#111a24', 0.1) };
  const capsule = (radius, m) => {
    const o = new THREE.Mesh(new THREE.CapsuleGeometry(radius, 1, 4, 10), m);
    o.castShadow = true; root.add(o);
    return o;
  };
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  const link = (o, a, b) => {
    dir.subVectors(b, a);
    const len = dir.length();
    o.position.addVectors(a, b).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(up, dir.normalize());
    o.scale.set(1, len, 1);
  };
  const legs = [-1, 1].map((side) => {
    const ski = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.025, 0.115), mats.ski);
    board.castShadow = true;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.105), mats.ski);
    tip.position.set(1.35, 0.045, 0); tip.rotation.z = 0.32;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.13, 0.11), mats.trim);
    boot.position.set(0.05, 0.08, 0);
    ski.add(board, tip, boot); root.add(ski);
    return { side, ski, shin: capsule(0.066, mats.suit), thigh: capsule(0.086, mats.suit), upper: capsule(0.052, mats.suit), fore: capsule(0.044, mats.trim), hand: new THREE.Vector3() };
  });
  const torso = capsule(0.15, mats.suit), chest = capsule(0.158, mats.trim);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 18, 14), mats.trim);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), mats.visor);
  visor.scale.set(0.8, 0.55, 0.95); visor.position.set(0.055, 0.0, 0);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), mats.skin);
  face.position.set(0.05, -0.065, 0);
  head.add(visor, face); head.castShadow = true; root.add(head);

  const cur = { ...POSES.sit };
  const p = (x, y, z) => new THREE.Vector3(x, y, z);
  const polar = (o, len, deg, z = 0) => p(o.x + len * Math.cos(deg * RAD), o.y + len * Math.sin(deg * RAD), z);

  function layout(sway) {
    const base = p(0, 0.14, 0);
    const hip = polar(polar(base, 0.46, cur.shin), 0.45, cur.thigh);
    hip.x -= cur.split * 0.3; hip.y -= cur.split * 0.14;
    const chestAt = polar(hip, 0.56, cur.torso);
    for (const l of legs) {
      const z = l.side * (0.12 + cur.v * 0.0145); // stopy szerzej w stylu V, zeby tyly nart sie nie krzyzowaly
      const ankle = p((l.side > 0 ? 0.32 : -0.68) * cur.split, 0.14 + (l.side < 0 ? 0.05 * cur.split : 0), z);
      const h = p(hip.x, hip.y, l.side * 0.09);
      // kolano: IK dwoch kosci, zgiecie do przodu
      const d = Math.min(ankle.distanceTo(h), 0.905), a = (0.46 ** 2 - 0.45 ** 2 + d * d) / (2 * d);
      const bend = Math.sqrt(Math.max(0, 0.46 ** 2 - a * a)), ux = (h.x - ankle.x) / d, uy = (h.y - ankle.y) / d;
      const knee = p(ankle.x + ux * a + uy * bend, ankle.y + uy * a - ux * bend, z);
      link(l.shin, ankle, knee); link(l.thigh, knee, h);
      l.ski.position.set(ankle.x, ankle.y - 0.13, z + l.side * 0.02);
      l.ski.rotation.set(l.side * cur.v * 0.018, -l.side * cur.v * RAD, 0, 'YXZ');
      const sh = p(chestAt.x, chestAt.y, l.side * 0.19);
      const s = sway * l.side * 0.12;
      const elbow = polar(sh, 0.29 * (1 - cur.wide * 0.4), cur.arm, sh.z + l.side * cur.wide * 0.32); elbow.y += s;
      const hand = polar(elbow, 0.27 * (1 - cur.wide * 0.4), cur.arm + 6, elbow.z + l.side * cur.wide * 0.3); hand.y += s;
      link(l.upper, sh, elbow); link(l.fore, elbow, hand);
    }
    link(torso, hip, chestAt);
    link(chest, polar(hip, 0.3, cur.torso), polar(hip, 0.5, cur.torso));
    head.position.copy(polar(chestAt, 0.27, cur.torso + 14));
    head.rotation.z = (cur.torso * 0.35) * RAD - root.rotation.z * 0.5;
  }

  return {
    root, head, visor,
    setColors(a, b) { mats.suit.color.set(a); mats.trim.color.set(b); },
    update(dt, poseName, rate = 9, sway = 0) {
      const target = POSES[poseName], k = 1 - Math.exp(-rate * dt);
      for (const key of KEYS) cur[key] += (target[key] - cur[key]) * k;
      layout(sway);
    },
    snap(poseName) { Object.assign(cur, POSES[poseName]); layout(0); },
  };
}
