// Samouczek w kadrach: trzy skoki z karta po kazdym i wyjasnienia na planszy wyniku. node tools/samouczek.mjs [--telefon 1] [--input key|mouse] [--off 0.05] [--out folder]
import { args, openGame } from './page.mjs';
const o = args(), out = o.out ?? 'out/samouczek', off = +(o.off ?? 0.05), g = await openGame({ save: { lesson: false, name: 'Ola' }, ...(o.telefon ? { width: 390, height: 844, scale: 2, touch: true } : { width: 1280, height: 720 }) }), { page } = g; let k = 0;
const shot = (name) => g.shot(`${out}/${String(++k).padStart(2, '0')}-${name}.png`), text = (sel) => page.evaluate((s) => document.querySelector(s)?.innerText.replace(/\s+/g, ' ') ?? '', sel);
await page.evaluate(() => { if (!matchMedia('(pointer: coarse)').matches) return; __halny.setQuality('medium'); __halny.view.setStep(2); });
await g.play();
for (let n = 1; n <= 3; n++) {
  await g.tick(3); await shot(`${n}-belka`); console.log(n, await text('.lekcja'), '|', await text('.hint'));
  await g.bot({ input: o.telefon ? 'key' : o.input ?? 'key', tau: 0.26 + (n === 1 ? off : 0), wait: 3 });
  await g.tick(3000, "j.phase==='inrun'&&j.u/Math.max(j.v,1)<0.5"); await shot(`${n}-rozbieg`); console.log('  ', await text('.hint'));
  await g.tick(3000, "j.phase==='flight'&&j.airTime>1.75"); await shot(`${n}-lot`); console.log('  ', await text('.hint'));
  if (n === 3) { await g.tick(3000, "j.phase==='outrun'||m==='result'||__halny.hudLand||j.y-j.hill.floor(j.x)<4"); await shot('3-ladowanie'); console.log('  ', await text('.hint')); }
  await g.tick(9000, "m==='result'"); await g.tick(30); await page.waitForTimeout(400); await shot(`${n}-karta`); console.log('  ', await text('#screen'));
  if (n < 3) await g.click('[data-do=next]');
}
for (const what of ['wiatr', 'noty', 'belka']) { const box = await page.locator(`[data-co=${what}]`).first().boundingBox(); if (!box) { console.log(what, 'NIE WIDAC'); continue; } await (o.telefon ? page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2) : page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)); await page.waitForTimeout(350); await shot(`wynik-${what}`); console.log(what, '|', await text('#toast')); }
await g.click('[data-do=next]'); await g.tick(2); console.log('dalej:', await page.evaluate(() => [__halny.mode, __halny.flow.lesson, JSON.parse(localStorage.getItem('halny-save-v1')).lesson, Object.keys(JSON.parse(localStorage.getItem('halny-save-v1')).best).length])); if (g.errors.length) console.log(g.errors.slice(0, 4)); await g.close(); process.exit(g.errors.length ? 1 : 0);
