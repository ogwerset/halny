// Skoczek z bliska w prawdziwej grze, ze swiatlem skoczni i materialami z cloth.js (blisko.mjs pokazuje sam ksztalt).
// node tools/zblizenie.mjs --hill wielki-orlik --at mid,out --views 'chest:0:5:1;hips:140:10:1.2' [--w 700] [--out out/zblizenie] [--tag a] [--bez 1: glowa bez kasku]     chwila: nazwa z WHEN, warunek na skok j albo +klatki, albo !-1 / !1: odtad gracz trzyma ↑ / ↓; widok: kosc:kat w poziomie (0 z przodu):kat w pionie:ile metrow w kadrze
import { openGame, args } from './page.mjs';
import { createRequire } from 'node:module';

const o = args(), w = +(o.w ?? 700), views = String(o.views ?? 'chest:0:5:1;chest:60:5:1;chest:120:12:1;hips:40:0:1.1;hips:150:10:1.1').split(';'), at = String(o.at ?? 'mid').split(',');
const WHEN = { gate: 'true', inrun: "j.phase==='inrun'&&j.x>-45", off: "j.phase==='flight'&&j.x>1.5", mid: 'j.x>j.hill.n*.5', land: "j.phase==='outrun'", out: "j.phase==='outrun'&&Math.hypot(j.vx,j.vy)<4" };
const game = await openGame({ save: { hill: o.hill ?? 'krucza-gran', camera: 'side', ...(o.club ? { club: o.club } : {}) }, width: w, height: w }), files = [];
await game.play(); await game.tick(80); if (o.bez) await game.page.evaluate(() => __halny.jumper.bare()); await game.page.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important } canvas { visibility: visible !important }' });
await game.page.evaluate(() => { const v = __halny.view, own = v.__real; v.__real = (...x) => { const c = x.find((a) => a?.isCamera), s = x.find((a) => a?.isScene), f = window.__near; if (f && c && s) {
  let b = null; s.traverse((n) => { if (n.name === f[0]) b = n; }); s.updateMatrixWorld(true); const e = b.matrixWorld.elements, [az, el] = [f[1] * Math.PI / 180, f[2] * Math.PI / 180], far = f[3] / 2 / Math.tan(Math.PI / 18), at = [e[12], e[13], e[14]];
  c.up.set(0, 1, 0); c.position.set(at[0] + Math.cos(az) * Math.cos(el) * far, at[1] + Math.sin(el) * far, at[2] + Math.sin(az) * Math.cos(el) * far); c.lookAt(...at); c.fov = 20; c.near = 0.1; c.updateProjectionMatrix(); c.updateMatrixWorld(); v.follow(c, true); v.follow(c, false); } own(...x); }; });
let ran = false, rows = 0;
for (const k of at) {
  if (k[0] === '!') { await game.bot({ force: +k.slice(1) }); continue; }
  rows++;
  if (k !== 'gate' && !ran) { ran = true; await game.bot(o.bot ? JSON.parse(o.bot) : {}); if (o.fall) await game.bot({ force: +o.fall }); }
  await (k[0] === '+' ? game.tick(+k) : game.tick(9000, WHEN[k] ?? k)); if (k === 'land') await game.tick(6);
  for (const [i, v] of views.entries()) { await game.page.evaluate((v) => { const [b, ...n] = v.split(':'); window.__near = [b, ...n.map(Number)]; }, v); const f = `${o.out ?? 'out/zblizenie'}/${o.tag ?? 'a'}-${files.length}.png`; await game.shot(f); files.push(f); }
  await game.page.evaluate(() => { window.__near = null; });
}
// arkusz: wiersz na chwile, kolumna na widok
const { chromium } = createRequire(import.meta.url)('playwright'), { readFileSync } = await import('node:fs'), b = await chromium.launch(), p = await b.newPage({ viewport: { width: w * views.length, height: w * rows } });
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${views.length},${w}px)">${files.map((f) => `<img width=${w} src="data:image/png;base64,${readFileSync(f).toString('base64')}">`).join('')}`);
await p.screenshot({ path: `${o.out ?? 'out/zblizenie'}/${o.tag ?? 'a'}.png` }); await b.close();
console.log(o.tag ?? 'a', game.errors.slice(0, 3)); await game.close();
