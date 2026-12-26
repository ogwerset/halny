// Skok klatka po klatce tak, jak widzi go gra (flow.js), i przejazd kamera przez te klatki. Uzywaja tego testy kamer i lasu.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { frameOf, mixFrames } from '../src/core/frame.js';
import { DT, createJump, load, push, release, step } from '../src/core/physics.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { createRng } from '../src/core/rng.js';
import { createSki, stepSki } from '../src/core/ski.js';
import { TUNING } from '../src/core/tuning.js';
import { calm } from '../src/core/wind.js';
import { createCameraRig } from '../src/game/cameras.js';
import { lookOf } from '../src/game/looks.js';
import { createAnchors } from '../src/game/world/anchors.js';
import * as ground from '../src/game/world/ground.js';
import { plant } from '../src/game/world/night/planting.js';

export const FPS = 60;
const gates = new Map();
export const gateOf = (hill) => gates.get(hill.id) ?? gates.set(hill.id, chooseGate(hill, 0)).get(hill.id);
export const anchorsOf = (hill) => createAnchors(hill, lookOf(hill));

/** Klatki skoku: { f: migawka, events }. hold: trzymane w locie wychylenie (null: leci wzorcowo), tail: s nagrania po rozstrzygnieciu, gate0: s na belce przed startem. */
export function record(hill, { wind = calm, hold = null, land = true, gate = gateOf(hill), tail = 3, gate0 = 0.5, most = 60, ruin = { holes: true, breaks: true, damage: true } } = {}) {
  let pilot = null, s;
  if (hold === null && land) { pilot = createPilot(hill, wind, { gate }); s = pilot.jump; } else { s = createJump(hill, wind, { gate, ruin }); release(s); load(s); }
  s.ruin = ruin; const ski = createSki(), out = []; let acc = 0, prev = frameOf(s, ski), after = 0;
  { const f = { ...frameOf(createJump(hill, wind, { gate }), ski) }; for (let i = 0; i < gate0 * FPS; i++) out.push({ f, events: [] }); }
  for (let n = 0; n < most * FPS && after < tail; n++) {
    acc += 1 / FPS;
    while (acc >= DT) {
      acc -= DT; if (acc < DT) prev = frameOf(s, ski);
      let lean = 0; if (pilot) lean = pilot.lean(); else { if (s.phase === 'inrun' && s.pushT === null && s.u / Math.max(s.v, 1) <= TUNING.pushIdeal) push(s); if (s.phase === 'flight') lean = s.airTime < 0.5 ? -1 : hold ?? 0; }
      step(s, lean); stepSki(ski, s, DT);
    }
    out.push({ f: mixFrames(prev, frameOf(s, ski), acc / DT), events: s.events.splice(0) });
    if (s.safe || s.phase === 'crash') after += 1 / FPS;
  }
  return out;
}

const AIM = new THREE.Vector3(), BODY = new THREE.Vector3();
/** Srodek ciala w swiecie. */
export function bodyOf(f, out = BODY) {
  const p = f.fall?.points; if (!p) return out.set(f.x, f.y + 0.75, 0);
  return out.set(f.x + (p[0] + p[3]) / 2, f.y + (p[1] + p[4]) / 2, (p[2] + p[5]) / 2);
}
/** Przejazd jedna kamera przez nagrane klatki: polozenie i kierunek kamery, ciecie, gdzie w kadrze (-1..1) i jak daleko jest cialo. */
export function ride(hill, frames, id, { aspect = 16 / 9, zoom = 1, tape = null, take = 0, anchors = anchorsOf(hill), each = null, create = createCameraRig } = {}) {
  const rig = create(aspect, { [id]: zoom }), { camera } = rig, out = []; rig.select(id); if (tape) rig.tape = tape; rig.take = take;
  for (const { f, events } of frames) {
    for (const ev of events) if (ev.type !== 'release') rig.event(ev);
    rig.update(1 / FPS, f, hill, anchors, { x: f.x + 0.1, y: f.y + 1.35, z: f.fall?.z ?? 0 }); camera.updateMatrixWorld();
    const at = bodyOf(f).project(camera), r = { f, cut: rig.cut, pos: camera.position.clone(), dir: camera.getWorldDirection(AIM).clone(), fov: camera.fov, at: at.clone(), away: camera.position.distanceTo(bodyOf(f)), front: camera.userData.front, near: camera.near }; out.push(r); each?.(r, camera, rig);
  }
  return out;
}
/** Szarpniecie w kazdej klatce: druga roznica kierunku w ulamku wysokosci kadru i polozenia w metrach. Po cieciu liczy sie od nowa. */
export function jerks(rides) {
  return rides.map((r, i) => {
    if (i < 2 || r.cut || rides[i - 1].cut) return { turn: 0, move: 0 };
    const [a, b] = [rides[i - 2], rides[i - 1]], d2 = (k) => Math.hypot(...['x', 'y', 'z'].map((c) => r[k][c] - 2 * b[k][c] + a[k][c]));
    return { turn: (d2('dir') * 180) / Math.PI / r.fov, move: d2('pos') };
  });
}

const sizes = JSON.parse(readFileSync(new URL('../src/game/world/night/swierki.json', import.meta.url))).trees;
/** Las skoczni i jego drzewa: near: ile m od pnia obraz jest juz zasloniety, wide: szerokosc obrazka drzewa. */
export function forest(hill) {
  const look = lookOf(hill), anchors = createAnchors(hill, look), { spots, kinds } = plant({ hill, anchors, ground, rng: createRng(hill.K * 7919), masts: { list: [] }, sizes, look: look.forest }), trees = [];
  for (let k = 0; k < spots.length / 4; k++) { const [x, y, z] = spots.slice(k * 4, k * 4 + 3), [t, scale] = kinds.slice(k * 4, k * 4 + 2); trees.push({ x, z, top: y + sizes[t].height * scale, near: sizes[t].width * scale * 0.25, wide: sizes[t].width * scale, high: sizes[t].height * scale }); }
  return { look, anchors, trees };
}
