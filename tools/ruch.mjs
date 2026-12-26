// Klatki ruchu skoczka do obejrzenia: npm run ruch -- --set ladowanie [--az 90] [--out out/ruch]. Zestawy sa w SETS.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { args } from './page.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), o = args(), out = o.out ?? 'out/ruch';
const span = (from, to, n) => Array.from({ length: n }, (_, i) => +(from + ((to - from) * i) / (n - 1)).toFixed(3));
export const SETS = {
  belka: { from: 'belka', times: [0.02, 0.2, 0.4, 0.6, 1.2], size: 2.4 },
  wiazanie: { from: 'prog', times: [-0.6, 1.4], size: 0.9, w: 900, h: 560, cols: 2, up: 0.2 },
  bok: { from: 'prog', times: [2.2], size: 2.7, w: 1400, h: 760, cols: 1 },
  najazd: { from: 'prog', times: [-0.6], size: 1.9, w: 900, h: 760, cols: 1 },
  wybicie: { from: 'prog', times: span(-0.3, 0.75, 15), size: 3 },
  lot: { from: 'prog', times: [0.6, 1.2, 1.8, 2.6, 3.2], size: 3 },
  ladowanie: { from: 'ziemia', times: span(-0.5, 0.62, 15), size: 3 },
  odjazd: { from: 'ziemia', times: [0.8, 1.2, 1.6, 2, 2.6, 3.4, 4.2, 5, 6, 7.5], size: 3 },
  dwieNogi: { from: 'ziemia', landing: 'parallel', times: span(-0.4, 1, 15), size: 3 },
  zWysoka: { from: 'ziemia', hill: 'koniec-swiata', blow: 'Walec na zeskoku', times: [-0.1, 0.03, 0.08, 0.14, 0.2, 0.28, 0.38, 0.5, 0.7, 1, 1.4, 1.9], size: 3, cols: 6 },
  zWysokaDwie: { from: 'ziemia', hill: 'koniec-swiata', blow: 'Walec na zeskoku', landing: 'parallel', times: [-0.1, 0.03, 0.08, 0.14, 0.2, 0.28, 0.38, 0.5, 0.7, 1, 1.4, 1.9], size: 3, cols: 6 },
  przod: { from: 'ziemia', bad: 'przod', times: [-0.8, -0.4, -0.1, 0.05, 0.15, 0.3, 0.45, 0.6, 0.9, 1.2, 1.6, 2, 2.6, 3.2, 4], size: 4.6 },
  tyl: { from: 'ziemia', bad: 'tyl', times: [-0.8, -0.4, -0.1, 0.05, 0.15, 0.3, 0.45, 0.6, 0.9, 1.2, 1.6, 2, 2.6, 3.2, 4], size: 4.6 },
  zPowietrza: { from: 'ziemia', bad: 'bez', times: span(0, 2.8, 15), size: 4 },
  przewrotka: { from: 'ziemia', bad: 'przewrotka', times: span(0.2, 4, 15), size: 4.6 },
};
const server = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 2100, height: 1100 } });
page.on('pageerror', (e) => console.log('blad:', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('blad:', m.text().slice(0, 400)); });
await page.goto(`http://localhost:${server.httpServer.address().port}/tools/ruch.html`);
await page.waitForFunction(() => window.__ruch); await page.evaluate(() => window.__ruch.ready.then(() => 0));
mkdirSync(out, { recursive: true });
for (const name of String(o.set ?? 'ladowanie').split(',')) {
  const extra = Object.fromEntries(['az', 'el', 'size', 'w', 'h', 'cols'].filter((k) => o[k]).map((k) => [k, +o[k]])), info = await page.evaluate((v) => window.__ruch.strip(v), { ...SETS[name], ...extra });
  await page.locator('#c').screenshot({ path: `${out}/${name}${o.az ? `-${o.az}` : ''}.png` });
  console.log(name, info.join(' | '));
}
await browser.close(); await server.close();
