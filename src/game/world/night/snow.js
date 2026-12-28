// Snieg pod masztami: ratrakowany zeskok z linia K i HS, slady nart, a poza bandami nieruszony snieg i sciolka w lesie.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';
import { later, relief } from './build.js';
import { lit, UNDER, UNDER_HEAD, UNDER_TURN } from './lit.js';
import { PLAN, planOf } from './okolica.js';
import { siteOf } from '../../sites.js';

const OUTSIDE = [0.35, 0.8, 1.4, 2.2, 3.4, 5, 7, 9.5, 12.5, 16, 20, 25, 31, 38, 46, 56, 68, 82, 98, 118, 142, 170];

/** Ile razy wieksze sa znaki na zeskoku i tablice przy bandach: na malej skoczni jak w przepisach, na mamucie i gigancie tyle, zeby bylo je widac z lotu. */
export const signScale = (hill) => Math.min(4, Math.max(1, hill.K / 125));
/** Co ile metrow stoi rzad jodelek (jodelki.js) i tablica z liczba. */
export const metreStep = (hill) => (hill.K > 260 ? 50 : hill.K < 80 ? 5 : 10);
/** Pierwszy i ostatni rzad. Wyzej nikt nie laduje, a nizej jest juz wybieg. */
export const metreSpan = (hill) => { const by = metreStep(hill); return [Math.ceil((hill.K * 0.6) / by) * by, Math.floor((hill.HS * 1.08) / by) * by]; };
/** Gdzie leza znaki na zeskoku: poczatek niebieskiego pasa, K, HS, linia upadku, poczatek zielonego pasa (m od progu w poziomie). Kazdy pas ma dlugosc od K do HS. */
export const marks = (hill) => { const k = hill.xAt(hill.K), hs = hill.xAt(hill.HS), low = hill.fallLine; return [hill.xAt(2 * hill.K - hill.HS), k, hs, low, Math.max(hs + 2, low - (hs - k))]; };

/** Losowosc dla betonu i lodu na rozbiegu. */
export const NOISE = /* glsl */`
  float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
`;

/**
 * Skad na sniegu bierze sie cien: mapa z shade.js (drzewa), banda i oslony masztow. Czytaja to zeskok i dziury po upadku (crater.js), wiec wykopany snieg jest tak samo jasny jak ten obok.
 * gHalf: polowa szerokosci stoku. veilAt: ile swiatla dochodzi za bandy (1: cale). SHADE(tilt, below): cien bandy; tilt to spadek stoku, below ile m pod jego powierzchnia lezy ten punkt.
 */
const OPEN_HEAD = /* glsl */`
  uniform sampler2D tShade; uniform vec4 uHill, uShade; uniform float uVeil; float gShade = 0., gHalf = 8.;
  float halfAt(float x){ return mix(8., 17., smoothstep(0., uHill.y, x)); }
  float treeShade(vec2 p){ return texture2D(tShade, (p - uShade.xy) * uShade.zw).r; }
  float veilAt(vec2 p, float out_){ float veil = p.x > 0. ? smoothstep(.0, 1.8, out_) : smoothstep(-3., 1.5, out_ + 5.);
    return mix(1., .1, uVeil * veil * (1. - smoothstep(uHill.y + 20., uHill.z + 10., p.x) * .4) * (1. - smoothstep(uHill.z, uHill.z + 40., p.x) * .75)); }
`;
const openShade = (tilt, below = '0.') => /* glsl */`
  shadeL *= 1. - .93 * gShade * step(.5, uOpen);
  if (vWorld.x > 0.) {
    float g = ${tilt}, z = vWorld.z, low = ${below};
    float fL = (z > -gHalf ? -gHalf : 1e4), tL = (fL - z) / min(dL.z, -1e-3), hL = tL * (dL.y + g * dL.x) - low;
    float fR = (z < gHalf ? gHalf : -1e4), tR = (fR - z) / max(dR.z, 1e-3), hR = tR * (dR.y + g * dR.x) - low;
    if (tL > 0.) shadeL *= .12 + .88 * smoothstep(.72, 1.25, hL);
    if (tR > 0.) shadeR *= .12 + .88 * smoothstep(.72, 1.25, hR);
    #ifndef ONE_SUN
    if (z < -gHalf) { float t = (-gHalf - z) / max(dR.z, 1e-3); shadeR *= .15 + .85 * smoothstep(.7, 1.3, t * (dR.y + g * dR.x) - low); }
    #endif
    if (z > gHalf) { float t = (gHalf - z) / min(dL.z, -1e-3); shadeL *= .15 + .85 * smoothstep(.7, 1.3, t * (dL.y + g * dL.x) - low); }
  }
`;
/** Swiatlo zeskoku dla innych rzeczy ze sniegu: uniforms(ctx), head, shade(tilt, below). */
export const OPEN = { head: OPEN_HEAD, shade: openShade, uniforms: ({ hill, shade, look }) => ({ ...shade.uniforms, uVeil: { value: look.veil }, uHill: { value: new THREE.Vector4(hill.n, hill.flatX, hill.endX, 0) } }) };

const LASER = 0.9; // jak mocno swieci zielona linia prowadzenia

// Faktura siedzi w teksturach (tools/snieg.py), nie w liczeniu szumu w kazdym pikselu: snieg zajmuje pol ekranu i decydowal o plynnosci.
const HEAD = /* glsl */`
  uniform sampler2D tFine, tSteps, tField, tGroomed, tTracks, tTread, tCliff, tFall; uniform vec4 uLines; uniform float uGreen, uBeat, uClose; uniform float uBig; float gBeat = 0.; uniform vec4 uCliff; uniform float uWoods; uniform vec2 uRim;
  vec2 gSlope = vec2(0.); float gRough = .8, gGroom = 0.;
  vec3 relief(vec4 t){ return vec3((t.xy - .5) * 1.4, t.z - .5); }
`;
const COLOR = /* glsl */`
  vec2 p = vWorld.xz, px = dFdx(p), py = dFdy(p); float w = max(length(px), length(py)) * .7;
  gHalf = halfAt(p.x);
  float out_ = abs(p.y) - gHalf;
  gGroom = (1. - smoothstep(-.3, .25, out_)) * step(0., p.x);
  float field = texture2D(tField, p / 46.).r - .62, field2 = texture2D(tField, p.yx / 13.).r - .62;
  vec2 grain = texture2D(tFine, p / 3.1).xy * 2. - 1., steps = texture2D(tSteps, p / 4.7).xy * 2. - 1.;
  vec2 slope = vec2(0.); vec3 snowColor, comb = vec3(0.); float tone = .955;
  if (gGroom > 0.) { // polowa sniegu lezy poza bandami i tego nie potrzebuje
  // przejazdy ratraka: kazdy pas zaczyna kafel gdzie indziej, a co drugi jest odwrocony, bo maszyna wraca
  float lane = p.y / 4.3 + .5, row = floor(lane), back = mod(row, 2.) * 2. - 1.; vec2 tile = vec2(back / 8.6, 1. / 4.3);
  comb = relief(textureGrad(tGroomed, vec2(p.x * tile.x + fract(sin(row * 12.9898) * 437.58), lane), px * tile, py * tile)); comb.x *= back;
  // zeskok udeptany w poprzek na nartach: schodki, kazda para kolumn przesunieta i odbita, miejscami zatarta przez ratrak
  float duo = p.y / 3.8 + .27, pair = floor(duo), turn = mod(pair, 2.) * 2. - 1.; vec2 bit = vec2(1. / 8.6, turn / 3.8);
  float trod = smoothstep(3., 12., p.x) * (1. - smoothstep(uHill.y - 26., uHill.y - 4., p.x)) * smoothstep(-.24, -.02, field + .5 * field2);
  #ifdef LITE
  if (trod > .01) // faktura, ktorej w tym miejscu nie ma, nie jest nawet czytana
  #endif
  {
  vec3 tread = relief(textureGrad(tTread, vec2(p.x * bit.x + fract(sin(pair * 41.37) * 951.13), duo * turn), px * bit, py * bit)); tread.y *= turn;
  comb = mix(comb, tread * vec3(1.15, 1., 1.7), trod); }
  // slady nart: gesto na srodku zeskoku i na wybiegu, wyzej prawie wcale
  float used = smoothstep(uHill.x * .5, uHill.x * .85, p.x) * exp(-p.y * p.y / 60.) * smoothstep(-.16, .10, field2 + field);
  #ifdef LITE
  vec3 ski = vec3(0.); if (used > .01) ski = relief(textureGrad(tTracks, p / 8., px / 8., py / 8.));
  #else
  vec3 ski = relief(texture2D(tTracks, p / 8.));
  #endif
  // zryty snieg tam, gdzie sie laduje
  float land = smoothstep(uHill.x * .62, uHill.x * .9, p.x) * (1. - smoothstep(uHill.x * 1.2, uHill.x * 1.45, p.x)) * (1. - smoothstep(3., 9., abs(p.y)));
  float churn = land * smoothstep(-.10, .12, field2);
  slope = comb.xy * (1. - .75 * used) * (1. - churn * .7) + ski.xy * used + grain * .07 + steps * (.03 + .32 * churn);
  tone = .955 + .10 * field + .05 * field2 + .30 * comb.z * (1. - used) + .34 * ski.z * used - .05 * churn;
  // pasy po kolejnych przejazdach maja lekko inny odcien, bo sztruks odbija swiatlo w dwie strony
  tone += (.028 * back + .03 * (fract(sin(row * 78.233) * 43.758) - .5)) * smoothstep(0., .03, .5 - abs(lane - row - .5)) * (1. - .6 * used);
  }
  // poza bandami: nieruszony, falisty snieg
  if (gGroom < 1.) {
    vec2 far = texture2D(tFine, p.yx / 11.3).xy * 2. - 1.;
    vec2 big = texture2D(tSteps, p.yx / 23.).xy * 2. - 1.; // zaspy, kopczyki i wydeptane przejscia
    slope = mix(far * .5 + big * .55 + steps * mix(.22, .6, smoothstep(9., .5, out_)) + grain * .1, slope, gGroom);
    tone = mix((.92 + .12 * field) * (1. - .2 * exp(-max(out_, 0.) * 1.6) * step(0., p.x)), tone, gGroom);
  }
  gRough = mix(.92, .74, gGroom);
  #ifndef LITE
  if (uClose > 0.) { // Ultra: grudki, okruchy i skorupka z bliska. Gina, gdy ziarno robi sie mniejsze od piksela, wiec nic nie mruga
    float dot_ = .7 * sqrt(length(px) * length(py)), near1 = smoothstep(.045, .012, dot_), near2 = smoothstep(.016, .005, dot_); // srednia z obu osi: kamera patrzy na snieg plasko, a tekstury i tak sa ostrzone wzdluz
    if (near1 > 0.) {
      vec4 lump = texture2D(tSteps, mat2(.8, .6, -.6, .8) * p / 1.37), crumb = texture2D(tFine, mat2(.6, -.8, .8, .6) * p / .61); vec2 l1 = lump.xy * 2. - 1., l2 = crumb.xy * 2. - 1.;
      slope += (l1 * .62 + l2 * .22) * near1 + (texture2D(tFine, p / .23).xy * 2. - 1.) * .2 * near2;
      // maszty swieca z obu stron naraz i gasza cienie grudek, wiec blizszy rzad dostaje przewage; w sloncu robi to samo swiatlo
      float lit_ = .85 * dot(l1, vec2(.42, .9)) + .45 * dot(l2, vec2(.42, .9)); tone *= 1. + near1 * (lit_ * mix(1., .25, step(.5, uOpen)) - .22 * smoothstep(.05, .6, dot(l1, l1)));
    }
  }
  #endif
  gSlope = slope;
  snowColor = mix(vec3(.955, .97, .985), vec3(.985, .99, 1.), smoothstep(-.1, .1, field)) * tone;
  // w lesie spod sniegu wychodzi sciolka
  vec3 plan_ = out_ > .5 ? plan(p) : vec3(0.);
  float woods = smoothstep(7., 20., out_ + 30. * field) * smoothstep(-.12, .14, field2) * uWoods * (1. - smoothstep(.01, .05, plan_.r));
  snowColor = mix(snowColor, vec3(.10, .095, .085), woods * .55);
  // na stromiznie snieg sie nie trzyma: skala w warstwach albo lod splywajacy w dol
  float steepness = smoothstep(.86, .56, vWorldN.y);
  if (steepness > 0. && out_ > 1.) {
    // sciana rzucona z boku: skala ze skanu, z bliska kafel 12 m, z daleka ten sam cztery razy wiekszy, a plamy z pola chowaja powtorzenia; na kazdej polce lezy snieg
    // stok, ktory opada wzdluz skoczni, a nie w bok, dostaje wzor z drugiej strony: tym samym rzutem skala rozciagala sie na nim w smugi
    bool along_ = abs(vWorldN.x) > abs(vWorldN.z); vec2 q = along_ ? vec2(vWorld.z + vWorld.x * .3, vWorld.y) : vec2(vWorld.x + vWorld.z * .3, vWorld.y); float into = sign((along_ ? vWorldN.x : vWorldN.z) + 1e-4);
    float huge = texture2D(tField, q / vec2(130., 90.)).r - .62, layer = texture2D(tField, q / vec2(64., 13.)).r - .62, patch_ = texture2D(tField, q.yx / 37.).r - .62;
    vec3 near_ = texture2D(tCliff, q / 12.4 + vec2(0., .13 * huge)).rgb, wide_ = texture2D(tCliff, q / 51. + .37).rgb;
    vec2 cut = (near_.xy - .5) * vec2(-2.5, 2.5) + (wide_.xy - .5) * vec2(-2.2, 2.2); float bare = smoothstep(.32, .62, steepness + 1.5 * huge + 1.1 * layer) * smoothstep(1., 4., out_), rough_ = .9;
    vec3 wall = uCliff.rgb * clamp(.18 + 1.15 * near_.b + .7 * (wide_.b - .5) + 1.4 * layer + 1.1 * huge, .16, 2.2);
    wall = mix(wall, vec3(.93, .96, .99), smoothstep(.18, .5, .5 * cut.y + 2.2 * layer + 1.2 * patch_) * .9);
    if (uCliff.w > .5) { // zamarzniete strugi: splywaja pasami, w dol coraz szersze, w szczelinach blekit, wypukle kolumny jasne, na progach szron
      vec3 a = texture2D(tFall, q / 12. + .1 * huge).rgb, b = texture2D(tFall, q / 43. + .37).rgb; float body = clamp(.1 + .46 * a.b + .36 * b.b + .9 * huge + .5 * patch_, 0., 1.);
      float run_ = texture2D(tField, vec2(q.x / 210. + .03 * huge, 0.31 + q.y / 2400.)).r - .60 + .35 * (texture2D(tField, vec2(q.x / 61., .77 + q.y / 1500.)).r - .62) + .09 * (a.b - .5) + .06 * (b.b - .5), ice = smoothstep(-.035, .02, run_);
      vec3 blue = mix(vec3(.05, .15, .22), vec3(.50, .69, .77), smoothstep(.2, .7, body)); blue = mix(blue, vec3(.87, .92, .96), smoothstep(.5, .82, .5 * a.b + .35 * b.b + 1.2 * layer + .1) * .92);
      wall = mix(wall, blue, ice); cut = mix(cut, (a.xy - .5) * 3. + (b.xy - .5) * 1.8, ice); rough_ = mix(.9, mix(.2, .75, smoothstep(.45, .8, body)), ice); bare = max(bare, ice * smoothstep(.25, .55, steepness) * smoothstep(1., 4., out_));
    }
    cut.y *= into; if (along_) cut = cut.yx; gRough = mix(gRough, rough_, bare);
    snowColor = mix(snowColor, wall, bare); gSlope = mix(gSlope, cut, bare);
  }
  // znaki wedlug przepisow FIS (ICR 417.3): czerwony barwnik na HS po 5 m od brzegu, a wzdluz band pasy: niebieski do K, czerwony od K do HS, zielony przed linia upadku
  float side_ = gHalf - abs(p.y), wet = clamp(.72 + 1.5 * comb.z + 1.1 * grain.x + .9 * field2, .12, 1.), rag = .05 * grain.y + .10 * field2; // farba z opryskiwacza: poszarpany brzeg, przeswity
  float big_ = uBig, dye = .55 + .45 * wet, strip = gGroom * smoothstep(.25 * big_ + w, .19 * big_ - w * .5, abs(side_ - .55 - .27 * big_ + rag)) * wet;
  float worn = mix(.72, 1., smoothstep(5.3, 4.7, side_ + 4. * rag)), hs = gGroom * smoothstep(.2 * big_ + w, .14 * big_ - w * .5, abs(p.x - uLines.z + rag)) * worn * dye; // na srodku, gdzie jezdza skoczkowie, bardziej starta
  float kay = gGroom * smoothstep(.2 * big_ + w, .14 * big_ - w * .5, abs(p.x - uLines.y + rag)) * worn * dye;
  float low_ = gGroom * smoothstep(.14 + w, .09 - w * .5, abs(p.x - uLines.w + rag)) * smoothstep(.1, .5, side_) * wet; // linia upadku w poprzek
  snowColor = mix(snowColor, vec3(.035, .10, .46), max(strip * step(uLines.x, p.x) * step(p.x, uLines.y) * .85, kay * .9));
  snowColor = mix(snowColor, vec3(.60, .03, .045), max(strip * step(uLines.y, p.x) * step(p.x, uLines.z), hs) * .88);
  snowColor = mix(snowColor, vec3(.02, .27, .10), max(strip * step(uGreen, p.x) * step(p.x, uLines.w) * .85, low_ * .6));
  // linia, za ktora trzeba wyladowac, zeby prowadzic: laser rzucany na snieg, wiec ma rowny brzeg, nie zna faktury i swieci sam (glow), takze w cieniu
  if (uBeat > 0.) { float off = abs(p.x - uBeat), ends = gGroom * smoothstep(.1, .5, side_), core = smoothstep(.2 * big_ + w, .11 * big_ - w * .5, off); gBeat = ends * (core + .16 * exp(-off * off / (1.1 * big_ * big_)));
    snowColor = mix(snowColor, vec3(.0, .62, .10), ends * core * .95); }
  // cien drzew: w dzien zabiera slonce (SHADE), a pod sama korona takze niebo
  gShade = treeShade(p);
  snowColor *= 1. - gShade * mix(.42, .22, step(.5, uOpen));
  // drogi i place wokol skoczni; blask latarni dochodzi osobno (glow)
  snowColor = paved(snowColor, plan_.r, field + field2); gRough = mix(gRough, .55, smoothstep(.6, .9, plan_.r)); vec3 lamps_ = snowColor * lampLight(plan_);
  // za bandami swiatlo masztow odcinaja oslony i las
  snowColor *= veilAt(p, out_);
  diffuseColor.rgb *= snowColor * under(vWorld);
`;
/** Na golym zboczu brzegu tej siatki nie zaslania las, wiec rozplywa sie w dalszym terenie, ktory lezy tuz pod nia. Osobno, bo discard kosztuje, a inne skocznie go nie potrzebuja. */
const RIM = /* glsl */`
  if (min(uRim.y - out_, vWorld.x - uRim.x) < 55. * (.15 + .85 * fract(52.98 * fract(dot(floor(p * 2.5), vec2(.0671, .00584)))))) discard;
`;
const NORMAL = /* glsl */`
  { vec3 N = normalize(vWorldN), T = normalize(vec3(N.y, -N.x, 0.)), B = cross(T, N);
    normal = normalize((viewMatrix * vec4(normalize(N - T * gSlope.x - B * gSlope.y), 0.)).xyz); }
`;
export function createNightSnow(ctx) {
  const { hill, ground, masts, assets, look, quality } = ctx;
  const x0 = hill.inrunAt(hill.maxU).x - 90, x1 = hill.endX + 60, xs = [], jobs = [];
  for (let x = x0; x < -1.5; x += 3) xs.push(x);
  // rzedy tak geste, zeby luk stoku nie odstawal od siatki o wiecej niz 3 mm: na gigantach wystarcza znacznie rzadsze
  const bend = (x) => Math.abs(hill.floorSlope(x + 1.5) - hill.floorSlope(x)) / 1.5;
  for (let x = 0; x < x1; x += Math.min(6, Math.max(1.5, Math.sqrt(0.024 / Math.max(1e-4, bend(x), bend(x + 1.5), bend(x + 4)))))) xs.push(x);
  for (let x = x1, gap = 1.5; x < hill.xAt(hill.HS * 2.2 + 250); x += gap = Math.min(40, gap * 1.2)) xs.push(x);
  const cols = [];
  for (const o of [...OUTSIDE].reverse()) cols.push([-1, o]);
  for (let i = -8; i <= 8; i++) cols.push([i / 8, 0]);
  for (const o of OUTSIDE) cols.push([1, o]);
  const pos = [], idx = [], w = cols.length;
  for (const x of xs) {
    const half = ground.slopeHalfWidth(hill, Math.max(x, 0.01));
    for (const [k, o] of cols) { const z = k * half + Math.sign(k) * o * (o > 0 ? 1 : 0); pos.push(x, ground.groundHeight(hill, x, z), z); }
  }
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const close = { value: 0 }, sharpness = new Map(), load = (name, sharp) => assets.loadTexture(`snieg/${name}.webp`, { srgb: false, repeat: 1 }).then((t) => { sharpness.set(t, sharp); t.anisotropy = close.value ? 16 : sharp; return t; });
  const wall = (name) => later(assets.loadTexture(`skocznia/${name}.webp`, { srgb: false, repeat: 1 }).then((t) => { t.anisotropy = 4; return t; }), [128, 128, 128], jobs);
  const beat = { value: -1 }, setQuality = (q) => { close.value = q === 'ultra' ? 1 : 0; for (const [t, usual] of sharpness) if (t.anisotropy !== (q === 'ultra' ? 16 : usual)) { t.anisotropy = q === 'ultra' ? 16 : usual; t.needsUpdate = !!t.image; } }, material = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, envMapIntensity: 0.55 }), masts, {
    uniforms: {
      tFine: later(load('gladki-normal', 4), [128, 128, 255], jobs), tSteps: later(load('udeptany-normal', 2), [128, 128, 255], jobs), tField: later(load('pole', 1), [158, 158, 158], jobs),
      tGroomed: relief(assets, 'ratrak', [8.6, 4.3], 46, jobs), tTracks: relief(assets, 'slady', [8, 8], 40, jobs), tTread: relief(assets, 'stopnie', [8.6, 3.8], 84, jobs),
      tCliff: wall('skala'), tFall: siteOf(hill).ice ? wall('naciek') : { value: null },
      ...OPEN.uniforms(ctx), ...planOf(ctx).uniforms, uUnder: UNDER, uUnderTurn: UNDER_TURN, uWoods: { value: Math.min(1, look.forest.dense * 1.3) }, uCliff: { value: new THREE.Vector4(...siteOf(hill).cliff, siteOf(hill).ice) },
      uRim: { value: new THREE.Vector2(x0, siteOf(hill).raw ? OUTSIDE.at(-1) : -1) }, uLines: { value: new THREE.Vector4(...marks(hill)) }, uGreen: { value: marks(hill)[4] }, uBeat: beat, uClose: close, uBig: { value: signScale(hill) },
    },
    head: `${OPEN.head}\n${HEAD}\n${UNDER_HEAD}\n${PLAN}`, glow: 'totalEmissiveRadiance += lamps_ + vec3(.02, 1., .16) * gBeat * LASER;'.replace('LASER', LASER.toFixed(2)), color: siteOf(hill).raw ? COLOR + RIM : COLOR, rough: 'roughnessFactor = gRough;', normal: NORMAL, shade: OPEN.shade('vWorldN.x / max(vWorldN.y, .2)'), soft: true, matte: true,
  });
  const object = new THREE.Mesh(g, material);
  object.receiveShadow = true; setQuality(quality);
  return {
    object, setQuality, ready: Promise.all(jobs),
    /** Zielona linia na zeskoku: odleglosc w m albo nic. */
    setLine(far) { beat.value = far > 0 && far < hill.distanceAt(hill.endX) ? hill.xAt(far) : -1; },
    dispose() { disposeTree(object); },
  };
}
