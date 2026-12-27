// Pokoj bez sieci do testow: prawdziwe zasady, zegar w reku i sztuczni gracze. Dla tests/naraz.test.js i tests/gospodarz.test.js.
import assert from 'node:assert/strict';
import { DT, PHYSICS } from '../src/core/tuning.js';
import { act, createRoom, entryOf, join, leave, tick, viewOf, wakeAt } from '../src/core/room.js';
import { roomJump } from './gracze.mjs';

export const who = (n, more) => ({ key: `klucz-przegladarki-${n}`, physics: PHYSICS, all: true, name: `Gracz ${n}`, country: 'POL', by: 'key', ...more });
/** Pokoj z n osobami. Wszystko idzie przez JSON, a pokoj budzi sie sam, jak na serwerze. */
export function open(n, { more = {}, ...set } = {}, seed = 5) {
  let room = createRoom('ABCDE', seed), now = 1000; const heard = [], ids = [];
  const hear = (out) => { room = JSON.parse(JSON.stringify(room)); for (const m of JSON.parse(JSON.stringify(out))) heard.push(m); return out; };
  const g = { heard, ids, get room() { return room; }, get now() { return now; },
    say: (id, m) => hear(act(room, id, JSON.parse(JSON.stringify(m)), now)), out: (id, left) => hear(leave(room, id, now, left)), in(p) { const r = join(room, p, now); hear(r.out); return r; },
    to(when) { for (;;) { const at = wakeAt(room, now); if (at === null || at > when) break; now = at; hear(tick(room, now)); } now = Math.max(now, when); }, until(stage) { for (let i = 0; room.stage !== stage; i++) { assert.ok(i < 400, `nie doczekalem sie: ${stage}, jest ${room.stage}`); g.to(now + 250); } return g; } };
  for (let i = 1; i <= n; i++) { ids.push(g.in(who(i, more)).id); if (i === 1) g.say('p1', { t: 'set', hill: 'zajecza-gorka', seats: Math.max(2, n), ...set }); }
  return g;
}
/** Wspolna seria: kazdy z ids rusza po starcie z wlasnym opoznieniem i nadaje co 0,1 s. how(id) -> { late: ms, stop: krok, na ktorym milknie, change(zapis), skip } */
export function race(g, ids = g.ids, how = () => ({})) {
  g.until('race'); const start = g.room.startAt, list = [], tapes = {};
  for (const [i, id] of ids.entries()) {
    const { late = 20 + i * 15, stop = Infinity, change = null, skip = false } = how(id); if (skip) continue;
    const tape = tapes[id] = roomJump(viewOf(g.room, g.now), { seed: g.room.round * 10 + i }), from = start + late; let at = 0; list.push([from, id, { t: 'go', hands: tape.hands, by: 'key', at: late }]);
    for (let n = 24; n < Math.min(tape.steps, stop); n += 24) { const m = tape.moves.slice(at).filter(([k]) => k <= n); list.push([from + n * DT * 1000, id, { t: 'mv', n, at, m }]); at += m.length; }
    if (stop === Infinity) list.push([from + tape.steps * DT * 1000, id, { t: 'end', tape: change ? change(structuredClone(tape)) : tape }]);
  }
  for (const [when, id, m] of list.sort((a, b) => a[0] - b[0])) { g.to(when); g.say(id, m); } return tapes;
}
export const at = (g, id, round = 1) => entryOf(g.room, id).jumps[round - 1];
