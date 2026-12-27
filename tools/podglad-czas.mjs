// Po jakim czasie od klikniecia w menu widac wybrana skocznie: najpierw zdjecie, potem prawdziwa. Zegar jest prawdziwy, karty graficznej nie ma, wiec liczy sie porownanie dwoch wersji, nie sekundy.
// node tools/podglad-czas.mjs [--root folder innej wersji gry] [--hills yukimine,monte-ceniza] [--telefon 1]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { args } from './page.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), o = args(), server = await createServer({ root: o.root ?? fileURLToPath(new URL('..', import.meta.url)), logLevel: 'error', server: { port: 0, hmr: false, watch: null } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: o.telefon ? { width: 195, height: 422 } : { width: 480, height: 270 } });
await page.addInitScript(() => localStorage.setItem('halny-save-v1', JSON.stringify({ v: 4, lesson: true, hill: 'krucza-gran', quality: 'low' }))); await page.goto(`http://localhost:${server.httpServer.address().port}/?test=1`); await page.waitForFunction(() => window.__halny); await page.evaluate(() => window.__halny.ready.then(() => 0)); await page.evaluate(() => document.querySelector('.start [data-do=one]')?.click()); await page.waitForTimeout(1500);
for (const id of String(o.hills ?? 'yukimine,monte-ceniza,przepasc').split(',')) {
  const r = await page.evaluate((id) => new Promise((done) => { const t0 = performance.now(), was = __halny.world; let photo = null, n = 0; document.querySelector(`.sk[data-v="${id}"]`).click(); const look = () => { n++; if (photo === null && document.querySelector('.podglad .stoi')) photo = performance.now() - t0; if (__halny.world !== was || performance.now() - t0 > 60000) done({ photo, real: performance.now() - t0, n }); else requestAnimationFrame(look); }; look(); }), id);
  console.log(id.padEnd(14), `zdjęcie ${r.photo === null ? 'brak' : `${(r.photo / 1000).toFixed(2)} s`}, prawdziwa ${(r.real / 1000).toFixed(1)} s, klatek ${r.n}`); await page.waitForTimeout(500);
}
await browser.close(); await server.close();
