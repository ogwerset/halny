// Obrobka obrazu jak w transmisji: poswiata lamp, mgla podswietlona masztami, rozmycie ruchu tla, krzywa barw, ziarno.
// Swiatlo lamp we mgle liczymy w polowie rozdzielczosci: to petla po wszystkich masztach w kazdym pikselu, a wynik i tak jest gladki.
// Ustawienia daje swiat w scene.userData.post (night/light.js), a ich wartosci opis skoczni w looks.js.
import * as THREE from 'three';

const LEVELS = 4, FIRST = 4; // poswiata zaczyna od cwiartki obrazu
const QUALITY = { low: { samples: 0, blur: 0, haze: 0 }, medium: { samples: 4, blur: 8, haze: 1 }, high: { samples: 4, blur: 14, haze: 1 } };
const QUAD = 'varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }';

const DOWN = /* glsl */`
  varying vec2 uv0; uniform sampler2D src; uniform vec2 px; uniform float first;
  vec3 at(vec2 o){ return min(texture2D(src, uv0 + o * px).rgb, vec3(24.)); }
  float w(vec3 c){ return first > .5 ? 1. / (1. + max(c.r, max(c.g, c.b))) : 1.; }
  void main(){
    vec3 s = vec3(0.); float n = 0.;
    vec3 c = at(vec2(0.)); float k = w(c) * 4.; s += c * k; n += k;
    for (int i = 0; i < 4; i++) { vec2 o = vec2(i % 2 == 0 ? -1. : 1., i < 2 ? -1. : 1.); c = at(o); k = w(c) * 2.; s += c * k; n += k; }
    for (int i = 0; i < 4; i++) { vec2 o = i < 2 ? vec2(i == 0 ? -2. : 2., 0.) : vec2(0., i == 2 ? -2. : 2.); c = at(o); k = w(c); s += c * k; n += k; }
    gl_FragColor = vec4(s / n, 1.);
  }`;
const UP = /* glsl */`
  varying vec2 uv0; uniform sampler2D src, wide; uniform vec2 px; uniform float mixIn;
  void main(){
    vec3 s = vec3(0.);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) s += texture2D(wide, uv0 + vec2(x, y) * px).rgb * float((2 - abs(x)) * (2 - abs(y)));
    gl_FragColor = vec4(mix(texture2D(src, uv0).rgb, s / 16., mixIn), 1.);
  }`;

/** Tlo bez skoczka w polowie rozdzielczosci: z niego biora sie dlugie smugi, wiec nie widac w nich pojedynczych probek. */
const BACK = /* glsl */`
  varying vec2 uv0; uniform sampler2D src; uniform vec2 px;
  void main(){
    vec4 s = vec4(0.);
    for (int i = 0; i < 4; i++) { vec4 c = texture2D(src, uv0 + (vec2(i % 2, i / 2) - .5) * px * 2.); float a = clamp(c.a, 0., 1.); s += vec4(min(c.rgb, vec3(12.)) * a, a); }
    gl_FragColor = s / 4.;
  }`;

/** Ile swiatla lamp wpada w mgle po drodze od kamery do piksela; w alfie ta droga, zeby krawedzie nie przeciekaly. */
const BEAMS = (masts) => /* glsl */`
  varying vec2 uv0; uniform sampler2D depth; uniform mat4 toWorld; uniform vec3 eye;
  ${masts.glsl}
  float atanFast(float x){ float a = abs(x); float r = a > 1. ? 1.5708 - 1. / (a + .28 / a) : a / (1. + .28 * a * a); return x < 0. ? -r : r; }
  void main(){
    float d = texture2D(depth, uv0).x; vec4 p = toWorld * vec4(vec3(uv0, d) * 2. - 1., 1.); vec3 ray = p.xyz / p.w - eye;
    float len = length(ray); ray /= len; if (d > .999999) len = 900.;
    vec3 beam = vec3(0.);
    for (int i = 0; i < MASTS; i++) {
      vec3 q = uMastAt[i].xyz - eye; float b = dot(q, ray), h = inversesqrt(max(dot(q, q) - b * b, 0.) + 1.4);
      beam += uMastPower[i].rgb * (atanFast((len - b) * h) + atanFast(b * h)) * h;
    }
    gl_FragColor = vec4(beam * 1e-3, len);
  }`;

const FINAL = () => /* glsl */`
  varying vec2 uv0;
  uniform sampler2D src, depth, soft, glow, beams;
  uniform mat4 toWorld, before; uniform vec3 eye, fogColor, fogSun, sunDir; uniform vec2 size;
  uniform float exposure, fog, haze, shutter, focus, defocus, seed;
  vec3 worldAt(vec2 uv, float d){ vec4 p = toWorld * vec4(vec3(uv, d) * 2. - 1., 1.); return p.xyz / p.w; }
  float noise(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  float white(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  /** Krzywa jak w kamerze: lekko ugniecione czernie, miekkie biele. */
  vec3 curve(vec3 x){
    const float a = 1.02, m = .2, l = .34, c = 1.22;
    float l0 = (1. - m) * l / a, S0 = m + l0, S1 = m + a * l0, C2 = a / (1. - S1);
    vec3 w0 = 1. - smoothstep(0., m, x), w2 = step(S0, x), w1 = 1. - w0 - w2;
    return m * pow(max(x, 0.) / m, vec3(c)) * w0 + (m + a * (x - m)) * w1 + (1. - (1. - S1) * exp(-C2 * (x - S0))) * w2;
  }
  void main(){
    vec4 sharp = texture2D(src, uv0);
    float d = texture2D(depth, uv0).x;
    vec3 p = worldAt(uv0, d), ray = p - eye; float len = length(ray); ray /= len;
    bool sky = d > .999999; if (sky) len = 900.;
    float self = 1. - clamp(sharp.a, 0., 1.);

    vec3 c = sharp.rgb;
    float grain = noise(gl_FragCoord.xy + seed);
    #if BLUR > 0
      // tlo rozmyte ruchem kamery i glebia ostrosci; skoczek zostaje ostry
      vec4 old = before * vec4(sky ? eye + ray * 900. : p, 1.);
      vec2 v = (uv0 - (old.xy / old.w * .5 + .5)) * shutter;
      float reach = length(v * size); v *= min(1., 90. / max(reach, 1e-3));
      float off = clamp(abs(1. - focus / len) * defocus, 0., 9.); // promien rozogniskowania w px
      if (reach > .7 || off > .6) {
        vec3 s = vec3(0.); float n = 0.; bool far = max(reach, off * 2.) > 7.;
        int count = clamp(int(max(reach, off * 3.) * .45) + 4, 5, BLUR); // krotka smuga nie potrzebuje wszystkich probek
        for (int i = 0; i < BLUR; i++) {
          if (i >= count) break;
          float t = (float(i) + grain) / float(count), a = (float(i) + grain) * 2.39996;
          vec2 at = uv0 + v * (t - .5) + vec2(cos(a), sin(a)) * sqrt(t) * off / size;
          if (far) { vec4 k = texture2D(soft, at); s += k.rgb + 1e-4 * sharp.rgb; n += k.a + 1e-4; }
          else { vec4 k = texture2D(src, at); float w = clamp(k.a, 0., 1.) + 1e-4; s += min(k.rgb, vec3(12.)) * w; n += w; }
        }
        c = mix(s / n, sharp.rgb, self);
      }
    #endif

    // mgla: wygasza dal i swieci tam, gdzie wpadaja w nia lampy
    float thick = 1. - exp(-fog * len * .6);
    if (!sky) c = mix(c, fogColor + fogSun * pow(max(dot(ray, sunDir), 0.), 5.), thick);
    #if HAZE
      // cztery sasiednie piksele malego obrazu, wazone tym, czy leza rownie daleko
      vec2 half_ = size * .5, g = uv0 * half_ - .5, f = fract(g), at0 = (floor(g) + .5) / half_; vec3 beam = vec3(0.); float total = 0.;
      for (int i = 0; i < 4; i++) {
        vec2 o = vec2(i % 2, i / 2); vec4 k = texture2D(beams, at0 + o / half_);
        float w = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y) * (1e-3 + max(0., 1. - 6. * abs(k.a - len) / len)) + 1e-5; beam += k.rgb * w; total += w;
      }
      beam *= 1e3 / total;
      c += beam * haze;
    #endif
    c += (texture2D(glow, uv0).rgb - c * .0) * .055;

    c = curve(max(c, 0.) * exposure);
    // szum kamery: najmocniejszy w cieniach
    float l = dot(c, vec3(.2126, .7152, .0722));
    vec2 e = uv0 - .5; c *= 1. - dot(e, e) * .28;
    c = pow(max(c, 0.), vec3(1. / 2.2));
    c += (white(gl_FragCoord.xy + seed * 3.1) + white(gl_FragCoord.yx + seed * 1.7) - 1.) * mix(.026, .012, sqrt(l));
    gl_FragColor = vec4(c, 1.);
  }`;

export function createPost(renderer) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), stage = new THREE.Scene(), flat = new THREE.Camera();
  quad.frustumCulled = false; stage.add(quad);
  const shader = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
  const down = shader(DOWN, { src: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
  const back = shader(BACK, { src: { value: null }, px: { value: new THREE.Vector2() } });
  const up = shader(UP, { src: { value: null }, wide: { value: null }, px: { value: new THREE.Vector2() }, mixIn: { value: 0.62 } });
  const target = (w, h, options = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...options });
  const size = new THREE.Vector2(), now = new THREE.Matrix4(), before = new THREE.Matrix4(), toWorld = new THREE.Matrix4();
  let name = 'high', main = null, behind = null, rays = null, light = null, downs = [], ups = [], final = null, shown = null, q = QUALITY.high, fresh = true, seed = 0;

  function free() { main?.depthTexture?.dispose(); main?.dispose(); behind?.dispose(); rays?.dispose(); for (const t of [...downs, ...ups]) t.dispose(); main = behind = rays = null; downs = []; ups = []; }
  function build(w, h) {
    free();
    main = target(w, h, { depthBuffer: true, samples: q.samples });
    main.depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType);
    if (q.blur) behind = target(w >> 1, h >> 1);
    if (q.haze) rays = target(w >> 1, h >> 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    for (let i = 0; i < LEVELS; i++) { w = Math.max(2, i ? w >> 1 : Math.round(w / FIRST)); h = Math.max(2, i ? h >> 1 : Math.round(h / FIRST)); downs.push(target(w, h)); if (i < LEVELS - 1) ups.push(target(w, h)); }
  }
  function draw(material, to) { quad.material = material; renderer.setRenderTarget(to); renderer.render(stage, flat); }

  return {
    get name() { return name; },
    setQuality(next) { name = next; q = QUALITY[name]; free(); final?.dispose(); final = null; },
    /** Kazda klatka gry, takze ta, ktorej nie rysujemy: rozmycie potrzebuje polozenia kamery z poprzedniej. */
    follow(camera) {
      camera.updateMatrixWorld();
      before.copy(now); now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (fresh) { before.copy(now); fresh = false; }
      seed = (seed + 7.13) % 97;
    },
    cut() { fresh = true; },
    get level() { return q; },
    /** Do pomiaru: nadpisuje pola poziomu jakosci, np. { blur: 0 }. */
    tune(part) { q = { ...q, ...part }; free(); final?.dispose(); final = null; },
    aim() { renderer.getDrawingBufferSize(size); if (!main || main.width !== size.x || main.height !== size.y) build(size.x, size.y); renderer.setRenderTarget(main); },
    render(scene, camera, look) {
      this.aim();
      if (!final || shown !== look) {
        final?.dispose(); light?.dispose(); shown = look;
        light = look.masts.count ? shader(BEAMS(look.masts), { ...look.masts.uniforms, depth: { value: null }, toWorld: { value: toWorld }, eye: { value: new THREE.Vector3() } }) : null;
        final = shader(FINAL(), {
          beams: { value: null }, src: { value: null }, depth: { value: null }, soft: { value: null }, glow: { value: null }, toWorld: { value: toWorld }, before: { value: before },
          eye: { value: new THREE.Vector3() }, fogColor: { value: look.fogColor }, fogSun: { value: look.fogSun }, sunDir: { value: look.sunDir }, size: { value: size }, exposure: { value: 1 }, fog: { value: 0 }, haze: { value: 0 },
          shutter: { value: 0.5 }, focus: { value: 10 }, defocus: { value: 0 }, seed: { value: 0 },
        }, { BLUR: q.blur, HAZE: light ? q.haze : 0 });
      }
      renderer.render(scene, camera);
      if (behind) { back.uniforms.src.value = main.texture; back.uniforms.px.value.set(1 / size.x, 1 / size.y); draw(back, behind); }
      let from = main.texture;
      down.uniforms.first.value = 1;
      for (const t of downs) { down.uniforms.src.value = from; down.uniforms.px.value.set(1 / (t.width * 2), 1 / (t.height * 2)); draw(down, t); from = t.texture; down.uniforms.first.value = 0; }
      for (let i = LEVELS - 2; i >= 0; i--) { up.uniforms.src.value = downs[i].texture; up.uniforms.wide.value = from; up.uniforms.px.value.set(1 / downs[i + 1].width, 1 / downs[i + 1].height); draw(up, ups[i]); from = ups[i].texture; }
      toWorld.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
      const u = final.uniforms;
      u.src.value = main.texture; u.depth.value = main.depthTexture; u.glow.value = from; u.soft.value = behind?.texture ?? null;
      camera.getWorldPosition(u.eye.value);
      if (rays && light) { light.uniforms.eye.value.copy(u.eye.value); light.uniforms.depth.value = main.depthTexture; draw(light, rays); u.beams.value = rays.texture; }
      u.exposure.value = look.exposure * (camera.userData.iris ?? 1); u.fog.value = look.fog; u.haze.value = look.haze; u.seed.value = seed;
      // Ostrosc trzyma skoczek. Krazek rozproszenia jak w prawdziwym obiektywie: srednica zrenicy podzielona przez wysokosc kadru przy skoczku, wiec teleobiektyw rozogniskowuje tlo, a szeroki kat prawie wcale
      const { focus = 10, lens = 0 } = camera.userData; u.focus.value = focus; u.defocus.value = ((lens / 4) * size.y) / (Math.tan((camera.fov * Math.PI) / 360) * focus);
      draw(final, null);
    },
    dispose() { free(); final?.dispose(); light?.dispose(); down.dispose(); up.dispose(); back.dispose(); },
  };
}
