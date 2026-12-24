// Ludzie: publicznosc na trybunach, obsluga i trenerzy przy bandach. Gdzie stoja i jak reaguja na skok; rysuje ich crowd.js.
import * as THREE from 'three';
import { clamp } from '../../../core/hill.js';
import { createRng } from '../../../core/rng.js';
import { CLUBS } from '../../clubs.js';
import { disposeTree } from '../kit.js';
import { later } from './build.js';
import { COATS, HATS, LOOKS, crowd } from './crowd.js';
import { flags } from './flags.js';

export const STAND = { rows: 14, rise: 0.42, depth: 0.85, base: 1.1, aisle: 13, gap: 1.3 }; // co ile m schody i jak szerokie
const SEAT = 0.56, FULL = 0.9; // m na osobe w rzedzie, jaka czesc miejsc zajeta
const WAVE = 55, SHOCK = 160; // m/s, z ta predkoscia radosc biegnie wzdluz trybuny, a groza po upadku, ktory widza wszyscy naraz
const { puchowka, plaszcz, narciarska, parka, dziecko, klubowy } = LOOKS;
const FANS = [puchowka, puchowka, plaszcz, plaszcz, narciarska, narciarska, parka, parka, dziecko, klubowy], STAFF = [narciarska, narciarska, parka, puchowka];

/** Czy na tej dlugosci trybuny sa schody. d: metry od jej poczatku. */
export const onStairs = (d) => (d + STAND.gap / 2) % STAND.aisle < STAND.gap;

/** Nastroj z samej migawki skoku, wiec powtorka daje te sama reakcje. since: ile sekund od ladowania albo upadku.
 * Cztery liczby: jaka czesc ludzi ma rece w gorze, ile klaszcze, ile lapie sie za glowe, sila podskokow. */
export function moodOf(f, hill, since, extra = 0) {
  const calm = [0.01, 0.06, 0, 0.3];
  if (f.phase === 'gate') return { before: calm, after: calm };
  if (f.phase === 'inrun') return { before: [0.03, 0.3, 0, 0.4], after: calm };
  const far = clamp((f.x / hill.n - 0.45) / 0.55, 0, 1), before = [0.05 + 0.3 * far + 0.3 * extra, 0.2 + 0.1 * far, 0, 0.5 + 0.4 * far];
  if (f.phase === 'flight') return { before, after: before };
  if (f.fall) { const over = clamp((since - 3.5) / 2.5, 0, 1); return { before, after: [0, 0.5 * over, 0.55 * (1 - over), 0] }; } // cisza, potem brawa na pocieszenie
  const joy = clamp((f.distance / hill.K - 0.8) * 3.2, 0, 1), fade = Math.exp(-since / 7), up = (0.04 + 0.8 * joy) * fade + 0.05 * joy;
  return { before, after: [up, Math.min(0.35 + 0.3 * (1 - fade) * joy, 0.97 - up), 0, 0.3 + 0.7 * joy * fade] };
}

/** Skad idzie reakcja i jak daleko doszla (m). W powietrzu nikt jeszcze nie reaguje. */
export function waveOf(f, hill, since) {
  const down = f.phase === 'outrun' || f.phase === 'crash';
  return down ? [f.fall ? f.x : hill.xAt(f.distance), since * (f.fall ? SHOCK : WAVE)] : [f.x, -100];
}

/** Barwy flag: klubowe, tylko Zuraw ma granat zamiast czerwieni, zeby nie wychodzila flaga panstwowa. */
const INKS = Object.entries(CLUBS).map(([name, c]) => (name === 'Żuraw' ? [c.suit, '#1d2530'] : [c.suit, c.trim]));

/** Kto gdzie stoi. workers: ile osob z poczatku listy stoi na sniegu przy bandach, reszta to trybuny. */
export function placePeople({ hill, anchors, ground }) {
  const rng = createRng(hill.K * 131 + 5), rnd = (a, b) => rng.range(a, b), pick = (list) => list[rng.int(0, list.length - 1)];
  const person = (x, y, z, face, who, calm) => {
    const bright = who === dziecko || who === narciarska ? 0.45 : 0.17, coat = rng.next() < bright ? rng.int(10, COATS.length - 1) : rng.int(0, 9);
    return { spot: [x, y, z, face], kind: [who, rnd(0.93, 1.06) * (who === dziecko ? rnd(0.9, 1.15) : 1), coat + rng.int(0, HATS.length - 1) / 16, calm] };
  };
  const list = [], toSlope = (z) => (z > 0 ? -Math.PI / 2 : Math.PI / 2);
  // przy bandach: trenerzy przy progu, obsluga wzdluz zeskoku; stoja po dwoch, trzech i patrza na skok
  for (const s of [-1, 1]) for (let x = 14; x < hill.flatX - 12; x += rnd(7, 15)) for (let i = 0, n = rng.int(1, 3), at = rnd(-2, 2); i < n; i++) {
    const px = x + at + i * rnd(0.55, 0.9), z = s * (ground.slopeHalfWidth(hill, x) + rnd(1.1, 2.4));
    list.push(person(px, ground.groundHeight(hill, px, z), z, toSlope(z) + s * rnd(-0.2, 0.9), pick(STAFF), 0.75));
  }
  const workers = list.length, fans = [];
  for (const st of anchors.stands) for (let row = 0; row < STAND.rows; row++) for (let d = rnd(0.2, 0.7); d < st.length - 0.2; d += SEAT * rnd(0.86, 1.18)) {
    if (onStairs(d) || rng.next() > FULL) continue;
    const s = Math.sign(st.z); fans.push(person(st.x - st.length / 2 + d, st.y + STAND.base + row * STAND.rise, st.z + s * (1 + row * STAND.depth + rnd(-0.12, 0.12)), toSlope(st.z) + rnd(-0.45, 0.45), pick(FANS), rnd(0, 0.5)));
  }
  for (let i = fans.length - 1; i > 0; i--) { const k = rng.int(0, i); [fans[i], fans[k]] = [fans[k], fans[i]]; } // low rysuje poczatek listy, wiec ma byc wymieszana
  list.push(...fans);
  return { list, workers, fans };
}

export function createNightPeople({ hill, people: { list, workers, fans }, masts, assets, quality, look }) {
  const rng = createRng(hill.K * 17 + 3), jobs = [];
  const load = (name, srgb) => assets.loadTexture(`kibice/${name}.webp`, { srgb }).then((t) => { t.anisotropy = 4; return t; });
  const all = crowd({ masts, spots: list.flatMap((p) => p.spot), kinds: list.flatMap((p) => p.kind), ambient: look.ambient, snow: look.around.snow, color: later(load('kibice', true), [40, 42, 46, 0], jobs), normal: later(load('kibice-normal', false), [128, 128, 0, 0], jobs) });
  const held = flags({ masts, spots: fans.filter((_, i) => i % 48 === 0).map((p) => [...p.spot.slice(0, 3), rng.next()]), inks: INKS, uniforms: all.uniforms, rng });
  const object = new THREE.Group(); object.add(all.object, held.object);
  const setQuality = (q) => { all.setQuality(q, q === 'low' ? workers + Math.round(fans.length * 0.6) : list.length); held.object.visible = q !== 'low'; };
  setQuality(quality);
  const { uTime, uWave, uBefore, uAfter } = all.uniforms; let since = 0;
  return {
    object, ready: Promise.all(jobs), setQuality,
    update(dt, { time, frame, excitement }) {
      const down = frame.phase === 'outrun' || frame.phase === 'crash';
      since = down ? Math.max(since + dt, frame.landedT) : 0;
      const { before, after } = moodOf(frame, hill, since, excitement);
      uTime.value = time; uBefore.value.fromArray(before); uAfter.value.fromArray(after);
      uWave.value.set(...waveOf(frame, hill, since), 0); held.update(frame);
    },
    dispose() { disposeTree(object); },
  };
}
