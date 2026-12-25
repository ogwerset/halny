// Widoczny wiatr: linie pradu nad zeskokiem, takie same jak te, ktore niosa skoczka. Kazda linie liczymy raz, gdy sie rodzi, a dalej tylko biegnie po niej jasna kreska.
import * as THREE from 'three';
import { groundHeight } from './ground.js';

export const STREAM = { lines: 130, steps: 26, life: [1.6, 2.8], start: 0.12, full: 2.8, near: 12, ahead: 74, wide: 15, high: [0.9, 13], live: 24 }; // start, full: przy ilu m/s linie widac ledwo i calkiem; live: w tylu miejscach nad stokiem mierzymy wiatr co klatke
const POINTS = STREAM.steps + 1;

/**
 * Linia pradu przez punkt (x, high nad stokiem, z). windAt(x, high) -> [wzdluz stoku (+ pod narty), w pionie, w bok].
 * -> { at: [x, y, z, ...], tint: [-1 w plecy .. 1 pod narty, ...], speed } albo null, gdy powietrze stoi
 */
export function traceLine(hill, windAt, x, high, z) {
  const here = windAt(x, high), speed = Math.hypot(...here); if (speed < STREAM.start) return null;
  const n = STREAM.steps, long = 5 + 7 * Math.min(3, speed) ** 0.8, step = long / n, at = new Float32Array(POINTS * 3), tint = new Float32Array(POINTS);
  // od srodka w obie strony, wiec linia przechodzi dokladnie przez wylosowane miejsce
  for (const way of [1, -1]) {
    let X = x, H = high, Z = z;
    for (let i = n / 2; i >= 0 && i <= n; i += way) {
      const [along, up, slip = 0] = windAt(X, H), side = slip * 0.55, size = Math.hypot(along, up, side) || 1, a = hill.slope(Math.max(0, X)), y = groundHeight(hill, Math.max(1, X), Z) + H, k = i * 3;
      at[k] = X; at[k + 1] = y; at[k + 2] = Z; tint[i] = Math.max(-1, Math.min(1, along / Math.max(0.6, size)));
      X -= (way * step * along * Math.cos(a)) / size; H = Math.max(0.4, H + (way * step * up) / size); Z += (way * step * side) / size;
    }
  }
  return { at, tint, speed };
}

const VERTEX = /* glsl */`
  attribute vec3 ahead; attribute vec4 kind; attribute vec2 born; // kind: strona, miejsce na linii 0-1, barwa, sila; born: chwila narodzin, ile zyje
  uniform float clock, show, tall, from, span; uniform vec3 body; uniform vec2 live[${STREAM.live}]; varying vec4 vLine; varying float vSide;
  void main(){
    vec3 p = position, off = p - body; float d = length(off); p += off / max(d, .05) * 1.1 * exp(-d * d / 2.6); // powietrze oplywa skoczka
    vec4 v = viewMatrix * vec4(p, 1.); vec3 along = mat3(viewMatrix) * ahead; vec2 across = normalize(vec2(-along.y, along.x) + 1e-5);
    float age = (clock - born.x) / born.y, head = age * 1.35 - .05, s = kind.y, trail = head - s; // trail: jak daleko za czolem kreski
    float lit_ = trail < 0. ? smoothstep(-.03, 0., trail) : exp(-trail * 2.1); lit_ *= smoothstep(0., .12, s) * smoothstep(1., .9, s) * smoothstep(1., .7, age) * step(0., age);
    // barwa i sila ida z wiatru w tej chwili, wiec podmuch widac od razu; kreska, ktora bieglaby pod prad, gasnie
    float at = clamp((position.x - from) / span, 0., .999) * ${(STREAM.live - 1).toFixed(1)}; int n = int(at); vec2 wind = mix(live[n], live[n + 1], fract(at)); float size = length(wind), force = clamp((size - ${STREAM.start}) / ${(STREAM.full - STREAM.start).toFixed(2)}, 0., 1.), tint = wind.x / max(.6, size);
    lit_ *= smoothstep(${(STREAM.start * 0.5).toFixed(2)}, ${(STREAM.start * 2.5).toFixed(2)}, size) * smoothstep(-.12, .12, wind.x * sign(kind.z) + .1 * step(abs(kind.z), .35));
    float far = -v.z, px = far * 2. / (projectionMatrix[1][1] * tall), wide = max(.03 * (.6 + force), px * mix(1.1, 1.7, force)) * mix(.3, 1., lit_);
    v.xy += across * kind.x * wide; gl_Position = projectionMatrix * v; vSide = kind.x;
    vLine = vec4(tint, force, lit_ * show * smoothstep(3., 9., far) * smoothstep(170., 90., far) * mix(.22, 1., smoothstep(.72, 1.02, far / max(1., -(viewMatrix * vec4(body, 1.)).z))), 0.); // przed skoczkiem linie sa ledwo widoczne, zeby go nie zaslanialy
  }`;
const FRAGMENT = /* glsl */`
  varying vec4 vLine; varying float vSide; uniform float bright;
  void main(){
    float t = clamp(vLine.x * 1.3, -1., 1.); vec3 c = t > 0. ? mix(vec3(.86, .93, 1.), vec3(.10, .86, .50), t) : mix(vec3(.86, .93, 1.), vec3(1., .22, .16), -t);
    float a = sqrt(max(0., vLine.z) * mix(.1, .95, vLine.y)) * (1. - vSide * vSide * .7) * smoothstep(0., .06, vLine.z); if (a < .004) discard;
    gl_FragColor = vec4(c * bright, a);
  }`;

export function createStreams({ hill, look }) {
  const N = STREAM.lines, V = POINTS * 2, make = (n) => new THREE.BufferAttribute(new Float32Array(N * V * n), n).setUsage(THREE.DynamicDrawUsage);
  const g = new THREE.BufferGeometry(), set = { position: make(3), ahead: make(3), kind: make(4), born: make(2) }, idx = new Uint16Array(N * STREAM.steps * 6);
  for (const [name, a] of Object.entries(set)) g.setAttribute(name, a);
  for (let l = 0, k = 0; l < N; l++) for (let i = 0; i < STREAM.steps; i++) { const q = l * V + i * 2; idx.set([q, q + 1, q + 2, q + 1, q + 3, q + 2], k); k += 6; }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  const uniforms = { clock: { value: 0 }, show: { value: 0 }, tall: { value: 720 }, bright: { value: 1 }, body: { value: new THREE.Vector3() }, from: { value: 0 }, span: { value: 1 }, live: { value: Array.from({ length: STREAM.live }, () => new THREE.Vector2()) } };
  // kreska jest ostra jak skoczek: w alfie obrazu zapisujemy, ze to nie tlo
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const object = new THREE.Mesh(g, material); object.frustumCulled = false; object.visible = false; object.name = 'linie wiatru';
  uniforms.bright.value = 1.25 / Math.max(0.2, look.exposure ?? 1);
  const ends = new Float32Array(N).fill(-1), middle = new Float32Array(N); let clock = 0, share = 1, wait = 0;

  /** tall: jak wysoko nad stokiem leci skoczek; polowa linii trzyma sie jego wysokosci. */
  function bear(l, x, windAt, tall) {
    const { near, ahead, wide, high, life } = STREAM, r = Math.random, X = x - near + r() * (near + ahead), Z = (r() < 0.5 ? -1 : 1) * (1 + wide * r() ** 1.3), H = r() < 0.5 ? Math.max(high[0], tall * (0.75 + 0.4 * r()) + 7 * (r() - 0.5)) : high[0] + (Math.max(high[1], tall + 7) - high[0]) * r() ** 1.4;
    const long = life[0] + (life[1] - life[0]) * r(), line = X < 3 || X > hill.endX ? null : traceLine(hill, windAt, X, H, Z); middle[l] = X;
    ends[l] = clock + (line ? long : 0.3 + 0.5 * r());
    const { position, ahead: dir, kind, born } = set, power = line ? Math.min(1, (line.speed - STREAM.start) / (STREAM.full - STREAM.start)) : 0;
    for (let i = 0; i < POINTS; i++) for (let s = 0; s < 2; s++) {
      const v = l * V + i * 2 + s; if (!line) { born.setXY(v, 1e6, 1); continue; }
      const k = i * 3, a = Math.max(0, i - 1) * 3, b = Math.min(STREAM.steps, i + 1) * 3, { at } = line;
      position.setXYZ(v, at[k], at[k + 1], at[k + 2]); dir.setXYZ(v, at[b] - at[a], at[b + 1] - at[a + 1], at[b + 2] - at[a + 2]);
      kind.setXYZW(v, s * 2 - 1, i / STREAM.steps, line.tint[i], power); born.setXY(v, clock, long);
    }
    for (const a of Object.values(set)) { a.addUpdateRange(l * V * a.itemSize, V * a.itemSize); a.needsUpdate = true; }
  }
  return {
    object, setQuality(q) { share = q === 'low' ? 0.5 : 1; },
    update(dt, { frame: f, windAt, view, streams, rate = 1 }) {
      const on = !!streams && !!view && !!windAt && f.phase !== 'crash', want = !on ? 0 : f.phase === 'outrun' ? 0 : f.phase === 'inrun' || f.phase === 'gate' ? 0.8 : 1;
      uniforms.show.value += (want - uniforms.show.value) * (1 - Math.exp(-dt * 4)); object.visible = uniforms.show.value > 0.01; if (!object.visible) return;
      clock += dt * rate; uniforms.clock.value = clock; uniforms.tall.value = innerHeight * Math.min(1.5, devicePixelRatio); uniforms.body.value.set(f.x, f.y + 0.9, f.z ?? 0);
      if (!want) return;
      const x = Math.max(f.x, 18), count = Math.round(N * share); g.setDrawRange(0, count * STREAM.steps * 6); wait = 0;
      const from = uniforms.from.value = Math.max(0, x - 26), span = uniforms.span.value = 156; uniforms.live.value.forEach((v, i) => { const w = windAt(from + (span * i) / (STREAM.live - 1), 5); v.set(w[0], w[1]); });
      // najwyzej kilka nowych linii na klatke, zeby zadna klatka nie byla dluzsza od innych
      for (let l = 0; l < count && wait < 4; l++) if (clock > ends[l] || middle[l] < x - 26 || middle[l] > x + 130) { bear(l, x, windAt, f.phase === 'flight' ? f.height ?? 4 : 4); wait++; }
    },
    dispose() { g.dispose(); material.dispose(); },
  };
}
