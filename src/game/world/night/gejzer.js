// Pod sniegiem na Hali Serowina jest ser. Kazde mocniejsze uderzenie ciala o zeskok wypycha go tam, gdzie trafilo, tym wyzej, im bylo mocniejsze, a tam, gdzie cialo sie zatrzyma, wybucha gejzer: jego sila to suma wszystkich uderzen.
// Ser jest gesty: nie rozpryskuje sie na krople, tylko wyciaga w jezory i nitki, ktore cienieja, zalamuja sie i ukladaja w gruba, zaokraglona kaluze sunaca w dol stoku (wzorem goracego blota z Rotorua).
// Wszystko liczy sie z listy uderzen z fizyki (fall.hits) i czasu, wiec powtorka i kazdy ekran w pokoju pokazuja to samo. Gladka powierzchnie sklada ciecz.js.
import * as THREE from 'three';
import { lezy, tryska } from '../../maskotka.js';
import { canvasTexture } from './build.js';
import { createPowierzchnia } from './ciecz.js';

const G = 9.81, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); }, hash = (n) => { const x = Math.sin(n * 127.1 + 41.7) * 43758.5453; return x - Math.floor(x); };
const STEAM = 16, THIN = 0.055, SINK = 2.2; // THIN: cienszy ser (m) to nitka rysowana osobno, bo oczko powierzchni jej nie zlapie; SINK: s, w jakim kaluza przestaje sunac
/** Bryzg spod sunacego ciala i gejzer pod lezacym. cell, size, low: siatka powierzchni i jej pudlo wokol wylotu (m), late: s od zdarzenia do pierwszego sera, long: s tryskania, most: wierzcholkow, balls i threads: ile kul i nitek najwyzej. */
const SPURT = { long: 0.12, late: 0.02, cell: 0.075, size: [10, 6.4, 6.4], low: [-3.4, -1, -3.2], most: 14000, balls: 1400, threads: 420 }, MAIN = { long: 3.7, late: 0.5, cell: 0.1, size: [13, 11, 10], low: [-4.4, -1.4, -5], most: 52000, balls: 3200, threads: 900 };
export const wysoko = (v) => clamp(0.55 + 0.33 * v, 1.2, 4.6), wybuch = (hits) => clamp(3.8 + 0.016 * hits.reduce((a, h) => a + h.v * h.v, 0), 4, 8.2); // m: jak wysoko siega bryzg po uderzeniu z predkoscia v i gejzer po wszystkich

/** Kiedy i z jaka sila tryska: pierwszy strzal, potem coraz slabsze porcje. e: s od poczatku, -> ulamek pelnej predkosci */
export const sila = (e, long) => { const k = e / long; return k < 0 || k > 1 ? 0 : (1 - 0.62 * k * k) * (0.8 + 0.2 * Math.cos(e * 7.4)) * smooth((1 - k) / 0.12) * (0.55 + 0.45 * smooth(e / 0.12)); };

/** Tor jednej probki: skad i dokad leci, kiedy i gdzie siada na stoku. ground(x, z): wysokosc sniegu. */
function probka(from, v, e, r, ground, more) {
  const [X, Y, Z] = from; let t = Math.max(0, (2 * v[1]) / G), land = Y; for (let k = 0; k < 6; k++) { land = ground(X + v[0] * t, Z + v[2] * t); t = (v[1] + Math.sqrt(Math.max(0, v[1] * v[1] + 2 * G * (Y - land)))) / G; } // az tor spotka stok
  return { e, v, t, from, x: X + v[0] * t, z: Z + v[2] * t, y: land, r, ...more };
}
/** Korona jezorow po uderzeniu: kazdy to ciag probek od czubka (s = 0), ktory leci najszybciej, do nasady przy sniegu. Ser zabiera czesc predkosci ciala (go). -> [[probka, ...], ...] */
export function jezory({ x, y, z, go = 0, v = 4, seed = 0 }, ground) {
  const top = Math.sqrt(2 * G * wysoko(v)), many = Math.round(clamp(4 + 0.5 * v, 5, 11)), thick = 0.085 + 0.006 * Math.min(12, v);
  return Array.from({ length: many * 2 }, (_, n) => {
    const low = n >= many, j = n, S = low ? 16 : 40, [a, b, c, d] = [1, 2, 3, 4].map((k) => hash(j * 5.31 + k * 17.7 + seed)), base = (6.283 * ((n % many) + (low ? 0.5 : 0) + 0.8 * (a - 0.5))) / many, up = top * (low ? 0.24 + 0.2 * b : 0.45 + 0.6 * b * b), out = up * (low ? 0.75 + 0.4 * c : 0.16 + 0.34 * c), late = 0.07 * d;
    return Array.from({ length: S }, (_, i) => { // od dolu do czubka kierunek skreca, a gruby ser nigdzie nie jest rowny, dlatego jezor sie wije
      const s = i / (S - 1), k = 1 - s, bend = base + (0.55 * Math.sin(2.6 * k + 6 * c) + 0.22 * Math.sin(7.3 * k + 9 * a)) * k, lump = 1 + 0.3 * Math.sin(9 * s + 12 * b) + 0.2 * Math.sin(21 * s + 8 * c), side = out * k ** 0.62 * (1 + 0.25 * Math.sin(5 * s + 7 * d));
      return probka([x + Math.cos(base) * 0.2, y, z + Math.sin(base) * 0.2], [Math.cos(bend) * side + go * (0.06 + 0.13 * d) * k ** 0.8, up * k ** 1.15, Math.sin(bend) * side], late + 0.1 * s, thick * (low ? 1.05 : 0.75 + 0.5 * d) * lump * (1 + 0.4 * Math.exp(-((s / 0.1) ** 2)) + 0.9 * s * s), ground, { s, j }); });
  });
}
/** Slup gejzera: kilka strug, ktorych kierunek i sila zmieniaja sie plynnie, wiec ser leci ciagla wstega, a nie kulkami. */
export function strugi({ x, y, z, high = 6, seed = 0 }, ground, long = MAIN.long) {
  const top = Math.sqrt(2 * G * high), K = 7, STEP = 1 / 62, N = Math.floor(long / STEP);
  return Array.from({ length: K }, (_, j) => Array.from({ length: N }, (_, i) => { // srodkiem ida trzy strugi, ktore sie splataja, a reszta odchyla sie na boki, zalamuje i opada
    const e = i * STEP, [a, b, c] = [1, 2, 3].map((n) => hash(j * 3.1 + n * 7.7 + seed)), wide = j > 2, turn = 6.283 * (wide ? (j - 3 + 0.7 * a) / 4 : a) + 1.1 * Math.sin((1.1 + 0.5 * b) * e + 5 * a) + 0.4 * Math.sin(4.7 * e + j);
    const up = top * sila(e, long) * (0.86 + 0.14 * Math.sin((3.1 + 2 * c) * e + 2.1 * j) + 0.07 * Math.sin(11 * e + j)) * (j ? (wide ? 0.55 + 0.38 * b : 0.8 + 0.12 * b) : 1), off = up * (wide ? 0.24 + 0.2 * c + 0.08 * Math.sin(2.3 * e + 1.7 * j) : j ? 0.1 + 0.05 * Math.sin(3 * e + j) : 0.07 + 0.04 * Math.sin(2.1 * e)), lump = 1 + 0.2 * Math.sin(17 * e + 2 * j) + 0.16 * Math.sin(29 * e + 5 * a);
    const root = wide ? 0.24 : 0.12; // kazda struga rusza kiedy indziej, wiec na poczatku widac korone jezorow, a nie gladka kolumne
    return probka([x + Math.cos(turn) * root, y, z + Math.sin(turn) * root], [Math.cos(turn) * off + 0.3, up, Math.sin(turn) * off], e + 0.06 + 0.1 * j * (0.6 + 0.8 * a), (wide ? 0.085 + 0.035 * c : j ? 0.1 : 0.115) * lump, ground, { s: e / long, j });
  }));
}

export function createGejzer({ hill, material, on }) {
  const object = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(), way = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), NONE = new THREE.Matrix4().makeScale(0, 0, 0), thread = new THREE.SphereGeometry(1, 10, 7); object.visible = false;
  const puff = canvasTexture(64, 64, (g) => { g.clearRect(0, 0, 64, 64); const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, 'rgba(255,255,255,.55)'); k.addColorStop(0.5, 'rgba(255,255,255,.2)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); });
  const make = (kind) => {
    const skin = createPowierzchnia(kind), g = new THREE.BufferGeometry(), marks = ['position', 'normal'].map((n) => { const a = new THREE.BufferAttribute(skin[n], 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }), index = new THREE.BufferAttribute(skin.index, 1).setUsage(THREE.DynamicDrawUsage); g.setIndex(index);
    const body = new THREE.Mesh(g, material), threads = new THREE.InstancedMesh(thread, material, kind.threads), steam = Array.from({ length: kind === MAIN ? STEAM : 4 }, () => new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xf3ead8, transparent: true, depthWrite: false, opacity: 0, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })));
    for (const o of [body, threads]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } const group = new THREE.Group(); group.add(body, threads, ...steam); group.visible = false; object.add(group);
    return { kind, group, body, threads, steam, skin, g, marks, index, balls: new Float32Array(kind.balls * 4), flat: new Float32Array(kind.balls), key: '', chains: [], vent: null, shown: -1, still: false };
  };
  const P = { x: 0, y: 0, z: 0, r: 0, sq: 1, lies: false }, Q = { ...P };
  /** Wybuch w miejscu vent, age: s od zdarzenia. */
  function set(o, vent, age) {
    o.group.visible = !!vent && age > 0; if (!o.group.visible) { o.shown = -1; o.still = false; return; } if (age === o.shown) return;
    const { kind, balls, flat } = o, main = kind === MAIN, key = `${vent.id}|${vent.x.toFixed(2)}|${vent.z.toFixed(2)}`;
    if (key !== o.key) { const y = on(vent.x, vent.z), tilt = (on(vent.x - 0.8, vent.z) - on(vent.x + 0.8, vent.z)) / 1.6; o.key = key; o.still = false; o.vent = { ...vent, y, tilt }; o.chains = main ? [...jezory({ ...o.vent, v: 5 + o.vent.high * 0.7 }, on).map((c) => c.map((p) => ({ ...p, j: p.j + 20, r: p.r * 0.8 }))), ...strugi(o.vent, on)] : jezory(o.vent, on); o.last = Math.max(...o.chains.flat().map((p) => p.e + p.t)); }
    const { x, y, z, tilt, go = 0 } = o.vent, run = age - kind.late, down = Math.sign(tilt), fall = Math.abs(tilt); if (run > o.last + (main ? 9 : 5)) { if (o.still) return; o.still = true; } else o.still = false;
    if (!main && run > o.last + 1 && !o.still && o.shown > 0 && Math.abs(age - o.shown) < 0.05) return; o.shown = age; // lezaca kaluza sunie wolno, wystarczy 20 razy na sekunde
    let n = 0, w = 0; const ball = (a, b, c, r, sq = 1) => { if (n >= kind.balls) return; const i = n * 4; balls[i] = a; balls[i + 1] = b; balls[i + 2] = c; balls[i + 3] = r; flat[n++] = sq; };
    const string = (a, b, r) => { if (w >= kind.threads) return; way.set(b.x - a.x, b.y - a.y, b.z - a.z); const l = way.length(); if (l < 1e-4) return; q.setFromUnitVectors(X, way.divideScalar(l)); at.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); size.set(l * 0.78 + r * 0.5, r, r); o.threads.setMatrixAt(w++, m.compose(at, q, size)); };
    // zanim ser wystrzeli, snieg puchnie bablem; gdy gejzer slabnie, zostaje bulgoczace oko
    if (main) { const swell = smooth(age / kind.late), over = run - kind.long * 0.9, calm = over > 0 ? Math.exp(-over / 3) : 1; for (let i = 0; i < 9; i++) { const a = i * 2.4, f = i ? 0.17 : 0, beat = over > 0 ? Math.max(0, Math.sin(age * (4 + 0.7 * i) + i * 1.9)) * 0.24 * calm : 0; ball(x + Math.cos(a) * f * (1 + 1.6 * swell), y - 0.3 + 0.24 * swell + beat, z + Math.sin(a) * f * (1 + 1.6 * swell), 0.2 + 0.05 * swell + 0.1 * beat, 1 + 0.6 * swell); } }
    else { const dome = smooth(run / 0.07) * (1 - smooth((run - 0.12) / 0.5)), sag = smooth((run - 0.15) / 0.6); const X_ = x + go * 0.12 * Math.min(run, 0.4), Y_ = on(X_, z); for (let i = 0; i < 7; i++) { const a = i * 1.05, f = i ? 0.2 + 0.12 * sag : 0; ball(X_ + Math.cos(a) * f, Y_ - 0.12 + (i ? 0.08 : 0.2) * dome - tilt * Math.cos(a) * f, z + Math.sin(a) * f, 0.17 + 0.05 * dome + 0.1 * sag, 1 + 1.6 * sag); } }
    /** Gdzie jest probka p i jak jest gruba. */
    const place = (p, out) => {
      const t = run - p.e; if (t <= 0) return false; const speed = Math.hypot(p.v[0], p.v[1], p.v[2]);
      if (t < p.t) {
        out.x = p.from[0] + p.v[0] * t; out.y = p.from[1] + p.v[1] * t - (G * t * t) / 2; out.z = p.from[2] + p.v[2] * t; out.sq = 1; out.lies = false;
        // objetosc zostaje, wiec wyciagniety jezor cienieje, a potem przewaza sie w grudki polaczone szyjkami
        const column = main && p.j < 20, drawn = column ? 1 / Math.sqrt(1 + 0.85 * t) : 1 / Math.sqrt(1 + 1.5 * speed * t * 0.55), neck = smooth((t - 0.2) / 0.8) * (column ? 0.55 : 0.62) * (0.5 + 0.5 * Math.sin(p.s * (column ? 92 : 17) + p.j * 2.3 + 1.7 * Math.sin(p.s * 11 + p.j))); out.r = p.r * drawn * (1 - neck);
      } else { const lie = t - p.t, k = smooth(lie / 0.45), slide = (1 - Math.exp(-lie / SINK)) * fall * (0.35 + 0.9 * hash(p.j * 7 + Math.floor(p.s * 9))) * (main ? 1.5 : 0.7), r = p.r * (main ? 1.2 : 1.05); out.lies = true; out.sq = 1 + 1.9 * k; out.r = r * (0.75 + 0.55 * k); out.x = p.x + down * slide; out.z = p.z; out.y = p.y - tilt * down * slide + out.r * 0.12; }
      return true;
    };
    for (const chain of o.chains) {
      let has = false; for (let i = 0; i < chain.length; i++) {
        const p = chain[i]; if (!place(p, P)) { has = false; continue; }
        if (P.lies) { if (!main || i % 2 === 0) ball(P.x, P.y, P.z, P.r, P.sq); }
        else if (P.r >= THIN) ball(P.x, P.y, P.z, P.r);
        if (has && !(P.lies && Q.lies)) { const gap = Math.hypot(P.x - Q.x, P.y - Q.y, P.z - Q.z), r = Math.min(P.lies ? 9 : P.r, Q.lies ? 9 : Q.r); if (gap < (main ? 0.9 : 0.6)) { if (r < THIN) { if (r > 0.014) string(Q, P, r * 1.06); } else if (gap > r * 1.1) { const more = Math.min(3, Math.floor(gap / (r * 1.1))); for (let k = 1; k <= more; k++) { const u = k / (more + 1); ball(Q.x + (P.x - Q.x) * u, Q.y + (P.y - Q.y) * u, Q.z + (P.z - Q.z) * u, r); } } } }
        Object.assign(Q, P); has = true;
      }
    }
    for (let i = w; i < (o.drawn ?? kind.threads); i++) o.threads.setMatrixAt(i, NONE); o.drawn = w; o.threads.count = Math.max(1, w); if (!w) o.threads.setMatrixAt(0, NONE); o.threads.instanceMatrix.needsUpdate = true;
    const snap = (v) => Math.round(v / kind.cell) * kind.cell, done = o.skin.build(balls, n, [snap(x + kind.low[0]), snap(y + kind.low[1] - tilt * kind.low[0]), snap(z + kind.low[2])], flat, tilt); o.g.setDrawRange(0, done);
    if (done) { for (const a of o.marks) { a.clearUpdateRanges(); a.addUpdateRange(0, o.skin.vertices * 3); a.needsUpdate = true; } o.index.clearUpdateRanges(); o.index.addUpdateRange(0, done); o.index.needsUpdate = true; }
    o.steam.forEach((s, i) => { const life = (main ? 2.6 : 1.1) + hash(i) * 1.6, t = run - 0.1 - i * ((main ? kind.long : 0.4) / o.steam.length), k = t / life; s.visible = k > 0 && k < 1; if (!s.visible) return; const a = hash(i + 9) * 6.28, f = 0.4 + 1.3 * k, X_ = x + Math.cos(a) * f + 0.5 * k + go * 0.3 * Math.min(t, 0.8); s.position.set(X_, (main ? y : on(X_, z)) + 0.3 + 3.2 * k * (0.5 + hash(i + 3)), z + Math.sin(a) * f); s.scale.setScalar(1.1 + 2.8 * k); s.material.opacity = (main ? 0.42 : 0.26) * Math.sin(Math.PI * k ** 0.6) * (1 - 0.4 * k); s.material.rotation = a + k; });
  }
  let spurts = [], main = null, tape = [], jump = '', now = 0, burst = null;
  /** Klatki tego upadku po kolei: takze gdy powtorka przeskakuje i wraca. Sluza tylko do znalezienia chwili, w ktorej cialo staje. */
  function keep(f) {
    const id = `${f.distance}|${f.impact}|${f.fall.cause}`; if (id !== jump) { jump = id; tape = []; } let i = tape.length; while (i && tape[i - 1].t > f.t) i--;
    if ((i && f.t - tape[i - 1].t < 0.012) || (i < tape.length && tape[i].t - f.t < 0.012)) return; if (i === tape.length && i && tape[i - 1].speed === 0 && f.speed === 0) return; tape.splice(i, 0, { t: f.t, x: f.x, speed: f.speed, landedT: f.landedT, z: f.fall.z });
  }
  return {
    object,
    /** -> { on: gejzer bije, wet: s, od ktorych ser spada na skoczka } */
    update(dt, f) {
      if (!tryska(f, hill)) { object.visible = false; burst = null; return { on: false, wet: 0 }; }
      object.visible = true; keep(f); now = f.t; const stopped = tape.find((e) => lezy(e)), ends = stopped && stopped.t <= f.t + 1e-6 ? stopped : null, begun = f.t - f.fall.t, hits = wybuchy(f, ends), out = hits.map((h, i) => ({ ...h, id: i, t: begun + h.t, go: h.go * 0.9, seed: (f.distance * 3.7 + i * 11.3) % 50 }));
      out.forEach((v, i) => { spurts[i] ??= make(SPURT); set(spurts[i], v, f.t - v.t + 0.001); }); for (let i = out.length; i < spurts.length; i++) set(spurts[i], null, 0);
      const stop = ends && { id: 'gejzer', x: ends.x + 0.75, z: ends.z - 0.5, t: ends.t, high: wybuch(hits), seed: (f.distance * 7.3) % 50 };
      if (stop || main) set(main ??= make(MAIN), stop, stop ? f.t - stop.t : 0); const run = stop ? f.t - stop.t - MAIN.late : 0, soak = out.length ? f.t - out[0].t - 0.4 : 0; burst = { first: out[0]?.t ?? f.t, spurts: out.map((v) => v.t), powers: out.map((v) => clamp(v.v / 8, 0.35, 1)), main: stop ? stop.t + MAIN.late : null };
      return { on: run > 0 && !!stop, wet: Math.max(0, run > 0.3 ? run + 1 : soak * 0.3) };
    },
    /** Dla dzwieku: chwile kolejnych bryzgow i ich sila (s zegara skoku) albo null. */
    get burst() { return burst; }, get now() { return now; },
  };
}
/** Ktore uderzenia juz wypchnely ser: te do tej chwili, dopoki cialo sunie. Tuz przed zatrzymaniem milcza, bo zaraz wybuchnie gejzer. */
export const wybuchy = (f, stop) => (f.fall?.hits ?? []).filter((h) => h.t <= f.fall.t + 1e-6 && h.go > 3 && !(stop && f.t - f.fall.t + h.t > stop.t));
