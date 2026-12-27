// Ile pobiera sie, zanim widac menu, i co z tego jest najwieksze. Najpierw npm run build. node tools/waga.mjs [--komputer 1] [--ile 12]
// Potem ten sam start na zatkanym laczu: pelne tekstury (tools/male.py) maja wejsc dopiero na nastepnej belce, a nigdy w skoku. Powyzej 8 MB albo przy podmianie w skoku konczy sie bledem.
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { args } from './page.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), o = args(), LIMIT = 8, dist = fileURLToPath(new URL('../dist', import.meta.url)); let bad = 0;
const server = await preview({ logLevel: 'error', preview: { port: 0 } }), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (size) => { const page = await (await browser.newContext(size)).newPage(); page.on('pageerror', (e) => { bad++; console.log('BLAD', e.message); }); return page; };
const go = async (page) => { await page.goto(server.resolvedUrls.local[0] + '?test=1'); await page.waitForFunction(() => document.querySelector('#start').classList.contains('znika'), null, { timeout: 60000 }); };
{
  const page = await open(o.komputer ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), list = []; let sum = 0;
  page.on('requestfinished', (r) => { const path = new URL(r.url()).pathname, file = dist + (path === '/' ? '/index.html' : path); if (!existsSync(file)) return; const raw = readFileSync(file); list.push([(/\.(js|css|html|json)$/.test(file) ? gzipSync(raw) : raw).length / 1e6, path]); }); // tekst serwer sciska, reszta idzie bez zmian
  await go(page); const before = [...list]; for (const [mb] of before) sum += mb; if (sum > LIMIT) bad++;
  console.log(`do menu ${sum.toFixed(2)} MB w ${before.length} plikach, limit ${LIMIT}`); for (const [mb, path] of before.sort((a, b) => b[0] - a[0]).slice(0, +(o.ile ?? 12))) console.log(`  ${mb.toFixed(2)}  ${path}`);
  await page.close();
}
{
  const page = await open({ viewport: { width: 640, height: 360 } }), held = []; let hold = true; await page.route(/(swierki|kibice)(-normal)?\.webp/, async (r) => { if (hold) await new Promise((ok) => held.push(ok)); await r.continue(); });
  const wide = () => page.evaluate(() => { let most = 0; __halny.scene.traverse((m) => { for (const k of ['tColor', 'tNormal']) most = Math.max(most, m.material?.uniforms?.[k]?.value?.image?.width ?? 0); }); return most; });
  const check = async (want, what) => { const w = await wide(), ok = w === want; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'BLAD'} ${what}: ${w} px`); };
  await go(page); await check(1024, 'menu rusza z mniejszych'); await page.evaluate(() => document.querySelector('.start [data-do=one]').click()); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('.menu [data-do=go]').click()); await page.waitForTimeout(1500);
  hold = false; for (const ok of held) ok(); await page.waitForTimeout(5000); await check(1024, 'pelne juz sa, a na belce nic sie nie zmienia'); await page.keyboard.down('Space'); await page.waitForTimeout(3000); await page.keyboard.up('Space'); await page.waitForTimeout(2000); await check(1024, 'w skoku tez nie');
  await page.evaluate(() => __halny.train()); await page.waitForTimeout(2500); await check(2048, 'nastepna belka ma pelne');
}
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
