// Upadek w grze klatka po klatce, z tej samej kamery co gracz: arkusz do out/upadek/<przypadek>.jpg.
// node tools/upadek.mjs [--case zwykly,kafar] [--camera side] [--every 9] [--n 16] [--w 480] [--from -6]     przypadki sa w CASES
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { openGame, args } from './page.mjs';
import { wildWind } from '../src/core/wind.js';

export const CASES = {
  zwykly: { hill: 'krucza-gran', bot: { air: true, land: -1 } }, glowa: { hill: 'krucza-gran', bot: { force: -1 } }, plecy: { hill: 'krucza-gran', bot: { force: 1, land: -1 } },
  kafar: { hill: 'krucza-gran', wind: 'Kafar', bot: {} }, bok: { hill: 'krucza-gran', wind: 'Taran z boku', bot: {} }, pralka: { hill: 'krucza-gran', wind: 'Pralka', bot: {} }, orkan: { hill: 'przepasc', wind: 'Orkan w plecy', bot: {} }, mamut: { hill: 'przepasc', bot: { force: -1 } },
};
const o = args(), n = +(o.n ?? 16), every = +(o.every ?? 9), w = +(o.w ?? 480), h = Math.round((w * 9) / 16), cols = +(o.cols ?? 4);
await Promise.all(String(o.case ?? 'zwykly,kafar').split(',').map(async (name) => {
  const c = CASES[name], dir = `out/upadek/${name}`, save = { hill: c.hill, quality: o.quality ?? 'high', camera: o.camera ?? 'side', ...(c.wind ? { wind: { on: true, ...wildWind(c.wind) } } : {}) }; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const game = await openGame({ save, width: w, height: h }), { page } = game; await page.evaluate((s) => __halny.setSeed(s), +(o.seed ?? 7));
  await game.play(); await game.tick(60); await game.bot(c.bot); await page.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)), .hud, .ui { visibility: hidden !important; }' }); await game.tick(9000, "j.fall && j.phase !== 'flight' || j.done"); await game.tick(Math.max(1, +(o.from ?? 1)));
  for (let i = 0; i < n; i++) { await page.evaluate(() => window.__paint()); writeFileSync(`${dir}/${String(i).padStart(3, '0')}.jpg`, await page.screenshot({ type: 'jpeg', quality: 88 })); await game.tick(every); }
  console.log(name, JSON.stringify(await page.evaluate(() => { const f = __halny.frame.fall; return f && { slam: +f.slam?.toFixed(1), torn: +(f.torn ?? 0).toFixed(1), breach: !!f.breach, tree: !!f.tree, free: f.free, broken: f.broken?.filter(Boolean).length }; })), game.errors.slice(0, 3)); await game.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', `${dir}/%03d.jpg`, '-vf', `tile=${cols}x${Math.ceil(n / cols)}`, '-frames:v', '1', `out/upadek/${name}${o.tag ?? ''}.jpg`]); rmSync(dir, { recursive: true, force: true });
}));
