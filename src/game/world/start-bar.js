// Belka startowa: waska lawa miedzy bandami, wpieta w szyny z gniazdem na kazda belke, i tabliczki z numerami belek. Ta sama na kazdej skoczni.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { batch, canvasTexture } from './night/build.js';

const SEAT = { along: -0.51, up: 0.36, drop: 0.105 }; // biodra siedzacego skoczka wzgledem stop w ukladzie rozbiegu (poza `belka`) i ile pod nimi jest lawa (m)
const CELL = [96, 56], COLS = 10, NAME = 72;

/**
 * half: od osi rozbiegu do bandy (m), sign: na jakiej wysokosci nad sniegiem wisza numery (m), material(parametry) -> material sceny.
 * -> { fixed: szyny i numery, bar: ruchoma lawa, place(anchors.gate) }
 */
export function createStartBar({ hill, half, sign, material }) {
  const wood = batch(), steel = batch(), grip = batch(), dark = batch(), rails = batch(), slots = batch(), long = 2 * half - 0.05;
  // lawa z dwoch desek na stalowym profilu; w srodku mata, zeby kombinezon nie ujezdzal
  for (const x of [-0.053, 0.053]) wood.box([0.098, 0.034, long], x, -0.017, 0);
  dark.box([0.2, 0.006, 0.86], 0, 0.002, 0);
  steel.box([0.07, 0.085, long], -0.035, -0.077, 0);
  for (const s of [-1, 1]) {
    const z = s * (half - 0.03);
    steel.box([0.24, 0.2, 0.012], 0, -0.06, z).box([0.03, 0.24, 0.03], -0.02, -0.15, z - s * 0.02);
    // uchwyt, za ktory obsluga przeklada belke
    const y = 0.17, h = z - s * 0.055;
    grip.tube([-0.085, -0.01, h], [-0.085, y, h], 0.014, 8).tube([0.085, -0.01, h], [0.085, y, h], 0.014, 8).tube([-0.099, y, h], [0.099, y, h], 0.014, 8);
  }

  // szyny z gniazdami wzdluz band
  const at = (u, up) => { const p = hill.inrunAt(u); return [p.x + Math.sin(p.angle) * up, p.y + Math.cos(p.angle) * up, p.angle]; };
  const from = hill.gateU(1) - 0.4, to = Math.min(hill.maxU, hill.gateU(hill.gates) + 1.4), pieces = Math.ceil((to - from) / 2), size = (to - from) / pieces;
  for (let i = 0; i < pieces; i++) { const [x, y, angle] = at(from + (i + 0.5) * size, 0.2); for (const s of [-1, 1]) rails.box([size, 0.11, 0.024], x, y, s * (half - 0.012), -angle); }
  const rows = Math.ceil(hill.gates / COLS), W = CELL[0] * COLS, H = CELL[1] * rows + NAME, plates = [], wide = Math.min(0.32, hill.gateStep * 0.56), turn = new THREE.Matrix4(), flip = new THREE.Matrix4().makeRotationY(Math.PI);
  const cut = (g, x, y, w, h) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / W, 1 - (y + (1 - uv.getY(i)) * h) / H); return g; };
  for (let n = 1; n <= hill.gates; n++) {
    const u = hill.gateU(n) - SEAT.along, [x, y, angle] = at(u, 0.2), [px, py] = at(u, sign), k = n - 1;
    for (const s of [-1, 1]) {
      slots.box([0.05, 0.05, 0.006], x, y, s * (half - 0.025), -angle);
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
  const paint = material({ map: print(), roughness: 0.6 }), metal = material({ color: 0x9aa3ab, roughness: 0.4, metalness: 0.7 }), rubber = material({ color: 0x1b1d20, roughness: 0.9 });
  // nazwa skoczni na przodzie lawy, od strony zeskoku
  const front = cut(new THREE.PlaneGeometry(1.24, 0.093), 0, H - NAME, W, NAME).applyMatrix4(turn.makeRotationY(Math.PI / 2).setPosition(0.104, -0.048, 0));
  const bar = new THREE.Group(), fixed = new THREE.Group();
  bar.add(wood.mesh(material({ color: 0xb98f5c, roughness: 0.62 })), steel.mesh(metal), grip.mesh(material({ color: 0xe0b12c, roughness: 0.45 })), dark.mesh(rubber), new THREE.Mesh(front, paint));
  fixed.add(rails.mesh(metal), slots.mesh(rubber), new THREE.Mesh(mergeGeometries(plates), paint));
  for (const o of bar.children) o.castShadow = true;
  return {
    bar, fixed,
    place({ x, y, tilt }) { const c = Math.cos(tilt), s = Math.sin(tilt); bar.position.set(x + c * SEAT.along + s * SEAT.up, y - s * SEAT.along + c * SEAT.up - SEAT.drop, 0); },
  };
}
