// Reakcje skoczka po skoku, kazda w szesciu chwilach: node tools/cieszynki.mjs [nazwy po przecinku] -> out/ruch/cieszynki.jpg. Kolumna to reakcja, wiersz to czas od linii upadku.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { MOODS } from '../src/game/jumper/moods.js';

const { chromium } = createRequire(import.meta.url)('playwright'), names = process.argv[2]?.split(',') ?? [...new Set(MOODS.flat())], times = [0.7, 1.1, 1.5, 2, 2.7, 3.3];
const server = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), logLevel: 'error', server: { port: 0, hmr: false, watch: null } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 2100, height: 1100 } });
page.on('pageerror', (e) => console.log('blad:', e.message));
await page.goto(`http://localhost:${server.httpServer.address().port}/tools/ruch.html`); await page.waitForFunction(() => window.__ruch); await page.evaluate(() => window.__ruch.ready.then(() => 0));
const url = await page.evaluate(([names, times]) => {
  const w = 230, h = 270, sheet = document.createElement('canvas'), g = sheet.getContext('2d'); sheet.width = w * names.length; sheet.height = h * times.length; g.font = '15px sans-serif';
  names.forEach((name, i) => { window.__ruch.near({ from: 'linia', times, views: [{ on: 'hips', az: 40, el: 5, size: 2.5, up: 0.05 }], w, h, mood: { name } }); g.drawImage(document.querySelector('#c'), i * w, 0, w, sheet.height); g.fillStyle = '#000'; g.fillText(name, i * w + 6, 18); });
  return sheet.toDataURL('image/jpeg', 0.9);
}, [names, times]);
mkdirSync('out/ruch', { recursive: true }); writeFileSync('out/ruch/cieszynki.jpg', Buffer.from(url.split(',')[1], 'base64')); await browser.close(); await server.close();
