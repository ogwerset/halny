// Skoczek: model z pliku, ruch z migawki skoku (motion.js), cialo policzone od nart w gore (body.js).
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { createBody } from './body.js';
import { copyOf, createBreakage } from './breakage.js';
import { createFolds } from './folds.js';
import { createLod } from './lod.js';
import { castGhost, createShadeCast } from './odlew.js';
import { dress } from './graphics.js';
import { createMotion } from './motion.js';
import { pack } from './pack.js';
import { createRig, SIDES } from './rig.js';
import { createTumble } from './tumble.js';
import { PRO_TUNING } from '../../core/tuning.js';
import { SPOTKANIE } from '../maskotka.js';
import { disposeTree } from '../world/kit.js';

const FILE = 'skoczek/skoczek.bin', SHEETS = ['lot', 'dojazd', 'telemark'], LIFT = 0.004; // m, slizg tuz nad sniegiem, zeby nie migotal
const HEAD = new THREE.Vector3(0.01, 1.71, 0), MOUTH = new THREE.Vector3(0.115, 1.625, 0);
const ENDS = { tip: ['7', 1.56, 0.05], tail: ['0', -0.81, 0.01], foot: ['3', 0.05, 0.02] };

/** copy: drugi skoczek w tej samej scenie (duch): sam ksztalt, w jednej siatce, bez strojow i bez pekajacych nart. Wczytany model jest wspolny, a pierwszy skoczek juz go przerobil, wiec oba biora wlasna kopie. */
export function createJumper(assets, look = {}, { copy = false } = {}) {
  const root = new THREE.Group(), motion = createMotion(), lod = createLod(root), tumble = createTumble(), head = new THREE.Object3D(), mouth = new THREE.Object3D(), sockets = { mouth };
  head.position.set(0, 1.6, 0); root.add(head, mouth);
  for (const [side] of SIDES) for (const key of Object.keys(ENDS)) root.add(sockets[`${key}${side}`] = new THREE.Object3D());
  let body = null, folds = null, breakage = null, outfit = null, looks = { ...look }, last = null, face = [], cap = [], bald = [], shade = null, form = null, formed = '', seen = true, stripped = false;
  const at = new THREE.Vector3(), rest = new THREE.Vector3();

  const sheet = (name) => assets.loadTexture(`skoczek/faldy-${name}.webp`, { srgb: false }).then((t) => { t.anisotropy = 4; return [name, t]; });
  const ready = Promise.all([assets.loadJumper(FILE), ...SHEETS.map(sheet)]).then(([{ scene: model, lods }, ...sheets]) => {
    const scene = clone(model); if (!copy) outfit = dress(scene, looks, Object.fromEntries(sheets));
    const rig = createRig(scene); let all;
    body = createBody(rig);
    if (copy) castGhost(scene, () => pack(scene, lods, lod).all, lod); else { ({ head: face, cap, bald, all, form } = pack(scene, lods, lod)); shaped(); }
    if (!copy) folds = createFolds(scene, rig, body); root.add(scene);
    if (!copy) { breakage = createBreakage(scene, rig, cap); root.add(breakage.object); shade = createShadeCast(all); folds.meshes.push(shade.cast); }
    if (last) place(last, 0);
  });

  /** Ksztalt gogli wybranego modelu. */
  function shaped() { const next = outfit?.goggles().shape ?? ''; if (form && next !== formed) form(formed = next); }
  const AXIS = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1), roll = new THREE.Quaternion();
  /** Cala figura obraca sie wokol srodka ciala: przechyl na bok wokol osi nart, salto wokol osi barkow, helikopter wokol osi ciala. */
  function wheel(f) {
    const bank = f.barrel + (f.pro ? f.side * PRO_TUNING.bank : 0);
    if (!bank && !f.turn && !f.yaw) return;
    AXIS.set(Math.cos(f.pitch), Math.sin(f.pitch), 0);
    root.quaternion.setFromAxisAngle(AXIS, bank).multiply(roll.setFromAxisAngle(UP, f.turn)); if (f.yaw) root.quaternion.multiply(roll.setFromAxisAngle(AXIS.set(-Math.sin(f.pitch), Math.cos(f.pitch), 0), f.yaw));
    root.position.add(body.com).sub(at.copy(body.com).applyQuaternion(root.quaternion));
  }
  /** Bez kasku twarz ustepuje calej glowie ze skora: ta sama skora w jednym kawalku, wiec bez szwu. */
  function heads() {
    const off = stripped || !!breakage?.capless; for (const o of face) o.visible = seen && !(off && o.name === 'skin'); for (const o of cap) o.visible = seen && !off; for (const o of bald) o.visible = seen && off; shade?.whole(seen && !off && !breakage.hurt);
  }
  function place(frame, dt) {
    const before = last; last = frame; outfit?.blow(frame); breakage?.place(frame); heads();
    SPOTKANIE.cialo = body; if (body && frame.fall) {
      if (!tumble.active && before && !before.fall) tumble.capture(root, body, before);
      tumble.place(root, body, frame); folds?.update(); outfit?.bend(folds.amount); outfit?.press(body); attach();
      return;
    }
    root.position.set(frame.x, frame.y + LIFT, 0); root.quaternion.identity();
    if (!body) { root.updateMatrixWorld(); return; }
    const { pose } = motion;
    body.solve(pose, frame.ski); folds?.update(); outfit?.bend(folds.amount); outfit?.press(body);
    if (frame.phase === 'flight' || frame.phase === 'outrun') root.position.y += body.sunk(frame); // przy ladowaniu dotykaja najpierw tyly
    if (frame.phase === 'flight') wheel(frame);
    if (frame.phase === 'outrun' && frame.swerve) root.quaternion.setFromAxisAngle(AXIS.set(Math.sin(frame.slope), Math.cos(frame.slope), 0), -frame.swerve); // hamowanie: narty w poprzek jazdy, twarza do kamery
    attach();
  }
  /** Punkty zaczepienia dla kamer, sniegu spod nart i oddechu. */
  function attach() {
    head.position.copy(body.point('head', HEAD, at)); mouth.position.copy(body.point('head', MOUTH, at));
    for (const [side, s] of SIDES) for (const [key, [i, x, y]] of Object.entries(ENDS)) sockets[`${key}${side}`].position.copy(body.point(`ski_${side}_${i}`, rest.set(x, y, 0.12 * s), at));
    root.updateMatrixWorld();
  }

  return {
    root, head, sockets, ready, motion, tumble, lod,
    get body() { return body; },
    setLook(next) { looks = { ...looks, ...next }; outfit?.recolor(looks); shaped(); },
    setHeadVisible(on) { seen = on; heads(); },
    setHill(hill) { tumble.reset(); motion.set({ hill }); },
    /** Jak skoczek zareaguje na ten skok: { turn, goal }. */
    setMood(mood) { motion.set({ mood }); },
    update(dt, frame) { if (!frame.fall) { tumble.reset(); motion.update(dt, frame); } place(frame, dt); },
    snap(frame) { tumble.reset(); last = null; motion.snap(frame); place(frame, 0); },
    event() {},
    /** Podglad glowy bez kasku, tylko do narzedzi. */
    bare(on = true) { stripped = on; heads(); },
    /** Kopia do przymiarki swiatla innej skoczni: te same siatki, wlasne materialy. Karta sklada na niej programy, zanim skoczek naprawde tam trafi. */
    twin() {
      const object = new THREE.Group(), mine = new Map();
      root.traverse((o) => { if (!o.isMesh) return; const c = o.clone(false); c.material = mine.get(o.material) ?? copyOf(o.material); mine.set(o.material, c.material); object.add(c); });
      return { object, dispose() { object.removeFromParent(); for (const m of mine.values()) m.dispose(); } };
    },
    dispose() { breakage?.dispose(); disposeTree(root); },
  };
}
