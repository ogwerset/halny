// Cialo z parametrow pozy. Prowadza stopy: narty leza tam, gdzie kaze skok, buty siedza w wiazaniach, nogi licza sie same (IK),
// a miednica przesuwa sie tak, zeby srodek ciezkosci wypadal nad stopami. Dzieki temu kazda poza stoi, a nie udaje.
import * as THREE from 'three';
import { SIDES, turn } from './rig.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, DEG = 180 / Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const SKI = { tail: -0.925, tip: 1.575, half: 0.058 };
/** Zakresy stawow, ktorych nie wolno przekroczyc. dorsi: najmniejszy kat miedzy golenia a butem, dalej podnosi sie pieta. */
export const LIMITS = { dorsi: 50, heel: 55, reach: 0.994, knee: 42 };

// Udzial czesci ciala w masie (Winter, bez nart) i ich srodki w pozie stojacej
const TRUNK = [['hips', V(0, 1.03, 0), 0.142], ['spine', V(0, 1.18, 0), 0.139], ['chest', V(-0.005, 1.37, 0), 0.216], ['head', V(0, 1.7, 0), 0.093]];
const ARM = [['upperarm', 0.436, 'forearm', 0.028], ['forearm', 0.6, 'hand', 0.024]];
const LEG = { thigh: 0.1, shin: 0.0465, boot: 0.028 };

export function createBody(rig) {
  const at = (name) => rig.bones.get(name).at, hipRest = at('hips'), Z = V(0, 0, 1);
  /** Obrot, ktory ustawia kosc wzdluz `up` (od dolu do gory), z zawiasem w osi `hinge`. */
  const basis = (up, hinge, out) => { const y = up.clone().normalize(), x = V().crossVectors(y, hinge).normalize(); return out.makeBasis(x, y, V().crossVectors(x, y)); };
  const legs = SIDES.map(([side, s]) => {
    const hip = at(`thigh_${side}`), knee = at(`shin_${side}`), ankle = at(`foot_${side}`), toe = at(`toe_${side}`);
    const inverse = (a, b) => basis(V().subVectors(a, b), Z, new THREE.Matrix4()).transpose();
    return {
      side, s, thigh: hip.distanceTo(knee), shin: knee.distanceTo(ankle), socket: V().subVectors(hip, hipRest), restThigh: inverse(hip, knee), restShin: inverse(knee, ankle),
      toe: V(toe.x - ankle.x, toe.y, toe.z - ankle.z), // przegub buta wzgledem punktu pod kostka
      foot: V().subVectors(ankle, toe), ski: V().subVectors(at(`ski_${side}_3`), V(ankle.x, 0, ankle.z)),
      at: { hip: V(), knee: V(), ankle: V(), toe: V() }, q: { ski: new THREE.Quaternion(), boot: new THREE.Quaternion(), thigh: new THREE.Quaternion(), shin: new THREE.Quaternion() },
      under: V(), hinge: V(), heel: 0, need: 0, ski0: V(), angles: { knee: 180, ankle: 90 },
    };
  });
  const hips = V(), com = V(), upper = V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), a = V(), pole = V(), base = V(), forward = V(), turns = {}, places = {};
  const chain = ['L', 'R'].flatMap((side) => [4, 5, 6, 7, 2, 1, 0].map((i) => ({ name: `ski_${side}_${i}`, side, i, x: at(`ski_${side}_${i}`).x })));

  /** But w wiazaniu przy danym uniesieniu piety. */
  function bootAt(l) {
    l.q.boot.copy(l.q.ski).multiply(turn(-l.heel, 0, 0, q));
    l.at.toe.copy(l.toe).applyQuaternion(l.q.ski).add(l.under);
    l.at.ankle.copy(l.foot).applyQuaternion(l.q.boot).add(l.at.toe);
  }
  /** Kolano miedzy biodrem a kostka. Zwraca, ile metrow brakuje nodze do zasiegu. */
  function solveLeg(l, p) {
    const { hip, knee, ankle } = l.at;
    hip.copy(l.socket).applyQuaternion(turns.hips).add(hips);
    pole.set(1, 0, 0).applyQuaternion(turn(p.phi - 6, 0, -l.s * (p.v * 0.6 + p.knees)));
    a.subVectors(hip, ankle);
    const far = a.length(), d = Math.min(far, (l.thigh + l.shin) * LIMITS.reach), k = (l.shin ** 2 - l.thigh ** 2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l.shin ** 2 - k * k)); a.normalize();
    pole.addScaledVector(a, -pole.dot(a)).normalize(); l.hinge.crossVectors(pole, a);
    knee.copy(ankle).addScaledVector(a, k).addScaledVector(pole, out);
    l.angles.knee = Math.acos(clamp((l.thigh ** 2 + l.shin ** 2 - d * d) / (2 * l.thigh * l.shin), -1, 1)) * DEG;
    const lean = Math.acos(clamp(pole.subVectors(knee, ankle).normalize().dot(forward.set(1, 0, 0).applyQuaternion(l.q.ski)), -1, 1)) * DEG;
    l.angles.ankle = lean + l.heel; l.need = clamp(Math.max(p[`heel${l.side}`], LIMITS.dorsi - lean), 0, LIMITS.heel);
    return far - d;
  }
  const bone = (l, name, from, to) => l.q[name].setFromRotationMatrix(basis(a.subVectors(from, to), l.hinge, m).multiply(name === 'thigh' ? l.restThigh : l.restShin));

  const flat = { l: { tip: 0, tail: 0 }, r: { tip: 0, tail: 0 } };
  return {
    legs, com, hips, turns,
    /** Nieruchoma poza na plaskim, do podgladu modelu. */
    pose(p, phi = 0) { this.solve({ ...p, phi, ski: phi, dip: 0, grip: phi ? 0 : 1 }, flat); },
    /**
     * p: poza z poses.js plus phi (kat ukladu ciala do poziomu), ski (kat nart do poziomu), dip (ugiecie nog w m), grip (0..1, jak mocno pilnowac rownowagi),
     * bend: { l: { tip, tail }, r } z frame.ski. Poczatek ukladu lezy na sniegu miedzy kostkami.
     */
    solve(p, bend) {
      // tulow, glowa i rece; katy wzgledem phi
      const lean = p.torso - 90 + p.phi, { roll, twist } = p;
      turns.hips = turn(lean - p.bend * 0.6, roll * 0.5, -twist * 0.5); turns.spine = turn(lean, roll * 0.8); turns.chest = turn(lean + p.bend, roll, twist);
      const look = p.head - 90 + p.phi;
      turns.neck = turn((lean + p.bend + look) / 2, roll * 0.6, (twist + p.yaw) * 0.45); turns.head = turn(look, roll * 0.25, p.yaw);
      for (const [side, s] of SIDES) {
        const out = p[`out${side}`], arm = lean + p.bend + p[`arm${side}`], fore = arm + p[`fore${side}`], drop = -s * (out - 36); // rece w pozie stojacej sa odwiedzione o ok. 36 stopni
        turns[`shoulder_${side}`] = turns.chest.clone().multiply(turn(p[`arm${side}`] * 0.12, -s * (out - 20) * 0.16));
        turns[`upperarm_${side}`] = turn(arm).multiply(turn(0, drop)); turns[`forearm_${side}`] = turn(fore).multiply(turn(0, drop - s * p[`flare${side}`])); turns[`hand_${side}`] = turn(fore + 2).multiply(turn(0, drop - s * p[`flare${side}`]));
      }
      for (const l of legs) {
        turn(p.ski + l.s * p.kick, 0, 0, l.q.ski).multiply(turn(0, -l.s * p.edge + p.tilt, -l.s * p.v + p.skew));
        l.under.set(l.s * p.split * 0.5, 0, l.s * p.stance).applyAxisAngle(Z, p.ski * RAD);
        turns[`ski_${l.side}_3`] = l.q.ski; turns[`toe_${l.side}`] = l.q.ski;
      }
      rig.turn(turns);
      upper.set(0, 0, 0);
      let mass = 0;
      const add = (point, w) => { upper.addScaledVector(point, w); mass += w; };
      for (const [name, rest, w] of TRUNK) add(rig.from(name, rest, a), w);
      for (const [side] of SIDES) for (const [name, k, end, w] of ARM) add(rig.from(`${name}_${side}`, V().lerpVectors(at(`${name}_${side}`), at(`${end}_${side}`), k), a), w);

      // miednica: nad kostkami tak, jak chce poza, obnizona o ugiecie, potem poprawiana z rownowagi i zasiegu nog
      const c = Math.cos(p.phi * RAD), s = Math.sin(p.phi * RAD), start = Math.cos(p.legA * RAD) * p.legR;
      let x = start, y = Math.sin(p.legA * RAD) * p.legR - p.dip;
      for (const l of legs) l.heel = p[`heel${l.side}`];
      for (let i = 0; i < 12; i++) {
        for (const l of legs) bootAt(l);
        base.addVectors(legs[0].at.ankle, legs[1].at.ankle).multiplyScalar(0.5);
        hips.set(base.x + x * c - y * s, base.y + x * s + y * c, p.side);
        hips.sub(a.copy(legs[0].socket).add(legs[1].socket).multiplyScalar(0.5).applyQuaternion(turns.hips));
        const short = Math.max(solveLeg(legs[0], p), solveLeg(legs[1], p));
        com.copy(upper).addScaledVector(hips, mass);
        for (const l of legs) com.addScaledVector(l.at.hip, LEG.thigh * 0.567).addScaledVector(l.at.knee, LEG.thigh * 0.433 + LEG.shin * 0.567).addScaledVector(l.at.ankle, LEG.shin * 0.433 + LEG.boot * 0.5).addScaledVector(l.at.toe, LEG.boot * 0.5);
        com.divideScalar(mass + 2 * (LEG.thigh + LEG.shin + LEG.boot));
        const off = (p.com - (com.x * c + com.y * s)) * p.grip, lift = Math.max(...legs.map((l) => Math.abs(l.need - l.heel)));
        if (short < 0.0005 && Math.abs(off) < 0.002 && lift < 0.3) break;
        if (short > 0) { const r = Math.hypot(x, y), k = (r - short) / r; x *= k; y *= k; }
        x = clamp(x + off * 1.2, start - 0.34, start + 0.34);
        for (const l of legs) l.heel += (l.need - l.heel) * 0.6;
      }
      for (const l of legs) {
        solveLeg(l, p);
        bone(l, 'thigh', l.at.hip, l.at.knee); bone(l, 'shin', l.at.knee, l.at.ankle);
        turns[`thigh_${l.side}`] = l.q.thigh; turns[`shin_${l.side}`] = l.q.shin; turns[`foot_${l.side}`] = l.q.boot;
        places[`ski_${l.side}_3`] = l.ski0.copy(l.ski).applyQuaternion(l.q.ski).add(l.under);
      }
      // narta wygina sie jak belka zamocowana pod butem: kat rosnie z odlegloscia od wiazania
      for (const b of chain) {
        const l = legs[b.side === 'L' ? 0 : 1], end = b.i > 3 ? 'tip' : 'tail', reach = b.i > 3 ? SKI.tip : -SKI.tail, d = Math.abs(b.x) + (b.i > 3 ? 0.16 : 0.13);
        const angle = Math.atan((2 * bend[b.side === 'L' ? 'l' : 'r'][end] * Math.min(d, reach)) / reach ** 2) * DEG;
        turns[b.name] = l.q.ski.clone().multiply(turn(b.i > 3 ? angle : -angle, 0, 0, q));
      }
      places.hips = hips;
      rig.turn(turns); rig.write(places);
    },
    /** Ile trzeba podniesc figure, zeby zaden koniec nart nie wszedl pod stok (m). */
    sunk(f) {
      if (f.phase === 'flight' && f.air < 0.5) return 0; // za progiem tyly nart sa jeszcze nad stolem, nie nad zeskokiem
      const fall = Math.tan(f.slope), air = f.phase === 'flight' ? f.height : 0;
      let deep = 0;
      for (const l of legs) for (const x of [SKI.tail, 0, SKI.tip - 0.3]) { a.set(x, 0, 0).applyQuaternion(l.q.ski).add(l.under); deep = Math.max(deep, -air - fall * a.x - a.y); }
      return deep;
    },
    // wywrotka: cialo dostaje gotowe polozenia stawow z fizyki
    rest: Object.fromEntries([['upperarm', 'forearm'], ['forearm', 'hand']].map(([a, b]) => [a, Object.fromEntries(SIDES.map(([s]) => [s, V().subVectors(at(`${b}_${s}`), at(`${a}_${s}`))]))])),
    /** Obroty uda i golenia z trzech punktow; forward rozstrzyga, gdzie jest przod prostego kolana. */
    legFrom(side, hip, knee, ankle, forward) {
      const l = legs[side === 'L' ? 0 : 1];
      a.subVectors(hip, ankle).normalize(); pole.copy(knee).sub(ankle).addScaledVector(a, -pole.dot(a)).addScaledVector(forward, 0.04); pole.addScaledVector(a, -pole.dot(a)).normalize(); l.hinge.crossVectors(pole, a);
      l.at.hip.copy(hip); l.at.knee.copy(knee); l.at.ankle.copy(ankle); l.angles.knee = V().subVectors(hip, knee).angleTo(V().subVectors(ankle, knee)) * DEG;
      return { thigh: bone(l, 'thigh', hip, knee).clone(), shin: bone(l, 'shin', knee, ankle).clone(), hinge: l.hinge };
    },
    skiPlace(side, q, under) { const l = legs[side === 'L' ? 0 : 1]; l.q.ski.copy(q); l.under.copy(under); return V().copy(l.ski).applyQuaternion(q).add(under); },
    show(next, spots) {
      Object.assign(turns, next); Object.assign(places, spots); hips.copy(spots.hips); places.hips = hips; com.copy(hips);
      for (const b of chain) turns[b.name] = turns[`ski_${b.side}_3`];
      rig.turn(turns); rig.write(places);
    },
    /** Punkt ciala po ustawieniu, w ukladzie figury. */
    point: (name, rest, out = V()) => rig.from(name, rest, out).add(name.startsWith('ski') ? places[`${name.slice(0, 5)}_3`] : hips),
    places,
  };
}
