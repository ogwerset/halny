// Ile trwa zmiana skoczni w menu, tak jak robi to gracz: strzalka i czekanie, klatka po klatce. node tools/zmiana.mjs [--quality high] [--steps 6] [--top 25]
// najdluzsza klatka to zaciecie, ktore widac; programy: ile karta musi zlozyc od nowa. Czas karty stad nic nie znaczy, liczy sie praca procesora.
import { openGame, args } from './page.mjs';

const o = args(), game = await openGame({ save: { hill: 'krucza-gran', quality: o.quality ?? 'high' }, width: 320, height: 180 }), { page } = game;
const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
await page.evaluate(() => { window.__draw = false; window.__tick(3); }); const sums = new Map(), steps = +(o.steps ?? 6);
for (let n = 0; n < steps; n++) {
  if (o.top) await cdp.send('Profiler.start');
  const r = await page.evaluate(async () => {
    const real = () => Performance.prototype.now.call(performance), { renderer } = __halny, held = new Set(renderer.info.programs.map((p) => p.id)), was = __halny.world, t0 = real(), long = [];
    (document.querySelector('.sk[aria-pressed=true]').nextElementSibling ?? document.querySelector('.sk')).click(); await new Promise((f) => setTimeout(f, 330)); const t1 = real();
    let frames = 0; while (__halny.world === was && frames < 900) { const t = real(); window.__tick(1); long.push(real() - t); frames++; await new Promise((f) => setTimeout(f, 0)); }
    const at = real() - t1; for (let i = 0; i < 90; i++) { const t = real(); window.__tick(1); if (!i) long.push(real() - t); await new Promise((f) => setTimeout(f, 0)); } // chwila spokoju: zapas
    long.sort((a, b) => b - a);
    return { klatek: frames, 'czas ms': at, 'najdluzsze ms': long.slice(0, 4).map(Math.round).join('/'), 'nowe programy': renderer.info.programs.filter((p) => !held.has(p.id)).length, wszystkie: renderer.info.programs.length, tekstury: renderer.info.memory.textures, siatki: renderer.info.memory.geometries };
  });
  console.log(String(n + 1).padEnd(3), Object.entries(r).map(([k, v]) => `${k} ${typeof v === 'number' ? Math.round(v) : v}`).join('  '));
  if (!o.top) continue;
  const { profile } = await cdp.send('Profiler.stop'), by = new Map(profile.nodes.map((n) => [n.id, n])), self = new Map(), up = new Map();
  profile.samples.forEach((s, i) => self.set(s, (self.get(s) ?? 0) + profile.timeDeltas[i] / 1000)); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  for (const [nid, ms] of self) { const seen = new Set(); for (let n = nid; n; n = up.get(n)) { const { functionName: f, url, lineNumber } = by.get(n).callFrame, name = `${f || '(anon)'} ${url.split('/').slice(-2).join('/').split('?')[0]}:${lineNumber + 1}`; if (!/src|night|world|game|jumper|fx/.test(url) || seen.has(name)) continue; seen.add(name); sums.set(name, (sums.get(name) ?? 0) + ms); } }
}
if (o.top) for (const [n, ms] of [...sums].sort((a, b) => b[1] - a[1]).slice(0, +o.top)) console.log((ms / steps).toFixed(1).padStart(7), n);
if (game.errors.length) console.log(game.errors.slice(0, 5)); await game.close();
