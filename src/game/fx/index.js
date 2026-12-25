// Efekty przy skoczku i w powietrzu: opad, snieg spod nart tam, gdzie naprawde dotykaja, kleby przy upadku, slady, oddech na belce.
// Wszystko wynika z migawki skoku, wiec powtorka wyglada tak samo.
import * as THREE from 'three';
import { INDEX, RADIUS } from '../../core/ragdoll.js';
import { shapeOf } from '../../core/wreck.js';
import { disposeTree } from '../world/kit.js';
import { createFlakes } from './flakes.js';
import { createPowder } from './powder.js';
import { createTracks } from './tracks.js';

/** Migawka trzyma stawy jednym ciagiem: x, y, z, x, y, z... */
const joint = (fall, i) => fall.points.slice(i * 3, i * 3 + 3);
const TOUCH = 0.07; // m: tak blisko sniegu czesc ciala juz go orze
const PLOUGH = { pelvis: 0.2, neck: 0.17, head: 0.1, kneeL: 0.07, kneeR: 0.07, shoulderL: 0.09, shoulderR: 0.09, handL: 0.04, handR: 0.04, tailL: 0.05, tailR: 0.05, tipL: 0.05, tipR: 0.05 }; // polowa szerokosci bruzdy

const SIDES = ['L', 'R'], PARTS = ['tail', 'foot', 'tip'];
/** Jak jasny jest snieg w pelnym swietle tej skoczni. */
const bright = ({ masts, sun, ambient }) => (masts ? [1, 1.02, 1.04] : sun.color.map((v, i) => 0.3 * ((0.5 * v + 0.5 * sun.color[1]) * 0.62 + ambient[i]))); // chmura rozprasza swiatlo wiele razy, wiec jest bielsza niz samo slonce

export function createFx({ hill, look, rng, quality }) {
  const object = new THREE.Group(), floor = (x) => (x < 0 ? -1e3 : hill.surface(x)), color = bright(look);
  const flakes = createFlakes({ count: look.flakes, color: color.map((v) => v * 0.8), rng }), powder = createPowder({ color, rng }), tracks = createTracks({ floor, color });
  object.add(tracks.object, ...powder.objects, flakes.object);
  let before = null, share = 1, breath = 0, owed = 0;
  const at = new THREE.Vector3(), end = () => ({ at: new THREE.Vector3(), seen: false, on: false, gap: 9, fall: 0 }), ski = () => ({ tail: end(), foot: end(), tip: end(), press: 0 }), skis = { L: ski(), R: ski() };
  const lift = () => { for (const s of SIDES) { skis[s].press = 0; for (const p of PARTS) Object.assign(skis[s][p], { seen: false, on: false, gap: 9, fall: 0 }); } };
  const setQuality = (q) => { share = q === 'low' ? 0.45 : q === 'medium' ? 0.75 : 1; };
  setQuality(quality);
  const many = (n) => { const v = n * share; return Math.floor(v) + (rng.next() < v % 1 ? 1 : 0); };

  /** Rozbieg: narty jada w lodowych torach, wiec pyl jest rzadki, a slad nie powstaje. */
  function running(f, dt, sockets) {
    const down = Math.sin(f.slope), along = Math.cos(f.slope);
    for (const side of SIDES) {
      sockets[`tail${side}`].getWorldPosition(at); const p = skis[side].tail.at;
      if (at.distanceTo(p) < 4 && f.speed > 3) for (let i = many(42 * (f.speed / 25) ** 2 * dt); i > 0; i--) { const k = rng.next(); powder.puff(1, [p.x + (at.x - p.x) * k, p.y + (at.y - p.y) * k + 0.02, p.z + (at.z - p.z) * k], 0.04, [f.speed * along * 0.35, -f.speed * down * 0.35, 0], 0.6, 0.6, { size: 0.1, grow: 0.45, life: 0.5, alpha: 0.2 }); }
      p.copy(at);
    }
  }
  /**
   * Ladowanie i zjazd: kazda narta osobno, a w niej tyl, but i dziob. Punkt, ktory dotknal sniegu, wybija go tyle, ile mial predkosci w glab stoku, a potem zlobi i sypie za soba,
   * dopoki na nim lezy. Narta ustawiona w skos do jazdy zbiera snieg cala krawedzia i wyrzuca go na zewnatrz.
   */
  function sliding(f, dt, sockets) {
    const down = Math.sin(f.slope), along = Math.cos(f.slope), sink = Math.max(0, f.phase === 'flight' ? -(f.vy * along + f.vx * down) : 0), fast = Math.min(1.7, f.speed / 25);
    for (const side of SIDES) {
      const ski = skis[side]; let last = null;
      for (const part of PARTS) {
        const p = ski[part]; sockets[`${part}${side}`].getWorldPosition(at);
        const gap = (at.y - floor(at.x)) * along, on = gap < (p.on ? 0.045 : 0.022), near = p.seen && at.distanceTo(p.at) < 4, y = floor(at.x);
        if (on && !p.on && p.seen) { // pierwsze dotkniecie tym koncem
          const hit = Math.min(9, Math.max(sink, p.fall)), k = hit * (part === 'foot' ? 1 : 0.55);
          if (hit > 0.4) {
            powder.chunk(many(24 * k), [at.x, y + 0.02, at.z], 0.18, [f.vx * 0.72, f.vy * 0.72, 0], 0.6 + 0.34 * hit, 1 + 0.62 * hit);
            powder.puff(many(13 * k), [at.x, y + 0.04, at.z], 0.24, [f.vx * 0.7, f.vy * 0.7, 0], 0.5 + 0.3 * hit, 0.8 + 0.62 * hit, { size: 0.24 + 0.03 * hit, grow: 1.1 + 0.2 * hit, life: 1.5, alpha: 0.42 });
            powder.grain(many(46 * k), [at.x, y + 0.03, at.z], 0.16, [f.vx * 0.66, f.vy * 0.66, 0], 0.5 + 0.28 * hit, 1.2 + 0.72 * hit);
            ski.press = Math.max(ski.press, Math.min(1, hit / 6));
          }
        }
        p.fall = near && !on ? Math.max(0, (p.gap - gap) / dt) : 0; p.gap = gap;
        if (on && near && f.speed > 1.5) { // snieg spod konca, ktory jedzie: im mocniej dociska i im szybciej, tym wyzej
          const work = fast * fast * (part === 'tail' ? 1 : 0.45) * (1 + 3.2 * ski.press), v = f.speed;
          for (let i = many(110 * work * dt); i > 0; i--) { const k = rng.next(), x = p.at.x + (at.x - p.at.x) * k, z = p.at.z + (at.z - p.at.z) * k; powder.puff(1, [x, floor(x) + 0.03, z], 0.05, [v * along * 0.6, -v * down * 0.6, 0], 0.6 + 0.6 * ski.press, 0.9 + 1.7 * fast * (0.6 + ski.press), { size: 0.18, grow: 1.35, life: 1.15, alpha: 0.44 }); }
          for (let i = many(170 * work * dt); i > 0; i--) { const k = rng.next(), x = p.at.x + (at.x - p.at.x) * k, z = p.at.z + (at.z - p.at.z) * k; powder.chunk(1, [x, floor(x) + 0.02, z], 0.05, [v * along * 0.68, -v * down * 0.68, 0], 0.9, 1.2 + 1.5 * ski.press); }
          for (let i = many(430 * work * dt); i > 0; i--) { const k = rng.next(), x = p.at.x + (at.x - p.at.x) * k, z = p.at.z + (at.z - p.at.z) * k; powder.grain(1, [x, floor(x) + 0.03, z], 0.05, [v * along * 0.6, -v * down * 0.6, 0], 0.7 + 0.8 * ski.press, 1.1 + 2.6 * ski.press); }
        }
        if (on) last ??= p; p.on = on; p.seen = true; p.at.copy(at);
      }
      const { tail, tip } = ski, long = Math.hypot(tip.at.x - tail.at.x, tip.at.z - tail.at.z), skew = long > 0.5 ? (tip.at.z - tail.at.z) / long : 0; // ile narta stoi w poprzek jazdy
      if (last && f.phase !== 'flight' && Math.abs(skew) > 0.12 && f.speed > 2) {
        const push = Math.min(1, (Math.abs(skew) - 0.12) * 1.6) * Math.min(1.4, f.speed / 12), out = Math.sign(skew) * -1;
        for (let i = many(260 * push * dt); i > 0; i--) { const k = rng.next(), x = tail.at.x + (tip.at.x - tail.at.x) * k, z = tail.at.z + (tip.at.z - tail.at.z) * k, v = f.speed; powder.puff(1, [x, floor(x) + 0.04, z], 0.06, [v * along * 0.75, -v * down * 0.75, out * v * 0.1], 0.7, 1.2 + 2 * push, { size: 0.18, grow: 1.2, life: 1, alpha: 0.4 }); powder.chunk(many(1.6), [x, floor(x) + 0.03, z], 0.06, [v * along * 0.9, -v * down * 0.9, out * v * 0.14], 1.1, 1.6 + 2 * push); }
      }
      ski.press *= Math.exp(-2.6 * dt);
      // slad zaczyna sie tam, gdzie dotknal pierwszy koniec, i ciagnie sie za ostatnim, ktory lezy; pod mocnym dociskiem jest glebszy i szerszy
      // w poprzek jazdy narta zeskrobuje pas tak szeroki, jak sama jest dluga
      const base = 0.058 + 0.03 * ski.press + 0.05 * Math.min(1, Math.abs(skew) * 1.5), wide = Math.min(1, Math.max(0, (Math.abs(skew) - 0.12) / 0.5)), half = base + wide * long * Math.abs(skew) * 0.5;
      tracks.draw(side, !!last, last && last.at.x + ((tail.at.x + tip.at.x) / 2 - last.at.x) * wide, last && last.at.z + ((tail.at.z + tip.at.z) / 2 - last.at.z) * wide, half, 0.44 + 0.22 * ski.press - 0.35 * wide);
    }
  }
  /** Uderzenie, po ktorym zostaje lej: snieg wylatuje z niego korona na boki i w gore, a za nia stoi chmura, ktora opada kilka sekund. */
  function blast(h) {
    const y = floor(h.x), a = hill.floorSlope(h.x), k = Math.min(1, 0.35 + h.deep * 0.6), along = [Math.cos(a) * h.vt, -Math.sin(a) * h.vt];
    for (let i = 0; i < 36; i++) {
      const turn = ((i + rng.next()) / 36) * Math.PI * 2, c = Math.cos(turn), s = Math.sin(turn), spot = [h.x + 0.7 * c * (c > 0 ? h.ahead * 0.6 : h.back), y + 0.05, h.z + 0.7 * s * h.across], out = h.vn * (0.16 + 0.24 * rng.next()), push = [along[0] * 0.18 + c * out, along[1] * 0.18, s * out];
      powder.grain(many(240 * k), spot, 0.3, push, 0.12 * h.vn, 0.72 * h.vn, 2); powder.chunk(many(26 * k), spot, 0.25, push, 0.12 * h.vn, 0.6 * h.vn);
      powder.puff(many(5 * k), spot, 0.5, push.map((v) => v * 1.5), 0.14 * h.vn, 0.62 * h.vn, { size: 0.9, grow: 3.6 * k, life: 3.2, alpha: 0.4 });
    }
    powder.puff(many(46 * k), [h.x, y + 0.2, h.z], h.across * 0.8, [along[0] * 0.5, along[1] * 0.4, 0], 0.2 * h.vn, 0.9 * h.vn, { size: 1.1, grow: 4.4 * k, life: 3.6, alpha: 0.42 });
  }
  /** Kazda czesc ciala, ktora sunie po sniegu, zostawia bruzde i wyrzuca snieg. */
  function falling(f, dt) {
    const { fall } = f, old = before?.fall;
    if (fall.hit > 1.2 && fall.hit > (old?.hit ?? 0) + 0.3) {
      const k = Math.min(2.4, fall.hit / 4), p = joint(fall, INDEX.pelvis), spot = [f.x + p[0], floor(f.x + p[0]) + 0.08, p[2]];
      powder.puff(many(46 * k), spot, 0.55, [f.vx * 0.5, f.vy * 0.45, 0], 2.4 * k, 3.4 * k, { size: 0.4, grow: 1.9, life: 1.5, alpha: 0.46 }); powder.chunk(many(60 * k), spot, 0.45, [f.vx * 0.5, f.vy * 0.5, 0], 2.4 * k, 3.4 * k);
      // na zdjeciach upadkow snieg staje za cialem wysokim lukiem: gesty dol i ziarna na dwa, trzy metry
      powder.grain(many(3000 * k), spot, 0.42, [f.vx * 0.9, f.vy * 0.8, 0], 1.7 * k, 7.6 * k, 1.7); powder.grain(many(1300 * k), spot, 0.3, [f.vx * 0.72, f.vy * 0.58, 0], 1.1 * k, 9.5 * k, 1.9);
    }
    for (const [name, half] of Object.entries(PLOUGH)) {
      const i = INDEX[name], p = joint(fall, i), x = f.x + p[0], y = f.y + p[1], z = p[2], on = x > 0 && y - floor(x) < RADIUS[i] + TOUCH && !(f.hole && shapeOf(f.hole, x, z) > 0.02);
      tracks.draw(name, on, x, z, half, half > 0.06 ? 0.34 : 0.42);
      if (!on || !old) continue;
      const q = joint(old, i), vx = (x - before.x - q[0]) / dt, vy = (y - before.y - q[1]) / dt, vz = (z - q[2]) / dt, v = Math.hypot(vx, vy, vz); if (v < 1.5 || v > 60) continue;
      // pyl zostaje za skoczkiem i jest rzadki: widac, co robi cialo
      const n = many(half * v * dt * 60);
      powder.puff(many(half * v * dt * 40), [x, floor(x) + 0.05, z], half, [vx * 0.25, vy * 0.25, vz * 0.25], 0.8, 0.7 + v * 0.05, { size: 0.2, grow: 1.2, life: 1, alpha: 0.3 }); powder.grain(many(half * v * dt * 1100), [x, floor(x) + 0.05, z], half * 1.3, [vx * 0.72, vy * 0.68, vz * 0.72], 0.8 + v * 0.05, 2 + v * 0.26); powder.chunk(n * 2, [x, floor(x) + 0.04, z], half, [vx * 0.6, vy * 0.6, vz * 0.6], 1.2, 1.5 + v * 0.08);
    }
  }
  return {
    object, setQuality,
    update(dt, state) {
      const { frame: f, sockets, rate = 1 } = state, step = dt * rate;
      flakes.update(dt, state);
      if (!before || f.t < before.t || f.phase === 'gate' && before.phase !== 'gate' || Math.abs(f.x - before.x) > 12) { powder.clear(); tracks.clear(); lift(); before = f; owed = 0; }
      owed += step; if (owed <= 0) return;
      const h = Math.max(1e-3, f.t - before.t); owed = 0;
      if (f.phase === 'gate') { breath += step; if (breath > 3.1) breath = 0; if (breath < 0.55 && step) { sockets.mouth.getWorldPosition(at); powder.puff(many(step * 26), [at.x + 0.06, at.y - 0.02, at.z], 0.012, [0.75, -0.1, 0], 0.1, 0.1, { size: 0.05, grow: 0.34, life: 0.95, alpha: 0.1 }); } }
      else if (f !== before && f.t > before.t) {
        if (before.phase === 'inrun' && f.phase === 'flight') powder.puff(many(12), [-0.2, 0.05, 0], 0.25, [f.vx * 0.4, 0, 0], 0.6, 0.7, { size: 0.16, grow: 0.7, life: 0.7, alpha: 0.2 });
        if (f.hole && !before.hole) blast(f.hole);
        if (f.fall) falling(f, h); else if (f.phase === 'inrun') running(f, h, sockets); else if (f.phase === 'outrun' || (f.phase === 'flight' && f.x > 2 && f.height < 1.2)) sliding(f, h, sockets);
      }
      powder.update(step, f.wind, floor); before = f;
    },
    event() {},
    dispose() { disposeTree(object); },
  };
}
