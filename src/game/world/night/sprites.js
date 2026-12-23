// Drzewa i ludzie jako obrazy zwrocone do kamery: jedno wywolanie rysowania na cala grupe, oswietlone masztami.
import * as THREE from 'three';

const VERTEX = (masts, rows, cols) => /* glsl */`
  attribute vec4 spot, kind; // spot = x, y, z, obrot; kind = wiersz, skala, odbicie, jasnosc
  uniform vec2 uSize[${rows}]; uniform float uTime, uJump;
  varying vec2 vUv; varying vec3 vPos, vL, vR, vCL, vCR, vSide; varying float vTone;
  ${masts.glsl}
  void main(){
    vec2 size = uSize[int(kind.x + .5)] * kind.y;
    vec3 away = cameraPosition - spot.xyz, side = normalize(vec3(away.z, 0., -away.x));
    #ifdef PEOPLE
      float col = floor(mod(spot.w * 7.3, ${cols}.));
      vec3 lift = vec3(0., abs(sin(uTime * 7. + spot.w * 5.)) * uJump * step(.35, fract(spot.w * 3.7)), 0.);
    #else
      float col = floor(mod((spot.w - atan(away.z, away.x)) / 6.28318 * ${cols}. + .5, ${cols}.)); // strona drzewa zwrocona do kamery
      vec3 lift = vec3(0., -.015 * size.y, 0.);
    #endif
    vUv = (vec2(col, ${rows - 1}. - kind.x) + clamp(vec2(position.x * kind.z + .5, position.y), .004, .996)) / vec2(${cols}., ${rows}.);
    vec3 p = spot.xyz + side * position.x * size.x + vec3(0., position.y * size.y, 0.) + lift;
    mastLight(p, vL, vCL, vR, vCR);
    vSide = side * kind.z; vTone = kind.w; vPos = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
const FRAGMENT = /* glsl */`
  uniform sampler2D tColor, tNormal; uniform vec3 uAmbient;
  varying vec2 vUv; varying vec3 vPos, vL, vR, vCL, vCR, vSide; varying float vTone;
  void main(){
    vec4 c = texture2D(tColor, vUv);
    float a = c.a * 1.25;
    #ifdef SOFT
      a = clamp((a - .42) / max(fwidth(a), .08) + .5, 0., 1.); if (a < .03) discard;
    #else
      if (a < .5) discard;
    #endif
    vec3 n = texture2D(tNormal, vUv).xyz; float ao = n.z; n.xy = n.xy * 2. - 1.;
    vec3 face = normalize(cross(vSide, vec3(0., 1., 0.))), toEye = cameraPosition - vPos; if (dot(face, toEye) < 0.) face = -face;
    vec3 N = normalize(vSide * n.x + vec3(0., n.y, 0.) + face * sqrt(max(.02, 1. - dot(n.xy, n.xy))));
    // galezie i tkanina rozpraszaja swiatlo, wiec cien jest owiniety wokol bryly
    float wL = max((dot(N, vL) + .25) / 1.25, 0.), wR = max((dot(N, vR) + .25) / 1.25, 0.);
    vec3 light = (vCL * wL + vCR * wR) * mix(.35, 1., ao) + uAmbient * ao * (.65 + .35 * N.y);
    gl_FragColor = vec4(c.rgb * light * vTone * .3183, a);
  }`;

/** spots i kinds po cztery liczby na sztuke. sizes: [{ width, height }] dla kolejnych wierszy atlasu. */
export function sprites({ masts, spots, kinds, sizes, cols, color, normal, people = false, ambient = [0.11, 0.115, 0.125] }) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, 1, 0, 0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]);
  g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(spots), 4)); g.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(kinds), 4));
  g.instanceCount = spots.length / 4;
  const uniforms = { ...masts.uniforms, uSize: { value: sizes.map((s) => new THREE.Vector2(s.width, s.height)) }, uTime: { value: 0 }, uJump: { value: 0 }, uAmbient: { value: new THREE.Vector3(...ambient) }, tColor: color, tNormal: normal };
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX(masts, sizes.length, cols), fragmentShader: FRAGMENT, side: THREE.DoubleSide, uniforms, defines: people ? { PEOPLE: 1 } : {},
    // kanal alfa jest maska skoczka (post.js), wiec obrazy go nie ruszaja
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const object = new THREE.Mesh(g, material);
  object.frustumCulled = false;
  return {
    object, uniforms, geometry: g,
    /** low nie ma wygladzania krawedzi, wiec polprzezroczyste piksele trzeba odciac. */
    setQuality(q) { material.alphaToCoverage = q !== 'low'; if (q === 'low') delete material.defines.SOFT; else material.defines.SOFT = 1; material.needsUpdate = true; },
  };
}
