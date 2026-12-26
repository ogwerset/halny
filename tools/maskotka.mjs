// Maskotka po skoku, kadry co kilka dziesiatych sekundy: node tools/maskotka.mjs --co tuli|oblewa|martwi [--czas 0,1.5,3,4,6,9] [--blisko 1] [--karta 1] [--width 640 --height 360] -> out/maskotka/<co>-<czas>.png
// czas: s od poczatku hamowania (2 to chwila, gdy skoczek staje), blisko: kamera z bliska, karta: razem z napisami gry
import { args, openGame } from './page.mjs';

const o = args(), co = o.co ?? 'tuli', times = String(o.czas ?? '0,1.5,3,4,6,9').split(',').map(Number), g = await openGame({ save: { hill: o.hill ?? 'hala-serowina', camera: 'side', ...(o.save ? JSON.parse(o.save) : {}) }, width: +(o.width ?? 640), height: +(o.height ?? 360), touch: !!o.dotyk, scale: +(o.scale ?? 1) }), { page } = g;
if (!o.karta) await page.addStyleTag({ content: 'body > *:not(#stage), body > *:not(#stage) * { visibility: hidden !important; }' });
await page.evaluate(async (co) => { const m = await import('/src/game/maskotka.js'); m.PROBA.co = co; window.__co = m; }, co);
await g.play(); await g.bot(); await g.tick(9000, "j.phase==='outrun'&&j.landedT>1.7&&j.v<9.9");
let at = 0, n = 0; for (const t of times) {
  await page.evaluate(() => { __B.on = false; }); while (at < t) { await g.tick(2); const now = await page.evaluate(() => __co.SPOTKANIE.t); at = now; if (++n > 2000) break; }
  if (o.blisko) await page.evaluate((way) => { const { rig: { camera }, world, view, frame } = __halny, f = frame; const [ex, ey, ez, ax = 0.6, ay = 1] = way; camera.position.set(f.x + ex, f.y + ey, ez); camera.fov = 34; camera.lookAt(f.x + ax, f.y + ay, 0); camera.updateProjectionMatrix(); view.follow(camera, true); view.__real(world.scene, camera, 0.016); }, o.blisko === '1' ? [1.6, 1.6, 5.2] : String(o.blisko).split(',').map(Number));
  if (o.blisko) await page.screenshot({ path: `out/maskotka/${co}-${t}.png` }); else await g.shot(`out/maskotka/${co}-${t}.png`);
}
console.log(g.errors.slice(0, 5).join('\n') || 'bez bledow', await page.evaluate(() => [__halny.jump.distance, __halny.mode, __co.SPOTKANIE.t].join(' '))); await g.close();
