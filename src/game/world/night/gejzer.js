// Pod sniegiem na Hali Serowina jest ser. Gdy skoczek wbije sie w zeskok, tryska spod niego raz, a tam, gdzie cialo sie zatrzyma, wybucha prawdziwy gejzer: slup, ktory rwie sie na krople, opada i rozlewa sie w dol stoku.
// Kazda kropla ma tor policzony raz z miejsca i chwili wybuchu, wiec powtorka i kazdy ekran w pokoju pokazuja to samo. Gladka powierzchnie sklada z kropel ciecz.js.
import * as THREE from 'three';
import { lezy, tryska } from '../../maskotka.js';
import { canvasTexture } from './build.js';
import { createPowierzchnia } from './ciecz.js';

const G = 9.81, smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, hash = (n) => { const x = Math.sin(n * 127.1 + 41.7) * 43758.5453; return x - Math.floor(x); };
const CELL = 0.1, STEAM = 16;
/** Wytrysk spod sunacego ciala jest krotki i leci razem z nim, ten pod lezacym duzy. high: m, long: s tryskania, late: s od zdarzenia do pierwszej kropli, size i low: pudlo wokol wylotu (m). */
const SPURT = { high: 3.3, long: 0.42, late: 0.02, many: 170, drops: 150, wide: 0.24, cell: 0.1, size: [9, 7, 6], low: [-4, -3.4, -3], most: 16000 }, MAIN = { high: 7.2, long: 3.7, late: 0.5, many: 760, drops: 280, wide: 0.12, cell: 0.1, size: [11, 13, 8], low: [-3.8, -4.6, -4], most: 48000 };
const EVERY = 1.05, MOST = 9; // s miedzy wytryskami w czasie suniecia i ile ich najwyzej

/** Kiedy i z jaka sila tryska: pierwszy strzal, potem coraz slabsze porcje. e: s od poczatku, -> ulamek pelnej predkosci */
export const sila = (e, long) => { const k = e / long; return k < 0 || k > 1 ? 0 : (1 - 0.62 * k * k) * (0.8 + 0.2 * Math.cos(e * 7.4)) * smooth((1 - k) / 0.12) * (0.55 + 0.45 * smooth(e / 0.12)); };

/** Tory kropel jednego wybuchu. ground(x, z): wysokosc sniegu, go: predkosc ciala w poziomie, ktora krople zabieraja ze soba. -> [{ e, v, t, x, z, y, r }] */
export function tory({ x, y, z, go = 0, seed }, { high, long, wide }, many, ground, fine = false) {
  const top = Math.sqrt(2 * G * high), out = [];
  for (let i = 0; i < many; i++) {
    const [a, b, c, d] = [1, 2, 3, 4].map((n) => hash(i * 5.31 + n * 17.7 + seed + (fine ? 400 : 0))), e = long * ((i + a) / many) ** 1.12, up = top * sila(e, long) * (fine ? 0.62 + 0.55 * b : 0.74 + 0.3 * b), turn = 6.283 * c, off = up * (fine ? 0.06 + 0.3 * d : wide * d ** 0.6), weave = up * 0.035, v = [Math.cos(turn) * off + weave * Math.sin(e * 6.1 + seed) + 0.25 + go * (0.76 + 0.22 * a), up, Math.sin(turn) * off + weave * Math.cos(e * 4.7 + seed)], X = x + go * e, Y = go ? ground(X, z) : y;
    let t = (2 * up) / G, land = Y; for (let k = 0; k < 6; k++) { land = ground(X + v[0] * t, z + v[2] * t); t = (up + Math.sqrt(Math.max(0, up * up + 2 * G * (Y - land)))) / G; } // az tor spotka stok
    out.push({ e, v, t, from: [X, Y, z], x: X + v[0] * t, z: z + v[2] * t, y: land, r: fine ? 0.018 + 0.045 * d * d : 0.07 + 0.13 * a ** 3, k: b, turn, mate: 0.45 + 0.5 * c });
  }
  return out;
}

export function createGejzer({ hill, material, on }) {
  const object = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(), way = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), NONE = new THREE.Matrix4().makeScale(0, 0, 0); object.visible = false;
  const puff = canvasTexture(64, 64, (g) => { g.clearRect(0, 0, 64, 64); const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, 'rgba(255,255,255,.55)'); k.addColorStop(0.5, 'rgba(255,255,255,.2)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); });
  const make = (kind) => {
    const skin = createPowierzchnia(kind), g = new THREE.BufferGeometry(), marks = ['position', 'normal'].map((n) => { const a = new THREE.BufferAttribute(skin[n], 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }), index = new THREE.BufferAttribute(skin.index, 1).setUsage(THREE.DynamicDrawUsage); g.setIndex(index);
    const all = kind.drops + (kind === MAIN ? 0 : kind.many), body = new THREE.Mesh(g, material), drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), material, all), steam = Array.from({ length: kind === MAIN ? STEAM : 4 }, () => new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xf3ead8, transparent: true, depthWrite: false, opacity: 0, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })));
    for (const o of [body, drops]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } const group = new THREE.Group(); group.add(body, drops, ...steam); group.visible = false; object.add(group);
    return { kind, group, body, drops, steam, skin, g, marks, index, balls: new Float32Array((kind.many * 2 + 40) * 4), key: '', big: [], small: [], vent: null, shown: -1, still: false };
  };
  const splat = (o, i, p, lie, wide) => { const k = smooth(lie / 0.15), r = p.r, long = 1 + 0.9 * p.k; at.set(p.x, p.y + 0.004, p.z); size.set(r * (1 + k * long) * wide, r * (1 - 0.74 * k), r * (1 + 0.7 * k) * wide); o.drops.setMatrixAt(i, m.compose(at, q.setFromAxisAngle(way.set(0, 1, 0), 9 * p.k).premultiply(o.flat), size)); };
  /** Wybuch w miejscu vent, age: s od zdarzenia. */
  function set(o, vent, age) {
    o.group.visible = !!vent && age > 0; if (!o.group.visible) { o.shown = -1; o.still = false; return; } if (age === o.shown) return; o.shown = age;
    const { kind, balls } = o, key = `${vent.x.toFixed(2)}|${vent.z.toFixed(2)}`; if (key !== o.key) { const y = on(vent.x, vent.z), tilt = (on(vent.x - 0.8, vent.z) - on(vent.x + 0.8, vent.z)) / 1.6; o.key = key; o.still = false; o.vent = { ...vent, y, tilt, seed: (vent.x * 3.7) % 50 }; o.big = tory(o.vent, kind, kind.many, on); o.small = tory(o.vent, kind, kind.drops, on, true); o.last = Math.max(...o.big.map((p) => p.e + p.t), ...o.small.map((p) => p.e + p.t)); o.flat = new THREE.Quaternion().setFromAxisAngle(at.set(0, 0, 1), -Math.atan(tilt)); }
    const { x, y, z, tilt, go = 0 } = o.vent, run = age - kind.late, main = kind === MAIN, fall = Math.abs(tilt), way_ = Math.sign(tilt); if (!main && run > o.last + 3) { if (o.still) return; o.still = true; } else o.still = false;
    let n = 0; const ball = (a, b, c, r) => { const i = n++ * 4; balls[i] = a; balls[i + 1] = b; balls[i + 2] = c; balls[i + 3] = r; };
    // zanim strzeli, snieg puchnie bablem; gdy slabnie, zostaje bulgoczace oko
    if (main) { const swell = smooth(age / kind.late), over = run - kind.long * 0.9, calm = over > 0 ? Math.exp(-over / 3) : 1; for (let i = 0; i < 9; i++) { const a = i * 2.4, w = i ? 0.17 : 0, beat = over > 0 ? Math.max(0, Math.sin(age * (4 + 0.7 * i) + i * 1.9)) * 0.24 * calm : 0; ball(x + Math.cos(a) * w * (1 + swell), y - 0.3 + 0.34 * swell + beat, z + Math.sin(a) * w * (1 + swell), 0.2 + 0.07 * swell + 0.1 * beat); } }
    for (let i = 0; i < o.big.length; i++) {
      const p = o.big[i], t = run - p.e, [fx, fy, fz] = p.from; if (!main) { if (t >= p.t) splat(o, kind.drops + i, p, t - p.t, 1.15); else o.drops.setMatrixAt(kind.drops + i, NONE); } if (t <= 0) continue;
      if (t < p.t) { const k = t / p.t, vy = p.v[1] - G * t, v = Math.hypot(p.v[0] - go * 0.7, vy, p.v[2]), l = Math.min(0.17, v * 0.022) / (v || 1), r = p.r * (0.8 + 0.45 * Math.sin(Math.PI * Math.min(1, k * 1.25)) - 0.3 * k), px = fx + p.v[0] * t, py = fy + p.v[1] * t - (G * t * t) / 2, pz = fz + p.v[2] * t; const w = r * 0.9; ball(px, py, pz, r); ball(px - (p.v[0] - go * 0.7) * l + Math.cos(p.turn + 5 * t) * w, py - vy * l + Math.sin(2 * p.turn + 3 * t) * w, pz - p.v[2] * l + Math.sin(p.turn + 5 * t) * w, r * p.mate); } // w locie wyciaga sie we wstege
      else if (main) { const lie = t - p.t, slide = 1 - Math.exp(-lie / 2.6), far = slide * fall * (0.8 + 2.6 * p.k), r = p.r * (1.2 + 0.5 * smooth(lie / 0.4)); ball(p.x + far * way_, p.y - fall * far - r * (0.42 + 0.3 * smooth(lie / 0.5)), p.z, r); } // rozplaszcza sie i sunie w dol, coraz wolniej
    }
    const lead = main ? 0 : go * 0.72 * Math.min(run, o.last), snap = (v) => Math.round(v / kind.cell) * kind.cell, done = o.skin.build(balls, n, [snap(x + lead + kind.low[0]), snap((lead ? on(x + lead, z) : y) + kind.low[1]), snap(z + kind.low[2])]); o.g.setDrawRange(0, done);
    if (done) { for (const a of o.marks) { a.clearUpdateRanges(); a.addUpdateRange(0, o.skin.vertices * 3); a.needsUpdate = true; } o.index.clearUpdateRanges(); o.index.addUpdateRange(0, done); o.index.needsUpdate = true; }
    o.small.forEach((p, i) => {
      const t = run - p.e; if (t <= 0) return o.drops.setMatrixAt(i, NONE); if (t >= p.t) return splat(o, i, p, t - p.t, 1);
      way.set(p.v[0] - go * 0.7, p.v[1] - G * t, p.v[2]); const v = way.length(), long = 1 + 0.11 * v; at.set(p.from[0] + p.v[0] * t, p.from[1] + p.v[1] * t - (G * t * t) / 2, p.from[2] + p.v[2] * t); q.setFromUnitVectors(X, way.divideScalar(v)); size.set(p.r * long, p.r * 0.9, p.r * 0.9); o.drops.setMatrixAt(i, m.compose(at, q, size));
    }); o.drops.instanceMatrix.needsUpdate = true;
    o.steam.forEach((s, i) => { const life = (main ? 2.6 : 1.1) + hash(i) * 1.6, t = run - 0.1 - i * (kind.long / o.steam.length), k = t / life; s.visible = k > 0 && k < 1; if (!s.visible) return; const a = hash(i + 9) * 6.28, w = 0.4 + 1.3 * k, X_ = x + Math.cos(a) * w + 0.5 * k + go * 0.6 * Math.min(t, 0.8); s.position.set(X_, (main ? y : on(X_, z)) + 0.3 + 3.2 * k * (0.5 + hash(i + 3)), z + Math.sin(a) * w); s.scale.setScalar(1.1 + 2.8 * k); s.material.opacity = (main ? 0.42 : 0.26) * Math.sin(Math.PI * k ** 0.6) * (1 - 0.4 * k); s.material.rotation = a + k; });
  }
  let spurts = [], main = null, tape = [], jump = '', now = 0, burst = null;
  /** Klatki tego upadku po kolei: takze gdy powtorka przeskakuje i wraca. */
  function keep(f) {
    const id = `${f.distance}|${f.impact}|${f.fall.cause}`; if (id !== jump) { jump = id; tape = []; } let i = tape.length; while (i && tape[i - 1].t > f.t) i--;
    if ((i && f.t - tape[i - 1].t < 0.012) || (i < tape.length && tape[i].t - f.t < 0.012)) return; if (i === tape.length && i && tape[i - 1].speed === 0 && f.speed === 0) return; tape.splice(i, 0, { t: f.t, x: f.x, vx: f.vx, speed: f.speed, landedT: f.landedT, z: f.fall.z });
  }
  /** Gdzie i kiedy tryska: wytryski co chwile, dopoki cialo sunie, i jeden duzy, gdy staje. */
  function events() {
    const stop = tape.find(lezy), out = []; for (let i = 0; i < MOST; i++) { const a = tape.find((e) => e.landedT >= i * EVERY); if (!a || a === stop || (stop && a.t > stop.t - 0.7)) break; if (a.speed > 5) out.push({ x: a.x, z: a.z, t: a.t, go: a.vx * 0.9 }); }
    return { out, stop: stop && { x: stop.x + 0.75, z: stop.z - 0.5, t: stop.t } };
  }
  return {
    object,
    /** -> { on: gejzer bije, wet: s, od ktorych ser spada na skoczka } */
    update(dt, f) {
      if (!tryska(f, hill)) { object.visible = false; burst = null; return { on: false, wet: 0 }; }
      object.visible = true; keep(f); now = f.t; const { out, stop } = events(); out.forEach((v, i) => { spurts[i] ??= make(SPURT); set(spurts[i], v, f.t - v.t + 0.001); }); for (let i = out.length; i < spurts.length; i++) set(spurts[i], null, 0);
      if (stop || main) set(main ??= make(MAIN), stop ?? null, stop ? f.t - stop.t : 0); const run = stop ? f.t - stop.t - MAIN.late : 0, soak = out.length ? f.t - out[0].t - 0.4 : 0; burst = { first: out[0]?.t ?? f.t, spurts: out.map((v) => v.t), main: stop ? stop.t + MAIN.late : null };
      return { on: run > 0 && f.t >= (stop?.t ?? 0), wet: Math.max(0, run > 0.3 ? run + 1 : soak * 0.3) };
    },
    /** Dla dzwieku: chwile kolejnych wytryskow (s zegara skoku) albo null. */
    get burst() { return burst; }, get now() { return now; },
  };
}
