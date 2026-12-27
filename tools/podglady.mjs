// Zdjecia skoczni do menu, na caly ekran: node tools/podglady.mjs [id ...]. Bez listy robi wszystkie, w public/assets/podglady/<id>.webp i <id>-pion.webp (telefon).
// Ta sama kamera co tlo menu w chwili, gdy skocznia wchodzi na ekran, wiec zdjecie przechodzi w zywy obraz bez skoku. Po zmianie wygladu skoczni zrobic od nowa, razem z tools/miniatury.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BY_SIZE } from '../src/core/hills.js';
import { openGame } from './page.mjs';

const OUT = fileURLToPath(new URL('../public/assets/podglady/', import.meta.url)); mkdirSync(OUT, { recursive: true });
for (const [name, width, height] of [['', 1920, 864], ['-pion', 624, 1352]]) for (const id of process.argv.slice(2).length ? process.argv.slice(2) : BY_SIZE.map((h) => h.id)) {
  const g = await openGame({ save: { hill: id, quality: 'high' }, width, height }); await g.tick(20); await g.page.waitForTimeout(300); await g.page.addStyleTag({ content: '#screen,#hud,#tv,#toast{visibility:hidden!important}' }); await g.page.evaluate(() => { __halny.arrive(); window.__tick(1); window.__paint(); });
  const png = await g.page.screenshot(), webp = await g.page.evaluate(async (src) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/webp', 0.74); }, `data:image/png;base64,${png.toString('base64')}`);
  const data = Buffer.from(webp.split(',')[1], 'base64'); writeFileSync(`${OUT}${id}${name}.webp`, data); console.log(id + name, Math.round(data.length / 1024), 'kB', g.errors.slice(0, 2).join()); await g.close();
}
