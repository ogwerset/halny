// Film ruchu skoczka w zwolnionym tempie, taki sam jak powtorka w grze: node tools/film.mjs --set podejscie [--slow 0.1] [--az 90] [--size 2] [--out out/film] [--root sciezka do innej kopii gry]
// Zapisuje mp4 i arkusz klatek (co --every klatek). Zestawy sa w SETS.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { args } from './page.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), o = args(), out = o.out ?? 'out/film';
export const SETS = {
  podejscie: { from: 'ziemia', start: -0.55, end: 0.6, size: 2.3 },
  narty: { from: 'ziemia', start: -0.12, end: 0.3, size: 1.5, up: 0.15, ahead: 0.35 },
  dwieNogi: { from: 'ziemia', landing: 'parallel', start: -0.4, end: 0.6, size: 2.3 },
  przod: { from: 'upadek', bad: 'przod', start: -0.2, end: 2.4, slow: 0.25, size: 4.2 },
  tyl: { from: 'upadek', bad: 'tyl', start: -0.2, end: 2.6, slow: 0.25, size: 4.2 },
  bez: { from: 'ziemia', bad: 'bez', start: -0.3, end: 1.8, slow: 0.25, size: 4 },
  przewrotka: { from: 'upadek', bad: 'przewrotka', start: -0.3, end: 1.8, slow: 0.25, size: 4 },
  wybicie: { from: 'prog', start: -0.35, end: 0.8, slow: 0.2, size: 2.6 },
  lot: { from: 'prog', start: 0.2, end: 3.4, slow: 0.5, size: 2.6 },
};
const server = await createServer({ root: o.root ?? fileURLToPath(new URL('..', import.meta.url)), logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 1300, height: 800 } });
page.on('pageerror', (e) => console.log('blad:', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('blad:', m.text().slice(0, 400)); });
await page.goto(`http://localhost:${server.httpServer.address().port}/tools/ruch.html`);
await page.waitForFunction(() => window.__ruch); await page.evaluate(() => window.__ruch.ready.then(() => 0));
for (const name of String(o.set ?? 'podejscie').split(',')) {
  const extra = Object.fromEntries(['az', 'el', 'size', 'w', 'h', 'slow', 'start', 'end', 'up', 'ahead', 'at'].filter((k) => o[k]).map((k) => [k, +o[k]])), dir = `${out}/${name}${o.tag ?? ''}-klatki`;
  if (o.hill) extra.hill = o.hill; if (o.stay) extra.stay = true;
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const count = await page.evaluate((v) => window.__ruch.film(v), { ...SETS[name], ...extra });
  for (let i = 0; i < count; i += 10) (await page.evaluate((n) => Array.from({ length: n }, () => window.__ruch.shoot()), Math.min(10, count - i))).forEach((u, k) => writeFileSync(`${dir}/${String(i + k).padStart(4, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  const file = `${out}/${name}${o.tag ?? ''}`, every = +(o.every ?? Math.max(1, Math.round(count / 20)));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', `${dir}/%04d.jpg`, '-pix_fmt', 'yuv420p', '-crf', '20', `${file}.mp4`]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', `${dir}/%04d.jpg`, '-vf', `select=not(mod(n\\,${every})),scale=480:-1,tile=4x5`, '-frames:v', '1', `${file}.jpg`]);
  rmSync(dir, { recursive: true, force: true }); console.log(name, count, 'klatek');
}
await browser.close(); await server.close();
