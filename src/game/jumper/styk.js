// Styk ud z tulowiem. W glebokim przysiadzie klatka lezy na udach, wiec brzuch i stroj ustepuja, zamiast wchodzic w noge: kazdy punkt przodu tulowia,
// ktory wypadlby wewnatrz uda, laduje na jego wierzchu. Liczy to karta po ugieciu koscmi, a ten sam wzor w JS sluzy testowi (tests/udo.test.js).
import * as THREE from 'three';

// Udo z nogawka to rura o owalnym przekroju: przod (ku tulowiowi) i bok, w metrach na wysokosci t (0 biodro, 1 kolano). Zmierzone na siatce w pozie najazdu. in: od kiedy styk dziala, wyzej jest fald pachwiny
const UDO = { front: 0.147, frontSlope: 0.096, side: 0.114, sideSlope: 0.04, from: 0.06, full: 0.28, gap: 0.004 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, V = () => new THREE.Vector3();
const f = (v) => v.toFixed(4);

export function createStyk() {
  const legs = [0, 1].map(() => ({ hip: V(), knee: V(), way: new THREE.Vector4() })), uniforms = { uBiodro: { value: legs.map((l) => l.hip) }, uKolano: { value: legs.map((l) => l.knee) }, uTulow: { value: legs.map((l) => l.way) } };
  const axis = V(), up = V(), chest = V(), hips = V(), back = V(), d = V();
  return {
    uniforms,
    /** body: cialo juz ustawione w tej klatce. way: kierunek od uda do tulowia i jak mocno dziala styk (0, gdy noga jest wyprostowana). */
    set(body) {
      body.joint('neck', chest); body.joint('hips', hips); up.subVectors(chest, hips).normalize(); back.set(-1, 0, 0).applyQuaternion(body.turns.spine);
      for (const [i, s] of ['L', 'R'].entries()) {
        const l = legs[i]; body.joint(`thigh_${s}`, l.hip); body.joint(`shin_${s}`, l.knee); axis.subVectors(l.knee, l.hip).normalize(); const along = up.dot(axis);
        d.copy(up).multiplyScalar(1 - Math.max(0, along)).addScaledVector(back, Math.max(0, along)); d.addScaledVector(axis, -d.dot(axis)).normalize(); // noga w poprzek tulowia pcha go w gore, a noga wzdluz brzucha w strone plecow
        l.way.set(d.x, d.y, d.z, smooth(-0.2, 0.12, along));
      }
    },
    /** To samo co w karcie: przesuwa punkt tulowia p (uklad figury). */
    push(p, weight = 1) {
      for (const { hip, knee, way } of legs) {
        axis.subVectors(knee, hip); const long = axis.length(); axis.divideScalar(long); d.subVectors(p, hip); const t = d.dot(axis) / long, up_ = d.dot(way), side = Math.sqrt(Math.max(0, d.lengthSq() - (t * long) ** 2 - up_ * up_));
        const past = Math.max(0, t - 1) * long, k = 1 - (side / (UDO.side - UDO.sideSlope * clamp(t, 0, 1))) ** 2 - (past / 0.06) ** 2; if (k <= 0) continue;
        const top = (UDO.front - UDO.frontSlope * clamp(t - 0.35, 0, 0.65)) * Math.sqrt(k) + UDO.gap;
        p.addScaledVector(way, Math.max(0, top - up_) * way.w * smooth(UDO.from, UDO.full, t) * weight);
      }
      return p;
    },
  };
}

/** Kod wierzcholka po ugieciu koscmi. torso: numery kosci tulowia w szkielecie. */
export const stykGlsl = (torso) => `
  { vec4 mine_ = vec4(0.); for (int c = 0; c < 4; c++) { float b_ = skinIndex[c]; mine_[c] = ${torso.map((i) => `float(abs(b_ - ${f(i)}) < .5)`).join(' + ')}; }
    float w_ = smoothstep(.45, .9, dot(mine_, skinWeight));
    if (w_ > 0.) for (int i = 0; i < 2; i++) if (uTulow[i].w > 0.) {
      vec3 a_ = uKolano[i] - uBiodro[i], d_ = transformed - uBiodro[i]; float l_ = length(a_); a_ /= l_; float t_ = dot(d_, a_) / l_, u_ = dot(d_, uTulow[i].xyz), s2 = max(0., dot(d_, d_) - t_ * t_ * l_ * l_ - u_ * u_);
      float r_ = ${f(UDO.side)} - ${f(UDO.sideSlope)} * clamp(t_, 0., 1.), past = max(0., t_ - 1.) * l_ / .06, k_ = 1. - s2 / (r_ * r_) - past * past;
      if (k_ > 0.) transformed += uTulow[i].xyz * max(0., (${f(UDO.front)} - ${f(UDO.frontSlope)} * clamp(t_ - .35, 0., .65)) * sqrt(k_) + ${f(UDO.gap)} - u_) * uTulow[i].w * smoothstep(${f(UDO.from)}, ${f(UDO.full)}, t_) * w_; } }\n`;
export const STYK_HEAD = 'uniform vec3 uBiodro[2], uKolano[2]; uniform vec4 uTulow[2];\n';
