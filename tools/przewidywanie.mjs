// O ile metrow myli sie duch rywala, ktorego ruchy dochodza z opoznieniem (src/online/rywal.js). node tools/przewidywanie.mjs [--proby 6] [--late 100,300,500] [--fps 60]
// Dla porownania: o ile bylby z tylu bez przewidywania.
import { hillById } from '../src/core/hills.js';
import { DT } from '../src/core/tuning.js';
import { createRng } from '../src/core/rng.js';
import { followTape } from '../src/core/tape.js';
import { createRival } from '../src/online/rywal.js';
import { human } from './tasmy.mjs';

/** Jeden skok tak, jak widzi go rywal: ruchy ida co 0,1 s i doszly late ms po wyslaniu, plus drgania. -> bledy w metrach */
export function watch(tape, { late = 200, jitter = 40, fps = 60, seed = 1 } = {}) {
  const { steps, moves, ...head } = tape, real = followTape(head), rng = createRng(seed), rival = createRival(head), seen = []; real.start(head.hands); real.feed(steps, 0, moves); let at = 0, clock = 0; const post = [];
  for (let n = 24; n < steps + 24; n += 24) { const to = Math.min(n, steps), m = moves.slice(at).filter(([k]) => k <= to); clock = Math.max(clock, to * DT + (late + rng.range(0, jitter)) / 1000); post.push([clock, to, at, m, to === steps]); at += m.length; }
  const path = [[real.jump.x, real.jump.y, 'gate']]; while (real.step()) path.push([real.jump.x, real.jump.y, real.jump.phase]); const down = path.findIndex((p) => ['outrun', 'crash'].includes(p[2])), up = path.findIndex((p) => p[2] === 'flight');
  let was = null; for (let t = 0; t < steps * DT; t += 1 / fps) {
    while (post.length && post[0][0] <= t) { const [, to, from, m, last] = post.shift(); if (!rival.live) rival.start(head.hands); rival.feed(to, from, m); if (last) rival.end(); }
    rival.to(t, 1 / fps); const n = Math.min(path.length - 1, Math.floor(t / DT + 1e-6)), [x, y] = path[n], [dx, dy] = rival.off, X = rival.jump.x + dx, Y = rival.jump.y + dy, back = path[Math.max(0, rival.known)] ?? path[0], miss = Math.hypot(X - x, Y - y);
    if (n >= up && n < down) seen.push({ miss, lag: Math.hypot(back[0] - x, back[1] - y), near: (down - n) * DT < 0.3, jolt: was ? Math.abs(Math.hypot(X - was[0], Y - was[1]) - Math.hypot(x - was[2], y - was[3])) : 0 }); was = [X, Y, x, y];
  }
  return seen;
}
const of = (list, q) => { const s = [...list].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0; };
export function summary(all) { const miss = all.map((e) => e.miss); return { mean: miss.reduce((a, b) => a + b, 0) / miss.length, p95: of(miss, 0.95), most: Math.max(...miss), near: of(all.filter((e) => e.near).map((e) => e.miss), 0.5), nearMost: Math.max(...all.filter((e) => e.near).map((e) => e.miss)), lag: all.reduce((a, b) => a + b.lag, 0) / all.length, jolt: of(all.map((e) => e.jolt), 0.99) }; }

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (k, usual) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : usual; }, tries = +arg('proby', 6), m = (v) => v.toFixed(2).replace('.', ',').padStart(6);
  for (const id of arg('skocznie', 'zajecza-gorka,krucza-gran,wielki-orlik').split(',')) {
    const tapes = Array.from({ length: tries * 3 }, (_, i) => human(id, i + 1, { by: ['key', 'mouse', 'touch'][i % 3], control: i % 4 === 3 ? 'hard' : 'simple', fair: true }).tape);
    for (const late of String(arg('late', '100,300,500')).split(',').map(Number)) { const r = summary(tapes.flatMap((t, i) => watch(t, { late, seed: i + 1, fps: +arg('fps', 60) }))); console.log(hillById(id).name.padEnd(14), `${late} ms:`.padEnd(8), `sredni blad ${m(r.mean)} m, 95% klatek do ${m(r.p95)}, najwiekszy ${m(r.most)} | tuz przed ziemia ${m(r.near)}, najwiecej ${m(r.nearMost)} | bez przewidywania ${m(r.lag)} m z tylu | szarpniecie ${m(r.jolt)} m`); }
  }
}
