// Pozy do sprawdzania modelu. Katy w plaszczyznie skoku, w stopniach od poziomu; 90 = pionowo w gore.
// Noga moze miec osobne wartosci dla lewej i prawej: [L, R].
export const POSES = {
  stoi: {},
  luz: { shin: [70, 78], thigh: [112, 104], torso: 84, bend: 6, head: 86, arm: 300, fore: 318, out: 14 },
  dojazd: { shin: 52, thigh: 158, torso: 13, bend: 12, head: 74, arm: 188, fore: 184, out: 10 },
  wybicie: { shin: 63, thigh: 84, torso: 46, bend: 10, head: 70, arm: 222, fore: 216, out: 12, heel: 8 },
  lot: { shin: 36, thigh: 30, torso: 17, bend: 7, head: 62, arm: 200, fore: 197, out: 20, v: 14, edge: 14, heel: 21, ski: 6, spread: 9 },
  ladowanie: { shin: 62, thigh: 105, torso: 66, bend: 8, head: 82, arm: 262, fore: 275, out: 48, spread: 1 },
  telemark: { shin: [22, 78], thigh: [82, 146], torso: 82, bend: 3, head: 90, arm: 268, fore: 274, out: 74, heel: [38, 0] },
};
const both = (v, i) => (Array.isArray(v) ? v[i] : v);

export function pose(rig, turn, THREE, model, name) {
  const p = { shin: 90, thigh: 90, torso: 90, bend: 0, head: 90, arm: null, out: 0, v: 0, edge: 0, heel: 0, ski: 0, spread: 0, ...POSES[name] }, t = {};
  const lean = p.torso - 90;
  t.hips = turn(lean - p.bend * 0.6); t.spine = turn(lean); t.chest = turn(lean + p.bend);
  t.neck = turn((lean + p.bend + p.head - 90) / 2); t.head = turn(p.head - 90);
  const feet = {};
  for (const [side, s] of [['L', -1], ['R', 1]]) {
    const i = side === 'L' ? 0 : 1, yaw = -s * p.v, roll = -s * p.spread;
    // rece w pozie stojacej ida w dol i na zewnatrz pod katem ok. 36 stopni
    if (p.arm !== null) {
      const drop = -s * (p.out - 36);
      t[`shoulder_${side}`] = t.chest.clone().multiply(turn(0, -s * p.out * 0.12));
      t[`upperarm_${side}`] = turn(p.arm - 270).multiply(turn(0, drop)); t[`forearm_${side}`] = turn(p.fore - 270).multiply(turn(0, drop * 0.96));
      t[`hand_${side}`] = turn(p.fore - 268).multiply(turn(0, drop));
    }
    // najpierw skret nogi wokol wlasnej osi, potem rozstaw, na koncu pochylenie
    const leg = (pitch, twist) => turn(pitch - 90).multiply(turn(0, roll)).multiply(turn(0, 0, twist));
    t[`thigh_${side}`] = leg(both(p.thigh, i), yaw * 0.5); t[`shin_${side}`] = leg(both(p.shin, i), yaw * 0.8);
    const ski = turn(p.ski, s * p.edge, yaw), foot = ski.clone().multiply(turn(-both(p.heel, i)));
    t[`foot_${side}`] = foot; t[`toe_${side}`] = ski;
    feet[side] = ski;
  }
  for (const side of 'LR') t[`ski_${side}_3`] = feet[side];
  rig.apply(t);
  // narty ida za czubkami butow, a calosc staje na sniegu
  const toe = (side) => new THREE.Vector3(0.2, 0.047, side === 'L' ? -0.12 : 0.12);
  let low = 9;
  for (const side of 'LR') {
    const at = rig.point(`toe_${side}`, toe(side)), b = rig.bones.get(`ski_${side}_3`), root = b.at, offset = toe(side).sub(root).applyQuaternion(feet[side]);
    const to = at.sub(offset);
    b.bone.parent.worldToLocal(model.localToWorld(to.clone()), b.bone.position); b.bone.position.copy(b.bone.parent.worldToLocal(model.localToWorld(to.clone())));
    low = Math.min(low, to.y);
  }
  model.position.y = name === 'lot' ? 0.6 : 0.012 - low;
  model.updateMatrixWorld(true);
}
