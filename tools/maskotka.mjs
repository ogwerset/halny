// Maskotka i gejzer po skoku, kadry w wybranych sekundach: node tools/maskotka.mjs --co uscisk|piatka|poslizg|oblewa|martwi|gejzer [--czas 2,3,3.7,4.4,6,9] [--blisko 1] [--karta 1] [--width 640 --height 360] -> out/maskotka/<co>-<czas>.png
// czas: s na zegarze spotkania (3,35 to chwila, gdy skoczek staje), a przy gejzerze s od uderzenia o zeskok; blisko: 1 albo ex,ey,ez,ax,ay (skad i na co patrzy, m od skoczka); karta: razem z napisami gry; tasma: jeden obrazek ze wszystkich
import { execFileSync } from 'node:child_process';
import { args, openGame } from './page.mjs';

const o = args(), co = o.co ?? 'uscisk', falls = co === 'gejzer' || co === 'martwi', times = String(o.czas ?? (falls ? '0.3,1,3,4,5,8' : '2,3,3.7,4.4,6,9')).split(',').map(Number), g = await openGame({ save: { hill: o.hill ?? 'hala-serowina', camera: 'side', ...(o.save ? JSON.parse(o.save) : {}) }, width: +(o.width ?? 640), height: +(o.height ?? 360), touch: !!o.dotyk, scale: +(o.scale ?? 1) }), { page } = g;
if (!o.karta) await page.addStyleTag({ content: 'body > *:not(#stage), body > *:not(#stage) * { visibility: hidden !important; }' });
await page.evaluate(async (co) => { const m = await import('/src/game/maskotka.js'); m.PROBA.co = co; window.__co = m; }, falls ? null : co);
await g.play(); await g.bot(); if (falls) { await g.tick(9000, "j.phase==='flight'&&j.t>0&&j.height<3&&j.x>60"); await page.evaluate(() => { __B.on = false; __halny.jump.lean = -0.9; __halny.jump.balance = -1.4; }); await g.tick(2000, "j.phase==='crash'"); } else await g.tick(9000, "j.phase==='outrun'&&j.landedT>1.7&&j.v<13.5");
let at = 0, n = 0; const files = [], cost = []; for (const t of times) {
  await page.evaluate(() => { __B.on = false; }); while (at < t) { const from = Date.now(); await g.tick(2); cost.push(Date.now() - from); at = await page.evaluate((falls) => (falls ? __halny.frame.landedT : __co.SPOTKANIE.t), falls); if (++n > 2000) break; }
  if (o.blisko) await page.evaluate((way) => { const { rig: { camera }, world, view, frame } = __halny, f = frame, [ex, ey, ez, ax = 0.6, ay = 1] = way, z = f.fall?.z ?? 0; camera.position.set(f.x + ex, f.y + ey, z + ez); camera.fov = 34; camera.lookAt(f.x + ax, f.y + ay, z); camera.updateProjectionMatrix(); view.follow(camera, true); view.__real(world.scene, camera, 0.016); }, o.blisko === '1' ? [1.6, 1.6, 5.2] : String(o.blisko).split(',').map(Number));
  const file = `out/maskotka/${co}-${t}.png`; files.push(file); if (o.blisko) await page.screenshot({ path: file }); else await g.shot(file);
}
if (o.tasma) execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap((f) => ['-i', f]), '-filter_complex', `${files.map((_, i) => `[${i}]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${['0', 'w0', 'w0+w0'][i % 3]}_${Array.from({ length: Math.floor(i / 3) }, () => 'h0').join('+') || 0}`).join('|')}:fill=black`, '-update', '1', `out/maskotka/${co}-tasma.png`]);
console.log(g.errors.slice(0, 5).join('\n') || 'bez bledow', await page.evaluate(() => [__halny.jump.distance, __halny.mode, __co.SPOTKANIE.t].join(' ')), 'najdluzsze 2 kroki', cost.sort((a, b) => b - a).slice(0, 5).join(' ')); await g.close();
