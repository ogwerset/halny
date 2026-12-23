// Jak czesto rozni gracze upadaja? Czysty Node, stale ziarna: dwa uruchomienia daja ta sama tabele.
// npm run risk -- [--hill krucza-gran] [--n 200] [--assist 0.12] [--json]
import { HILLS, hillById } from '../src/core/hills.js';
import { chooseGate, pilotJump } from '../src/core/pilot.js';
import { createWind } from '../src/core/wind.js';
import { createRng } from '../src/core/rng.js';
import { PLAYERS, playJump } from './players.mjs';

const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? def : process.argv[i + 1]; };
const N = +arg('n', 200), assist = arg('assist'), only = arg('hill');
const hills = only ? [hillById(only)] : HILLS;

const gates = new Map();
const gateFor = (h, wind) => { const k = `${h.id}${Math.round(wind.mean * 4)}`; if (!gates.has(k)) gates.set(k, chooseGate(h, wind.mean)); return gates.get(k); };

const rows = [];
for (const h of hills) {
  const n = h.giant ? Math.ceil(N / 5) : N;
  for (const [name, player] of [...Object.entries(PLAYERS), ['rywale', null]]) {
    const causes = {}; let falls = 0, sum = 0, count = 0;
    for (let seed = 1; seed <= n; seed++) {
      const wind = createWind(h, seed), gate = gateFor(h, wind), rng = createRng(seed * 77 + 5);
      const s = player ? playJump(h, wind, { gate, ...(assist === undefined ? {} : { assist: +assist }), ...player }) : pilotJump(h, wind, { gate, skill: 0.62 + 0.35 * rng.range(0, 1), rng });
      if (player?.when && !player.when(s)) continue;
      count++; sum += s.distance;
      if (s.fall) { falls++; causes[s.fall] = (causes[s.fall] ?? 0) + 1; }
    }
    rows.push({ hill: h.id, player: name, n: count, falls: count ? falls / count : 0, mean: count ? sum / count : 0, causes });
  }
}
if (process.argv.includes('--json')) console.log(JSON.stringify(rows));
else {
  let last = '';
  for (const r of rows) {
    if (r.hill !== last) console.log(`\n${hillById(last = r.hill).name}`);
    console.log(`  ${r.player.padEnd(34)} upadki ${(r.falls * 100).toFixed(1).padStart(5)}%  srednio ${r.mean.toFixed(1).padStart(6)} m  (${r.n})  ${Object.entries(r.causes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  }
}
