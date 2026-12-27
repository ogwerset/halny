// Drzewa jako obrazy zwrocone do kamery: jedno wywolanie rysowania na cala grupe, oswietlone masztami.
import * as THREE from 'three';
import { CROWN, HOLD } from './planting.js';

const BLEND = 0.4; // jaka czesc kata miedzy dwoma obrazami zajmuje przejscie
const REST = 2.5, TURN = 0.996; // o ile m albo cosinus obrotu kamera musi sie ruszyc, zeby ulozyc drzewa od nowa
const LOOSE = 0.11; // rad zapasu na obrot i zblizenie kamery, zanim drzewa uloza sie od nowa
const SHELVES = 512, SHELF = 1.6; // przegrodki sortowania i ile m odleglosci ma jedna

const VERTEX = (masts, rows, cols) => /* glsl */`
  attribute vec4 spot, kind; // spot = x, y, z, obrot; kind = wiersz, skala, odbicie, jasnosc
  uniform vec2 uSize[${rows}]; uniform vec4 uFell, uGale; uniform float uClock; uniform vec4 uSeen; // xyz: na co patrzy kamera, w: ile m wolnego trzymac wokol
  varying vec4 vUv; varying vec3 vPos, vL, vR, vCL, vCR, vSide; varying float vTone, vMix;
  ${masts.glsl}
  // drzewo, ktore stanelo miedzy kamera a skoczkiem, znika z tego ujecia; w swiecie stoi dalej. Znika cale: wygaszane czesciowo zostawialo w kadrze strzepy galezi
  bool inTheWay(vec2 size){
    if (uSeen.w <= 0.) return false;
    vec2 a = cameraPosition.xz, d = uSeen.xz - a; float t = clamp(dot(spot.xz - a, d) / max(dot(d, d), 1e-3), 0., 1.);
    float side = distance(a + d * t, spot.xz) - size.x * ${CROWN} - uSeen.w * t, over = mix(cameraPosition.y, uSeen.y, t) - uSeen.w * t - spot.y - size.y;
    return side < ${HOLD.toFixed(1)} && over < .7;
  }
  void main(){
    vec2 size = uSize[int(kind.x + .5)] * kind.y;
    if (inTheWay(size)) { gl_Position = vec4(2., 2., 2., 1.); return; }
    vec3 away = cameraPosition - spot.xyz, side = normalize(vec3(away.z, 0., -away.x));
    // strona drzewa zwrocona do kamery; w polowie drogi do nastepnej oba obrazy przechodza jeden w drugi
    float turn = mod((spot.w - atan(away.z, away.x)) / 6.28318 * ${cols}., ${cols}.), col = floor(turn), next = mod(col + 1., ${cols}.);
    vMix = smoothstep(${(0.5 - 0.5 * BLEND).toFixed(3)}, ${(0.5 + 0.5 * BLEND).toFixed(3)}, turn - col);
    vec3 lift = vec3(0., -.015 * size.y, 0.);
    vec2 cell = vec2(0., ${rows - 1}. - kind.x) + clamp(vec2(position.x * kind.z + .5, position.y), .004, .996), grid = vec2(${cols}., ${rows}.);
    vUv = vec4((cell + vec2(col, 0.)) / grid, (cell + vec2(next, 0.)) / grid);
    // wichura: korony gna sie z wiatrem i drgaja, a co slabsze drzewa przewraca z korzeniami. uGale: kierunek (x, z), ile sie gna, jaka czesc lezy; uFell: drzewa, w ktore uderzylo cialo (x, z, m, ile s temu)
    vec3 up = vec3(0., 1., 0.), bent = vec3(0.);
    if (uGale.z > 0. || uFell.w > 0.) {
      float dice = fract(sin(dot(spot.xz, vec2(12.9898, 78.233))) * 43758.5453), gust = .72 + .28 * sin(uClock * 2.3 + spot.x * .11 + dice * 3.) * sin(uClock * 1.1 + spot.z * .07), h = position.y;
      vec2 way = uGale.xy; float down = uGale.w > 0. ? 1.5 * pow(clamp((uGale.w - dice) * 9., 0., 1.), 1.7) : 0.;
      if (uFell.w > 0. && distance(spot.xz, uFell.xy) < uFell.z) { float k = 1.45 * pow(clamp(uFell.w / (.9 + .5 * dice), 0., 1.), 1.8); if (k > down) { down = k; way = normalize(vec2(.55 + .4 * dice, sign(uFell.y))); } }
      up = normalize(vec3(way.x * sin(down), cos(down), way.y * sin(down))); bent = vec3(uGale.x, -.35 * uGale.z, uGale.y) * uGale.z * gust * h * h * size.y * (1. - down / 1.6) + vec3(uGale.y, 0., -uGale.x) * uGale.z * .12 * sin(uClock * 7. + dice * 40.) * h * h * size.y;
      vec3 across = cross(up, away); if (dot(across, across) > 1e-3) side = normalize(across);
    }
    vec3 p = spot.xyz + side * position.x * size.x + up * position.y * size.y + bent + lift;
    mastLight(p, vL, vCL, vR, vCR);
    vSide = side * kind.z; vTone = kind.w; vPos = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
const FRAGMENT = /* glsl */`
  uniform sampler2D tColor, tNormal; uniform vec3 uAmbient;
  varying vec4 vUv; varying vec3 vPos, vL, vR, vCL, vCR, vSide; varying float vTone, vMix;
  void main(){
    vec4 c = vec4(0.);
    if (vMix < .998) { c = texture2D(tColor, vUv.xy); c.rgb *= c.a; c *= 1. - vMix; }
    if (vMix > .002) { vec4 k = texture2D(tColor, vUv.zw); k.rgb *= k.a; c += k * vMix; }
    c.rgb /= max(c.a, 1e-3);
    float a = c.a * 1.25;
    #ifdef SOFT
      a = clamp((a - .42) / max(fwidth(a), .08) + .5, 0., 1.); if (a < .03) discard;
    #else
      if (a < .5) discard;
    #endif
    vec3 n = texture2D(tNormal, vMix < .5 ? vUv.xy : vUv.zw).xyz; float ao = n.z; n.xy = n.xy * 2. - 1.;
    vec3 face = normalize(cross(vSide, vec3(0., 1., 0.))), toEye = cameraPosition - vPos; if (dot(face, toEye) < 0.) face = -face;
    vec3 N = normalize(vSide * n.x + vec3(0., n.y, 0.) + face * sqrt(max(.02, 1. - dot(n.xy, n.xy))));
    // galezie rozpraszaja swiatlo, wiec cien jest owiniety wokol bryly
    float wL = max((dot(N, vL) + .25) / 1.25, 0.), wR = max((dot(N, vR) + .25) / 1.25, 0.);
    vec3 light = (vCL * wL + vCR * wR) * mix(.35, 1., ao) + uAmbient * ao * (.65 + .35 * N.y);
    gl_FragColor = vec4(c.rgb * light * vTone * .3183, a);
  }`;

/** spots i kinds po cztery liczby na sztuke. sizes: [{ width, height }] dla kolejnych wierszy atlasu. */
export function sprites({ masts, spots, kinds, sizes, cols, color, normal, ambient = [0.11, 0.115, 0.125] }) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, 1, 0, 0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]);
  const spot = new THREE.InstancedBufferAttribute(new Float32Array(spots), 4), kind = new THREE.InstancedBufferAttribute(new Float32Array(kinds), 4);
  g.setAttribute('spot', spot); g.setAttribute('kind', kind);
  g.instanceCount = spots.length / 4;
  const uniforms = { ...masts.uniforms, uSize: { value: sizes.map((s) => new THREE.Vector2(s.width, s.height)) }, uAmbient: { value: new THREE.Vector3(...ambient) }, uSeen: { value: new THREE.Vector4() }, uFell: { value: new THREE.Vector4() }, uGale: { value: new THREE.Vector4() }, uClock: { value: 0 }, tColor: color, tNormal: normal };
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX(masts, sizes.length, cols), fragmentShader: FRAGMENT, side: THREE.DoubleSide, uniforms, defines: {},
    // kanal alfa jest maska skoczka (post.js), wiec obrazy go nie ruszaja
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const object = new THREE.Mesh(g, material);
  object.frustumCulled = false;
  // od najblizszych do najdalszych, a za kamera i obok kadru wcale: karta nie maluje wtedy drzew, ktore i tak zasloni nastepne. reach: jak daleko od pnia siega drzewo, takze przewrocone
  const n = spots.length / 4, shelf = new Uint16Array(n), starts = new Uint32Array(SHELVES + 1), reach = Float32Array.from({ length: n }, (_, i) => Math.hypot(sizes[Math.round(kinds[i * 4])].height, sizes[Math.round(kinds[i * 4])].width) * kinds[i * 4 + 1]), eye = new THREE.Vector3(1e9, 0, 0), look = new THREE.Vector3(), ahead = new THREE.Vector3();
  let sorted = -1, zoom = 0;
  function sort(camera, limit = n) {
    if (!camera) { sorted = -1; return; }
    camera.getWorldDirection(ahead);
    const { x: ex, y: ey, z: ez } = camera.position;
    if (sorted === limit && Math.abs(camera.fov - zoom) < 1 && Math.hypot(ex - eye.x, ey - eye.y, ez - eye.z) < REST && ahead.dot(look) > TURN) return;
    eye.copy(camera.position); look.copy(ahead); sorted = limit; zoom = camera.fov;
    // stozek, w ktorym miesci sie caly kadr: drzewa obok niego odpadaja przed rysowaniem. W pionie na telefonie to wiekszosc lasu
    const half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.hypot(1, camera.aspect)) + LOOSE, open = Math.tan(half), slack = 1 / Math.cos(half), all = half > 1.5;
    starts.fill(0);
    for (let i = 0; i < limit; i++) {
      const dx = spots[i * 4] - ex, dy = spots[i * 4 + 1] - ey, dz = spots[i * 4 + 2] - ez;
      const along = dx * ahead.x + dy * ahead.y + dz * ahead.z, far2 = dx * dx + dy * dy + dz * dz, aside = Math.sqrt(Math.max(0, far2 - along * along));
      if (along < -30 || (!all && aside > along * open + (reach[i] + REST) * slack)) { shelf[i] = SHELVES; continue; } // zapas na wysokosc drzewa i szybki obrot
      starts[(shelf[i] = Math.min(SHELVES - 1, (Math.hypot(dx, dz) / SHELF) | 0)) + 1]++;
    }
    for (let k = 1; k <= SHELVES; k++) starts[k] += starts[k - 1];
    const kept = starts[SHELVES], a = spot.array, b = kind.array;
    for (let i = 0; i < limit; i++) {
      if (shelf[i] === SHELVES) continue;
      const to = starts[shelf[i]]++ * 4, from = i * 4;
      for (let k = 0; k < 4; k++) { a[to + k] = spots[from + k]; b[to + k] = kinds[from + k]; }
    }
    for (const at of [spot, kind]) { at.clearUpdateRanges(); at.addUpdateRange(0, kept * 4); at.needsUpdate = true; }
    g.instanceCount = kept;
  }
  spot.setUsage(THREE.DynamicDrawUsage), kind.setUsage(THREE.DynamicDrawUsage);
  return {
    object, uniforms, geometry: g, sort,
    /** Na co patrzy kamera i ile metrow kadru ma byc wolnych od drzew; null: nikt na nic nie patrzy. */
    clear(at, free) { if (at) uniforms.uSeen.value.set(at.x, at.y + 0.8, 0, free); else uniforms.uSeen.value.w = 0; },
    /** low nie ma wygladzania krawedzi, wiec polprzezroczyste piksele trzeba odciac. */
    setQuality(q) { material.alphaToCoverage = q !== 'low'; if (q === 'low') delete material.defines.SOFT; else material.defines.SOFT = 1; material.needsUpdate = true; },
  };
}
