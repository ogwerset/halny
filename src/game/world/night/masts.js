// Swiatlo z masztow: jedno zrodlo prawdy dla sniegu, drzew, ludzi, skoczka i mgly.
// Liczone wzorem w shaderze, bo kilkanascie prawdziwych lamp z cieniami nie zmiesciloby sie w budzecie.
import * as THREE from 'three';
import { clamp } from '../../../core/hill.js';

const HEAD = 29, INRUN_HEAD = 15; // m nad terenem
const COOL = new THREE.Color(0.945, 1, 1), WARM = new THREE.Color(1.09, 0.93, 0.83);
const SNOW_LEVEL = 3.5; // natezenie na srodku zeskoku, od ktorego liczy sie cala ekspozycja
const DRONE = { x: -14, y: 44, z: 12 }; // skad swieci reflektor, ktory leci nad skoczkiem poza zasiegiem masztow
const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const VALLEY = 1.3; // reflektory z dolu zeskoku, ktore swieca pod gore na zawodnika: jaka czesc jasnosci sniegu
const SPILL = 0.006; // tyle lampa swieci poza swoim stozkiem

/** Slonce albo ksiezyc zamiast masztow: ten sam zestaw pol, wiec materialy, drzewa i cienie nie wiedza o roznicy. */
export function createSun({ look }) {
  const dir = new THREE.Vector3(...look.sun.dir).normalize(), color = new THREE.Vector3(...look.sun.color);
  return {
    list: [], count: 0, key: 'slonce', sun: dir, uniforms: { uSun: { value: dir }, uSunColor: { value: color }, uOpen: { value: look.open } },
    glsl: /* glsl */`
    #define ONE_SUN
    uniform vec3 uSun, uSunColor; uniform float uOpen;
    void mastLight(vec3 p, out vec3 dL, out vec3 cL, out vec3 dR, out vec3 cR) { dL = uSun; cL = uSunColor; dR = vec3(0., 1., 0.); cR = vec3(0.); }`,
    follow() {}, toward: () => [dir, dir],
  };
}

export function createMasts({ hill, anchors, ground, look }) {
  const list = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const { x, y, z } of anchors.masts) {
    const side = Math.sign(z), at = V(x, y + HEAD, z), aimX = x + 6;
    list.push({ at, side, foot: y, aim: V(aimX, hill.surface(Math.max(1, aimX)), side * 3).sub(at).normalize(), power: COOL.clone().multiplyScalar(x > hill.flatX - 20 ? 0.6 : 1), // na plaskim wybiegu stozki zachodza na siebie
      cone: [0.66, 0.88] });
  }
  // przy rozbiegu nizsze i cieplejsze, po trzy na strone
  for (const u of [16, 64, 100]) for (const side of [-1, 1]) {
    const p = hill.inrunAt(u), z = side * 15, foot = ground.groundHeight(hill, p.x, z), at = V(p.x, p.y + INRUN_HEAD, z);
    list.push({ at, side, foot, aim: V(p.x - 1, p.y, 0).sub(at).normalize(), power: WARM.clone().multiplyScalar(side < 0 ? 0.78 : 0.22) /* jeden wyrazny cien zamiast dwoch rownych */, cone: [0.42, 0.8] });
  }
  const count = list.length + 1, d = V(0, 0, 0);
  const lit = (m, p) => {
    d.copy(m.at).sub(p);
    const r2 = d.lengthSq() + 4, c = -d.normalize().dot(m.aim), t = Math.min(1, Math.max(0, (c - m.cone[0]) / (m.cone[1] - m.cone[0])));
    return ((t * t * (3 - 2 * t)) * (1 - SPILL) + SPILL) / r2;
  };
  // wspolna moc tak, zeby snieg w polowie zeskoku mial zawsze te sama jasnosc
  const mid = V(hill.n * 0.6, hill.surface(hill.n * 0.6), 0), up = V(Math.sin(hill.slope(hill.n * 0.6)), Math.cos(hill.slope(hill.n * 0.6)), 0);
  let sum = 0;
  for (const m of list) { const e = lit(m, mid); sum += e * m.power.g * Math.max(0, d.dot(up)); }
  for (const m of list) m.power.multiplyScalar(SNOW_LEVEL / sum);

  // chory wiatr wynosi skoczka nad maszty i za stadion. Tam leci nad nim reflektor, na zwyklym skoku zgaszony
  const drone = { at: V(0, 500, DRONE.z), side: 1, loose: true, aim: V(-DRONE.x, -DRONE.y, -DRONE.z).normalize(), power: new THREE.Color(0, 0, 0), cone: [0.72, 0.97] };
  list.push(drone);
  const uniforms = {
    uMastAt: { value: list.map((m) => new THREE.Vector4(m.at.x, m.at.y, m.at.z, m.side)) },
    uMastAim: { value: list.map((m) => new THREE.Vector4(m.aim.x, m.aim.y, m.aim.z, m.cone[0])) },
    uMastPower: { value: list.map((m) => new THREE.Vector4(m.power.r, m.power.g, m.power.b, m.cone[1])) }, uOpen: { value: look.open }, uValley: { value: new THREE.Vector2(hill.flatX, VALLEY * SNOW_LEVEL) },
  };
  const glsl = /* glsl */`
    #define MASTS ${count}
    uniform vec4 uMastAt[MASTS], uMastAim[MASTS], uMastPower[MASTS]; uniform float uOpen;
    /** Suma swiatla lewych (L) i prawych (R) masztow: d = kierunek wazony moca, c = barwa i moc. */
    void mastLight(vec3 p, out vec3 dL, out vec3 cL, out vec3 dR, out vec3 cR) {
      dL = dR = cL = cR = vec3(0.);
      for (int i = 0; i < MASTS; i++) {
        vec3 d = uMastAt[i].xyz - p; float r2 = dot(d, d) + 4.; vec3 l = d * inversesqrt(r2);
        float e = (smoothstep(uMastAim[i].w, uMastPower[i].w, dot(-l, uMastAim[i].xyz)) * ${1 - SPILL} + ${SPILL}) / r2;
        vec3 c = uMastPower[i].rgb * e; l *= c.g;
        if (uMastAt[i].w < 0.) { dL += l; cL += c; } else { dR += l; cR += c; }
      }
      dL /= max(cL.g, 1e-6); dR /= max(cR.g, 1e-6);
    }`;
  const best = [V(0, 0, 0), V(0, 0, 0)];
  return {
    list, count, key: `maszty${count}`, sun: null, uniforms, glsl,
    /** Ustawia reflektor nad skoczkiem. f: migawka skoku. */
    follow(f) {
      const on = f.phase === 'inrun' || f.phase === 'gate' ? 0 : Math.max(smooth(f.height ?? 0, 13, 26), smooth(f.x, hill.endX - 30, hill.endX + 8)), i = count - 1;
      drone.at.set(f.x + DRONE.x, f.y + DRONE.y, DRONE.z); drone.power.copy(COOL).multiplyScalar(on * SNOW_LEVEL * 0.75 * (DRONE.x ** 2 + DRONE.y ** 2 + DRONE.z ** 2));
      uniforms.uMastAt.value[i].set(drone.at.x, drone.at.y, drone.at.z, drone.side); uniforms.uMastPower.value[i].set(drone.power.r, drone.power.g, drone.power.b, drone.cone[1]);
    },
    /** Kierunki, z ktorych pada cien w punkcie p: [lewy, prawy]. */
    toward(p) {
      for (const [i, side] of [[0, -1], [1, 1]]) {
        best[i].set(0, 0, 0);
        for (const m of list) if (m.side === side) { const e = lit(m, p) * m.power.g; best[i].addScaledVector(d, e); }
        best[i].normalize();
      }
      return best;
    },
  };
}
