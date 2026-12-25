// Miekkie punkty ze sniegu: jeden program na opad, pyl i oddech. Alfa obrazu zostaje nietknieta, bo post.js trzyma w niej maske skoczka.
import * as THREE from 'three';

const VERTEX = /* glsl */`
  attribute vec3 kind; uniform float uTall, uMost; varying vec3 vKind; // kind = srednica w m, krycie, ziarno
  void main(){
    vec4 p = modelViewMatrix * vec4(position, 1.); vKind = kind;
    float px = kind.x * projectionMatrix[1][1] * uTall * .5 / max(-p.z, .05);
    // blisko kamery pyl gasnie, zamiast zaslaniac caly obraz; drobinki mniejsze od piksela bledna
    vKind.y *= smoothstep(.25, 1.6, -p.z) * min(1., px * px / 1.69);
    gl_PointSize = clamp(px, 1.3, uMost); gl_Position = projectionMatrix * p;
  }`;
const FRAGMENT = /* glsl */`
  uniform vec3 uColor; varying vec3 vKind;
  void main(){
    if (vKind.y < .004) discard;
    vec2 q = gl_PointCoord * 2. - 1.; float r = length(q);
    #ifdef PUFF
      float a = atan(q.y, q.x) + vKind.z * 6.283; r += .16 * sin(a * 3. + vKind.z * 40.) * r + .09 * sin(a * 7. - vKind.z * 23.) * r;
      float k = smoothstep(1., .1, r); k *= k; vec3 c = uColor * mix(.5, 1.06, smoothstep(.75, -.55, q.y + .22 * sin(a * 2. + vKind.z * 9.))); // klab ma cien od spodu, inaczej na bialym stoku go nie widac
    #else
      float k = smoothstep(1., SOFT, r); vec3 c = uColor;
    #endif
    gl_FragColor = vec4(c, k * vKind.y);
  }`;

/** count: najwiecej punktow. -> { object, at, kind, flush(ile) } */
/** sharp: drobinki lecace razem ze skoczkiem; smuga kamery ich nie rozciaga, tak jak jego. */
export function createPoints({ count, color, puff = false, most = 180, sharp = false }) {
  const geometry = new THREE.BufferGeometry(), at = new Float32Array(count * 3), kind = new Float32Array(count * 3);
  const position = new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage), kinds = new THREE.BufferAttribute(kind, 3).setUsage(THREE.DynamicDrawUsage), size = new THREE.Vector2();
  geometry.setAttribute('position', position); geometry.setAttribute('kind', kinds); geometry.setDrawRange(0, 0);
  const uniforms = { uColor: { value: new THREE.Vector3(...color) }, uTall: { value: 1 }, uMost: { value: most } };
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, defines: puff ? { PUFF: 1 } : { SOFT: sharp ? '.0' : '.35' }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: sharp ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor,
  });
  const object = new THREE.Points(geometry, material); object.frustumCulled = false; object.renderOrder = 6; object.visible = false;
  object.onBeforeRender = (renderer) => { uniforms.uTall.value = (renderer.getRenderTarget() ?? renderer.getDrawingBufferSize(size)).height; };
  return { object, at, kind, color: uniforms.uColor.value, flush(n, still = false) { position.needsUpdate = true; if (!still) kinds.needsUpdate = true; geometry.setDrawRange(0, n); object.visible = n > 0; } };
}
