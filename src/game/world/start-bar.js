// Belka startowa: stalowy profil miedzy bandami, wpiety w szyny z gniazdem na kazdy numer, i tabliczki z numerami. Ta sama na kazdej skoczni.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { batch, canvasTexture } from './night/build.js';

const SEAT = { along: -0.51, up: 0.36, drop: 0.105 }; // biodra siedzacego skoczka wzgledem stop w ukladzie rozbiegu (poza `belka`) i ile pod nimi jest lawa (m)
const CELL = [96, 56], COLS = 10, NAME = 72;

/**
 * half: od osi rozbiegu do bandy (m), left/right: wysokosc band (m), material(parametry) -> material sceny.
 * -> { fixed: szyny, slupki i numery, bar: ruchoma belka, place(anchors.gate) }
 */
export function createStartBar({ hill, half, left, right, material }) {
  // wzor ze zdjec prawdziwych belek: ocynkowany profil z ryflowana deska, na koncach blachy ze srubami, ktore siadaja w gniazdach szyny, i lancuch z przetyczka
  const paint = batch('#9aa3ab'), rails = batch('#8d969e'), long = 2 * half - 0.05, ZINC = '#a7afb6', DARK = '#23272c';
  paint.ink(ZINC).box([0.09, 0.09, long], -0.02, -0.075, 0).box([0.24, 0.03, long], 0, -0.018, 0);
  paint.ink(DARK).box([0.215, 0.008, long - 0.2], 0, 0.001, 0); for (let i = -3; i <= 3; i++) paint.ink('#3a4047').box([0.012, 0.006, long - 0.24], i * 0.03, 0.006, 0);
  for (const s of [-1, 1]) {
    const z = s * (half - 0.045);
    paint.ink(ZINC).box([0.3, 0.2, 0.014], 0, -0.075, z).box([0.075, 0.34, 0.075], -0.02, -0.16, z - s * 0.05).box([0.2, 0.06, 0.12], -0.02, -0.03, z - s * 0.06);
    paint.ink('#5d666e'); for (const [x, y] of [[-0.11, -0.03], [0.11, -0.03], [-0.11, -0.13], [0.11, -0.13]]) paint.tube([x, y, z], [x, y, z - s * 0.03], 0.013, 6);
    // lancuch z przetyczka zwisa po stronie gory, zeby nie lezal w torze
    paint.ink('#6b747c'); for (let i = 0; i < 7; i++) paint.box(i % 2 ? [0.008, 0.034, 0.02] : [0.02, 0.034, 0.008], -0.15, -0.12 - i * 0.03, z - s * 0.04); paint.ink('#c8321f').tube([-0.15, -0.35, z - s * 0.04], [-0.15, -0.44, z - s * 0.04], 0.012, 6);
  }

  // szyny z gniazdami wzdluz band i slupki, ktore je trzymaja
  const at = (u, up) => { const p = hill.inrunAt(u); return [p.x + Math.sin(p.angle) * up, p.y + Math.cos(p.angle) * up, p.angle]; };
  const from = hill.gateU(1) - 0.4, to = Math.min(hill.maxU, hill.gateU(hill.gates) + 1.4), pieces = Math.ceil((to - from) / 2), size = (to - from) / pieces, low = 0.17;
  for (let i = 0; i < pieces; i++) { const [x, y, angle] = at(from + (i + 0.5) * size, low); for (const s of [-1, 1]) rails.ink('#8d969e').box([size, 0.12, 0.03], x, y, s * (half - 0.015), -angle).ink('#6d767e').box([size, 0.018, 0.05], x + Math.sin(angle) * 0.065, y + Math.cos(angle) * 0.065, s * (half - 0.02), -angle); }
  const rows = Math.ceil(hill.gates / COLS), W = CELL[0] * COLS, H = CELL[1] * rows + NAME, plates = [], wide = Math.min(0.4, hill.gateStep * 0.7), sign = left - 0.17, turn = new THREE.Matrix4(), flip = new THREE.Matrix4().makeRotationY(Math.PI);
  const cut = (g, x, y, w, h) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / W, 1 - (y + (1 - uv.getY(i)) * h) / H); return g; };
  for (let n = 1; n <= hill.gates; n++) {
    const u = hill.gateU(n) - SEAT.along, [x, y, angle] = at(u, low), [px, py] = at(u, sign), k = n - 1;
    for (const s of [-1, 1]) rails.ink('#16191c').box([0.055, 0.055, 0.006], x, y, s * (half - 0.031), -angle).ink('#c9cfd4').box([0.012, 0.1, 0.007], x + 0.05, y, s * (half - 0.031), -angle);
    // numer na lewej scianie, twarza do toru; na prawej tylko tam, gdzie scianka jest dosc wysoka
    for (const s of right > 0.5 ? [-1, 1] : [-1]) {
      const g = cut(new THREE.PlaneGeometry(wide, (wide * CELL[1]) / CELL[0]), (k % COLS) * CELL[0] + 1, Math.floor(k / COLS) * CELL[1] + 1, CELL[0] - 2, CELL[1] - 2);
      if (s > 0) g.applyMatrix4(flip);
      plates.push(g.applyMatrix4(turn.makeRotationZ(-angle).setPosition(px, py, s * (half - 0.008))));
    }
  }
  const font = '"Fira Sans Condensed", "Fira Sans", sans-serif', print = () => canvasTexture(W, H, (g) => {
    g.fillStyle = '#e9ecef'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    // co piata belka na ciemnym tle, zeby dalo sie liczyc z daleka
    for (let k = 0; k < hill.gates; k++) {
      const x = (k % COLS) * CELL[0], y = Math.floor(k / COLS) * CELL[1], fifth = (k + 1) % 5 === 0;
      g.fillStyle = fifth ? '#1d2b46' : '#f3f5f6'; g.fillRect(x, y, ...CELL); g.fillStyle = fifth ? '#ffffff' : '#16181c'; g.font = `700 46px ${font}`; g.fillText(k + 1, x + CELL[0] / 2, y + CELL[1] / 2 + 3);
    }
    const y = H - NAME; g.fillStyle = '#1d2b46'; g.fillRect(0, y, W, NAME); g.fillStyle = '#ffffff'; g.font = `700 50px ${font}`; g.fillText(hill.name.toUpperCase(), W / 2, y + NAME / 2 + 3);
  });
  const signs = material({ map: print(), roughness: 0.6 }), metal = material({ vertexColors: true, roughness: 0.42, metalness: 0.45 });
  // nazwa skoczni na przodzie belki, od strony zeskoku
  const front = cut(new THREE.PlaneGeometry(1.3, 0.0975), 0, H - NAME, W, NAME).applyMatrix4(turn.makeRotationY(Math.PI / 2).setPosition(0.027, -0.078, 0));
  const bar = new THREE.Group(), fixed = new THREE.Group();
  bar.add(paint.mesh(metal), new THREE.Mesh(front, signs)); fixed.add(rails.mesh(metal), new THREE.Mesh(mergeGeometries(plates), signs));
  for (const o of bar.children) o.castShadow = true;
  return {
    bar, fixed,
    place({ x, y, tilt }) { const c = Math.cos(tilt), s = Math.sin(tilt); bar.position.set(x + c * SEAT.along + s * SEAT.up, y - s * SEAT.along + c * SEAT.up - SEAT.drop, 0); },
  };
}
