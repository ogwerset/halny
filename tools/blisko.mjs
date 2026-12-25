// Zblizenia skoczka w prawdziwym skoku: node tools/blisko.mjs --set krok,buty [--out out/blisko] [--w 480] [--root inna kopia gry]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { args } from './page.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), o = args(), out = o.out ?? 'out/blisko';
const hips = [{ on: 'hips', az: 0, el: 5, size: 0.9, up: -0.1 }, { on: 'hips', az: 45, el: 5, size: 0.9, up: -0.1 }, { on: 'hips', az: 90, el: 5, size: 0.9, up: -0.1 }, { on: 'hips', az: 180, el: 10, size: 0.9, up: -0.1 }, { on: 'hips', az: 20, el: -35, size: 0.9, up: -0.1 }];
const boots = [{ on: 'foot_R', az: 90, el: 6, size: 0.55 }, { on: 'foot_R', az: 35, el: 20, size: 0.55 }, { on: 'foot_R', az: 150, el: 20, size: 0.55 }, { on: 'hand_R', az: 90, el: 6, size: 0.45 }, { on: 'head', az: 60, el: 6, size: 0.6 }];
const arms = [{ on: 'chest', az: 0, el: 4, size: 2, up: 0.2 }, { on: 'chest', az: 50, el: 4, size: 2, up: 0.2 }, { on: 'chest', az: 90, el: 4, size: 2, up: 0.2 }, { on: 'chest', az: 180, el: 4, size: 2, up: 0.2 }];
const torso = [0, 40, 90, 140, 180].map((az) => ({ on: 'chest', az, el: 6, size: 0.95, up: -0.08 }));
const whole = [0, 45, 90, 180].map((az) => ({ on: 'hips', az, el: 3, size: 2.1, up: 0.0 }));
export const SETS = {
  postac: { from: 'linia', times: [0.05, 2.6], views: whole }, postacLot: { from: 'prog', times: [-1, 2], views: whole },
  korpusLot: { from: 'prog', times: [-1, 0.5, 2], views: torso }, korpusZiemia: { from: 'ziemia', times: [-0.15, 0.1, 0.5], views: torso }, korpusRadosc: { from: 'linia', times: [0.65, 1.3], views: torso },
  krokLot: { from: 'prog', times: [0.5, 2], views: hips }, krokZiemia: { from: 'ziemia', times: [-0.15, 0.1, 0.6], views: hips }, krokDojazd: { from: 'belka', times: [0.02, 1.6], views: hips },
  buty: { from: 'prog', times: [-1, 2], views: boots }, butyZiemia: { from: 'ziemia', times: [0.05, 0.6], views: boots },
  rece: { from: 'linia', times: [0.25, 0.45, 0.65, 0.9, 1.3], views: arms }, receLadowanie: { from: 'ziemia', times: [-0.2, 0, 0.2, 0.5], views: arms },
  glowa: { from: 'linia', times: [0.05], views: [{ on: 'head', az: 0, el: 30, size: 0.5 }, { on: 'head', az: 40, el: 5, size: 0.5 }, { on: 'head', az: 90, el: 5, size: 0.5 }, { on: 'head', az: 180, el: 20, size: 0.5 }] },
  nogawka: { from: 'linia', times: [0.05], views: [{ on: 'foot_R', az: 0, el: 10, size: 0.45, up: 0.05 }, { on: 'foot_R', az: 45, el: 10, size: 0.45, up: 0.05 }, { on: 'foot_R', az: 90, el: 6, size: 0.45, up: 0.05 }, { on: 'foot_R', az: 180, el: 10, size: 0.45, up: 0.05 }] },
  belka: { from: 'belka', times: [0.02], views: arms },
};
const server = await createServer({ root: o.root ?? fileURLToPath(new URL('..', import.meta.url)), logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 2500, height: 2100 } });
page.on('pageerror', (e) => console.log('blad:', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('blad:', m.text().slice(0, 400)); });
await page.goto(`http://localhost:${server.httpServer.address().port}/tools/ruch.html`);
await page.waitForFunction(() => window.__ruch); await page.evaluate(() => window.__ruch.ready.then(() => 0));
mkdirSync(out, { recursive: true });
for (const name of String(o.set ?? 'krokLot').split(',')) {
  const size = o.w ? { w: +o.w, h: +o.w } : {};
  await page.evaluate((v) => window.__ruch.near(v), { ...SETS[name], ...size, ...(o.hill ? { hill: o.hill } : {}) });
  await page.locator('#c').screenshot({ path: `${out}/${name}${o.tag ?? ''}.png` }); console.log(name);
}
await browser.close(); await server.close();
