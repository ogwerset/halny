// Arkusz figur arcade z kamery bocznej: node tools/figury.mjs --figures corkR,daffy --out out/figury.jpg [--cam side] [--hill przepasc] [--frames 6] [--chain 1: wszystkie w jednym skoku]
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { args, openGame } from './page.mjs';

const o = args(), list = (o.figures ?? 'back,left,heliR,corkR,rodeoL,fullR,daffy,spread,superman,grab').split(','), out = o.out ?? 'out/figury.jpg', frames = +(o.frames ?? 6), dir = `${out}.klatki`;
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); mkdirSync(dirname(out), { recursive: true });
const g = await openGame({ save: { hill: o.hill ?? 'przepasc', quality: 'high', camera: o.cam ?? 'side', streams: false, physics: 'arcade', zoom: 1.6 }, width: 640, height: 480 });
const jump = async () => { await g.page.evaluate(() => { __halny.setSeed(5); }); await g.click('[data-do=train]'); await g.tick(30); await g.bot({}); await g.tick(6000, "j.phase === 'flight' && j.airTime > 1"); };
await g.page.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important }' }); await jump(); let n = 0;
for (const kind of list) {
  if (await g.page.evaluate(() => __halny.jump.phase !== 'flight' || __halny.jump.height < 6)) { await g.page.evaluate(() => __halny.menu?.()); await g.tick(5); await jump(); }
  const [id, held] = kind.split('*'), time = await g.page.evaluate(async ([id, held]) => { const p = await import('/src/core/physics.js'), a = await import('/src/core/arcade.js'); p.trick(__halny.jump, id); if (held !== undefined) p.grab(__halny.jump); return a.TRICKS[id].time ?? 0.95; }, [id, held]);
  for (let i = 0; i < frames; i++) { await g.tick(Math.max(1, Math.round((time * 60) / frames))); await g.shot(`${dir}/${String(n++).padStart(3, '0')}.png`); }
  await g.tick(300, '!j.trick'); await g.tick(14);
}
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${dir}/%03d.png`, '-vf', `crop=250:230:90:0,tile=${frames}x${list.length}`, '-frames:v', '1', '-q:v', '4', out]); rmSync(dir, { recursive: true, force: true });
console.log(out, g.errors.slice(0, 3)); await g.close();
