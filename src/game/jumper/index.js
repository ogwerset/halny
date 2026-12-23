// Skoczek: model z pliku, ruch z migawki skoku (motion.js), cialo policzone od nart w gore (body.js).
import * as THREE from 'three';
import { createBody } from './body.js';
import { createFolds } from './folds.js';
import { dress } from './graphics.js';
import { createMotion } from './motion.js';
import { pack } from './pack.js';
import { createRig, SIDES } from './rig.js';
import { createTumble } from './tumble.js';
import { PRO_TUNING } from '../../core/tuning.js';
import { disposeTree } from '../world/kit.js';

const FILE = 'skoczek/skoczek.glb', LIFT = 0.004; // m, slizg tuz nad sniegiem, zeby nie migotal
const HEAD = new THREE.Vector3(0.01, 1.71, 0), MOUTH = new THREE.Vector3(0.115, 1.625, 0);
const ENDS = { tip: ['7', 1.55, 0.06], tail: ['0', -0.92, 0.01], foot: ['3', 0.05, 0.02] };

export function createJumper(assets, look = {}) {
  const root = new THREE.Group(), motion = createMotion(), tumble = createTumble(), head = new THREE.Object3D(), mouth = new THREE.Object3D(), sockets = { mouth };
  head.position.set(0, 1.6, 0); root.add(head, mouth);
  for (const [side] of SIDES) for (const key of Object.keys(ENDS)) root.add(sockets[`${key}${side}`] = new THREE.Object3D());
  let body = null, folds = null, outfit = null, looks = { ...look }, last = null, face = [];
  const at = new THREE.Vector3(), rest = new THREE.Vector3(), turn = new THREE.Quaternion(), back = new THREE.Quaternion();

  const ready = assets.loadModel(FILE).then(({ scene }) => {
    outfit = dress(scene, looks);
    const rig = createRig(scene);
    body = createBody(rig);
    face = pack(scene).head;
    folds = createFolds(scene, rig, body);
    root.add(scene);
    if (last) place(last, 0);
  });

  const AXIS = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1), roll = new THREE.Quaternion();
  /** Cala figura obraca sie wokol srodka ciala: przechyl na bok wokol osi nart, salto wokol osi barkow. */
  function wheel(f) {
    const bank = f.barrel + (f.pro ? f.side * PRO_TUNING.bank : 0);
    if (!bank && !f.turn) return;
    AXIS.set(Math.cos(f.pitch), Math.sin(f.pitch), 0);
    root.quaternion.setFromAxisAngle(AXIS, bank).multiply(roll.setFromAxisAngle(UP, f.turn));
    root.position.add(body.com).sub(at.copy(body.com).applyQuaternion(root.quaternion));
    tumble.from(f, bank);
  }
  /** Wypiete narty jada po stoku same, reszta modelu zostaje przy ciele. */
  function freeSkis() {
    back.copy(root.quaternion).invert();
    for (const l of body.legs) {
      tumble.ski(l.side, at, turn);
      l.q.ski.copy(back).multiply(turn); l.under.copy(at).sub(root.position).applyQuaternion(back);
    }
    body.moveSkis();
  }
  function place(frame, dt) {
    last = frame;
    root.position.set(frame.x, frame.y + LIFT, 0); root.quaternion.identity();
    if (!body) { root.updateMatrixWorld(); return; }
    const { pose } = motion;
    body.solve(pose, frame.ski); folds.update();
    if (frame.fall) { tumble.place(root, body, frame, dt); if (tumble.loose.L) freeSkis(); }
    else if (frame.phase === 'flight' || frame.phase === 'outrun') root.position.y += body.sunk(frame); // przy ladowaniu dotykaja najpierw tyly
    if (!frame.fall && frame.phase === 'flight') wheel(frame);
    head.position.copy(body.point('head', HEAD, at)); mouth.position.copy(body.point('head', MOUTH, at));
    for (const [side, s] of SIDES) for (const [key, [i, x, y]] of Object.entries(ENDS)) sockets[`${key}${side}`].position.copy(body.point(`ski_${side}_${i}`, rest.set(x, y, 0.12 * s), at));
    root.updateMatrixWorld();
  }

  return {
    root, head, sockets, ready, motion, tumble,
    get body() { return body; },
    setLook(next) { looks = { ...looks, ...next }; outfit?.recolor(looks); },
    setHeadVisible(on) { for (const o of face) o.visible = on; },
    /** Stok potrzebny tylko wypietym nartom. */
    setHill(hill) { tumble.setHill(hill); tumble.reset(); },
    update(dt, frame) { if (!frame.fall) tumble.reset(); motion.update(dt, frame); place(frame, dt); },
    snap(frame) { tumble.reset(); motion.snap(frame); place(frame, 0); },
    event() {},
    dispose() { disposeTree(root); },
  };
}
