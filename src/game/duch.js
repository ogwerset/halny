// Duchy: skoczkowie obok gracza. Po kolei jest jeden, z zapisu ruchow, i rusza razem z graczem. Naraz leca wszyscy z pokoju, kazdy na swoim torze (src/online/naraz.js). Niczego nie zmieniaja w skoku gracza.
import * as THREE from 'three';
import { DT } from '../core/physics.js';
import { frameOf, mixFrames } from '../core/frame.js';
import { createSki, stepSki } from '../core/ski.js';
import { createJumper } from './jumper/index.js';
import { layOut } from './plakietki.js';
import { num } from './ui/dom.js';

const ASIDE = -2.3, SPREAD = 1.3; // m w bok od gracza i ile s po progu duch tam dolatuje. Na rozbiegu jada w tych samych torach, wiec ducha nie widac
const LANE = 1.4;                 // m miedzy torami, gdy leca wszyscy: siodmy jest 10,7 m od gracza, a zeskok ma tam ponad 11 m w kazda strone
const NEAR = [0.7, 1.9];          // m od gracza: blizej niz pierwsze ducha nie ma, dalej niz drugie jest caly
const GONE = 0.9;                 // s, w ktorych znika, gdy jego skok sie konczy
const TAG = [256, 64], HIGH = 0.62, SIZE = 0.13; // px plakietki, ile m nad glowa wisi i jaka czesc obrazu zajmuje
const NAME = [150, 0.34];         // px szerokosci podpisu, gdy leca wszyscy, i najwyzej jaka czesc szerokosci obrazu

const VERTEX = `
  varying vec3 vN, vEye;
  #include <common>
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  void main() {
    #include <morphinstance_vertex>
    #include <beginnormal_vertex>
    #include <morphnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
    vN = normalMatrix * objectNormal; vEye = -mvPosition.xyz;
  }`;
// brzeg sylwetki swieci, srodek przepuszcza tlo. Alfa 0 to maska skoczka: ruch kamery go nie rozmywa (lit.js)
const FRAGMENT = `
  uniform float uOn, uGain; uniform vec3 uRim, uCore; varying vec3 vN, vEye;
  void main() { float rim = pow(1. - abs(dot(normalize(vN), normalize(vEye))), 1.7), a = uOn * mix(.5, .95, rim); if (a < .01) discard; gl_FragColor = vec4(mix(uCore, uRim, rim) * uGain, a); }`;
const smooth = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Jedno cialo z podpisem. Te same pliki co u gracza, wlasna kopia siatek i jeden przezroczysty material. */
function createBody(assets) {
  const root = new THREE.Group(), uniforms = { uOn: { value: 0 }, uGain: { value: 1 }, uRim: { value: new THREE.Color(0.66, 0.9, 1.1) }, uCore: { value: new THREE.Color(0.05, 0.24, 0.62) } }; root.visible = false;
  const blend = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, ...blend, fog: false, depthWrite: false });
  const solid = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: 'void main() {}', colorWrite: false }); // najpierw sama glebia calego ciala: przez ducha widac wtedy skocznie, a nie jego wlasne wnetrze
  const canvas = document.createElement('canvas'); [canvas.width, canvas.height] = TAG;
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, fog: false, sizeAttenuation: false })); tag.scale.set(SIZE, SIZE / 4, 1); tag.renderOrder = 5; root.add(tag);
  const jumper = createJumper(assets, {}, { copy: true }), body = { root, tag, jumper, ready: false, fresh: false, wide: 1, hill: null }; let said = ''; root.add(jumper.root);
  jumper.ready.then(() => { jumper.root.traverse((o) => { if (!o.isMesh) return; o.material = [solid, material]; o.geometry.clearGroups(); o.geometry.addGroup(0, Infinity, 0); o.geometry.addGroup(0, Infinity, 1); o.castShadow = o.receiveShadow = false; o.customDepthMaterial = undefined; if (o.renderOrder < 4) o.renderOrder = 4; }); jumper.bare(false); body.ready = body.fresh = true; });
  return Object.assign(body, {
    write(text) {
      if (text === said) return; said = text; const g = canvas.getContext('2d'); g.clearRect(0, 0, ...TAG); g.font = `700 34px 'Halny Pismo','Arial Narrow',sans-serif`; const wide = Math.min(TAG[0] - 4, g.measureText(text).width + 34), left = (TAG[0] - wide) / 2; body.wide = wide / TAG[0];
      g.fillStyle = 'rgba(8,16,44,.72)'; g.beginPath(); g.roundRect(left, 8, wide, 48, 24); g.fill(); g.fillStyle = '#d6ecff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, TAG[0] / 2, 33, TAG[0] - 30); map.needsUpdate = true;
    },
    place(hill) { jumper.setHill(hill); },
    /** Jeden obraz: f: migawka, on: 0-1 jak mocno widac, at: [x, y, z] przesuniecia calego ciala. */
    draw(dt, f, on, at, gain) {
      root.visible = on > 0.01 && body.ready; if (!root.visible) { if (body.ready) jumper.motion.update(dt, f); return; }
      uniforms.uOn.value = on; uniforms.uGain.value = gain; root.position.set(...at); jumper.update(dt, f);
      jumper.head.getWorldPosition(tag.position); tag.position.y += HIGH; root.worldToLocal(tag.position); tag.material.opacity = on; tag.material.color.setScalar(gain); tag.visible = true; tag.scale.set(SIZE, SIZE / 4, 1);
    },
  });
}

export function createGhost({ assets }) {
  const root = new THREE.Group(), bodies = [], raised = new Set(), spot = new THREE.Vector3(); let solo = null, crowd = null, hill = null; // solo: jeden duch z zapisu, crowd: wszyscy naraz
  const bodyOf = (i) => { if (!bodies[i]) { bodies[i] = createBody(assets); root.add(bodies[i].root); } return bodies[i]; };
  const seat = (body, frame, name) => { body.jumper.setHill(hill); body.jumper.snap(frame); body.write(name); };
  const clear = () => { solo = crowd = null; for (const b of bodies) b.root.visible = false; };
  const fade = (f, me, side, over) => smooth(Math.hypot(f.x - me.x, f.y - me.y, side), ...NEAR) * (1 - smooth(over, 0, GONE));
  return {
    root, get on() { return !!solo || !!crowd; }, get jump() { return solo?.run.jump ?? null; }, get crowd() { return crowd; }, bodies,
    /** Karta nie zna jeszcze tego materialu: prawda raz, po wczytaniu. */
    get fresh() { const b = bodies.find((x) => x.fresh); if (b) b.fresh = false; return !!b; },
    /** from: fromTape() albo fromPilot() z online/podglad.js, who: podpis. null chowa ducha. */
    set(from, who = '') { clear(); if (!from) return; hill = from.jump.hill; const ski = createSki(), now = frameOf(from.jump, ski); solo = { run: from, name: who, ski, n: 0, over: 0, prev: now, now }; seat(bodyOf(0), now, who); },
    /** field: z online/naraz.js, hall: skocznia. Ciala powstaja po jednym na klatke, zeby belka nie stanela. */
    race(field, hall) { clear(); if (!field) return; hill = hall; crowd = { field, list: field.list.map((e, i) => { const ski = createSki(), now = frameOf(e.run.jump, ski); return { e, ski, prev: now, now, over: 0, lane: ASIDE - LANE * i, body: null, near: 1e9 }; }) }; },
    /** me: migawka skoczka, na ktorego patrzy kamera, gain: 1 / naswietlenie obrazu, show: czy to tryb, w ktorym widac duchy, clock: s od wspolnego startu, watched: czyj skok jest na ekranie. Wolane przed skoczkiem gracza, bo maskotka patrzy na ostatnie policzone cialo. */
    update(dt, me, { gain = 1, show = true, clock = 0, watched = null } = {}) {
      if (solo) {
        const g = solo, t = me.phase === 'gate' ? 0 : me.t, body = bodies[0]; let more = true;
        while ((g.n + 1) * DT <= t && (more = g.run.step())) { g.n++; stepSki(g.ski, g.run.jump, DT); g.prev = g.now; g.now = frameOf(g.run.jump, g.ski); g.run.jump.events.length = 0; }
        if (!more) g.over += dt;
        const f = more ? mixFrames(g.prev, g.now, Math.max(0, Math.min(1, t / DT - g.n))) : g.now, side = ASIDE * smooth(f.air, 0, SPREAD);
        body.draw(dt, f, show && f.phase !== 'gate' && t > 0 ? fade(f, me, side, g.over) : 0, [0, 0, side], gain); if (body.root.visible) body.write(f.phase === 'outrun' && !f.fall ? `${g.name} ${num(g.run.jump.distance)} m` : g.name);
      }
      if (!crowd) return; const bare = crowd.list.findIndex((g) => !g.body); if (bare >= 0) { const g = crowd.list[bare]; g.body = bodyOf(bare); seat(g.body, g.now, g.e.name); }
      for (const g of crowd.list) {
        const { e, body } = g, t = clock - e.at / 1000;
        e.run.to(t, dt, (jump, left) => { stepSki(g.ski, jump, DT); if (left < 2) { g.prev = g.now; g.now = frameOf(jump, g.ski); } jump.events.length = 0; });
        if (e.run.over || (e.done && !e.run.live)) g.over += dt; if (!body) continue;
        const f = mixFrames(g.prev, g.now, Math.max(0, Math.min(1, t / DT - e.run.n))), side = g.lane * smooth(f.air, 0, SPREAD), [dx, dy] = e.run.off, real = e.run.truth; g.near = Math.abs(f.x - me.x);
        body.draw(dt, f, show && watched !== e.id && e.run.live && f.phase !== 'gate' && t > 0 ? fade(f, me, side, g.over) : 0, [dx, dy, side], gain); if (body.root.visible) body.write(real.phase === 'outrun' && !real.fall ? `${e.name} ${num(real.distance)} m` : e.name); // odleglosc dopiero z prawdziwego ladowania
      }
    },
    /** Podpisy wszystkich naraz: nie zachodza na siebie, a gdy jest ciasno, maja je najblizsi. Wolane po kamerze. wide: szerokosc obrazu w px, most: ile podpisow */
    tags(camera, wide, most) {
      if (!crowd) return; camera.updateMatrixWorld(); const P = camera.projectionMatrix.elements, w = Math.min(NAME[0] / wide, NAME[1]) * 2, size = w / P[0], h = (size / 4) * P[5];
      const seen = crowd.list.filter((g) => g.body?.root.visible); const list = seen.map((g) => { g.body.root.updateMatrixWorld(); g.body.jumper.head.getWorldPosition(spot); spot.y += HIGH; const behind = spot.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.5; spot.project(camera); g.at = spot.clone(); return { key: g.e.id, x: spot.x, y: behind ? 9 : spot.y, w: w * g.body.wide, h, near: g.near }; });
      const spots = layOut(list, { most, up: raised }); for (const g of seen) { const { tag, root } = g.body, y = spots.get(g.e.id); tag.visible = y !== undefined; if (!tag.visible) continue; tag.scale.set(size, size / 4, 1); tag.position.set(g.at.x, y, g.at.z).unproject(camera); root.worldToLocal(tag.position); }
    },
  };
}
