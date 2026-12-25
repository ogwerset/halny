// Slady na sniegu: dwie kreski od nart po ladowaniu i bruzdy tam, gdzie przesunelo sie cialo. Pierscien czworokatow w jednej siatce.
import * as THREE from 'three';

const COUNT = 1600, STEP = 0.3, LIFT = 0.014; // m

export function createTracks({ floor, color = [1, 1, 1] }) {
  const at = new Float32Array(COUNT * 12), mark = new Float32Array(COUNT * 8), index = new Uint16Array(COUNT * 6), last = new Map();
  for (let i = 0; i < COUNT; i++) { index.set([0, 1, 2, 1, 3, 2].map((k) => k + i * 4), i * 6); }
  const g = new THREE.BufferGeometry(), position = new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage), marks = new THREE.BufferAttribute(mark, 2).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', position); g.setAttribute('mark', marks); g.setIndex(new THREE.BufferAttribute(index, 1)); g.setDrawRange(0, 0);
  // dno bruzdy przyciemnia to, co juz jest na obrazie, wiec pasuje do kazdego swiatla, a wypchniety na boki snieg lapie troche wiecej swiatla niz reszta
  const material = new THREE.ShaderMaterial({
    uniforms: { snow: { value: new THREE.Vector3(...color) } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'attribute vec2 mark; varying vec2 v; void main(){ v = mark; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 v; uniform vec3 snow; void main(){ float e = abs(v.x), hole = smoothstep(.72, .5, e), rim = smoothstep(.6, .78, e) * smoothstep(1., .84, e); gl_FragColor = vec4(snow * rim * v.y * .16, v.y * hole * (.74 + .26 * smoothstep(.1, .5, v.x))); }',
  });
  const object = new THREE.Mesh(g, material); object.frustumCulled = false; object.renderOrder = 5; object.visible = false;
  let next = 0, used = 0;
  function quad(ax, az, bx, bz, half, deep) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1, nx = (-dz / len) * half, nz = (dx / len) * half, i = next; next = (next + 1) % COUNT; used = Math.max(used, i + 1);
    [[ax - nx, az - nz], [ax + nx, az + nz], [bx - nx, bz - nz], [bx + nx, bz + nz]].forEach(([x, z], k) => { at.set([x, floor(x) + LIFT, z], i * 12 + k * 3); mark.set([k % 2 ? 1 : -1, deep], i * 8 + k * 2); });
    position.addUpdateRange(i * 12, 12); marks.addUpdateRange(i * 8, 8); position.needsUpdate = marks.needsUpdate = true; g.setDrawRange(0, used * 6); object.visible = true;
  }
  return {
    object,
    /** Slad zrodla `key` dochodzi do (x, z). on: czy teraz dotyka sniegu. */
    draw(key, on, x, z, half, deep) {
      const p = last.get(key);
      if (!on) { if (p) last.delete(key); return; }
      if (!p) { last.set(key, [x, z]); return; }
      const far = Math.hypot(x - p[0], z - p[1]); if (far < STEP) return;
      if (far < 3) quad(p[0], p[1], x, z, half, deep);
      p[0] = x; p[1] = z;
    },
    clear() { next = used = 0; last.clear(); g.setDrawRange(0, 0); object.visible = false; },
  };
}
