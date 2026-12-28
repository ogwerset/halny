// Zrzuty do README, prosto z gry i w jakosci Ultra: node tools/readme.mjs [--co menu,sponsor,gigant,ladowanie,konkurs,wiatr,telefon,pokoj] [--out docs/zrzuty]. Pusc od nowa po kazdej zmianie wygladu. pokoj: prawdziwy serwer i sztuczni gracze, najpierw npm run build.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { args, openGame } from './page.mjs';
import { player } from './pokoj.mjs';
import { startServer } from './serwer.mjs';

const o = args(), out = o.out ?? 'docs/zrzuty', W = 1600; mkdirSync(out, { recursive: true });
const PC = { width: 1280, height: 720, scale: 2 }, TEL = { width: 390, height: 844, scale: 3, touch: true };
const open = (save = {}, size = PC) => openGame({ save: { v: 5, quality: 'ultra', step: 7, camera: 'side', name: 'Adam', best: { 'krucza-gran': 131.5, 'wielki-orlik': 231, 'budowa-dzokerek': 168 }, ...save }, ...size });
/** Zrzut w podwojnej gestosci, zmniejszony do JPG: gladkie krawedzie i maly plik. */
async function snap(g, name, wide = W, wait = 500) {
  await g.page.waitForTimeout(wait); await g.page.evaluate(() => window.__paint()); const png = await g.page.screenshot();
  const jpg = await g.page.evaluate(async ([src, w]) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = w; c.height = Math.round((w * im.height) / im.width); const k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.86); }, [`data:image/png;base64,${png.toString('base64')}`, wide]);
  writeFileSync(`${out}/${name}.jpg`, Buffer.from(jpg.split(',')[1], 'base64')); console.log(name);
}
const landed = "j.phase==='outrun'||j.phase==='crash'";
const SETS = {
  async menu() { const g = await open(); await g.tick(60); await snap(g, 'menu'); return g; },
  async sponsor() { const g = await open({ hill: 'budowa-dzokerek' }); await g.tick(60); await snap(g, 'sponsor'); return g; },
  async gigant() { const g = await open({ hill: 'koniec-swiata', camera: 'chase' }); await g.play(); await g.bot(); await g.tick(9000, "j.phase==='flight'&&j.x>j.hill.n*0.35"); await snap(g, 'gigant'); return g; },
  async ladowanie() { const g = await open({ hill: 'wielki-orlik' }); await g.play(); await g.bot(); await g.tick(9000, landed); await g.tick(24); await snap(g, 'ladowanie'); return g; },
  async konkurs() {
    const g = await open({ hill: 'wielki-orlik' }); await g.bot(); await g.play('comp'); await g.click('[data-do=next]'); await g.click('[data-do=next]'); await g.tick(20);
    await g.page.keyboard.down('Space'); await g.tick(60000, "m!=='watch'"); await g.page.keyboard.up('Space'); await g.tick(9000, "m==='play'&&j.phase==='flight'&&j.x>j.hill.n*0.7"); await snap(g, 'konkurs');
    await g.tick(9000, "m==='result'"); await g.tick(110); await snap(g, 'konkurs-wynik'); await g.click('[data-do=next]'); await g.page.keyboard.down('Space'); await g.tick(20000, "m==='table'"); await g.page.keyboard.up('Space'); await snap(g, 'tabela'); return g;
  },
  async wiatr() { const g = await open({ wind: { on: true, base: 0.5, gust: 0.6, tempo: 1, profile: [0, 0.6, 1.1, 0.2, -0.9], wild: { on: false } } }); await g.click('[data-do=wind]'); await g.tick(60); await snap(g, 'wiatr'); return g; },
  async telefon() { const g = await open({}, TEL); await g.tick(60); await snap(g, 'telefon-menu', 640); await g.play(); await g.bot({ land: 0.02 }); await g.tick(6000, "j.phase==='flight'&&j.x>j.hill.n*0.5"); await snap(g, 'telefon-lot', 640); await g.tick(6000, "document.querySelector('.laduj')"); await snap(g, 'telefon-ladowanie', 640); return g; },
  /** W czasie rzeczywistym, wiec rysuje tylko przy zrzucie. */
  async pokoj() {
    const { chromium } = createRequire(import.meta.url)('playwright'), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), server = await startServer({ port: 8797 }), errors = [];
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: PC.width, height: PC.height }, deviceScaleFactor: PC.scale }); page.on('pageerror', (e) => errors.push(e.message));
    const click = (sel) => page.evaluate((s) => document.querySelector(s).click(), sel), g = { page, errors, async close() { await browser.close(); server.stop(); } };
    await page.addInitScript((s) => localStorage.setItem('halny-save-v1', JSON.stringify(s)), { v: 5, quality: 'high', lesson: true, name: 'Adam', hill: 'wielki-orlik' });
    await page.goto(`${server.url}/?test=1`); await page.waitForFunction(() => window.__halny, null, { timeout: 60000 }); await page.evaluate(() => window.__halny.ready.then(() => 0));
    await page.evaluate(() => { const v = window.__halny.view, real = v.render; let last = null; v.render = (...x) => { last = x; }; window.__paint = () => last && real(...last); }); await page.addScriptTag({ path: fileURLToPath(new URL('bot.js', import.meta.url)) });
    await click('[data-do=many]'); await sleep(300); await click('[data-do=create]'); await page.waitForSelector('.pokoj', { timeout: 15000 });
    const code = await page.evaluate(() => window.__halny.flow.online.room.code); await page.evaluate(() => window.__halny.flow.online.net.send({ t: 'set', hill: 'wielki-orlik', seats: 6 }));
    for (let i = 0; i < 5; i++) await player(server.url, code, i); await page.waitForFunction(() => { const p = window.__halny.flow.online.room.people; return p.length === 6 && p.every((x) => x.ready); }, null, { timeout: 60000 }); await sleep(800); await snap(g, 'pokoj');
    await page.evaluate(() => window.__bot({ wait: 20, tau: 0.27 })); await click('.pokoj [data-do=start]');
    await page.waitForFunction(() => { const j = window.__halny.flow.jump; return j?.phase === 'flight' && j.x > j.hill.n * 0.3; }, null, { timeout: 90000 }); await snap(g, 'pokoj-lot', W, 0); return g;
  },
};
let bad = 0; for (const name of String(o.co ?? Object.keys(SETS).join()).split(',')) { const g = await SETS[name](); if (g.errors.length) { bad++; console.log(name, g.errors.slice(0, 3)); } await g.close(); }
process.exit(bad ? 1 : 0);
