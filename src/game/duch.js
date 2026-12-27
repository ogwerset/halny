// Duchy: skoczkowie obok gracza. Po kolei jest jeden, z zapisu ruchow, i rusza razem z graczem. Naraz leca wszyscy z pokoju, kazdy na swoim torze (src/online/naraz.js). Niczego nie zmieniaja w skoku gracza.
// Cialo ma tylko dwoch najblizszych, reszta to swiecacy punkt z nazwiskiem: przy osmiu osobach siedem cial zaslania zeskok i kosztuje wiecej niz cala skocznia na telefonie.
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
export const FULL = 2;            // tylu rywali naraz ma cialo
const SWAP = 0.6, KEEP = 3, BOT = 4, COME = 0.35; // s miedzy wyborami, o ile m blizej musi byc nowy, o ile m dalej liczy sie komputer niz czlowiek, i ile s cialo sie pojawia
const DOT = 0.55, CHEST = [0.5, 1.1]; // m: srednica punktu i gdzie jest srodek ciala nad nartami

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

const blend = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor }; // alfa 0: smuga ruchu tego nie rozmywa, wiec nazwisko da sie przeczytac

/** Podpis nad glowa i punkt zamiast ciala. */
function createFlag(root) {
  const canvas = document.createElement('canvas'); [canvas.width, canvas.height] = TAG; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, ...blend, alphaTest: 0.02, fog: false, sizeAttenuation: false })), dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), depthWrite: false, ...blend, alphaTest: 0.02, fog: false })); let said = '';
  tag.renderOrder = 5; dot.renderOrder = 4; dot.scale.setScalar(DOT); tag.visible = dot.visible = false; root.add(tag, dot);
  const flag = { tag, dot, wide: 1, hide() { tag.visible = dot.visible = false; }, write(text) {
    if (text === said) return; said = text; const g = canvas.getContext('2d'); g.clearRect(0, 0, ...TAG); g.font = `700 34px 'Halny Pismo','Arial Narrow',sans-serif`; const wide = Math.min(TAG[0] - 4, g.measureText(text).width + 34), left = (TAG[0] - wide) / 2; flag.wide = wide / TAG[0];
    g.fillStyle = 'rgba(8,16,44,.72)'; g.beginPath(); g.roundRect(left, 8, wide, 48, 24); g.fill(); g.fillStyle = '#d6ecff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, TAG[0] / 2, 33, TAG[0] - 30); map.needsUpdate = true;
  } };
  return flag;
}
let light = null; const glow = () => { if (light) return light; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [at, color] of [[0, '#fff'], [0.34, '#e4f5ff'], [0.42, 'rgba(120,200,255,.55)'], [1, 'rgba(90,170,255,0)']]) k.addColorStop(at, color); g.fillStyle = k; g.fillRect(0, 0, 64, 64); light = new THREE.CanvasTexture(c); light.colorSpace = THREE.SRGBColorSpace; return light; };

/** Jedno cialo. Te same pliki co u gracza, lekki odlew i jeden polprzezroczysty material. Rysuje sie raz i samo zapisuje glebie: dwa przebiegi tej samej siatki potrafia na kartach Apple dac minimalnie inna glebie i cialo migocze. */
function createBody(assets) {
  const root = new THREE.Group(), uniforms = { uOn: { value: 0 }, uGain: { value: 1 }, uRim: { value: new THREE.Color(0.66, 0.9, 1.1) }, uCore: { value: new THREE.Color(0.05, 0.24, 0.62) } }; root.visible = false;
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, ...blend, fog: false, depthWrite: true });
  const jumper = createJumper(assets, {}, { copy: true }), body = { root, jumper, ready: false, fresh: false }; root.add(jumper.root);
  jumper.ready.then(() => { jumper.root.traverse((o) => { if (o.isMesh) { o.material = material; o.castShadow = o.receiveShadow = false; o.renderOrder = 4; } }); body.ready = body.fresh = true; });
  return Object.assign(body, {
    /** Jeden obraz: f: migawka, on: 0-1 jak mocno widac, at: [x, y, z] przesuniecia calego ciala. */
    draw(dt, f, on, at, gain) {
      root.visible = on > 0.01 && body.ready; if (!root.visible) { if (body.ready) jumper.motion.update(dt, f); return; }
      uniforms.uOn.value = on; uniforms.uGain.value = gain; root.position.set(...at); jumper.update(dt, f);
    },
  });
}

export function createGhost({ assets }) {
  const root = new THREE.Group(), bodies = [], flags = [], raised = new Set(), spot = new THREE.Vector3(); let solo = null, crowd = null, hill = null, spare = 0; // solo: jeden duch z zapisu, crowd: wszyscy naraz, spare: ile cial przygotowac na zapas
  const bodyOf = (i) => { if (!bodies[i]) { bodies[i] = createBody(assets); root.add(bodies[i].root); } return bodies[i]; }, flagOf = (i) => (flags[i] ??= createFlag(root));
  const seat = (body, frame) => { body.jumper.setHill(hill); body.jumper.snap(frame); };
  const clear = () => { solo = crowd = null; for (const b of bodies) b.root.visible = false; for (const f of flags) f.hide(); };
  const fade = (f, me, side, over) => smooth(Math.hypot(f.x - me.x, f.y - me.y, side), ...NEAR) * (1 - smooth(over, 0, GONE));
  const say = (flag, name, jump) => flag.write(jump.phase === 'outrun' && !jump.fall ? `${name} ${num(jump.distance)} m` : name);
  /** Ciala dostaja najblizsi. Kto juz je ma, trzyma je, dopoki inny nie jest wyraznie blizej, wiec nikt nie mruga miedzy cialem a punktem. */
  function share(me) {
    const free = bodies.slice(0, FULL).filter((b) => b.ready), far = (g) => Math.hypot(g.f.x - me.x, g.f.y - me.y, g.lane) + (g.e.bot ? BOT : 0) - (g.body ? KEEP : 0);
    const best = crowd.list.filter((g) => g.f && g.there).sort((a, b) => far(a) - far(b)).slice(0, free.length); for (const g of crowd.list) if (g.body && !best.includes(g)) { g.body.root.visible = false; g.body = null; }
    for (const g of best) if (!g.body) { g.body = free.find((b) => !crowd.list.some((o) => o.body === b)); seat(g.body, g.f); g.ski = createSki(); g.age = 0; }
  }
  return {
    root, get on() { return !!solo || !!crowd; }, get jump() { return solo?.run.jump ?? null; }, get crowd() { return crowd; }, bodies, flags,
    /** Cialo, ktorego karta jeszcze nie zna: raz, po wczytaniu. */
    get fresh() { const b = bodies.find((x) => x.fresh); if (b) b.fresh = false; return b?.jumper.root ?? null; },
    /** Ciala powstaja zawczasu, na planszy, po jednym na klatke, zeby belka nie stanela. */
    warm(n = FULL) { spare = n; },
    /** from: fromTape() albo fromPilot() z online/podglad.js, who: podpis. null chowa ducha. */
    set(from, who = '') { clear(); if (!from) return; hill = from.jump.hill; const ski = createSki(), now = frameOf(from.jump, ski); solo = { run: from, name: who, ski, n: 0, over: 0, prev: now, now }; seat(bodyOf(0), now); flagOf(0).write(who); },
    /** field: z online/naraz.js, hall: skocznia. */
    race(field, hall) { clear(); if (!field) return; hill = hall; spare = FULL; crowd = { field, wait: 0, list: field.list.map((e, i) => { const now = frameOf(e.run.jump, null); return { e, ski: null, prev: now, now, f: now, over: 0, age: 0, lane: ASIDE - LANE * i, body: null, flag: flagOf(i), there: false, near: 1e9 }; }) }; },
    /** me: migawka skoczka, na ktorego patrzy kamera, gain: 1 / naswietlenie obrazu, show: czy to tryb, w ktorym widac duchy, clock: s od wspolnego startu, watched: czyj skok jest na ekranie, who: ktorych rywali widac: all, near (sami najblizsi) albo none. Wolane przed skoczkiem gracza, bo maskotka patrzy na ostatnie policzone cialo. */
    update(dt, me, { gain = 1, show = true, clock = 0, watched = null, who = 'all' } = {}) {
      if (bodies.length < spare && bodies.every((b) => b.ready)) bodyOf(bodies.length);
      if (solo) {
        const g = solo, t = me.phase === 'gate' ? 0 : me.t, body = bodies[0], flag = flags[0]; let more = true;
        while ((g.n + 1) * DT <= t && (more = g.run.step())) { g.n++; stepSki(g.ski, g.run.jump, DT); g.prev = g.now; g.now = frameOf(g.run.jump, g.ski); g.run.jump.events.length = 0; }
        if (!more) g.over += dt;
        const f = more ? mixFrames(g.prev, g.now, Math.max(0, Math.min(1, t / DT - g.n))) : g.now, side = ASIDE * smooth(f.air, 0, SPREAD), on = show && f.phase !== 'gate' && t > 0 ? fade(f, me, side, g.over) : 0;
        body.draw(dt, f, on, [0, 0, side], gain); flag.tag.visible = body.root.visible; if (flag.tag.visible) { say(flag, g.name, g.run.jump); body.jumper.head.getWorldPosition(flag.tag.position); flag.tag.position.y += HIGH; flag.tag.material.opacity = on; flag.tag.material.color.setScalar(gain); flag.tag.scale.set(SIZE, SIZE / 4, 1); }
      }
      if (!crowd) return; crowd.gain = gain; if ((crowd.wait -= dt) <= 0) { crowd.wait = SWAP; share(me); }
      for (const g of crowd.list) {
        const { e, flag } = g, t = clock - e.at / 1000;
        e.run.to(t, dt, (jump, left, same) => { if (!same && g.ski) stepSki(g.ski, jump, DT); if (left < 2) { const was = g.now; g.now = frameOf(jump, g.ski); g.prev = same ? g.now : was; } jump.events.length = 0; });
        if (e.run.over || (e.done && !e.run.live)) g.over += dt;
        const f = g.f = mixFrames(g.prev, g.now, Math.max(0, Math.min(1, t / DT - e.run.n))), side = g.lane * smooth(f.air, 0, SPREAD), [dx, dy] = e.run.off, { pose } = e.run; if (pose) for (const k in pose) f[k] += pose[k];
        g.near = Math.hypot(f.x - me.x, side); g.age += dt; g.there = watched !== e.id && e.run.live && f.phase !== 'gate' && t > 0 && g.over < GONE;
        const on = show && g.there && who !== 'none' ? fade(f, me, side, g.over) : 0, full = g.body, k = full ? Math.min(1, g.age / COME) : 0; if (full) full.draw(dt, f, on * k, [dx, dy, side], gain);
        g.on = full || who === 'all' ? on : 0; flag.dot.visible = g.on > 0.01 && !full; if (flag.dot.visible) { flag.dot.position.set(f.x + dx + CHEST[0], f.y + dy + CHEST[1], side); flag.dot.material.opacity = on; flag.dot.material.color.setScalar(gain); } flag.tag.visible = false;
        if (g.on > 0.01) say(flag, e.name, e.run.truth); // odleglosc dopiero z prawdziwego ladowania
      }
    },
    /** Podpisy wszystkich naraz: nie zachodza na siebie, a gdy jest ciasno, maja je najblizsi. Wolane po kamerze. wide: szerokosc obrazu w px, most: ile podpisow */
    tags(camera, wide, most) {
      if (!crowd) return; camera.updateMatrixWorld(); const P = camera.projectionMatrix.elements, w = Math.min(NAME[0] / wide, NAME[1]) * 2, size = w / P[0], h = (size / 4) * P[5];
      const seen = crowd.list.filter((g) => g.on > 0.01); const list = seen.map((g) => { if (g.body?.root.visible) { g.body.root.updateMatrixWorld(); g.body.jumper.head.getWorldPosition(spot); spot.y += HIGH; } else { spot.copy(g.flag.dot.position); spot.y += 0.5; } const behind = spot.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.5; spot.project(camera); g.at = spot.clone(); return { key: g.e.id, x: spot.x, y: behind ? 9 : spot.y, w: w * g.flag.wide, h, near: g.near - (g.body ? 100 : 0) }; });
      const spots = layOut(list, { most, up: raised }); for (const g of seen) { const { tag } = g.flag, y = spots.get(g.e.id); tag.visible = y !== undefined; if (!tag.visible) continue; tag.material.opacity = g.on; tag.material.color.setScalar(crowd.gain); tag.scale.set(size, size / 4, 1); tag.position.set(g.at.x, y, g.at.z).unproject(camera); }
    },
  };
}
