// Maszty, odbicia otoczenia, dwa cienie skoczka i ustawienia obrobki obrazu dla sceny nocnej.
import * as THREE from 'three';
import { disposeTree } from '../kit.js';
import { batch } from './build.js';
import { lit } from './lit.js';

/** Otoczenie do odbic: niebo, jasny snieg pod spodem i dwa rzedy lamp albo slonce. */
function surroundings({ around, masts, sun }) {
  const w = 64, h = 32, data = new Float32Array(w * h * 4), to = new THREE.Vector3(...sun.dir).normalize(), d = new THREE.Vector3();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const el = (y + 0.5) / h * 180 - 90, az = ((x + 0.5) / w) * 360 - 180, i = (y * w + x) * 4;
    let c = el > 0 ? around.sky.map((v, k) => v + (around.low[k] - v) * Math.max(0, 1 - el / 40) * (masts ? 0 : 1)) : el > -8 ? around.low : around.snow;
    const side = Math.abs(Math.abs(az) - 90);
    if (masts && el > 28 && el < 48 && side < 62 && Math.round(side / 5.6) % 3 === 0) c = [2.6, 2.55, 2.45];
    if (!masts) { const e = el * Math.PI / 180, a = az * Math.PI / 180; d.set(Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a)); const k = Math.max(0, d.dot(to)) ** 60; c = c.map((v, n) => v + sun.color[n] * 1.6 * k); }
    data.set([...c, 1], i);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

const SHARP = 1024, SIDE = { low: SHARP, medium: SHARP, high: SHARP, ultra: SHARP * 2 }; // pikseli cienia skoczka: na 7 m stoku, wiec przy polowie tego brzeg mial na telefonie schodki po 1,3 cm
export function createNightLight({ masts, scene, look, quality }) {
  const object = new THREE.Group(), env = surroundings(look), { fog } = look;
  scene.environment = env; scene.environmentIntensity = 1;
  scene.userData.post = { masts, fogColor: new THREE.Color(...fog.color), fogSun: new THREE.Color(...fog.sun), sunDir: new THREE.Vector3(...look.sun.dir).normalize(), fog: fog.density, haze: look.haze, exposure: look.exposure, focus: 10 };

  // te swiatla nie swieca (robi to lit.js), tylko rzucaja cien skoczka: od masztow z lewej i z prawej, od slonca jeden
  const shades = (masts.sun ? [-1] : [-1, 1]).map(() => {
    const l = new THREE.DirectionalLight(0xffffff, 1);
    l.castShadow = true; l.shadow.mapSize.set(SHARP, SHARP); l.shadow.bias = -0.0008; l.shadow.normalBias = 0.012;
    Object.assign(l.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 90 });
    object.add(l, l.target);
    return l;
  });

  const steel = lit(new THREE.MeshStandardMaterial({ color: 0x59616a, roughness: 0.55, metalness: 0.6 }), masts, { front: true }), frame = batch(), glow = [];
  const q = new THREE.Quaternion(), face = new THREE.Vector3(0, 0, 1), p = new THREE.Vector3();
  for (const m of masts.list) {
    if (m.loose) continue;
    const { x, y, z } = m.at, big = y - m.foot > 20, rows = big ? 5 : 2, cols = big ? 6 : 3;
    frame.tube([x, m.foot - 1, z], [x, m.foot + (y - m.foot) * 0.5, z], big ? 0.34 : 0.17, 10).tube([x, m.foot + (y - m.foot) * 0.5, z], [x, y, z], big ? 0.22 : 0.12, 8);
    frame.box([0.1, 0.1, cols * 0.62], x, y - 0.1, z, 0, Math.atan2(m.aim.x, m.aim.z) + Math.PI / 2);
    q.setFromUnitVectors(face, m.aim);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      p.set((c - (cols - 1) / 2) * 0.62, (r - (rows - 1) / 2) * 0.6, 0.1).applyQuaternion(q).add(m.at);
      glow.push({ p: p.clone(), q: q.clone(), warm: !big });
    }
  }
  if (glow.length) {
    object.add(frame.mesh(steel));
    const lamp = new THREE.InstancedMesh(new THREE.CircleGeometry(0.24, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1), toneMapped: false }), glow.length), s = new THREE.Vector3(1, 1, 1), mat = new THREE.Matrix4();
    glow.forEach((g, i) => { lamp.setMatrixAt(i, mat.compose(g.p, g.q, s)); lamp.setColorAt(i, g.warm ? new THREE.Color(26, 21, 16) : new THREE.Color(42, 41, 39)); });
    lamp.frustumCulled = false;
    object.add(lamp);
  }

  const at = new THREE.Vector3(), eye = new THREE.Vector3();
  const setQuality = (q) => { const n = SIDE[q] ?? SHARP; for (const { shadow } of shades) if (shadow.mapSize.x !== n) { shadow.mapSize.set(n, n); shadow.map?.dispose(); shadow.map = null; } };
  setQuality(quality);
  return {
    object, setQuality,
    update(dt, { frame: f, camera }) {
      at.set(f.x, f.y + 0.75, 0); masts.follow(f);
      const toward = masts.toward(at), high = Math.max(0, f.height ?? 0);
      shades.forEach((l, i) => {
        l.target.position.copy(at); l.position.copy(at).addScaledVector(toward[i], 40);
        l.shadow.radius = ((masts.sun ? 1.7 : 2.1) + high * (masts.sun ? 0.35 : 0.9)) * (l.shadow.mapSize.x / SHARP); // im wyzej skoczek, tym miekszy cien
      });
      scene.userData.post.focus = camera.getWorldPosition(eye).distanceTo(at);
    },
    dispose() { scene.environment = null; env.dispose(); delete scene.userData.post; disposeTree(object); },
  };
}
