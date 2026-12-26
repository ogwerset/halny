// Sztuczny gracz do pokoju: skacze w warunkach serii z klawiatura i oddaje zapis ruchow, taki sam, jaki wysyla gra.
import { DT, TUNING, createJump, load, release, step, timeToGround } from '../src/core/physics.js';
import { hillById } from '../src/core/hills.js';
import { createRng } from '../src/core/rng.js';
import { IDLE, createRide } from '../src/core/ride.js';
import { FAIR, coarse, createTape, doTo } from '../src/core/tape.js';
import { windOfRoom } from '../src/core/room.js';
import { createCustomWind, createWind } from '../src/core/wind.js';

/** view: stan pokoju od serwera. skill: 0-1, im mniej, tym gorzej trafia w prog. each(tape, s): po kazdym kroku */
export function roomJump(view, { skill = 0.8, seed = 1, each = null } = {}) {
  const hill = hillById(view.hill), src = view.source, wind = src ? (src.custom ? createCustomWind(hill, src.custom, src.seed) : createWind(hill, src.seed)) : windOfRoom(view), rng = createRng(seed * 31 + 7), late = rng.gauss() * 0.05 * (1 - skill);
  const s = createJump(hill, wind, { gate: view.gate, assist: FAIR.assist, startTime: 0, pro: view.control === 'hard' }), ride = createRide(); release(s); load(s);
  const tape = createTape(s, { wind: src, hands: ride.state, by: 'key', fair: true }), act = (what, value) => { tape.act(what, value); doTo(s, what, value); }; let now = { ...IDLE, by: 'key' }; const seen = [];
  for (let i = 0; i < 60000 && !s.safe && !s.done && !(s.phase === 'crash' && s.landedT > 1.5); i++) {
    if (s.phase === 'inrun' && s.pushT === null && s.u / Math.max(1, s.v) <= TUNING.pushIdeal + late) act('push');
    if (i % 4 === 0) { seen.push([s.balance, s.spin, s.side]); const [b, w, side] = seen[Math.max(0, seen.length - 10)], air = s.phase === 'flight', off = b + 0.5 * w; now = { ...now, ky: air ? (s.airTime < 0.5 || off > 0.2 ? -1 : off < -0.3 ? 1 : 0) : Math.max(-1, Math.min(1, Math.round(-3 * b))), kx: Math.max(-1, Math.min(1, Math.round(-2 * side))) }; }
    if (s.phase === 'flight' && !s.landing && timeToGround(s) < 0.6) act('land', 'telemark');
    now = coarse(now); tape.note(now); step(s, ...ride.read(s, now, DT));
    if (s.events.splice(0).some(({ type }) => ['takeoff', 'touchdown'].includes(type))) { ride.center(); tape.center(); }
    each?.(tape, s);
  }
  return tape.cut();
}
