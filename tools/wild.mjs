// Losowe chore ustawienia wiatru: czy kazdy skok sie konczy i nic nie wychodzi poza skale.
// npm run wild -- [--hill krucza-gran] [--n 500]
import { fileURLToPath } from 'node:url';
import { HILLS, hillById } from '../src/core/hills.js';
import { chooseGate, pilotJump } from '../src/core/pilot.js';
import { createCustomWind, WILD_LIMITS } from '../src/core/wind.js';
import { createRng } from '../src/core/rng.js';
import { playJump } from './players.mjs';

const TIME_LIMIT = 180; // s
const gates = new Map();
const gateFor = (h) => { if (!gates.has(h)) gates.set(h, chooseGate(h, 0)); return gates.get(h); };

export function wildJump(hill, i) {
  const r = createRng(i * 131 + 7), L = WILD_LIMITS;
  const spot = () => ({ at: r.range(0, 1.3), width: r.range(...L.width), power: r.range(-L.power, L.power), reach: r.range(...L.reach) });
  const cfg = {
    base: r.range(-4, 4), gust: r.range(0, 3), tempo: r.range(0.2, 3), profile: Array.from({ length: 5 }, () => r.range(-3, 3)),
    wild: { on: true, along: r.next() < 0.5 ? r.range(-L.along, L.along) : 0, up: r.next() < 0.6 ? r.range(-L.up, L.up) : 0, spots: Array.from({ length: r.int(0, L.spots) }, spot) },
  };
  const wind = createCustomWind(hill, cfg, i), gate = gateFor(hill), s = i % 2 ? pilotJump(hill, wind, { gate }) : playJump(hill, wind, { gate });
  const broken = Object.keys(s).find((k) => typeof s[k] === 'number' && !Number.isFinite(s[k]));
  const problem = broken ? `zepsuta liczba: ${broken}` : !['outrun', 'crash'].includes(s.phase) ? `skok stanal w fazie ${s.phase}` : s.t > TIME_LIMIT ? `trwa ${s.t.toFixed(0)} s` : s.x < hill.inrunAt(hill.maxU).x - 90 ? `cofnelo do ${s.x.toFixed(0)} m` : null;
  return { jump: s, problem };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? null : process.argv[i + 1]; };
  for (const h of arg('hill') ? [hillById(arg('hill'))] : HILLS) {
    const n = +(arg('n') ?? 500), ends = {}, max = { t: 0, maxHeight: 0, distance: 0 }, problems = [];
    for (let i = 0; i < n; i++) {
      const { jump, problem } = wildJump(h, i), end = jump.fall ?? 'ustany';
      ends[end] = (ends[end] ?? 0) + 1;
      for (const k in max) max[k] = Math.max(max[k], jump[k]);
      if (problem) problems.push(`${i}: ${problem}`);
    }
    console.log(`${h.name.padEnd(14)} zle ${problems.length}/${n}  najdluzej ${max.t.toFixed(0)} s  najwyzej ${max.maxHeight.toFixed(0)} m  najdalej ${max.distance} m  ${Object.entries(ends).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    if (problems.length) { console.log('  ' + problems.slice(0, 5).join('\n  ')); process.exitCode = 1; }
  }
}
