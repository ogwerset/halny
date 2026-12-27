// Rywal z sieci: paczki ruchow co 0,1 s i z opoznieniem nie szarpia ani miejscem, ani cialem.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT } from '../src/core/tuning.js';
import { frameOf } from '../src/core/frame.js';
import { createRival } from '../src/online/rywal.js';
import { human } from '../tools/tasmy.mjs';

/** Najwieksze drugie roznice tego, co widac, klatka po klatce w locie (99%). late: s opoznienia sieci */
function shown(tape, late) {
  const { steps, moves, ...head } = tape, r = createRival(head), post = [], out = { body: [], pitch: [], y: [] }, seen = []; let at = 0;
  if (late === null) { r.start(head.hands); r.feed(steps, 0, moves); } else for (let n = 24; n < steps + 24; n += 24) { const to = Math.min(n, steps), m = moves.slice(at).filter(([k]) => k <= to); post.push([to * DT + late, to, at, m]); at += m.length; }
  for (let t = 0; t < steps * DT; t += 1 / 60) {
    while (post[0]?.[0] <= t) { const [, to, from, m] = post.shift(); if (!r.live) r.start(head.hands); r.feed(to, from, m); }
    r.to(t, 1 / 60, (j) => { j.events.length = 0; }); const f = frameOf(r.jump); if (f.phase !== 'flight' || f.air < 0.3 || f.landing) { seen.length = 0; continue; }
    seen.push({ body: f.body + r.pose.body, pitch: f.pitch + r.pose.pitch, y: f.y + r.off[1] }); const [a, b, c] = seen.slice(-3); if (c) for (const k in out) out[k].push(Math.abs(c[k] - 2 * b[k] + a[k]));
  }
  return Object.fromEntries(Object.entries(out).map(([k, l]) => [k, l.sort((a, b) => a - b)[Math.floor(l.length * 0.99)]]));
}
for (const late of [0.06, 0.15, 0.3]) test(`opoznienie ${late * 1000} ms: cialo rywala idzie rowno`, () => {
  const all = [1, 2, 3, 4, 5, 6].map((seed) => { const { tape } = human('zajecza-gorka', seed, { by: ['key', 'mouse', 'touch'][seed % 3], fair: true }); return [shown(tape, null), shown(tape, late)]; });
  for (const k of ['body', 'pitch', 'y']) { const [clean, net] = [0, 1].map((i) => all.reduce((n, x) => n + x[i][k], 0) / all.length); assert.ok(net < clean * 1.6 + (k === 'y' ? 0.02 : 0.006), `${k}: bez sieci ${clean.toFixed(4)}, z siecia ${net.toFixed(4)}`); }
});
