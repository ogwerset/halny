// Slad po upadku z bliska i z gory, w swietle skoczni: lej, bruzda po ciele i brzeg, na ktorym konczy sie wykopany snieg.
// node tools/slad.mjs --hill przepasc --wind 'Rakieta i młot' [--bot '{"force":-1}'] [--views '0:35:7;90:20:5'] [--at 60] [--quality high] [--w 640 --h 480] [--out out/slad/a] [--dziury 1]
// dziury: maluje tlo na rozowo i liczy piksele, przez ktore widac na wylot
// widok: kat w poziomie (0: z dolu stoku):kat w pionie:ile metrow w kadrze[:lej|cialo|srodek]. at: ile klatek po uderzeniu
import { openGame, args } from './page.mjs';
import { wildWind } from '../src/core/wind.js';
import { readFileSync } from 'node:fs';

const o = args(), w = +(o.w ?? 640), h = +(o.h ?? 480), views = String(o.views ?? '90:30:9:lej;60:50:14:srodek;90:60:7:lej').split(';'), out = o.out ?? 'out/slad/a';
const g = await openGame({ save: { hill: o.hill ?? 'krucza-gran', quality: o.quality ?? 'high', camera: 'side', ...(o.wind ? { wind: { on: true, ...wildWind(o.wind) } } : {}) }, width: w, height: h }), { page } = g;
await page.evaluate(() => __halny.setSeed(7)); await g.click('[data-do=train]'); await g.tick(30); await g.bot(o.bot ? JSON.parse(o.bot) : {});
await page.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important } canvas { visibility: visible !important }' });
await g.tick(9000, "j.fall && j.phase !== 'flight'"); await page.evaluate(() => { const f = __halny.frame; window.__hit = [f.x, f.y, f.z ?? 0]; }); await g.tick(+(o.at ?? 90));
await page.evaluate(() => { const v = __halny.view, own = v.__real; v.__real = (...x) => { const c = x.find((a) => a?.isCamera), s = x.find((a) => a?.isScene), n = window.__near; if (n && c && s) {
  const [az, el] = [n[0] * Math.PI / 180, n[1] * Math.PI / 180], far = n[2] / 2 / Math.tan(Math.PI / 18), p = window.__look;
  c.up.set(0, 1, 0); c.position.set(p[0] + Math.cos(az) * Math.cos(el) * far, p[1] + Math.sin(el) * far, p[2] + Math.sin(az) * Math.cos(el) * far); c.lookAt(...p); c.fov = 20; c.near = 0.5; c.updateProjectionMatrix(); c.updateMatrixWorld(); v.follow(c, true); v.follow(c, false); } own(...x); }; });
let holes = 0;
for (const [i, v] of views.entries()) {
  await page.evaluate((v) => { const [az, el, m, what = 'lej'] = v.split(':'), f = __halny.frame, hill = __halny.jump.hill, k = f.hole ? [f.hole.x, 0, f.hole.z] : window.__hit, b = [f.x, 0, f.fall?.points?.[2] ?? 0], x = what === 'cialo' ? b[0] : what === 'lej' ? k[0] : (k[0] + b[0]) / 2, z = what === 'cialo' ? b[2] : k[2];
    window.__look = [x, hill.floor(x), z]; window.__near = [+az, +el, +m]; }, v);
  await g.shot(`${out}-${i}.png`);
  if (o.dziury) holes += await page.evaluate(async (src) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 1] < 0.35 * Math.min(d[k], d[k + 2]) && d[k] > 150) n++; return n; }, `data:image/png;base64,${readFileSync(`${out}-${i}.png`).toString('base64')}`);
}
console.log(out, o.dziury ? `dziury na wylot: ${holes} px` : '', JSON.stringify(await page.evaluate(() => ({ hit: window.__hit.map((v) => +v.toFixed(1)), x: +__halny.frame.x.toFixed(1), hole: __halny.frame.hole && { x: +__halny.frame.hole.x.toFixed(1), z: +__halny.frame.hole.z.toFixed(1), deep: +__halny.frame.hole.deep.toFixed(2) } }))), g.errors.slice(0, 2)); await g.close();
