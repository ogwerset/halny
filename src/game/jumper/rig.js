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
    const rest = { bone: o, at: new THREE.Vector3(), q: new THREE.Quaternion(), turn: new THREE.Quaternion(), parent: null };
    m.multiplyMatrices(inv, o.matrixWorld).decompose(rest.at, rest.q, s);
    rest.parent = bones.get(o.parent.name) ?? null;
    if (!rest.parent) { // pierwsza kosc lancucha: przesuwa sie ja w ukladzie wezla szkieletu
      m.multiplyMatrices(inv, o.parent.matrixWorld);
      rest.base = new THREE.Quaternion(); rest.into = m.clone().invert();
      m.decompose(new THREE.Vector3(), rest.base, new THREE.Vector3());
    }
    bones.set(o.name, rest);
  });
  const q = new THREE.Quaternion(), p = new THREE.Quaternion();
  return {
    bones,
    /** turns: { kosc: Quaternion }, obrot kosci wzgledem pozy stojacej. Kosc bez wpisu idzie za rodzicem. */
    turn(turns) {
      for (const [name, b] of bones) if (turns[name]) b.turn.copy(turns[name]); else if (b.parent) b.turn.copy(b.parent.turn); else b.turn.identity();
    },
    /** at: { pierwszaKosc: Vector3 }, jej polozenie w ukladzie modelu. */
    write(at) {
      for (const [name, b] of bones) {
        if (b.parent) p.multiplyQuaternions(b.parent.turn, b.parent.q); else { p.copy(b.base); if (at[name]) b.bone.position.copy(at[name]).applyMatrix4(b.into); }
        b.bone.quaternion.copy(p.invert()).multiply(q.multiplyQuaternions(b.turn, b.q));
      }
    },
    /** Punkt z pozy stojacej po obrotach, wzgledem pierwszej kosci lancucha. */
    from(name, rest, out = new THREE.Vector3()) {
      let b = bones.get(name);
      out.copy(rest).sub(b.at).applyQuaternion(b.turn);
      for (; b.parent; b = b.parent) out.add(s.copy(b.at).sub(b.parent.at).applyQuaternion(b.parent.turn));
      return out;
    },
  };
}

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), spin = new THREE.Quaternion();
/** Obrot: pochylenie w stopniach (plus = do tylu), potem na bok i w poziomie. */
export function turn(pitch = 0, roll = 0, yaw = 0, out = new THREE.Quaternion()) {
  return out.setFromAxisAngle(Y, yaw * RAD).multiply(spin.setFromAxisAngle(X, roll * RAD)).multiply(spin.setFromAxisAngle(Z, pitch * RAD));
}
