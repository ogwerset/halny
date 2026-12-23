// Buduje scene 3D z danych skoczni. Os x = kierunek skoku, y = gora, z = bok.
import * as THREE from 'three';
import { THEMES } from './themes.js';
import { createRng } from '../core/rng.js';
import { clamp, lerp } from '../core/hill.js';

const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bumps = (x, z) => Math.sin(x * 0.031 + z * 0.047) * 2.2 + Math.sin(x * 0.083 - z * 0.061) * 1.1 + Math.sin(z * 0.13 + x * 0.017) * 0.8;

export function groundHeight(hill, x, z) {
  const side = Math.abs(z);
  let base;
  if (x >= 0) base = hill.surface(Math.min(x, hill.endX));
  else base = -hill.tableHeight - 1.5 * smooth(0, 14, -x) + Math.max(0, -x - 8) * 0.36;
  const half = x > 0 ? lerp(8, 17, smooth(0, hill.flatX, x)) : 5;
  const out = smooth(half, half + 26, side);
  const bank = out * (4 + bumps(x, z)) + Math.max(0, side - half - 20) * 0.2;
  const bowl = x > hill.flatX ? smooth(hill.endX - 26, hill.endX + 60, x) * 16 : 0;
  return base + bank + bowl;
}

function terrain(hill, th) {
  const x0 = hill.inrunAt(hill.maxU).x - 90, x1 = hill.endX + 170;
  const nx = Math.round((x1 - x0) / 3), zs = [];
  for (let i = -34; i <= 34; i++) zs.push(Math.sign(i) * (Math.abs(i) * 1.6 + (Math.abs(i) / 34) ** 3 * 130));
  const pos = [], col = [], idx = [], snow = new THREE.Color(th.snow), shade = new THREE.Color(th.shade), c = new THREE.Color();
  for (let i = 0; i <= nx; i++) for (const z of zs) {
    const x = x0 + ((x1 - x0) * i) / nx;
    pos.push(x, groundHeight(hill, x, z), z);
    const track = x > 0 && Math.abs(z) < 9 ? 0 : 0.35 + 0.3 * Math.sin(x * 0.11 + z * 0.19) * Math.sin(z * 0.07);
    c.copy(snow).lerp(shade, clamp(track, 0, 0.8));
    col.push(c.r, c.g, c.b);
  }
  const w = zs.length;
  for (let i = 0; i < nx; i++) for (let j = 0; j < w - 1; j++) {
    const a = i * w + j;
    idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  m.receiveShadow = true;
  return m;
}

// Pas rozpiety wzdluz profilu miedzy z0 a z1
function strip(points, z0, z1, lift, material) {
  const pos = [], idx = [];
  points.forEach(([x, y], i) => {
    pos.push(x, y + lift, z0, x, y + lift, z1);
    if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.receiveShadow = true;
  return m;
}

function label(text, bg, fg) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const k = c.getContext('2d');
  k.fillStyle = bg; k.fillRect(0, 0, 128, 64);
  k.fillStyle = fg; k.font = '800 46px "Avenir Next", "Segoe UI", sans-serif';
  k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 64, 35);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
}

function sky(th) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(th.top) }, low: { value: new THREE.Color(th.horizon) }, time: { value: 0 }, stars: { value: th.stars }, aurora: { value: th.aurora ?? 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, low; uniform float time, stars, aurora;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.98,78.23,37.71))) * 43758.54); }
      void main(){
        float y = max(d.y, 0.);
        vec3 c = mix(low, top, pow(smoothstep(0., .75, y), .6));
        c += stars * step(.9975, h(floor(d * 190.))) * smoothstep(.1, .4, y);
        float a = d.x * 3. + sin(d.z * 5. + time * .12) * .6;
        float band = exp(-pow((y - .38 - .09 * sin(a * 2.3 + time * .2)) * 9., 2.));
        c += aurora * band * (.45 + .35 * sin(a * 24. + time)) * mix(vec3(.1,.95,.6), vec3(.45,.3,.9), smoothstep(.3,.55,y));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 20), mat);
}

export function buildWorld(hill) {
  const th = THEMES[hill.theme];
  const rng = createRng(hill.K * 7919);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(th.fog, 120, th.far + hill.n * 0.7);
  const dome = sky(th);
  scene.add(dome, new THREE.HemisphereLight(th.sky ?? th.horizon, th.shade, th.amb));
  const sun = new THREE.DirectionalLight(th.sun, th.sunI);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 160 });
  sun.shadow.bias = -0.0006;
  scene.add(sun, sun.target, terrain(hill, th));

  const std = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide, ...extra });
  const accent = std(th.accent), dark = std(0x27303a), pale = std(0xdfe6ea), ice = std(th.snow, { roughness: 0.35 });
  const box = (sx, sy, sz, mat, x, y, z, rz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = true;
    scene.add(m);
    return m;
  };

  // Rozbieg
  const run = [];
  for (let u = 0; u <= hill.maxU; u += 1) { const p = hill.inrunAt(u); run.push([p.x, p.y]); }
  scene.add(strip(run, -1.7, 1.7, -0.03, ice));
  for (const z of [-0.22, 0.22]) scene.add(strip(run, z - 0.07, z + 0.07, -0.015, std(th.shade, { roughness: 0.2 })));
  for (const z of [-1.75, 1.75]) {
    const wall = strip(run.flatMap(([x, y]) => [[x, y]]), z, z + Math.sign(z) * 0.18, 0.55, accent);
    scene.add(wall);
    const pos = [], idx = [];
    run.forEach(([x, y], i) => { pos.push(x, y + 0.55, z, x, y - 0.9, z); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, pale));
  }
  for (let u = 9; u < hill.maxU; u += 13) {
    const p = hill.inrunAt(u), base = groundHeight(hill, p.x, 0), h = p.y - 0.8 - base;
    if (h > 0.5) for (const z of [-1.3, 1.3]) box(0.5, h, 0.4, dark, p.x, base + h / 2, z);
  }
  box(0.5, hill.tableHeight, 3.5, dark, -0.45, -hill.tableHeight / 2 - 0.08, 0);
  const top = hill.inrunAt(hill.maxU), ground = groundHeight(hill, top.x - 4, 0);
  box(7, top.y + 5 - ground, 6, pale, top.x - 4, (top.y + 5 + ground) / 2, 0);
  box(8.4, 0.7, 7.4, accent, top.x - 4, top.y + 5.3, 0);
  box(0.15, 1.8, 5, std(0xffe9b0, { emissive: 0xffd27a, emissiveIntensity: 0.9 }), top.x - 0.45, top.y + 3.2, 0);
  const bar = box(0.16, 0.12, 3.3, accent, 0, 0, 0);

  // Linie odleglosci i tablice
  const line = (dist, color, width) => {
    const x = hill.xAt(dist), pts = [];
    for (let i = 0; i <= 2; i++) { const q = x - width / 2 + (width * i) / 2; pts.push([q, hill.surface(q)]); }
    const half = lerp(7, 13, smooth(0, hill.flatX, x));
    scene.add(strip(pts, -half, half, 0.05, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })));
    return { x, half };
  };
  const first = Math.ceil((hill.K * 0.5) / 10) * 10;
  for (let d = first; d <= hill.HS + 10; d += 10) {
    const { x, half } = line(d, th.shade, 0.22);
    for (const z of [-half - 1.2, half + 1.2]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), label(String(d), '#18222c', '#ffffff'));
      m.position.set(x, groundHeight(hill, x, z) + 1.3, z); m.rotation.y = z < 0 ? 0.5 : Math.PI - 0.5;
      scene.add(m);
    }
  }
  for (const [d, color, css, name] of [[hill.K, 0xe23b4e, '#e23b4e', 'K'], [hill.HS, 0x1fa97a, '#1fa97a', 'HS']]) {
    const { x, half } = line(d, color, 0.6);
    for (const z of [-half - 2.6, half + 2.6]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), label(name, css, '#ffffff'));
      m.position.set(x, groundHeight(hill, x, z) + 3.4, z); m.rotation.y = z < 0 ? 0.4 : Math.PI - 0.4;
      scene.add(m);
    }
  }

  // Bandy, wieze sedziow, reflektory
  for (const side of [-1, 1]) {
    const pts = [];
    for (let x = 4; x <= hill.endX; x += 3) pts.push([x, hill.surface(x), side * lerp(8.6, 17.5, smooth(0, hill.flatX, x))]);
    const pos = [], idx = [];
    pts.forEach(([x, y, z], i) => { pos.push(x, y - 0.3, z, x, y + 0.9, z); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, side < 0 ? accent : pale));
    for (let x = 12; x < hill.endX; x += 46) {
      const z = side * 31, y = groundHeight(hill, x, z);
      box(0.45, 17, 0.45, dark, x, y + 8.5, z);
      box(2.6, 1.4, 0.4, new THREE.MeshBasicMaterial({ color: 0xfff6da }), x, y + 17, z);
    }
  }
  const jx = hill.xAt(hill.K * 0.86), jy = groundHeight(hill, jx, -24);
  box(5, 13, 6, pale, jx, jy + 6.5, -26); box(5.6, 0.6, 7, accent, jx, jy + 13.2, -26);
  box(5.1, 1.3, 6.1, std(0x20303c, { roughness: 0.15 }), jx, jy + 10.8, -25.9);

  // Las
  const place = (count, geo, mat, fn) => {
    const inst = new THREE.InstancedMesh(geo, mat, count), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) {
      const o = fn(i);
      m.compose(new THREE.Vector3(o.x, o.y, o.z), q.setFromAxisAngle(up, o.r ?? 0), new THREE.Vector3(o.s, o.h ?? o.s, o.s));
      inst.setMatrixAt(i, m);
      if (o.c) inst.setColorAt(i, o.c);
    }
    scene.add(inst);
    return inst;
  };
  const trees = Math.min(4200, Math.round(900 * Math.max(1, hill.endX / 330)));
  const spots = Array.from({ length: trees }, () => {
    const x = rng.range(top.x - 70, hill.endX + 150), z = (rng.next() < 0.5 ? -1 : 1) * (36 + rng.next() ** 1.6 * 120);
    return { x, z, y: groundHeight(hill, x, z), s: rng.range(1.5, 3), h: rng.range(5, 11), r: rng.range(0, 6) };
  });
  place(trees, new THREE.ConeGeometry(1, 1, 6).translate(0, 0.6, 0), new THREE.MeshStandardMaterial({ color: th.tree, flatShading: true }), (i) => spots[i]);
  place(trees, new THREE.ConeGeometry(0.62, 0.45, 6).translate(0, 0.94, 0), new THREE.MeshStandardMaterial({ color: th.snow, flatShading: true }), (i) => spots[i]);

  // Trybuny i publicznosc
  const tint = [th.accent, 0xf4f1e8, 0x3b7dd8, 0xf2b134, 0xd8485f, 0x2c3e50].map((c) => new THREE.Color(c));
  const crowd = place(1300, new THREE.BoxGeometry(0.5, 1.1, 0.45).translate(0, 0.55, 0), new THREE.MeshStandardMaterial(), (i) => {
    const side = i % 2 ? 1 : -1, row = i % 12, x = rng.range(hill.flatX - 25, hill.endX - 8);
    return { x, y: hill.surface(x) + 0.9 + row * 0.62, z: side * (20 + row * 1.05), s: 1, h: rng.range(0.85, 1.15), c: tint[rng.int(0, 5)] };
  });
  for (const side of [-1, 1]) for (let r = 0; r < 12; r++) box(hill.endX - hill.flatX + 18, 0.62, 1.05, pale, (hill.flatX - 25 + hill.endX - 8) / 2, hill.flatY + 0.6 + r * 0.62, side * (20 + r * 1.05));

  // Gory na horyzoncie
  place(46, new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: th.rock, flatShading: true }), (i) => {
    const a = (i / 46) * 6.283 + rng.range(-0.05, 0.05), d = rng.range(520, 780) + hill.n * 0.8;
    return { x: hill.n + Math.cos(a) * d, z: Math.sin(a) * d, y: hill.flatY * 0.7 - 60, s: rng.range(90, 170), h: rng.range(130, 330), r: a };
  });

  // Rekawy wiatrowe reaguja na aktualny wiatr
  const socks = [];
  for (const d of [8, hill.K * 0.45, hill.K * 0.9]) for (const side of [-1, 1]) {
    const x = hill.xAt(d), z = side * lerp(9.6, 18.5, smooth(0, hill.flatX, x)), y = groundHeight(hill, x, z);
    box(0.08, 4.4, 0.08, dark, x, y + 2.2, z);
    const sock = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.1, 8, 1, true).rotateZ(-Math.PI / 2).translate(1.05, 0, 0), accent);
    sock.position.set(x, y + 4.3, z);
    scene.add(sock); socks.push(sock);
  }

  const flakes = new Float32Array(th.flakes * 3).map(() => rng.range(-30, 30));
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.BufferAttribute(flakes, 3));
  const snow = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.14, transparent: true, opacity: 0.8 }));
  snow.frustumCulled = false;
  scene.add(snow);

  const dir = new THREE.Vector3(...th.sunPos).normalize();
  return {
    scene, theme: th,
    setGate(gate) { const p = hill.inrunAt(hill.gateU(gate)); bar.position.set(p.x - 0.25, p.y + 0.42, 0); },
    update(dt, time, focus, camera, wind, excitement) {
      dome.position.copy(camera.position);
      dome.material.uniforms.time.value = time;
      sun.position.copy(focus).addScaledVector(dir, 70);
      sun.target.position.copy(focus);
      socks.forEach((k, i) => {
        const w = clamp(Math.abs(wind) / 3, 0, 1);
        k.rotation.set(0, (wind > 0 ? Math.PI : 0) + Math.sin(time * 2.1 + i) * 0.25, 0);
        k.rotation.z = -1.35 * (1 - w) + Math.sin(time * 7 + i) * 0.06 * w;
      });
      for (let i = 0; i < flakes.length; i += 3) {
        flakes[i] -= (wind * 1.2 + 0.4) * dt; flakes[i + 1] -= 1.7 * dt; flakes[i + 2] += Math.sin(time + i) * 0.4 * dt;
        for (let k = 0; k < 3; k++) { const r = flakes[i + k] - camera.position.getComponent(k); if (r > 30) flakes[i + k] -= 60 * Math.ceil((r - 30) / 60); else if (r < -30) flakes[i + k] += 60 * Math.ceil((-30 - r) / 60); }
      }
      fg.attributes.position.needsUpdate = true;
      crowd.position.y = excitement > 0 ? Math.abs(Math.sin(time * 8)) * 0.3 * excitement : 0;
    },
    dispose() {
      scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose?.(); } });
    },
  };
}
