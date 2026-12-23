// Pozy z gry dla Blendera: obroty kosci i polozenie bioder. node tools/pozy.mjs -> tools/blender/skoczek/pozy.json (uzywa ich faldy.py)
import { readFileSync, writeFileSync } from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createBody } from '../src/game/jumper/body.js';
import { flightPose, POSES } from '../src/game/jumper/poses.js';
import { createRig } from '../src/game/jumper/rig.js';

globalThis.self ??= globalThis;
const file = readFileSync(new URL('../public/assets/skoczek/skoczek.glb', import.meta.url));
const { scene } = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), '');
const rig = createRig(scene), body = createBody(rig), round = (v) => +v.toFixed(6), out = { stawy: {}, rodzic: {}, pozy: {} };
const own = [...rig.bones].filter(([n]) => !n.startsWith('ski'));
for (const [n, b] of own) { out.stawy[n] = b.at.toArray().map(round); out.rodzic[n] = b.parent ? own.find(([, x]) => x === b.parent)[0] : null; }
const all = { ...POSES, lotWysoki: flightPose(24, 1), lotNiski: flightPose(6, 1) };
for (const [name, p] of Object.entries(all)) {
  body.pose(p, name.startsWith('lot') ? 6 : 0);
  // kolana: ile stopni brakuje do prostej nogi, wedlug tego gra miesza faldy
  out.pozy[name] = { biodra: body.hips.toArray().map(round), kolana: body.legs.map((l) => round(180 - l.angles.knee)), obrot: Object.fromEntries(own.map(([n, b]) => [n, b.turn.toArray().map(round)])) };
}
writeFileSync(new URL('./blender/skoczek/pozy.json', import.meta.url), `${JSON.stringify(out)}\n`);
console.log(Object.entries(out.pozy).map(([n, p]) => `${n} ${p.kolana.map(Math.round)}`).join('  '));
