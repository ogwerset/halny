// Uderzenie w ziemie klatka po klatce: ile trwa klatka (praca procesora) i czy ruch ciala, nart i kamery nie skacze.
// node tools/uderzenie.mjs [--case zwykly,kafar] [--hill przepasc] [--quality high] [--rows 14] [--top 20]     przypadki sa w CASES
import { openGame, args } from './page.mjs';
import { wildWind } from '../src/core/wind.js';

const o = args(), CASES = {
  zwykly: { hill: 'krucza-gran', bot: { air: true, land: -1 } }, glowa: { hill: 'krucza-gran', bot: { force: -1 } }, plecy: { hill: 'krucza-gran', bot: { force: 1, land: -1 } },
  rakieta: { hill: 'przepasc', wind: 'Rakieta i młot', bot: {} }, kafar: { hill: 'krucza-gran', wind: 'Kafar', bot: {} }, bok: { hill: 'krucza-gran', wind: 'Taran z boku', bot: {} }, orkan: { hill: 'przepasc', wind: 'Orkan w plecy', bot: {} },
};
for (const name of String(o.case ?? 'zwykly,kafar').split(',')) {
  const c = CASES[name], save = { hill: o.hill ?? c.hill, quality: o.quality ?? 'high', camera: o.camera ?? 'side', ...(c.wind ? { wind: { on: true, ...wildWind(c.wind) } } : {}) };
  const game = await openGame({ save, width: 480, height: 270 }), { page } = game; await page.evaluate(() => __halny.setSeed(7));
  await game.click('[data-do=train]'); await game.tick(60); await game.bot(c.bot); await game.tick(9000, "j.fall && (j.phase !== 'flight' || j.height < 6)");
  const cdp = await page.context().newCDPSession(page); if (o.top) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  const rows = await page.evaluate(() => {
    const real = () => Performance.prototype.now.call(performance), out = [], g = __halny, bone = (n) => { let b = null; g.jumper.root.traverse((o) => { if (o.name === n && o.isBone) b = o; }); return b; }, bones = ['hips', 'chest', 'head', 'hand_L', 'foot_L', 'foot_R', 'ski_L_3', 'ski_R_3'].map((n) => [n, bone(n)]);
    for (let i = 0; i < 170; i++) {
      const t = real(); window.__tick(1); const ms = real() - t, f = g.frame, cam = g.rig.camera, e = cam.matrixWorld.elements; cam.updateMatrixWorld();
      const row = { ms, phase: f.phase, t: f.fall?.t ?? 0, hit: f.fall?.hit ?? 0, slam: f.fall?.slam ?? 0, cam: [cam.position.x, cam.position.y, cam.position.z], dir: [-e[8], -e[9], -e[10]], fov: cam.fov, at: [f.x, f.y], bones: {} };
      for (const [n, b] of bones) { b.updateWorldMatrix(true, false); const m = b.matrixWorld.elements; row.bones[n] = [m[12], m[13], m[14], m[0], m[1], m[2]]; }
      out.push(row); if (g.jump?.done) break;
    }
    return out;
  });
  if (o.top) {
    const { profile } = await cdp.send('Profiler.stop'), by = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(), sums = new Map(), self = new Map(); for (const n of profile.nodes) for (const k of n.children ?? []) up.set(k, n.id);
    profile.samples.forEach((s, i) => self.set(s, (self.get(s) ?? 0) + profile.timeDeltas[i] / 1000));
    for (const [nid, ms] of self) { const seen = new Set(); for (let n = nid; n; n = up.get(n)) { const { functionName: f, url, lineNumber } = by.get(n).callFrame, k = `${f || '(anon)'} ${url.split('/').slice(-2).join('/').split('?')[0]}:${lineNumber + 1}`; if (!/src|night|world|game|jumper|fx|core/.test(url) || seen.has(k)) continue; seen.add(k); sums.set(k, (sums.get(k) ?? 0) + ms); } }
    for (const [n, ms] of [...sums].sort((a, b) => b[1] - a[1]).slice(0, +o.top)) console.log(ms.toFixed(1).padStart(7), n);
  }
  // szarpniecie: o ile zmienila sie predkosc miedzy klatkami, w metrach na klatke. Dla kamery w ukladzie jadacym za skoczkiem.
  const d2 = (a, b, c) => Math.hypot(...a.map((v, i) => c[i] - 2 * b[i] + v)), land = rows.findIndex((r) => r.slam), n = rows.length, list = [];
  for (let i = 2; i < n; i++) {
    const [a, b, c2] = [rows[i - 2], rows[i - 1], rows[i]], jerk = Object.fromEntries(Object.keys(c2.bones).map((k) => [k, d2(a.bones[k].slice(0, 3), b.bones[k].slice(0, 3), c2.bones[k].slice(0, 3))])), worst = Object.entries(jerk).sort((p, q) => q[1] - p[1])[0];
    const turn = Math.max(...Object.keys(c2.bones).map((k) => Math.acos(Math.min(1, b.bones[k].slice(3).reduce((s, v, j) => s + v * c2.bones[k][3 + j], 0))) * 57.3));
    list.push({ i: i - land, ms: c2.ms, hit: c2.hit, body: jerk.hips, worst: `${worst[0]} ${worst[1].toFixed(2)}`, far: worst[1], turn, cam: d2(a.cam, b.cam, c2.cam), dir: d2(a.dir, b.dir, c2.dir) * 57.3, slam: c2.slam });
  }
  console.log(`\n${name} ${save.hill}  slam ${rows.at(-1).slam.toFixed(1)}  klatka przeciętna ${[...rows].map((r) => r.ms).sort((a, b) => a - b)[n >> 1].toFixed(1)} ms, najdłuższe ${[...rows].map((r) => r.ms).sort((a, b) => b - a).slice(0, 4).map((v) => v.toFixed(0)).join('/')}`);
  console.log('klatka   ms    uderz  biodra najgorsza kość     obrót°  kamera m  kierunek°');
  for (const r of list.filter((r) => r.i >= -1 && r.i <= 5 || r.far > 0.35 || r.cam > 0.12 || r.dir > 0.5 || r.turn > 40 || r.ms > 12).slice(0, +(o.rows ?? 26))) console.log(String(r.i).padStart(5), r.ms.toFixed(1).padStart(6), r.hit.toFixed(1).padStart(6), r.body.toFixed(2).padStart(7), r.worst.padEnd(18), r.turn.toFixed(0).padStart(5), r.cam.toFixed(3).padStart(9), r.dir.toFixed(2).padStart(8));
  if (game.errors.length) console.log(game.errors.slice(0, 4)); await game.close();
}
