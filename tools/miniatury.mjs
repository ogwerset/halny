// Zdjecia skoczni do paska w menu: node tools/miniatury.mjs [id ...]. Bez listy robi wszystkie, w src/game/ui/skocznie/<id>.jpg.
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BY_SIZE } from '../src/core/hills.js';
import { openGame } from './page.mjs';

const OUT = fileURLToPath(new URL('../src/game/ui/skocznie/', import.meta.url)), W = 288, H = 218; // 96x72 na ekranie telefonu x3
/** Kadr: srodek wycinka w % obrazu i ile razy jest wezszy od calego widoku. Na malych skoczniach skocznia zajmuje maly kawalek, na gigantach prawie caly. */
const CROP = { 'zajecza-gorka': [47, 42, 2.6], 'mglawy-zleb': [46, 38, 2.3], 'hutniczy-garb': [50, 40, 2.2], sorholm: [48, 45, 2.4], yukimine: [50, 48, 2.4], 'krucza-gran': [52, 52, 2.3], 'hala-serowina': [66, 66, 1.75], 'pig-squeal': [50, 50, 1.9], 'budowa-dzokerek': [74, 52, 1.75], 'monte-ceniza': [55, 52, 2.3], 'velika-senca': [50, 52, 2.1], 'wielki-orlik': [48, 52, 2], przepasc: [50, 40, 1.5], lodospad: [50, 45, 1.4], 'koniec-swiata': [52, 45, 1.4], stormvidda: [52, 62, 1.8], frostafell: [54, 56, 1.5], mossbury: [58, 72, 2.1] };

mkdirSync(OUT, { recursive: true });
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : BY_SIZE.map((h) => h.id)) {
  const g = await openGame({ save: { hill: id }, width: 1280, height: 720 }), [px, py, zoom] = CROP[id];
  await g.tick(40); await g.page.waitForTimeout(400); await g.page.addStyleTag({ content: '#screen,#hud,#tv,#toast{visibility:hidden!important}' }); await g.tick(3); await g.page.evaluate(() => window.__paint());
  const width = 1280 / zoom, height = width * H / W, png = await g.page.screenshot({ clip: { x: (1280 - width) * px / 100, y: (720 - height) * py / 100, width, height } });
  const jpg = await g.page.evaluate(async ([src, w, h]) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(im, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.8); }, [`data:image/png;base64,${png.toString('base64')}`, W, H]);
  writeFileSync(`${OUT}${id}.jpg`, Buffer.from(jpg.split(',')[1], 'base64')); console.log(id); await g.close();
}
