// Ekran wczytywania na wolnym laczu: kiedy co pisze, gdzie stoi i jak dlugo. Najpierw npm run build. node tools/ladowanie.mjs [--mbit 12] [--cpu 4] [--out folder] [--komputer] [--dist inny/folder] [--zmiana yukimine]: po starcie wybiera te skocznie i od razu klika Skacz
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { args } from './page.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), o = args(), size = o.komputer ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const server = await preview({ logLevel: 'error', preview: { port: 0 }, ...(o.dist && { build: { outDir: o.dist } }) }), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await (await browser.newContext(size)).newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(() => {
  const log = window.__log = []; let was = ''; const read = () => { const s = document.querySelector('#start'); if (!s) return; const line = [s.querySelector('b')?.textContent, s.querySelector('i')?.textContent, s.querySelector('small')?.textContent].map((x) => x ?? '').join(' | '); if (line !== was) { was = line; log.push([performance.now(), line]); } if (s.classList.contains('znika') && !window.__koniec) { window.__koniec = performance.now(); } };
  new MutationObserver(read).observe(document, { subtree: true, childList: true, characterData: true, attributes: true }); let last = 0; window.__przerwy = []; const beat = (t) => { if (last && t - last > 400) window.__przerwy.push([last, t - last]); last = t; requestAnimationFrame(beat); }; requestAnimationFrame(beat);
});
const net = await page.context().newCDPSession(page); await net.send('Network.enable'); await net.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: ((o.mbit ?? 12) * 1e6) / 8, uploadThroughput: 1e6 }); if (o.cpu) await net.send('Emulation.setCPUThrottlingRate', { rate: +o.cpu });
await page.goto(server.resolvedUrls.local[0] + '?test=1', { waitUntil: 'commit' });
if (o.out) { mkdirSync(o.out, { recursive: true }); for (let i = 0; i < 25 && !(await page.evaluate(() => window.__koniec)); i++) { await page.screenshot({ path: `${o.out}/${String(i).padStart(2, '0')}.png` }).catch(() => {}); await new Promise((r) => setTimeout(r, 1500)); } }
const slow = await page.waitForFunction(() => window.__koniec, null, { timeout: +(o.czekaj ?? 45) * 1000 }).then(() => false, () => true); if (slow) console.log('NIE SKONCZYLO SIE');
if (o.zmiana) {
  await page.evaluate(() => { window.__koniec = -1; document.querySelector('[data-do=one]').click(); }); await page.waitForSelector(`.menu .sk[data-v="${o.zmiana}"]`, { state: 'attached' });
  await page.evaluate((id) => { window.__log.length = window.__przerwy.length = 0; document.querySelector(`.menu .sk[data-v="${id}"]`).click(); document.querySelector('.menu [data-do=go]').click(); }, o.zmiana); // zaslona staje w tej samej chwili, w ktorej gracz klika
  if (o.out) { await new Promise((r) => setTimeout(r, 1500)); await page.screenshot({ path: `${o.out}/zmiana.png` }); }
  await page.waitForFunction(() => document.querySelector('#start').classList.contains('znika') && (window.__koniec = performance.now()), null, { timeout: 40000 }).catch(() => console.log('NIE SKONCZYLO SIE')); if (o.out) await page.screenshot({ path: `${o.out}/po-zmianie.png` });
}
const { log, end, gaps } = await page.evaluate(() => ({ log: window.__log, end: window.__koniec ?? performance.now(), gaps: window.__przerwy }));
let worst = [0, '']; const list = log.filter(([t]) => t <= end); list.forEach(([t, line], i) => { const long = (list[i + 1]?.[0] ?? end) - t; if (long > worst[0]) worst = [long, line]; if (long > 700 || i % Math.ceil(list.length / 30) === 0 || list[i - 1]?.[1].split('|')[1] !== line.split('|')[1]) console.log(`${(t / 1000).toFixed(1).padStart(5)} s  ${line}${long > 700 ? `   stoi ${(long / 1000).toFixed(1)} s` : ''}`); });
console.log(`gotowe po ${(end / 1000).toFixed(1)} s, najdluzej bez zmiany ${(worst[0] / 1000).toFixed(1)} s przy: ${worst[1]}`); console.log('zablokowana strona:', gaps.filter(([t]) => t < end).map(([t, d]) => `${(t / 1000).toFixed(1)}: ${(d / 1000).toFixed(1)} s`).join(', ') || 'nigdy');
if (errors.length) console.log(errors); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
