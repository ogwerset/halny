// Proceduralny skoczek z kapsul. Poza = zestaw katow, ktory motion.js wylicza z migawki skoku.
import * as THREE from 'three';
import { createMotion } from './motion.js';
import { createSkis } from './skis.js';
import { settleTumble, tumbleTurn } from './tumble.js';
import { disposeTree } from '../world/kit.js';

const RAD = Math.PI / 180;
const LIFT = 0.02; // narty tuz nad sniegiem, zeby nie migotaly
const LOOK = { suit: '#ff6a3d', trim: '#16324f', skis: '#f7d94c' };

const p = (x, y, z) => new THREE.Vector3(x, y, z);
const polar = (o, len, deg, z = 0) => p(o.x + len * Math.cos(deg * RAD), o.y + len * Math.sin(deg * RAD), z);

export function createJumper(assets, look = {}) {
  const root = new THREE.Group(), motion = createMotion();
  const mat = (color, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });
  const mats = { suit: mat(LOOK.suit), trim: mat(LOOK.trim), helmet: mat(LOOK.trim), ski: mat(LOOK.skis, 0.3), skin: mat('#e2b08c'), visor: mat('#111a24', 0.1) };
  const capsule = (radius, m) => {
    const o = new THREE.Mesh(new THREE.CapsuleGeometry(radius, 1, 4, 10), m);
    o.castShadow = true; root.add(o);
    return o;
  };
  const up = p(0, 1, 0), dir = p(0, 0, 0);
  const link = (o, a, b) => {
    dir.subVectors(b, a);
    const len = dir.length();
    o.position.addVectors(a, b).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(up, dir.normalize());
    o.scale.set(1, len, 1);
  };
  const skis = createSkis(root, { ski: mats.ski, boots: mats.trim });
  const limbs = [['L', -1], ['R', 1]].map(([name, side]) => ({ name, side, shin: capsule(0.066, mats.suit), thigh: capsule(0.086, mats.suit), upper: capsule(0.052, mats.suit), fore: capsule(0.044, mats.trim) }));
  const torso = capsule(0.15, mats.suit), chest = capsule(0.158, mats.trim);
  const ball = (radius, w, h, m) => new THREE.Mesh(new THREE.SphereGeometry(radius, w, h), m);
  const head = ball(0.135, 18, 14, mats.helmet), visor = ball(0.12, 14, 10, mats.visor), face = ball(0.09, 12, 10, mats.skin);
  visor.scale.set(0.8, 0.55, 0.95); visor.position.set(0.055, 0.0, 0);
  face.position.set(0.05, -0.065, 0);
  const mouth = new THREE.Object3D(); mouth.position.set(0.14, -0.07, 0);
  head.add(visor, face, mouth); head.castShadow = true; root.add(head);

  let tumbling = false;
  const body = []; // punkty ciala, ktore nie moga wejsc pod snieg
  function layout(sway) {
    const cur = motion.pose, base = p(0, 0.14, 0);
    body.length = 0;
    const hip = polar(polar(base, 0.46, cur.shin), 0.45, cur.thigh);
    hip.x -= cur.split * 0.3; hip.y -= cur.split * 0.14;
    const chestAt = polar(hip, 0.56, cur.torso);
    for (const l of limbs) {
      const z = l.side * (0.12 + cur.v * 0.0145); // stopy szerzej w stylu V, zeby tyly nart sie nie krzyzowaly
      const ankle = p((l.side > 0 ? 0.32 : -0.68) * cur.split, 0.14 + (l.side < 0 ? 0.05 * cur.split : 0), z);
      const h = p(hip.x, hip.y, l.side * 0.09);
      // kolano: IK dwoch kosci, zgiecie do przodu
      const d = Math.min(ankle.distanceTo(h), 0.905), a = (0.46 ** 2 - 0.45 ** 2 + d * d) / (2 * d);
      const bend = Math.sqrt(Math.max(0, 0.46 ** 2 - a * a)), ux = (h.x - ankle.x) / d, uy = (h.y - ankle.y) / d;
      const knee = p(ankle.x + ux * a + uy * bend, ankle.y + uy * a - ux * bend, z);
      link(l.shin, ankle, knee); link(l.thigh, knee, h);
      skis.place(l.name, ankle.x, ankle.y - 0.13, z + l.side * 0.02, cur.v);
      const sh = p(chestAt.x, chestAt.y, l.side * 0.19);
      const s = sway * l.side * 0.12;
      const elbow = polar(sh, 0.29 * (1 - cur.wide * 0.4), cur.arm, sh.z + l.side * cur.wide * 0.32); elbow.y += s;
      const hand = polar(elbow, 0.27 * (1 - cur.wide * 0.4), cur.arm + 6, elbow.z + l.side * cur.wide * 0.3); hand.y += s;
      link(l.upper, sh, elbow); link(l.fore, elbow, hand);
      body.push({ at: knee, r: 0.08 }, { at: hand, r: 0.05 });
    }
    link(torso, hip, chestAt);
    link(chest, polar(hip, 0.3, cur.torso), polar(hip, 0.5, cur.torso));
    head.position.copy(polar(chestAt, 0.27, cur.torso + 14));
    head.rotation.z = (cur.torso * 0.35) * RAD - (tumbling ? 0 : root.rotation.z * 0.5);
    body.push({ at: hip, r: 0.12 }, { at: chestAt, r: 0.16 }, { at: head.position, r: 0.14 });
  }
  function place(frame, sway) {
    const { roll, yaw } = tumbleTurn(frame);
    root.position.set(frame.x, frame.y + LIFT, 0);
    root.rotation.set(roll, yaw, frame.pitch, 'YXZ');
    tumbling = !!frame.fall;
    layout(sway);
    settleTumble(root, frame, body);
    root.updateMatrixWorld();
  }

  const jumper = {
    root, head,
    sockets: { ...skis.sockets, mouth },
    setLook({ suit, trim, helmet = trim, skis: ski }) {
      for (const [m, color] of [[mats.suit, suit], [mats.trim, trim], [mats.helmet, helmet], [mats.ski, ski]]) if (color) m.color.set(color);
    },
    setHeadVisible(on) { head.visible = on; },
    update(dt, frame) { motion.update(dt, frame); place(frame, motion.sway(frame)); },
    snap(frame) { motion.snap(frame); place(frame, 0); },
    event() {},
    dispose() { disposeTree(root); },
  };
  jumper.setLook(look);
  return jumper;
}
