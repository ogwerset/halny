// Ustawianie kosci modelu. Obroty podaje sie w osiach skoczka (przod +x, gora +y, prawa +z), wzgledem pozy stojacej z pliku.
import * as THREE from 'three';

const RAD = Math.PI / 180;
export const SIDES = [['L', -1], ['R', 1]];

/** scene: korzen wczytanego modelu, bez obrotu i przesuniecia. */
export function createRig(scene) {
  scene.updateMatrixWorld(true);
  const bones = new Map(), inv = scene.matrixWorld.clone().invert(), m = new THREE.Matrix4(), s = new THREE.Vector3();
  scene.traverse((o) => {
    if (!o.isBone) return;
    const rest = { bone: o, at: new THREE.Vector3(), q: new THREE.Quaternion(), turn: new THREE.Quaternion(), parent: null, home: o.position.clone() };
    m.multiplyMatrices(inv, o.matrixWorld).decompose(rest.at, rest.q, s);
    rest.parent = bones.get(o.parent.name) ?? null;
    // obrot wezla nad pierwsza koscia lancucha (szkielet z pliku)
    if (!rest.parent) rest.base = m.multiplyMatrices(inv, o.parent.matrixWorld).decompose(s.clone(), (rest.baseQ = new THREE.Quaternion()), new THREE.Vector3()) && rest.baseQ;
    bones.set(o.name, rest);
  });
  const q = new THREE.Quaternion(), p = new THREE.Quaternion();
  return {
    bones,
    /** turns: { kosc: Quaternion }, obrot kosci wzgledem pozy stojacej. Kosc bez wpisu idzie za rodzicem. */
    apply(turns) {
      for (const [name, b] of bones) {
        const up = b.parent;
        if (turns[name]) b.turn.copy(turns[name]); else if (up) b.turn.copy(up.turn); else b.turn.identity();
        if (up) p.multiplyQuaternions(up.turn, up.q); else p.copy(b.base);
        b.bone.quaternion.copy(p.invert()).multiply(q.multiplyQuaternions(b.turn, b.q));
      }
    },
    /** Polozenie punktu z pozy stojacej po obrotach, liczone od rodzica w dol lancucha. */
    point(name, rest, out = new THREE.Vector3()) {
      let b = bones.get(name);
      out.copy(rest).sub(b.at).applyQuaternion(b.turn);
      for (; b.parent; b = b.parent) out.add(s.copy(b.at).sub(b.parent.at).applyQuaternion(b.parent.turn));
      return out.add(b.at);
    },
  };
}

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
/** Obrot: pochylenie w stopniach (plus = do tylu), potem na bok i w poziomie. */
export function turn(pitch = 0, roll = 0, yaw = 0, out = new THREE.Quaternion()) {
  const q = new THREE.Quaternion();
  return out.setFromAxisAngle(Y, yaw * RAD).multiply(q.setFromAxisAngle(X, roll * RAD)).multiply(q.setFromAxisAngle(Z, pitch * RAD));
}
