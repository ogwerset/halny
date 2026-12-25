// Losowe chore ustawienia wiatru: czy kazdy skok sie konczy i nic nie wychodzi poza skale.
// npm run wild -- [--hill krucza-gran] [--n 500] [--mad]: mad losuje ustawienia ponad limit
// npm run wild -- --presets [--n 40]: ile skokow w kazdym chorym zestawie da sie ustac i co je konczy
import { fileURLToPath } from 'node:url';
import { HILLS, hillById } from '../src/core/hills.js';
import { chooseGate, pilotJump } from '../src/core/pilot.js';
import { createCustomWind, DEFAULT_WIND, MAD_LIMITS, WILD_LIMITS, WILD_PRESETS } from '../src/core/wind.js';
import { createRng } from '../src/core/rng.js';
import { PLAYERS, playJump } from './players.mjs';

const TIME_LIMIT = 180; // s
const gates = new Map();
const gateFor = (h) => { if (!gates.has(h)) gates.set(h, chooseGate(h, 0)); return gates.get(h); };

export function wildJump(hill, i, mad = false) {
  const r = createRng(i * 131 + 7), L = mad ? MAD_LIMITS : WILD_LIMITS;
  const spot = () => ({ at: r.range(0, 1.3), width: r.range(...L.width), power: r.range(-L.power, L.power), reach: r.range(...L.reach) });
  const cfg = {
    base: r.range(-4, 4), gust: r.range(0, 3), tempo: r.range(0.2, 3), profile: Array.from({ length: 5 }, () => r.range(-3, 3)),
    wild: { on: true, along: r.next() < 0.5 ? r.range(-L.along, L.along) : 0, up: r.next() < 0.6 ? r.range(-L.up, L.up) : 0, spots: Array.from({ length: r.int(0, L.spots) }, spot), ...(mad && { mad, side: r.next() < 0.6 ? r.range(-L.side, L.side) : 0 }) },
  };
  const wind = createCustomWind(hill, cfg, i), gate = gateFor(hill), s = i % 2 ? pilotJump(hill, wind, { gate }) : playJump(hill, wind, { gate });
  const broken = Object.keys(s).find((k) => typeof s[k] === 'number' && !Number.isFinite(s[k]));
  const problem = broken ? `zepsuta liczba: ${broken}` : !['outrun', 'crash'].includes(s.phase) ? `skok stanal w fazie ${s.phase}` : s.t > TIME_LIMIT ? `trwa ${s.t.toFixed(0)} s` : s.x < hill.inrunAt(hill.maxU).x - (mad ? 400 : 90) ? `cofnelo do ${s.x.toFixed(0)} m` : null;
  return { jump: s, problem };
}

/** Udzial ustanych skokow w chorym zestawie dla jednego typu gracza. */
export function wildSeries(hill, preset, player, n = 40) {
  const out = [];
  for (let seed = 1; seed <= n; seed++) {
    const wind = createCustomWind(hill, { ...DEFAULT_WIND, base: 0, gust: 0.4, wild: { ...WILD_PRESETS[preset], on: true } }, seed);
    out.push(playJump(hill, wind, { gate: gateFor(hill), ...player }));
  }
  const ends = {}, mean = (k) => out.reduce((a, s) => a + s[k], 0) / n;
  for (const s of out) ends[s.fall ?? 'ustany'] = (ends[s.fall ?? 'ustany'] ?? 0) + 1;
  return { stood: (ends.ustany ?? 0) / n, distance: mean('distance'), height: mean('maxHeight'), airTime: mean('airTime'), impact: mean('impact'), ends };
}

if (process.argv.includes('--presets')) {
  const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? def : process.argv[i + 1]; };
  const who = { 'dobry': {}, 'klawisze': { keys: true }, 'klawisze+X': { keys: true, type: 'parallel' }, 'wolny+X': { delay: 0.35, type: 'parallel' }, '0,25 s': { land: 0.25 }, 'za pozno': { land: 0.16 }, 'bierny': { air: false } };
  for (const id of arg('hill', null) ? [arg('hill')] : ['mglawy-zleb', 'krucza-gran', 'wielki-orlik', 'przepasc']) for (const preset of Object.keys(WILD_PRESETS)) {
    const h = hillById(id), rows = Object.entries(who).map(([name, player]) => { const r = wildSeries(h, preset, player, +arg('n', 40)); return `${name} ${String(Math.round(r.stood * 100)).padStart(3)}%${r.stood < 0.5 ? ` ${Object.entries(r.ends).sort((a, b) => b[1] - a[1])[0][0]}` : ` ${r.distance.toFixed(0)}/${r.height.toFixed(0)} m`}`.padEnd(name.length + 14); });
    console.log(`${h.name.padEnd(12)} ${preset.padEnd(17)} ${rows.join('  |  ')}`);
  }
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? null : process.argv[i + 1]; };
  for (const h of arg('hill') ? [hillById(arg('hill'))] : HILLS) {
    const n = +(arg('n') ?? 500), mad = process.argv.includes('--mad'), ends = {}, max = { t: 0, maxHeight: 0, distance: 0 }, problems = [];
    for (let i = 0; i < n; i++) {
      const { jump, problem } = wildJump(h, i, mad), end = jump.fall ?? 'ustany';
      ends[end] = (ends[end] ?? 0) + 1;
      for (const k in max) max[k] = Math.max(max[k], jump[k]);
      if (problem) problems.push(`${i}: ${problem}`);
    }
    console.log(`${h.name.padEnd(14)} zle ${problems.length}/${n}  najdluzej ${max.t.toFixed(0)} s  najwyzej ${max.maxHeight.toFixed(0)} m  najdalej ${max.distance} m  ${Object.entries(ends).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    if (problems.length) { console.log('  ' + problems.slice(0, 5).join('\n  ')); process.exitCode = 1; }
  }
}
