// Skoki zapisane jako ruchy (src/core/tape.js): gracz z klawiatura, mysza i palcem. node tools/tasmy.mjs zapisuje zestaw do porownania przegladarek (src/game/proba/tasmy.json).
import { writeFileSync } from 'node:fs';
import { DT, TUNING, createJump, load, release, step, timeToGround } from '../src/core/physics.js';
import { hillById } from '../src/core/hills.js';
import { chooseGate } from '../src/core/pilot.js';
import { createRng } from '../src/core/rng.js';
import { IDLE, createRide } from '../src/core/ride.js';
import { FAIR, coarse, createTape, doTo } from '../src/core/tape.js';
import { createCustomWind, createWind } from '../src/core/wind.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), FRAME = 4, ACTS = ['heliL', 'back', 'front', 'left'];
/** Skacze czlowiek o danym ziarnie: raz na 1/60 s zmienia ruch, z opoznieniem i drzeniem reki. each(s): po kazdym kroku. -> { s, tape } */
export function human(id, seed, { by = 'key', control = 'simple', arcade = false, custom = null, fair = false, clock = 0, each = null } = {}) {
  const hill = hillById(id), wind = custom ? createCustomWind(hill, custom, seed) : createWind(hill, seed), rng = createRng(seed * 7 + 1), late = rng.range(-0.04, 0.05), to = rng.range(-0.3, 0.05), land = rng.range(0.42, 0.75);
  const s = createJump(hill, wind, { gate: chooseGate(hill, wind.gateMean ?? wind.mean), assist: fair ? FAIR.assist : 0.2, startTime: clock, pro: control === 'hard', arcade }), ride = createRide([[0, 0, 1.25], [0, 0, 1.25]]);
  release(s); load(s); const tape = createTape(s, { wind: custom ? { seed, custom } : { seed }, hands: ride.state, by, fair });
  const act = (what, value) => { tape.act(what, value); doTo(s, what, value); }, seen = []; let now = { ...IDLE, by }, stick = 0;
  for (let i = 0; i < 60000 && !s.safe && !s.done && s.fallT < 1.5; i++) {
    if (s.phase === 'inrun' && s.pushT === null && s.u / Math.max(1, s.v) <= TUNING.pushIdeal + late) act('push');
    if (i % FRAME === 0) {
      seen.push([s.balance, s.spin, s.side]); const [b, w, side] = seen[Math.max(0, seen.length - 12)], air = s.phase === 'flight', off = b + 0.5 * w - to, shake = rng.range(-0.02, 0.02);
      stick = clamp(stick + clamp((air ? (s.airTime < 0.5 ? -1 : -0.3 - off) : -3 * b) - stick, -0.07, 0.07) + shake, -1, 1);
      now = { ...now, ky: by !== 'key' ? 0 : air ? (s.airTime < 0.5 || off > 0.2 ? -1 : off < -0.25 ? 1 : 0) : clamp(Math.round(-3 * b), -1, 1), kx: by === 'key' ? clamp(Math.round(-2 * side), -1, 1) : 0, y: by === 'key' ? 0 : stick, x: by === 'key' ? 0 : clamp(-1.3 * side, -1, 1), spot: by === 'touch' && air ? clamp(to * 0.4 - 0.5 * (b * 0.3) + shake, -0.3, 0.4) : 0, aside: by === 'touch' ? clamp(-0.8 * side, -1, 1) : 0, down: by === 'touch' && s.airTime > 0.3 };
      if (air && arcade && !s.trick && s.tricks.length < 3 && s.airTime > 0.8 && timeToGround(s) > 1.7) act('trick', ACTS[rng.int(0, 3)]);
    }
    if (s.phase === 'flight' && !s.landing && !s.trick && timeToGround(s) < land) act('land', s.distance > hill.HS * 0.98 ? 'parallel' : 'telemark');
    if (fair) now = coarse(now);
    tape.note(now); step(s, ...ride.read(s, now, DT));
    if (s.events.splice(0).some(({ type }) => ['takeoff', 'touchdown', 'trick', 'tricked'].includes(type))) { ride.center(); tape.center(); stick = 0; }
    each?.(s);
  }
  return { s, tape: tape.cut() };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { answers } = await import('../src/game/proba/liczby.js'), tapes = [];
  for (const [id, controls] of [['krucza-gran', ['simple', 'hard']], ['zajecza-gorka', ['simple']], ['velika-senca', ['hard']], ['wielki-orlik', ['simple']]]) for (const by of ['key', 'mouse', 'touch']) for (const control of controls) tapes.push(human(id, tapes.length + 3, { by, control, fair: true }).tape);
  writeFileSync(new URL('../src/game/proba/tasmy.json', import.meta.url), JSON.stringify({ tapes, answers: answers(tapes) }));
  console.log(tapes.length, 'skokow,', JSON.stringify(tapes).length, 'B', answers(tapes).map((a) => a.say).join('\n'));
}
