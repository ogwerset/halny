// Faldy kombinezonu w zgieciach. Model niesie gotowe poprawki na kolana, kostki, biodra, barki i rece nad glowa (klucze ksztaltu), a tu liczy sie, ile ktorej potrzeba w tej pozie.
import * as THREE from 'three';
import { POSES } from './poses.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// samo uginanie koscmi psuje ksztalt mniej wiecej z kwadratem kata, wiec poprawka tez rosnie szybciej niz kat; liniowa robila szpic pod posladkiem
const CURVE = { kolano: 2, biodro: 2.4, bark: 1, reka: 1.3, kostka: 1 };
// powyzej kata z dojazdu poprawka juz nie pasuje do zgiecia i wypycha rog z boku kolana, dlatego slabnie
const share = (t, curve) => (t <= 1 ? t ** curve : Math.max(0.45, 1 - (t - 1) * 2.2));

export function createFolds(model, rig, body) {
  const meshes = [], at = (n) => rig.bones.get(n).at, dir = V(), back = new THREE.Quaternion();
  model.traverse((o) => { if (o.morphTargetDictionary) meshes.push(o); });
  const rest = { L: {}, R: {} };
  for (const s of ['L', 'R']) { rest[s].thigh = V().subVectors(at(`shin_${s}`), at(`thigh_${s}`)).normalize(); rest[s].arm = V().subVectors(at(`forearm_${s}`), at(`upperarm_${s}`)).normalize(); rest[s].fore = V().subVectors(at(`hand_${s}`), at(`forearm_${s}`)).normalize(); }
  /** Kierunek kosci w ukladzie jej rodzica: udo wzgledem miednicy, ramie wzgledem klatki. */
  const local = (bone, parent, way) => dir.copy(way).applyQuaternion(body.turns[bone]).applyQuaternion(back.copy(body.turns[parent]).invert());
  const measure = {
    kolano: (s, i) => 180 - body.legs[i].angles.knee,
    biodro: (s) => { local(`thigh_${s}`, 'hips', rest[s].thigh); return Math.atan2(dir.x, -dir.y); },
    kostka: (s, i) => body.legs[i].angles.ankle,
    reka: (s) => { local(`upperarm_${s}`, 'chest', rest[s].arm); return Math.acos(clamp(-dir.y, -1, 1)); },
    bark: (s, i) => { local(`upperarm_${s}`, 'chest', rest[s].arm); return Math.asin(clamp(dir.z * (i ? 1 : -1), -1, 1)); },
  };
  // zero to lot, jedynka to poza, z ktorej wzieto faldy
  const range = {}, read = (pose, phi, k) => { body.pose(POSES[pose], phi); return measure[k]('R', 1); };
  for (const [k, full] of [['kolano', 'dojazd'], ['biodro', 'dojazd'], ['bark', 'telemark'], ['reka', 'gora'], ['kostka', 'stoi']]) range[k] = [read(k === 'reka' ? 'telemark' : 'lot', k === 'reka' ? 0 : 6, k), read(full, 0, k)];
  const amount = {}, bent = (s) => local(`forearm_${s}`, `upperarm_${s}`, rest[s].fore).angleTo(rest[s].arm); // lokiec nie ma wlasnego klucza ksztaltu, zalamania rysuje cloth.js
  return {
    meshes, amount,
    update() {
      for (const k in range) for (const [i, s] of ['L', 'R'].entries()) amount[`${k}_${s}`] = share(clamp((measure[k](s, i) - range[k][0]) / (range[k][1] - range[k][0]), 0, k === 'kostka' ? 1 : 9), CURVE[k]);
      for (const s of ['L', 'R']) { amount[`chwyt_${s}`] = body.grasp[s]; amount[`palce_${s}`] = body.spread * (1 - body.grasp[s]); }
      for (const s of ['L', 'R']) amount[`lokiec_${s}`] = clamp((bent(s) - 0.12) / 1.1, 0, 1);
      for (const s of ['L', 'R']) amount[`bark_${s}`] *= 1 - Math.min(1, amount[`reka_${s}`]); // nad glowa zostaja same faldy z rak w gorze
      for (const m of meshes) for (const n in m.morphTargetDictionary) m.morphTargetInfluences[m.morphTargetDictionary[n]] = amount[n] ?? 0;
    },
  };
}
