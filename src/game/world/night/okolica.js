// Otoczenie skoczni z opisu w okolice.js: drogi, place i plamy lamp na sniegu (jedna tekstura-plan), budynki w jednej siatce, wyciagi, przewody, swiatla i dym.
import * as THREE from 'three';
import { createRng } from '../../../core/rng.js';
import { flatten, okolicaOf, SOLID } from '../../okolice.js';
import { siteOf } from '../../sites.js';
import { disposeTree } from '../kit.js';
import { BUILD, farHouse, pile, RUCH, STYLES } from './budynki.js';
import { createMaszyny, MASZYNY } from './maszyny.js';
import { later } from './build.js';

const SIDE = 215, PX = 2, MOST = 4096; // plan: m w bok od osi, piksele na metr
const WARM = [1, 0.6, 0.27], COLD = [0.82, 0.93, 1];
const wide = (hill, x) => { const k = Math.min(1, Math.max(0, x / hill.flatX)); return 8 + 9 * k * k * (3 - 2 * k); };

/** Gladka linia przez punkty, probka co kilka metrow. */
function curve(pts, gap = 4) {
  const out = [], at = (i) => pts[Math.min(pts.length - 1, Math.max(0, i))];
  for (let i = 1; i < pts.length; i++) {
    const [p, a, b, n] = [at(i - 2), at(i - 1), at(i), at(i + 1)], many = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap));
    for (let k = i === 1 ? 0 : 1; k <= many; k++) { const t = k / many, f = (q) => 0.5 * (2 * a[q] + (b[q] - p[q]) * t + (2 * p[q] - 5 * a[q] + 4 * b[q] - n[q]) * t * t + (3 * a[q] - p[q] - 3 * b[q] + n[q]) * t * t * t); out.push([f(0), f(1)]); }
  }
  return out;
}

const plans = new WeakMap();
/**
 * Plan okolicy z gory: czerwony kanal to nawierzchnia (0,45 ubity snieg, 1 mokry asfalt), zielony cieple swiatlo lamp, niebieski zimne. Czytaja go snieg, gory i budynki.
 * lamps: { x, y, z, warm, high, dx, dz } glowice latarni.
 */
export function planOf(ctx) {
  if (plans.has(ctx)) return plans.get(ctx);
  const { hill, look, ground } = ctx, o = okolicaOf(hill), lights = look.lights, x0 = Math.min(hill.inrunAt(hill.maxU).x - 90, -190), long = hill.endX + 440 - x0, W = Math.min(MOST, Math.ceil(long * PX)), H = SIDE * 2 * PX, sx = W / long, sz = H / (2 * SIDE), lamps = [], rng = createRng(hill.K * 41 + 9);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const g = canvas.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.lineJoin = g.lineCap = 'round';
  const px = (x) => (x - x0) * sx, pz = (z) => (z + SIDE) * sz, blobs = [0, 1].map((cold) => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), k = q.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [t, v] of [[0, 255], [0.09, 228], [0.18, 160], [0.29, 92], [0.42, 48], [0.58, 23], [0.8, 7], [1, 0]]) k.addColorStop(t, cold ? `rgb(0,0,${v})` : `rgb(0,${v},0)`); q.fillStyle = k; q.fillRect(0, 0, 64, 64); return c; });
  const pool = (x, z, r, power, warm) => { if (!lights || x > hill.endX + 440 || Math.abs(z) > SIDE + r) return; for (const [k, v] of [[0, warm], [1, 1 - warm]]) if (v > 0.02) { g.globalAlpha = Math.min(1, power * v); g.drawImage(blobs[k], px(x - r), pz(z - r), 2 * r * sx, 2 * r * sz); } g.globalAlpha = 1; };
  const post = (x, z, dx, dz, warm, high = 7.5, r = 27) => { if (Math.abs(z) < wide(hill, x) + 9 && x < hill.endX + 26 && x > -60) return; lamps.push({ x, z, y: ground.groundHeight(hill, x, z), dx, dz, warm, high }); pool(x + dx * 1.2, z + dz * 1.2, r, 0.9, warm); };
  const paint = (pts, w, red) => { g.strokeStyle = `rgb(${red},0,0)`; g.lineWidth = w * sz; g.beginPath(); for (const [x, z] of pts) g.lineTo(px(x), pz(z)); g.stroke(); };
  for (const z of o.zones) { g.fillStyle = 'rgb(14,0,0)'; g.fillRect(px(z.x - z.l), pz(z.z - z.w), 2 * z.l * sx, 2 * z.w * sz); } // wyrownany grunt: bez sciolki z lasu
  for (const r of o.roads) {
    const pts = curve(r.pts.map(([x, z, far]) => [x, z === 'banda' ? Math.sign(far) * (wide(hill, x) + Math.abs(far)) : z])), rails = (gap, w, red) => { for (const s of [-gap, gap]) paint(pts.map(([x, z]) => [x, z + s]), w, red); };
    if (r.kind === 'droga') { paint(pts, r.w + 3, 90); paint(pts, r.w, 150); } else if (r.kind === 'tory') { paint(pts, r.w, 70); rails(0.75, 0.5, 170); } else if (r.kind === 'biegi') { paint(pts, r.w, 80); rails(1.6, 0.5, 40); } else paint(pts, r.w, r.kind === 'snieg' ? 130 : r.kind === 'schody' ? 150 : 95);
    if (!r.lamps) continue; let left = r.lamps * 0.4, side = 1; // latarnie na zmiane po obu stronach
    for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], d = Math.hypot(bx - ax, bz - az); left -= d; if (left > 0) continue; left += r.lamps; const nx = -(bz - az) / d, nz = (bx - ax) / d, k = side * (r.w / 2 + 1), piste = r.kind === 'trasa'; side = -side; post(bx + nx * k, bz + nz * k, -nx * Math.sign(k), -nz * Math.sign(k), r.warm, piste ? 11 : 7.5, piste ? 42 : 27); }
  }
  for (const y of o.yards) {
    g.fillStyle = `rgb(${{ parking: 150, plac: 120, stadion: 85, lodowisko: 100 }[y.kind]},0,0)`; g.fillRect(px(y.x - y.l / 2), pz(y.z - y.w / 2), y.l * sx, y.w * sz);
    if (y.kind === 'parking') { g.fillStyle = 'rgb(60,0,0)'; for (let x = y.x - y.l / 2 + 3; x < y.x + y.l / 2; x += 3.1) g.fillRect(px(x), pz(y.z - y.w / 2 + 2), 1, (y.w - 4) * sz); }
    if (y.lamps) for (let i = 0; i < y.lamps; i++) for (const s of [-1, 1]) post(y.x + ((i + 0.5) / y.lamps - 0.5) * y.l, y.z + s * (y.w / 2 + 0.8), 0, -s, y.kind === 'lodowisko' ? 0 : 0.35, 10, 38);
  }
  /** Blask z okien na sniegu przy scianach: [promien, sila, cieplo, przesuniecia wzdluz]. */
  const SPILL = { dom: [13, 0.22, 1, [0]], rorbu: [13, 0.22, 1, [0]], familok: [15, 0.22, 1, [-9, 9]], hotel: [22, 0.5, 0.9, [-16, 0, 16]], muzeum: [22, 0.5, 0.9, [-16, 0, 16]], szkola: [22, 0.4, 0.7, [-16, 0, 32]], kosciol: [24, 0.6, 0.85, [0]], stacja: [18, 0.6, 0.8, [0]], szklana: [18, 0.6, 0.8, [0]], blok: [20, 0.22, 0.8, [-12, 12]], wiezowiec: [20, 0.22, 0.8, [-8, 8]], hala: [20, 0.22, 0.8, [-20, 20]], ratrak: [9, 0.35, 0.3, [3]], tv: [9, 0.3, 0.3, [2]] };
  for (const i of o.items) { const s = SPILL[i.kind]; if (s) for (const k of s[3]) pool(i.x + k * Math.cos(i.yaw), i.z - k * Math.sin(i.yaw), s[0], s[1] * rng.range(0.7, 1.3), s[2]); }
  const map = new THREE.CanvasTexture(canvas); map.flipY = false; map.anisotropy = 4;
  const plan = { lamps, uniforms: { tPlan: { value: map }, uPlan: { value: new THREE.Vector4(x0, -SIDE, 1 / long, 1 / (2 * SIDE)) }, uLamps: { value: lights } }, dispose: () => map.dispose() };
  plans.set(ctx, plan); return plan;
}
/** Nawierzchnia i plamy lamp do shadera sniegu, gor i budynkow. */
export const PLAN = /* glsl */`uniform sampler2D tPlan; uniform vec4 uPlan; uniform float uLamps;
  vec3 plan(vec2 p){ vec2 q = (p - uPlan.xy) * uPlan.zw, e = smoothstep(vec2(0.), vec2(.012), q) * smoothstep(vec2(1.), vec2(.988), q); return texture2D(tPlan, q).rgb * e.x * e.y; }
  vec3 lampLight(vec3 t){ return (vec3(1.6, .84, .29) * t.g + vec3(1.05, 1.2, 1.34) * t.b) * uLamps; }
  // ubity snieg, koleiny, na koncu mokry asfalt z resztkami sniegu; grain: szum -0,3..0,3
  vec3 paved(vec3 c, float r, float grain){ c = mix(c, c * vec3(.80, .83, .87), smoothstep(.12, .42, r)); return mix(c, vec3(.075, .08, .088), smoothstep(.62, .86, r + grain * .5) * .86); }\n`;

const VERTEX = /* glsl */`
  varying vec3 vAt, vN, vTint, vPane; varying vec2 vCell; varying float vGlow, vHigh, vKey; varying vec2 vMany;
  #ifdef MASZYNA
  attribute float part; uniform float uReach; varying vec2 vMap;
  #ifdef PRZEGUBY
  uniform vec4 uBone[PRZEGUBY]; uniform vec2 uTurn;
  #endif
  #else
  attribute vec3 color; attribute vec4 wall; attribute float tall, glow_;
  #endif
  const vec3 PANE[${STYLES.length}] = vec3[${STYLES.length}](${STYLES.map((s) => `vec3(${s.map((v) => v.toFixed(3)).join(',')})`).join(',')});
  void main(){
    vec4 at = vec4(position, 1.); vec3 n = normal;
    #ifdef MASZYNA
      at.xyz *= uReach;
      #ifdef PRZEGUBY
        vec4 b = uBone[int(part + .5)]; at.xy = vec2(b.x * at.x - b.y * at.y, b.y * at.x + b.x * at.y) + b.zw; n.xy = vec2(b.x * n.x - b.y * n.y, b.y * n.x + b.x * n.y);
        if (part > .5) { at.xz = vec2(uTurn.x * at.x + uTurn.y * at.z, uTurn.x * at.z - uTurn.y * at.x); n.xz = vec2(uTurn.x * n.x + uTurn.y * n.z, uTurn.x * n.z - uTurn.y * n.x); }
      #endif
      vMap = vec2(uv.x, 1. - uv.y); vHigh = at.y;
    #endif
    #ifdef USE_INSTANCING
      at = instanceMatrix * at; n = mat3(instanceMatrix) * n;
    #endif
    #ifdef MASZYNA
      at = modelMatrix * at; vAt = at.xyz; vN = mat3(modelMatrix) * n; vTint = vec3(1.); vPane = vec3(0.); vCell = vMany = vec2(0.); vGlow = vKey = 0.; gl_Position = projectionMatrix * viewMatrix * at; return;
    #else
    int s = int(mod(wall.w + .5, 16.)); vPane = PANE[s]; vCell = wall.xy; vMany = vec2(max(1., floor(wall.z / 64.)), floor((wall.w + .5) / 16.)); vKey = floor(fract(wall.z) * 640. + .5); vHigh = tall * 32.;
    vAt = at.xyz; vN = n; vTint = color * color; vGlow = glow_; gl_Position = projectionMatrix * modelViewMatrix * at;
    #endif
  }`;
const FRAGMENT = /* glsl */`
  varying vec3 vAt, vN, vTint, vPane; varying vec2 vCell, vMany; varying float vGlow, vHigh, vKey; uniform sampler2D tField; uniform vec3 uSun, uSunColor, uLight, uSky, uPane; uniform vec4 uStage; ${PLAN}
  #ifdef MASZYNA
  uniform sampler2D tMap; varying vec2 vMap;
  #endif
  float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main(){
    vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 eye = normalize(cameraPosition - vAt), c = vTint;
    float up = step(.35, abs(N.y)), grain = texture2D(tField, up > .5 ? vAt.xz / 11. : vec2(vAt.x + vAt.z, vAt.y * 2.2) / 7.).r - .62;
    #ifdef MASZYNA
      // lakier z modelu, a na plaskich gornych blachach zostal snieg
      c = texture2D(tMap, vMap).rgb; float snowy = smoothstep(.80, .97, N.y) * smoothstep(-.10, .05, grain + .02) * smoothstep(.9, 1.5, vHigh); c = mix(c, vec3(.78, .83, .90), snowy * .85);
    #else
    c *= 1. + mix(1.1, .28, up) * grain;
    #endif
    vec3 pools = lampLight(plan(vAt.xz)) * exp(-max(vHigh, 0.) / 7.);
    vec3 light = uSunColor * max(dot(N, uSun), 0.) + uLight * 3.1416 * (.62 + .38 * N.y + .16 * dot(N, vec3(-uSun.z, 0., uSun.x))) * mix(.62, 1., smoothstep(-.5, 3.5, vHigh));
    light += uStage.w * vec3(.92, .97, 1.) * exp(-length(max(abs(vAt.xz - uStage.xy) - vec2(uStage.z, 0.), 0.)) / 75.) * (.6 + .4 * N.y); // blask stadionu na najblizszych domach
    vec3 lit = c * (light * .3183 + pools * (.85 - .35 * N.y));
    #ifdef MASZYNA
      { vec3 h = normalize(uSun + eye); float edge = pow(1. - max(dot(N, eye), 0.), 4.); lit += (1. - snowy) * (uSunColor * pow(max(dot(N, h), 0.), 42.) * .16 + uSky * (.025 + .22 * edge)); }
    #endif
    if (vPane.x > 0.) {
      vec2 id = floor(vCell), f = fract(vCell), w = max(fwidth(vCell), vec2(1e-4)), d = vPane.xy * .5 - abs(f - vec2(.5, vPane.z)), far = smoothstep(vec2(.35), vec2(1.1), w);
      vec2 m = mix(clamp(d / w + .5, 0., 1.), vPane.xy, far), edge = clamp((d - vec2(.035, .03)) / w + .5, 0., 1.), rows = step(vec2(0.), vCell) * step(vCell, vMany); float on = m.x * m.y * rows.x * rows.y, blur = max(far.x, far.y);
      if (on > .002) {
        float bar = clamp((abs(f.x - .5) - .012) / w.x + .5, 0., 1.) * clamp((abs(f.y - vPane.z - .06) - .010) / w.y + .5, 0., 1.), pane = mix(edge.x * edge.y * mix(1., bar, step(vPane.x, .75)), .72, blur);
        vec2 key = id + floor(vKey + .5) * vec2(1., .5); float r = hash(key), q = hash(key + 17.3), share = uPane.x, burn = mix(step(r, share), share, blur) * mix(.45 + .9 * q, .8, blur);
        vec3 warm = mix(vec3(1., .50, .17), vec3(1., .72, .42), q); warm = mix(warm, vec3(.62, .78, 1.), step(.93, q) * (1. - blur));
        float soft = .55 + .45 * smoothstep(-.5, .5, (f.y - vPane.z) / vPane.y); // u gory jasniej, bo tam wisi lampa
        float fres = pow(1. - max(dot(N, eye), 0.), 3.); vec3 glass = vec3(.018, .022, .027) + uSky * (.10 + .6 * fres), frame = lit * mix(1.5, .8, smoothstep(.3, .6, vTint.r));
        lit = mix(lit, mix(frame, glass * (1. - burn * .6) + warm * burn * soft * uPane.y, pane), on);
      }
    }
    lit += vGlow > .7 ? vGlow * vTint * uPane.z : vGlow * c * vec3(1.05, .82, .56) * uPane.z * (.35 + 1.1 * exp(-vHigh / 9.)) * (1. - .55 * abs(N.y)); // lampy i neony; nizej iluminacja z reflektorow przy ziemi
    gl_FragColor = vec4(lit, 1.);
  }`;

const GLOW = {
  vertexShader: 'attribute vec4 tint; uniform float uHigh; varying vec3 c; varying float k; void main(){ c = tint.rgb; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); float s = tint.a * projectionMatrix[1][1] * uHigh * .5 / gl_Position.w; k = min(1., s / 1.6); gl_PointSize = clamp(s, 1.6, 90.); gl_Position.z -= .0004 * gl_Position.w; }',
  fragmentShader: 'varying vec3 c; varying float k; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float a = pow(1. - d, 3.) * .30 + smoothstep(.20, .04, d) * 1.6; gl_FragColor = vec4(c * a * (.35 + .65 * k), 1.); }',
};
const SMOKE = {
  vertexShader: `attribute vec4 puff; uniform float uTime, uHigh; uniform vec2 uWind; varying float a, turn; void main(){
    float big = puff.y, life = 9. + 9. * big, age = fract(uTime / life + puff.x), t = age * life; vec3 p = position + vec3(uWind.x * t * (.6 + .5 * age), (1.5 + 1.8 * big) * t * (1. - .42 * age), uWind.y * t * (.6 + .5 * age)); p.xz += sin(vec2(puff.x * 40. + t * .5, puff.x * 70. + t * .37)) * (.4 + 2. * big) * age;
    a = smoothstep(0., .07, age) * pow(1. - age, 1.6) * puff.z; turn = puff.x * 30. + t * .12; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
    gl_PointSize = min(420., (1. + 3.4 * big + age * (5. + 24. * big)) * projectionMatrix[1][1] * uHigh * .5 / gl_Position.w); }`,
  fragmentShader: `varying float a, turn; uniform sampler2D tField; uniform vec3 uTint; void main(){ vec2 q = gl_PointCoord - .5; float d = length(q) * 2.; if (d > 1.) discard; q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q;
    float n = texture2D(tField, q * .34 + turn).r - .62, m = smoothstep(1., .15, d + 1.3 * n) * a; gl_FragColor = vec4(uTint * (1. + .7 * n - .35 * q.y), m); }`,
};

/** Krzeslo, orczyk, gondola albo wagon: zawieszenie w (0, 0, 0). */
const CHAIRS = {
  krzeslo(P) { P.rod([0, 0.1, 0], [0, -2.6, 0], 0.05, '#7d868d').box(0, -3.5, 0, 0.6, 0.12, 2, '#23272b').box(-0.3, -3.4, 0, 0.1, 0.75, 2, '#24406b', { top: '#e9eef4' }).rod([0, -2.6, -1], [0, -2.6, 1], 0.04, '#7d868d').rod([0, -2.6, -1], [-0.2, -3.5, -1], 0.04, '#7d868d').rod([0, -2.6, 1], [-0.2, -3.5, 1], 0.04, '#7d868d'); },
  orczyk(P) { P.rod([0, 0, 0], [0.3, -2.6, 0], 0.03, '#4a5157').rod([0.3, -2.6, -0.5], [0.3, -2.6, 0.5], 0.05, '#b8242a'); },
  gondola(P) { P.rod([0, 0.1, 0], [0, -1.8, 0], 0.08, '#7d868d').box(0, -4.2, 0, 2.3, 0.9, 2, '#b8242a').box(0, -3.3, 0, 2.3, 1.1, 2, '#2b3238', { lid: false }).box(0, -2.2, 0, 2.3, 0.4, 2, '#dfe2e4', { top: '#e9eef4', tx: 0.8 }); },
  wagon(P) { P.rod([-2, 0.2, 0], [0, -2.8, 0], 0.14, '#7d868d').rod([2, 0.2, 0], [0, -2.8, 0], 0.14, '#7d868d').box(0, -6.8, 0, 7, 1.7, 3.2, '#e0b32a').box(0, -5.1, 0, 7, 1.7, 3.2, '#2b3238', { lid: false }).box(0, -3.4, 0, 7, 0.6, 3.2, '#e0b32a', { top: '#e9eef4', tx: 0.9 }); },
};
const HANG = { krzeslo: [9, 2.2], orczyk: [5.4, 1.4], gondola: [12, 2.8], wagon: [26, 3.4] }; // wysokosc liny, ile w bok od slupa
/** Drobiazgi leza na koncu siatki, za domami w dali. */
const SMALL = new Set(['auto', 'owca', 'dostawczak', 'plot', 'murek', 'lodz', 'armatka', 'lawina', 'kontener', 'ostrewka']);

/** Generator: po kazdej porcji bryl oddaje sterowanie, zeby zmiana skoczni w menu nie zacinala obrazu. */
export function* createNightSurroundings(ctx) {
  const { hill, look, ground, masts, assets, quality, shade } = ctx, o = okolicaOf(hill), plan = planOf(ctx), pause = () => { const now = performance.now(); if (now - since < 4) return false; since = now; return true; }, night = look.lights > 0.3, jobs = [], rng = createRng(hill.K * 57 + 3), P = pile(), object = new THREE.Group(), glows = [], smokes = [], cables = [], floor = hill.flatY;
  let since = performance.now();
  const grass = (x, z) => ground.groundHeight(hill, x, z), { water, valley } = siteOf(hill), far = (x, z) => flatten(o.far, floor + valley, x, z, floor + valley);
  const spark = (x, y, z, size, warm, power) => glows.push(x, y, z, ...WARM.map((v, i) => (v * warm + COLD[i] * (1 - warm)) * power * look.lights), size);
  const machines = []; const build = (i) => {
    const c = Math.cos(i.yaw), s = Math.sin(i.yaw), shore = i.kind === 'rorbu' || i.kind === 'pomost', y = shore ? Math.max(floor + (water ?? -9) + 0.6, grass(i.x, i.z)) : grass(i.x, i.z), under = (dx, dz) => grass(i.x + dx * c + dz * s, i.z + dz * c - dx * s) - y;
    P.at(i.x, y, i.z, i.yaw); if (MASZYNY.has(i.kind)) machines.push({ ...i, y }); else BUILD[i.kind](P, i, { night, under });
    const size = SOLID[i.kind]; if (size) shade.solid(i.x, i.z, i.yaw, i.l ?? size[0], i.w ?? size[1], i.high ?? (i.floors ? i.floors * 3 : size[2]));
    return y;
  };
  for (const i of o.items) if (!SMALL.has(i.kind)) {
    if (pause()) yield; const y = build(i);
    if (i.kind === 'dom' && rng.next() < 0.3) smokes.push([i.x + 2, y + 11, i.z, 0.12, 0.34]); if (i.kind === 'komin') { smokes.push([i.x, y + i.high, i.z, 1, 0.62]); glows.push(i.x, y + i.high + 0.5, i.z, 1.6, 0.1, 0.05, 4); } if (i.kind === 'piec') smokes.push([i.x, y + 34, i.z, 0.6, 0.5]);
    if (i.kind === 'bacowka') smokes.push([i.x, y + 7.4, i.z, 0.12, 0.42]);
    if (i.kind === 'latarnia') spark(i.x, y + 18.4, i.z, 16, 0.8, 3); if (i.kind === 'maszt') glows.push(i.x, y + i.high + 0.3, i.z, 1.6, 0.1, 0.05, 3); if (i.kind === 'ratrak') spark(i.x, y + 3.1, i.z, 6, 0.3, 1.2);
  }
  for (const y of o.yards) if (y.kind === 'lodowisko') { P.at(y.x, grass(y.x, y.z) + 0.14, y.z).quad([-y.l / 2, 0, y.w / 2], [y.l / 2, 0, y.w / 2], [y.l / 2, 0, -y.w / 2], [-y.l / 2, 0, -y.w / 2], '#b9cfdc'); for (const s of [-1, 1]) P.box(0, -0.6, s * y.w / 2, y.l, 1.7, 0.14, '#f1f4f6').box(s * y.l / 2, -0.6, 0, 0.14, 1.7, y.w, '#f1f4f6').box(0, 1.1, s * y.w / 2, y.l, 0.12, 0.2, '#c4252b'); }
  // wyciagi: slupy, lina i ruchome krzesla
  const lifts = o.lifts.map((l) => {
    const [x0, z0] = l.from, [x1, z1] = l.to, long = Math.hypot(x1 - x0, z1 - z0), many = Math.max(1, Math.round(long / l.gap)), [usual, side] = HANG[l.kind], high = l.tall ?? usual, yaw = -Math.atan2(z1 - z0, x1 - x0), nx = -(z1 - z0) / long, nz = (x1 - x0) / long, tops = [];
    for (let k = 0; k <= many; k++) { const x = x0 + ((x1 - x0) * k) / many, z = z0 + ((z1 - z0) * k) / many, y = grass(x, z); tops.push(y + high + 0.5); P.at(x, y, z, yaw); BUILD.podpora(P, { high, side, kind: l.kind }); if ((k === 0 || k === many) && l.kind === 'krzeslo') P.box(k ? 1.5 : -1.5, high - 1.2, 0, 6, 2, side * 2 + 2.6, '#b8242a', { top: '#e9eef4' }); }
    const line = (t) => { const k = Math.min(many - 1e-6, Math.max(0, t * many)), i = Math.floor(k), f = k - i; return tops[i] + (tops[i + 1] - tops[i]) * f - Math.min(3.5, l.gap * 0.022) * 4 * f * (1 - f); }, on = (u, s) => [x0 + (x1 - x0) * u + nx * side * s, line(u), z0 + (z1 - z0) * u + nz * side * s];
    for (const s of [-1, 1]) for (let k = 0; k < many * 5; k++) cables.push(...on(k / (many * 5), s), ...on((k + 1) / (many * 5), s));
    return { l, long, place(t) { const up = t < 0.5; return [...on(up ? t * 2 : 2 - t * 2, up ? 1 : -1), yaw + (up ? 0 : Math.PI)]; } };
  });
  for (const w of o.wires) { // linia wysokiego napiecia
    const at = w.pts.map(([x, z], i) => { const a = w.pts[Math.max(0, i - 1)], b = w.pts[Math.min(w.pts.length - 1, i + 1)], yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]), y = grass(x, z); P.at(x, y, z, yaw); BUILD.slup(P, w); return [x, y, z, yaw]; });
    for (let i = 1; i < at.length; i++) for (const [h, l] of [[0.72, 1], [0.86, 0.72]]) for (const s of [-1, 1]) { const end = ([x, y, z, a]) => [x + Math.sin(a) * s * w.high * 0.24 * l, y + w.high * h - 1.4, z + Math.cos(a) * s * w.high * 0.24 * l], a = end(at[i - 1]), b = end(at[i]); for (let k = 0; k < 10; k++) for (const t of [k / 10, (k + 1) / 10]) cables.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 21 * t * (1 - t), a[2] + (b[2] - a[2]) * t); }
  }
  yield; for (const m of plan.lamps) { if (pause()) yield; P.at(m.x, m.y, m.z, Math.atan2(m.dx, m.dz)); BUILD.lampa(P, { high: m.high, white: m.warm < 0.4 }, { night }); if (night) spark(m.x + m.dx * 1.2, m.y + m.high + 0.2, m.z + m.dz * 1.2, m.high > 9 ? 9 : 7, m.warm, 2.6); }
  const main = P.count; // niska jakosc rysuje do tego miejsca: bez domow w dali i drobiazgow
  // dalekie miasto: male domy bez drobiazgow i swiatla ulic
  for (const f of o.far) {
    const roads = 9, spot = () => { if (f.grid) return [f.x + rng.range(-f.l, f.l), f.z + rng.range(-f.w, f.w)]; const a = rng.range(0, 6.283), r = Math.sqrt(rng.next()); return [f.x + Math.cos(a) * r * f.l, f.z + Math.sin(a) * r * f.w]; }, snap = (v, by) => Math.round(v / by) * by;
    for (let i = 0; i < f.houses; i++) { if (pause()) yield; let [x, z] = spot(); if (f.grid) { x = snap(x, 74) + rng.range(-20, 20); z = snap(z, 60) + rng.range(-16, 16); } P.at(x, far(x, z) - 1.5, z, (rng.next() < 0.5 ? 0 : Math.PI / 2) + (f.grid ? 0 : rng.range(-0.5, 0.5))); farHouse(P, { style: f.style, seed: rng.next(), dark: f.grid }); }
    if (look.lights > 0) for (let i = 0; i < f.lamps; i++) { // latarnie wzdluz ulic, reszta rozsypana
      let [x, z] = spot(); if (f.grid) { if (i % 4 === 0) z = [-190, -40, 130][i % 3]; else if (i % 4 === 1) x = snap(x, 148) - 37; } else if (i % 4) { const k = i % roads; z = f.z + ((k / (roads - 1)) * 2 - 1) * f.w * 0.92 + Math.sin(x * 0.011 + k) * 14; x = f.x + (x - f.x) * Math.sqrt(Math.max(0.08, 1 - ((z - f.z) / f.w) ** 2)); }
      spark(x, far(x, z) + (f.grid ? 12 + 26 * rng.next() ** 2 : 7), z, f.grid ? 8 : 6, rng.next() < (f.grid ? 0.5 : 0.78) ? 1 : 0.2, rng.range(0.9, 2.6) * (f.grid ? 7 : 1.8));
    }
  }
  for (const i of o.items) if (SMALL.has(i.kind)) { if (pause()) yield; build(i); }
  yield;

  const field = later(assets.loadTexture('snieg/pole.webp', { srgb: false, repeat: 1 }), [158, 158, 158], jobs), light = look.peaks.light.map((v, i) => Math.max(v * 1.1, look.ambient[i] * 0.42)), V = (list) => ({ value: new THREE.Vector3(...list) });
  const uniforms = { tField: field, ...plan.uniforms, uSun: { value: masts.sun ?? V(look.sun.dir).value.normalize() }, uSunColor: V(look.sun.color), uLight: V(light), uSky: V(look.sky.horizon), uStage: { value: new THREE.Vector4((hill.flatX + hill.endX) / 2, 0, (hill.endX - hill.flatX) / 2, look.masts ? 0.55 : 0) }, uPane: V([night ? 0.5 : 0.16, 0.12 + 2.4 * look.lights, 1.6 * Math.max(0.25, look.lights)]) }; // jaka czesc okien sie swieci, jak mocno, iluminacja
  const shader = { uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }, maszyny = createMaszyny({ items: machines, assets, shader, jobs }); object.add(maszyny.object);
  const material = new THREE.ShaderMaterial({ ...shader, side: THREE.DoubleSide }), homes = new THREE.Mesh(P.geometry(), material); object.add(homes);
  const size = new THREE.Vector2(), high = { value: 720 }, points = (attributes, options) => {
    const g = new THREE.BufferGeometry(); for (const [name, list, n] of attributes) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...options })); p.frustumCulled = false; p.onBeforeRender = (renderer) => { const t = renderer.getRenderTarget(); high.value = t ? t.height : renderer.getDrawingBufferSize(size).y; }; object.add(p); return p;
  };
  if (look.lights > 0 && glows.length) { const n = glows.length / 7, at = [], tint = []; for (let i = 0; i < n; i++) { at.push(...glows.slice(i * 7, i * 7 + 3)); tint.push(...glows.slice(i * 7 + 3, i * 7 + 7)); } points([['position', at, 3], ['tint', tint, 4]], { ...GLOW, uniforms: { uHigh: high }, blending: THREE.AdditiveBlending, toneMapped: false }); }
  if (cables.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cables, 3)); object.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(...light.map((v) => v * 0.35)), transparent: true, opacity: 0.8 }))); }
  const rides = lifts.map((r) => { const q = pile(); CHAIRS[r.l.kind](q); const m = new THREE.InstancedMesh(q.geometry(), material, r.l.chairs); m.frustumCulled = false; object.add(m); return { ...r, m }; });
  // dzwigi na budowie: kazda ruchoma czesc to jedna siatka, powtorzona przy kazdej maszynie tego rodzaju
  const works = Object.entries(RUCH).flatMap(([kind, parts]) => { const own = o.items.filter((i) => i.kind === kind); return own.length ? parts.map(({ build: shape, pose }) => { const q = pile(); shape(q); const m = new THREE.InstancedMesh(q.geometry(), material, own.length); m.frustumCulled = false; object.add(m); return { m, pose, own: own.map((i) => [i, new THREE.Matrix4().makeRotationY(i.yaw).setPosition(i.x, grass(i.x, i.z), i.z)]) }; }) : []; });
  const time = { value: 0 }, wind = new THREE.Vector2(1.2, 0.4), blow = new THREE.Vector2(); let smoke = null;
  if (smokes.length) {
    const at = [], puff = []; for (const [x, y, z, big, a] of smokes) { const n = big > 0.5 ? 26 : 9, k = rng.next(); for (let i = 0; i < n; i++) { at.push(x, y, z); puff.push((i / n + k) % 1, big, a, 0); } }
    smoke = points([['position', at, 3], ['puff', puff, 4]], { ...SMOKE, uniforms: { uTime: time, uHigh: high, uWind: { value: wind }, tField: field, uTint: V(light.map((v, i) => v * 1.5 + look.sun.color[i] * 0.16)) } });
  }
  const m4 = new THREE.Matrix4(), turn = new THREE.Quaternion(), at = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
  const ride = () => { for (const { l, long, place, m } of rides) { const v = l.kind === 'wagon' ? 6 : 2.5; for (let i = 0; i < l.chairs; i++) { const [x, y, z, yaw] = place((i / l.chairs + (time.value * v) / (2 * long)) % 1); m.setMatrixAt(i, m4.compose(at.set(x, y, z), turn.setFromAxisAngle(UP, yaw), one)); } m.instanceMatrix.needsUpdate = true; } };
  const part = new THREE.Matrix4(), bend = new THREE.Euler(0, 0, 0, 'YZX'); const work = () => { for (const { m, pose, own } of works) { own.forEach(([i, base], n) => { const [x, y, z, a, b, c] = pose(i, time.value); m.setMatrixAt(n, part.makeRotationFromEuler(bend.set(c, a, b)).setPosition(x, y, z).premultiply(base)); }); m.instanceMatrix.needsUpdate = true; } };
  let low = false; const setQuality = (q) => { low = q === 'low'; homes.geometry.setDrawRange(0, ((low ? main : P.count) / 4) * 6); for (const { m } of rides) m.visible = !low; if (smoke) smoke.visible = !low; maszyny.setQuality(q); };
  setQuality(quality); ride(); work();
  return {
    object, ready: Promise.all(jobs), setQuality,
    update(dt, { time: t, windAt }) {
      time.value = t % 3600; if (low) return; if (rides.length) ride(); if (works.length) work(); maszyny.update(time.value);
      if (smoke) { const [along = 0, , aside = 0] = windAt?.(hill.flatX, 20) ?? []; wind.lerp(blow.set(0.9 - along * 0.9, 0.35 + aside * 0.9), 1 - Math.exp(-0.4 * dt)); }
    },
    dispose() { disposeTree(object); plan.dispose(); },
  };
}
