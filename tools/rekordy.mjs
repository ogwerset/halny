// Rekordy wszystkich graczy na dwoch przegladarkach naraz: komputer i telefon w pionie. node tools/rekordy.mjs --out folder [--do tabela|lokalne]. Bez --do obie czesci. Najpierw npm run build.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { args } from './page.mjs';
import { startServer } from './serwer.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), o = args(), out = o.out ?? 'out/rekordy', sleep = (ms) => new Promise((r) => setTimeout(r, ms)), errors = []; let bad = 0;
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'ZLE ', name, more); if (!ok) bad++; };
mkdirSync(out, { recursive: true }); const server = await startServer({ port: +(o.port ?? 8799) }), HILL = 'zajecza-gorka';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
async function open(name, size, save) {
  const context = await browser.newContext(size), page = await context.newPage(); page.on('pageerror', (e) => errors.push(`${name}: ${e.stack?.slice(0, 400) ?? e.message}`));
  await page.addInitScript((s) => { if (!localStorage.getItem('halny-save-v1')) localStorage.setItem('halny-save-v1', JSON.stringify(s)); }, { v: 4, quality: 'low', hill: HILL, ...save });
  await page.goto(`${server.url}/?test=1`); await page.waitForFunction(() => window.__halny, null, { timeout: 60000 }); await page.evaluate(() => window.__halny.ready.then(() => 0));
  await page.evaluate(() => { const v = window.__halny.view, real = v.render; let last = null; v.render = (...x) => { last = x; }; window.__paint = () => last && real(...last); });
  await page.addScriptTag({ path: fileURLToPath(new URL('bot.js', import.meta.url)) }); return page;
}
let shots = 0; const shot = async (p, what) => { await p.evaluate(() => window.__paint()); await p.screenshot({ path: `${out}/${String(++shots).padStart(2, '0')}-${what}.png` }); };
const click = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel), text = (p, sel) => p.evaluate((s) => document.querySelector(s)?.innerText ?? '', sel);
const landed = async (p) => { await p.waitForFunction(() => window.__halny.flow.mode === 'result', null, { timeout: 45000 }); await p.waitForFunction(() => !/Sprawdzam/.test(document.querySelector('.swiat')?.innerText ?? ''), null, { timeout: 9000 }).catch(() => {}); return text(p, '.swiat'); };
/** Skok do skutku: bot czasem upada, a rekordem jest tylko ustany skok. */
async function jump(p) { for (let i = 0; i < 4; i++) { const said = await landed(p); if (said) return said; await click(p, '[data-do=next]'); } return ''; }
const table = async (p) => { await p.waitForFunction(() => !/Wczytuj/.test(document.querySelector('.rekordzisci')?.innerText ?? 'Wczytuj'), null, { timeout: 9000 }); return text(p, '.rekordzisci'); };
try {
  const pc = await open('komputer', { viewport: { width: 1440, height: 900 } }, { name: 'Adam', country: 'POL', assist: 0.1 }); await click(pc, '[data-do=one]'); await sleep(600);
  if (o.do !== 'lokalne') await tables(pc); if (o.do !== 'tabela') await locals(pc);
} catch (e) { console.log('BLAD', e.message ?? e); bad++; }
async function tables(pc) {
  const tel = await open('telefon', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, { name: 'Ty', country: 'SLO' }); await click(tel, '[data-do=one]');
  for (const p of [pc, tel]) { await p.waitForSelector('[data-do=records]'); await sleep(900); } await shot(pc, 'menu-komputer'); await shot(tel, 'menu-telefon');
  await click(tel, '[data-do=records]'); check('pusta tabela', /Nikt/.test(await table(tel))); await click(tel, '[data-do=back]');
  for (const p of [pc, tel]) { await click(p, '[data-do=go]'); await p.waitForFunction(() => window.__halny.flow.mode === 'play'); await p.evaluate(() => window.__bot({ wait: 90, tau: 0.27 })); }
  const [a, b] = await Promise.all([jump(pc), jump(tel)]); check('skok z komputera w tabeli', /miejsce/.test(a), a); check('skok z telefonu w tabeli', /miejsce/.test(b), b); await shot(pc, 'wynik-komputer'); await shot(tel, 'wynik-telefon');
  for (const p of [pc, tel]) { await click(p, '[data-do=menu]'); await p.waitForSelector('[data-do=records]'); await click(p, '[data-do=records]'); } const [ta, tb] = [await table(pc), await table(tel)];
  check('rekord z komputera widac na telefonie', /Adam/.test(tb), tb.replace(/\n/g, ' ')); check('rekord z telefonu widac na komputerze', /Gracz/.test(ta)); await shot(pc, 'rekordy-komputer'); await shot(tel, 'rekordy-telefon');
  await tel.evaluate(() => { const i = document.querySelector('#imie'); i.value = 'Kuba'; i.dispatchEvent(new Event('change')); }); await sleep(900); check('podpis zmienia imie w tabeli', /Kuba/.test(await table(tel))); await click(tel, '[data-do=set-control]'); await sleep(200); check('trudne sterowanie ma osobna tabele', /Nikt/.test(await table(tel)));
}
/** Te same skoki, ale w warunkach, ktore zostaja tylko u gracza. */
async function locals(pc) {
  const local = async (change) => { await pc.evaluate((c) => { const s = JSON.parse(localStorage.getItem('halny-save-v1')); for (const [k, v] of Object.entries(c)) s[k] = k === 'wind' ? { ...s.wind, ...v } : v; Object.assign(window.__halny.save, s); }, change); await pc.evaluate((h) => { window.__halny.flow.menu(); window.__halny.flow.trainOn(h); window.__bot({ wait: 90, tau: 0.27 }); }, HILL); return jump(pc); };
  check('arcade zostaje u gracza', /arcade/.test(await local({ physics: 'arcade' }))); const own = await local({ physics: 'normal', wind: { on: true, base: 1 } }); check('wlasny wiatr zostaje u gracza', /Własny wiatr/.test(own), own); await shot(pc, 'wynik-wlasny-wiatr');
  { let lost = 0; await pc.evaluate(() => window.__halny.flow.menu()); await sleep(1500); await pc.route('**/api/skok/koniec', (r) => (lost++ ? r.continue() : r.fetch().then(() => r.abort()))); const back = await local({ wind: { on: false } }); check('zgubiona odpowiedz: gra pyta drugi raz i rekord zostaje', /tabeli/.test(back) && lost === 2, `${back} (${lost})`); await pc.unroute('**/api/skok/koniec'); }
  await pc.route('**/api/**', (r) => r.abort()); const off = await local({ wind: { on: false } }); check('bez sieci gra skacze dalej', /połączenia/.test(off), off); await pc.unroute('**/api/**');
  await pc.evaluate(() => window.__halny.flow.menu()); await sleep(800); await pc.evaluate((h) => { window.__halny.flow.trainOn(h); window.__bot({ wait: 90, tau: 0.27 }); }, HILL); await pc.waitForFunction(() => window.__halny.flow.jump?.phase === 'flight', null, { timeout: 20000 });
  await pc.evaluate(() => window.__halny.flow.act('pause')); await sleep(1500); const at = await pc.evaluate(() => window.__halny.flow.jump.t); await sleep(500); check('pauza zatrzymuje skok na rekord', at === await pc.evaluate(() => window.__halny.flow.jump.t)); await click(pc, '[data-do=resume]'); await sleep(250); const then = await pc.evaluate(() => window.__halny.flow.jump.t); check('po pauzie skok idzie dalej od tego samego miejsca', then > at && then < at + 0.8, `${at.toFixed(2)} -> ${then.toFixed(2)}`); const paused = await landed(pc); check('skok z pauza zostaje u gracza', paused === '' || /pauzą/.test(paused), paused);
}
if (errors.length) { console.log(errors.slice(0, 5).join('\n')); bad++; } await browser.close(); server.stop(); process.exit(bad ? 1 : 0);
