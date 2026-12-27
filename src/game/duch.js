// Duch: drugi skoczek liczony z zapisu ruchow. Rusza razem z graczem i leci obok niego, wiec w kazdej chwili widac, kto jest dalej. Niczego nie zmienia w skoku gracza.
import * as THREE from 'three';
import { DT } from '../core/physics.js';
import { frameOf, mixFrames } from '../core/frame.js';
import { createSki, stepSki } from '../core/ski.js';
import { createJumper } from './jumper/index.js';
import { num } from './ui/dom.js';

const ASIDE = -2.3, SPREAD = 1.3; // m w bok od gracza i ile s po progu duch tam dolatuje. Na rozbiegu jada w tych samych torach, wiec ducha nie widac
const NEAR = [0.7, 1.9];          // m od gracza: blizej niz pierwsze ducha nie ma, dalej niz drugie jest caly
const GONE = 0.9;                 // s, w ktorych znika, gdy jego skok sie konczy
const TAG = [256, 64], HIGH = 0.62, SIZE = 0.13; // px plakietki, ile m nad glowa wisi i jaka czesc obrazu zajmuje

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

export function createGhost({ assets, ui }) {
  const root = new THREE.Group(), uniforms = { uOn: { value: 0 }, uGain: { value: 1 }, uRim: { value: new THREE.Color(0.66, 0.9, 1.1) }, uCore: { value: new THREE.Color(0.05, 0.24, 0.62) } }; root.visible = false;
  const blend = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, ...blend, fog: false, depthWrite: false });
  const solid = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: 'void main() {}', colorWrite: false }); // najpierw sama glebia calego ciala: przez ducha widac wtedy skocznie, a nie jego wlasne wnetrze
  const canvas = document.createElement('canvas'); [canvas.width, canvas.height] = TAG;
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, fog: false, sizeAttenuation: false })); tag.scale.set(SIZE, SIZE / 4, 1); tag.renderOrder = 5; root.add(tag);
  let jumper = null, ready = false, run = null, name = '', said = '', ski = null, n = 0, prev = null, now = null, over = 0, fresh = false;

  /** Drugi skoczek powstaje dopiero, gdy ktos wlaczy ducha: te same pliki, wlasna kopia siatek i jeden przezroczysty material. */
  function body() {
    if (jumper) return; jumper = createJumper(assets, {}, { copy: true }); root.add(jumper.root);
    jumper.ready.then(() => { jumper.root.traverse((o) => { if (!o.isMesh) return; o.material = [solid, material]; o.geometry.clearGroups(); o.geometry.addGroup(0, Infinity, 0); o.geometry.addGroup(0, Infinity, 1); o.castShadow = o.receiveShadow = false; o.customDepthMaterial = undefined; if (o.renderOrder < 4) o.renderOrder = 4; }); jumper.bare(false); ready = fresh = true; });
  }
  function write(text) {
    if (text === said) return; said = text; const g = canvas.getContext('2d'); g.clearRect(0, 0, ...TAG); g.font = `700 34px 'Halny Pismo','Arial Narrow',sans-serif`; const wide = Math.min(TAG[0] - 4, g.measureText(text).width + 34), left = (TAG[0] - wide) / 2;
    g.fillStyle = 'rgba(8,16,44,.72)'; g.beginPath(); g.roundRect(left, 8, wide, 48, 24); g.fill(); g.fillStyle = '#d6ecff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, TAG[0] / 2, 33, TAG[0] - 30); map.needsUpdate = true;
  }
  return {
    root, get on() { return !!run; }, get jump() { return run?.jump ?? null; },
    /** Karta nie zna jeszcze tego materialu: prawda raz, po wczytaniu. */
    get fresh() { const was = fresh; fresh = false; return was; },
    /** from: fromTape() albo fromPilot() z online/podglad.js, who: podpis. null chowa ducha. */
    set(from, who = '') { run = from; name = who; root.visible = false; if (!from) return; body(); jumper.setHill(from.jump.hill); ski = createSki(); n = 0; over = 0; prev = now = frameOf(from.jump, ski); jumper.snap(now); write(name); },
    /** me: migawka gracza, gain: 1 / naswietlenie obrazu, show: czy to tryb, w ktorym widac ducha. Wolane przed skoczkiem gracza, bo maskotka patrzy na ostatnie policzone cialo. */
    update(dt, me, { gain = 1, show = true } = {}) {
      if (!run) return; const t = me.phase === 'gate' ? 0 : me.t; let more = true;
      while ((n + 1) * DT <= t && (more = run.step())) { n++; stepSki(ski, run.jump, DT); prev = now; now = frameOf(run.jump, ski); run.jump.events.length = 0; }
      if (!more) over += dt;
      const f = more ? mixFrames(prev, now, Math.max(0, Math.min(1, t / DT - n))) : now, side = ASIDE * smooth(f.air, 0, SPREAD), on = show && ready && f.phase !== 'gate' && t > 0 ? smooth(Math.hypot(f.x - me.x, f.y - me.y, side), ...NEAR) * (1 - smooth(over, 0, GONE)) : 0;
      root.visible = on > 0.01; if (!root.visible) { if (ready && t > 0) jumper.motion.update(dt, f); return; }
      uniforms.uOn.value = on; uniforms.uGain.value = gain; root.position.z = side; jumper.update(dt, f);
      write(f.phase === 'outrun' && !f.fall ? `${name} ${num(run.jump.distance)} m` : name); jumper.head.getWorldPosition(tag.position); tag.position.y += HIGH; root.worldToLocal(tag.position); tag.material.opacity = on; tag.material.color.setScalar(gain);
    },
  };
}
