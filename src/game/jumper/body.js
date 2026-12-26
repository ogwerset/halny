// Cialo z parametrow pozy. Prowadza stopy: narty leza tam, gdzie kaze skok, buty siedza w wiazaniach, nogi licza sie same (IK),
// a miednica przesuwa sie tak, zeby srodek ciezkosci wypadal nad stopami. Dzieki temu kazda poza stoi, a nie udaje.
import * as THREE from 'three';
import { seatAt } from '../../core/seat.js';
import { CHWYT } from './moods.js';
import { SIDES, turn } from './rig.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, DEG = 180 / Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const SKI = { tail: -0.817, tip: 1.583, half: 0.056, gap: 0.018 };
/** Jak daleko od srodka musi stac stopa (m), zeby jej narta, rozchylona o tyle stopni na zewnatrz (minus: dziobem do srodka), nie weszla na polowe drugiej. W pelnym V tyly prawie sie stykaja, a nigdy nie krzyzuja. */
export const apart = (angle) => SKI.gap + SKI.half * Math.cos(angle * RAD) + (angle > 0 ? -SKI.tail : SKI.tip) * Math.abs(Math.sin(angle * RAD));
/**
 * Zakresy stawow, ktorych nie wolno przekroczyc. dorsi: najmniejszy kat miedzy golenia a podeszwa buta, dalej podnosi sie pieta. Stopa w kostce zgina sie do ok. 50 stopni,
 * reszte daje klin pod pieta w srodku buta. heel: tyle pozwala piecie trzpien wiazania (MOST w tools/blender/skoczek/sprzet.py).
 */
export const LIMITS = { dorsi: 32, heel: 22, reach: 0.994, knee: 42 };

// Udzial czesci ciala w masie (Winter, bez nart) i ich srodki w pozie stojacej
const TRUNK = [['hips', V(0, 1.062, 0), 0.142], ['spine', V(0, 1.2, 0), 0.139], ['chest', V(-0.005, 1.375, 0), 0.216], ['head', V(0, 1.7, 0), 0.093]];
const ARM = [['upperarm', 0.436, 'forearm', 0.028], ['forearm', 0.6, 'hand', 0.024]];
const LEG = { thigh: 0.1, shin: 0.0465, boot: 0.028 };

/** Stopnie, o ktore obojczyk idzie w gore przy rece nad glowa i w przod przy rece wyciagnietej. */
const GIRDLE = { lift: 32, reach: 15 };

/**
 * Rzeczy, ktorych dotykaja dlonie, dla prawej reki (lewa to odbicie). at: nadgarstek (m), way: dokad wskazuja palce, back: w ktora strone patrzy grzbiet dloni, elbow: kierunek lokcia, arc: o ile w polowie drogi nadgarstek odchodzi od prostej.
 * Belka jest w osiach skoczni, liczona od srodka deski, a reszta w osiach swojej kosci (on), w pozie stojacej.
 */
const HOLD = { at: V(0.048, 0.09, 0.335), way: V(0.629, -0.766, 0.134), back: V(0.749, 0.643, 0.159), elbow: V(-0.95, 0.2, 0.18), uneven: 0.03 }; // uneven: lewa dlon lezy o tyle m dalej, bo nikt nie siada jak pod linijke
const EYES = { on: 'head', at: V(0.135, 1.555, 0.165), way: V(-0.15, 0.85, -0.45), back: V(0.75, 0.1, 0.6), elbow: V(0.15, -0.8, 0.55), nudge: V(0, 1, 0), arc: V(0.13, 0, 0.07) };
const CAP = { on: 'head', at: V(0.04, 1.86, 0.17), way: V(-0.1, 0.3, -0.93), back: V(0, 0.93, 0.35), elbow: V(0.1, 0.2, 1), nudge: V(0, 0.9, 0.4), arc: V(0.2, 0, 0.2) };
const WAIST = { on: 'hips', at: V(-0.02, 1.035, 0.235), way: V(0.74, -0.38, -0.42), back: V(0.3, 0.5, 0.8), elbow: V(-0.45, -0.1, 1), arc: V(0.06, 0, 0.1) };

export function createBody(rig) {
  const at = (name) => rig.bones.get(name).at, hipRest = at('hips'), X = V(1, 0, 0), Z = V(0, 0, 1);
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
  // Rece: w pozie stojacej ramie wisi 36 stopni od pionu. Lokiec to zawias w poprzek ramienia, wiec zgiecie zawsze unosi dlon tam, gdzie u czlowieka
  const DOWN = V(0, -1, 0), arms = SIDES.map(([side, s]) => { const way = V().subVectors(at(`forearm_${side}`), at(`upperarm_${side}`)).normalize(); return { side, s, way, hinge: V().crossVectors(way, V(1, 0, 0)).normalize(), dir: V() }; });
  /** Obrecz barkowa i miesien nad stawem: powyzej 25 stopni uniesienia bark idzie w gore i w przod za ramieniem, a pol obrotu stawu bierze na siebie kosc `delt`, zeby rekaw sie nie zapadal. */
  function girdle(q2) {
    for (const { side, s, way, dir } of arms) {
      const chest = turns.chest, up = turns[`upperarm_${side}`]; dir.copy(way).applyQuaternion(up).applyQuaternion(q2.copy(chest).invert());
      const high = clamp((dir.angleTo(DOWN) * DEG - 25) / 140, 0, 1), lift = high * (1.6 - 0.6 * high) * GIRDLE.lift, reach = clamp(dir.x, -0.4, 1) * GIRDLE.reach;
      const shoulder = (turns[`shoulder_${side}`] ??= new THREE.Quaternion()).copy(chest).multiply(turn(0, -s * lift, s * reach, q2));
      (turns[`delt_${side}`] ??= new THREE.Quaternion()).slerpQuaternions(shoulder, up, 0.5);
    }
  }
  // Chwyt: osie dloni i kosci w pozie stojacej, do ustawiania reki od nadgarstka wstecz
  const axes = (y, z, out = new THREE.Matrix4()) => { const b = y.clone().normalize(), c = z.clone().addScaledVector(b, -z.dot(b)).normalize(); return out.makeBasis(V().crossVectors(b, c), b, c); };
  for (const r of arms) {
    const from = at(`forearm_${r.side}`), wrist = at(`hand_${r.side}`); r.long = [from.distanceTo(at(`upperarm_${r.side}`)), wrist.distanceTo(from)]; r.fore = V().subVectors(wrist, from).normalize();
    r.rest = { upper: axes(r.way, r.hinge).transpose(), fore: axes(r.fore, r.hinge).transpose(), hand: axes(r.fore, V().crossVectors(r.fore, X).multiplyScalar(r.s)).transpose() }; r.free = [0, 1, 2].map(() => new THREE.Quaternion());
  }
  const NAMES = ['upperarm', 'forearm', 'hand'], wrist = V(), reach = V(), elbow = V(), plane = V(), aimQ = new THREE.Quaternion(), twist = new THREE.Quaternion();
  const facing = (rest, y, z) => new THREE.Quaternion().setFromRotationMatrix(axes(y, z).multiply(rest));
  let spread = 0; const grasp = { L: 0, R: 0 }; // rozlozone i zawiniete palce
  /**
   * Dlonie, ktore czegos dotykaja: belki, gogli, kasku. Bark idzie za cialem, nadgarstek zostaje na swoim miejscu, a lokiec wypada miedzy nimi.
   * Belke dlon puszcza dopiero wtedy, gdy reka juz do niej nie siega.
   */
  function touch(p) {
    grasp.L = grasp.R = 0; spread = clamp(p.open ?? 0, 0, 1);
    const holds = (p.holdL > 0.005 || p.holdR > 0.005) && !(p.slid > 1.2), face = p.eyesL > 0.005 || p.eyesR > 0.005 || p.cap > 0.005 || p.waistL > 0.005 || p.waistR > 0.005 || p.grabL > 0.005 || p.grabR > 0.005; if (!holds && !face) return;
    const [bx, by] = seatAt(-p.phi * RAD), c = Math.cos(p.phi * RAD), s = Math.sin(p.phi * RAD), gone = p.slid ?? 0;
    for (const r of arms) NAMES.forEach((n, i) => r.free[i].copy(turns[`${n}_${r.side}`]));
    const mine = (v, r, out) => out.copy(v).setZ(v.z * r.s), way = V(), back = V(), fore = V(), bow = V(), to = V();
    for (let pass = 0; pass < 2; pass++) {
      for (const r of arms) {
        // zaczyna od zwyklej pozy, a kazda rzecz przyciaga nadgarstek do siebie; do twarzy idzie lukiem, przodem i bokiem, zeby nie przejsc przez udo ani przez druga dlon
        const [la, lb] = r.long, from = rig.from(`upperarm_${r.side}`, at(`upperarm_${r.side}`), V()).add(hips), [up0, low0, palm] = r.free.map((x) => x.clone()); let most = 0, sum = 0, near = 0; grasp[r.side] = 0;
        bow.copy(r.way).applyQuaternion(up0); wrist.copy(bow).multiplyScalar(la).add(a.copy(r.fore).applyQuaternion(low0).multiplyScalar(lb)).add(from);
        for (const [spot, want, curl] of [[HOLD, holds ? p[`hold${r.side}`] : 0, 1], [EYES, p[`eyes${r.side}`], 0.45], [CAP, r.side === 'R' ? p.cap : 0, 0], [WAIST, p[`waist${r.side}`], 0.3], [CHWYT[r.side], p[`grab${r.side}`], CHWYT[r.side].curl]]) {
          if (!(want > 0.005)) continue;
          mine(spot.at, r, to); mine(spot.way, r, way); mine(spot.back, r, back); mine(spot.elbow, r, pole);
          if (spot === CHWYT[r.side]) { to.copy(spot.at); way.copy(spot.way); back.copy(spot.back); pole.copy(spot.elbow); } // te punkty sa juz po wlasciwej stronie
          else if (spot === HOLD) to.add(a.set(bx - gone * c, by - gone * s, r.side === 'L' ? HOLD.uneven * r.s : 0));
          else { if (spot.nudge) to.addScaledVector(mine(spot.nudge, r, a), p.fidget); rig.from(spot.on, to, to).add(hips); way.applyQuaternion(turns[spot.on]); back.applyQuaternion(turns[spot.on]); pole.applyQuaternion(turns.chest); }
          const k = clamp(want, 0, 1), blend = k * k * (3 - 2 * k), arc = 4 * blend * (1 - blend), far = clamp(1 - (reach.subVectors(to, from).length() - la - lb) / 0.4, 0, 1), touches = far * far * (3 - 2 * far);
          wrist.lerp(to, blend); bow.lerp(pole.normalize(), blend); palm.slerp(facing(r.rest.hand, way, back), blend); most = Math.max(most, blend); sum += blend; near += touches * blend; grasp[r.side] += (curl * touches - grasp[r.side]) * blend;
          if (spot.arc) wrist.addScaledVector(mine(spot.arc, r, a), arc);
        }
        near /= sum || 1; if (near <= 0) continue; // near: czy siega
        reach.subVectors(wrist, from);
        const d = clamp(reach.length(), Math.abs(la - lb) + 0.02, (la + lb) * 0.995), along = (la * la - lb * lb + d * d) / (2 * d); reach.normalize();
        bow.addScaledVector(reach, -bow.dot(reach)).normalize();
        elbow.copy(reach).multiplyScalar(along).addScaledVector(bow, Math.sqrt(Math.max(0, la * la - along * along))); // wzgledem barku
        fore.copy(reach).multiplyScalar(d).sub(elbow); plane.crossVectors(elbow, fore); // zawias lokcia
        const up = facing(r.rest.upper, elbow, plane), low = facing(r.rest.fore, fore, plane);
        // skret dloni bierze na siebie po polowie przedramie i nadgarstek
        aimQ.copy(low).invert().multiply(palm); let t = 2 * Math.atan2(aimQ.x * r.fore.x + aimQ.y * r.fore.y + aimQ.z * r.fore.z, aimQ.w); if (t > Math.PI) t -= 2 * Math.PI; if (t < -Math.PI) t += 2 * Math.PI;
        low.multiply(twist.setFromAxisAngle(r.fore, t * 0.55));
        const soft = clamp(most * 3, 0, 1) * near; turns[`upperarm_${r.side}`] = up0.slerp(up, soft); turns[`forearm_${r.side}`] = low0.slerp(low, soft); turns[`hand_${r.side}`] = r.free[2].clone().slerp(palm, near);
      }
      girdle(q); rig.turn(turns);
    }
  }
  const hips = V(), com = V(), upper = V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), a = V(), pole = V(), base = V(), forward = V(), turns = {}, places = {};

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

  // Pod butem narta jest sztywna, dalej jej kat rosnie rowno z odlegloscia: grubosc maleje ku koncom tak samo jak moment, wiec wygina sie w luk
  const CHAIN = [['tip', 0.2, [[4, 0.19, 0.5], [5, 0.5, 0.85], [6, 0.85, 1.21], [7, 1.21, SKI.tip]]], ['tail', 0.1, [[2, 0.09, 0.31], [1, 0.31, 0.55], [0, 0.55, -SKI.tail]]]].flatMap(([part, stiff, bones]) => {
    const angle = ([, a, b]) => Math.max(0, (Math.max(a, stiff) + b) / 2 - stiff) * (Math.min(b, 9) > stiff ? 1 : 0), whole = bones.reduce((sum, b) => sum + angle(b) * (b[2] - b[1]), 0);
    return bones.map((b) => ({ i: b[0], part, k: angle(b) / whole }));
  });
  /** Wygina konce nart o tyle, ile mowi bend ({ l: { tip, tail }, r } w metrach). */
  function curve(bend) {
    for (const [side] of SIDES) for (const { i, part, k } of CHAIN) turns[`ski_${side}_${i}`] = turns[`ski_${side}_3`].clone().multiply(turn(Math.atan(bend[side === 'L' ? 'l' : 'r'][part] * k) * DEG * (part === 'tip' ? 1 : -1), 0, 0, q));
  }
  const flat = { l: { tip: 0, tail: 0 }, r: { tip: 0, tail: 0 } };
  return {
    legs, com, hips, turns, grasp, get spread() { return spread; },
    /** Nieruchoma poza na plaskim, do podgladu modelu. */
    pose(p, phi = 0) { this.solve({ ...p, phi, ski: phi, dip: 0, grip: phi ? 0 : 1 }, flat); },
    /**
     * p: poza z poses.js plus phi (kat ukladu ciala do poziomu), ski, skiL, skiR (kat nart do poziomu, srednio i kazdej z osobna), dip (ugiecie nog w m), grip (0..1, jak mocno pilnowac rownowagi),
     * bend: { l: { tip, tail }, r } z frame.ski. Poczatek ukladu lezy na sniegu miedzy kostkami.
     */
    solve(p, bend) {
      // tulow, glowa i rece; katy wzgledem phi
      const lean = p.torso - 90 + p.phi, { roll, twist } = p;
      turns.hips = turn(lean - p.bend * 0.6, roll * 0.5, -twist * 0.5); turns.spine = turn(lean, roll * 0.8); turns.chest = turn(lean + p.bend, roll, twist);
      const look = p.head - 90 + p.phi, nape = lean + p.bend; // kark idzie za plecami, a glowe odchyla dopiero jego gora
      turns.neck = turn(nape + 11 * Math.tanh((look - nape) / 22) + p.neck, roll * 0.6, (twist + p.yaw) * 0.45); turns.head = turn(look, roll * 0.25, p.yaw);
      // rece: ramie w bok (out) i w przod (arm), obrot wokol wlasnej osi (flare: przedramie na zewnatrz, a przy rece w bok w gore), potem zgiecie lokcia (fore)
      for (const { side, s, way, hinge } of arms) {
        const upper = (turns[`upperarm_${side}`] = turn(lean + p.bend + p[`arm${side}`]).multiply(turn(0, -s * (p[`out${side}`] - 36)))).multiply(q.setFromAxisAngle(way, s * p[`flare${side}`] * RAD));
        turns[`forearm_${side}`] = upper.clone().multiply(q.setFromAxisAngle(hinge, p[`fore${side}`] * RAD)).multiply(q.setFromAxisAngle(way, -s * p.pron * 0.45 * RAD)); turns[`hand_${side}`] = turns[`forearm_${side}`].clone().multiply(q.setFromAxisAngle(way, -s * p.pron * 0.55 * RAD)).multiply(q.setFromAxisAngle(hinge, 2 * RAD)).multiply(q.setFromAxisAngle(X, -s * 20 * RAD * clamp((p[`out${side}`] - 35) / 40, 0, 1))); // przy rekach w bok dlon prostuje sie i lapie powietrze, zamiast zwisac
      }
      girdle(q);
      for (const l of legs) {
        turn(p[`ski${l.side}`] ?? p.ski, 0, 0, l.q.ski).multiply(turn(0, -l.s * p.edge + p.tilt, -l.s * p.v + p.skew));
        l.under.set(l.s * p.split * 0.5, 0, l.s * Math.max(p.stance, apart(p.v - l.s * p.skew))).applyAxisAngle(Z, p.ski * RAD);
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
        hips.set(base.x + x * c - y * s, base.y + x * s + y * c, p.side + base.z); // stopy rozchylone nierowno ciagna miednice za soba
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
      touch(p);
      curve(bend);
      places.hips = hips;
      rig.turn(turns); rig.write(places);
    },
    /** Ile trzeba podniesc figure, zeby zaden koniec nart nie wszedl pod stok (m). */
    sunk(f) {
      if (f.phase === 'flight' && f.air < 0.5) return 0; // za progiem tyly nart sa jeszcze nad stolem, nie nad zeskokiem
      const fall = Math.tan(f.slope) * Math.cos(f.swerve ?? 0), air = f.phase === 'flight' ? f.height : 0;
      let deep = 0;
      for (const l of legs) for (const [x, y] of [[SKI.tail, f.ski[l.side === 'L' ? 'l' : 'r'].tail], [0, 0], [SKI.tip - 0.3, f.ski[l.side === 'L' ? 'l' : 'r'].tip * 0.62]]) { a.set(x, y, 0).applyQuaternion(l.q.ski).add(l.under); deep = Math.max(deep, -air - fall * a.x - a.y); }
      return deep;
    },
    // wywrotka: cialo dostaje gotowe polozenia stawow z fizyki
    /** Zgiecie kolana z trzech punktow i kostki z obrotu buta, dla fald ubrania. */
    bent(side, hip, knee, ankle) { const l = legs[side === 'L' ? 0 : 1]; l.at.hip.copy(hip); l.at.knee.copy(knee); l.at.ankle.copy(ankle); l.angles.knee = a.subVectors(hip, knee).angleTo(pole.subVectors(ankle, knee)) * DEG; l.angles.ankle = clamp(pole.negate().angleTo(a.set(1, 0, 0).applyQuaternion(turns[`foot_${side}`])) * DEG, 0, 120); },
    skiPlace(side, q, under) { const l = legs[side === 'L' ? 0 : 1]; l.q.ski.copy(q); l.under.copy(under); return V().copy(l.ski).applyQuaternion(q).add(under); },
    show(next, spots, bend) {
      grasp.L = grasp.R = 0; spread = 0.7; Object.assign(turns, next); girdle(q); Object.assign(places, spots); hips.copy(spots.hips); places.hips = hips; com.copy(hips);
      curve(bend);
      rig.turn(turns); rig.write(places);
    },
    /** Punkt ciala po ustawieniu, w ukladzie figury. */
    point: (name, rest, out = V()) => rig.from(name, rest, out).add(name.startsWith('ski') ? places[`${name.slice(0, 5)}_3`] : hips),
    /** Staw po nazwie, w ukladzie figury. */
    joint: (name, out = V()) => rig.from(name, at(name), out).add(hips),
    /** Kosc modelu po nazwie, do zblizen w narzedziach. */
    bone: (name) => rig.bones.get(name).bone,
    places,
  };
}
