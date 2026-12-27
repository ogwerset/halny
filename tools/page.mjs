// Gra w Chromium bez ekranu: wlasny serwer Vite, sztuczny czas i bot. FPS stad nic nie znaczy, bo rysuje procesor.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright'); // jest w srodowisku, nie w package.json
const file = (name) => fileURLToPath(new URL(name, import.meta.url));

export const args = () => Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((a) => { const [k, ...v] = a.trim().split(' '); return [k, v.join(' ') || true]; }));

export async function openGame({ save = null, width = 960, height = 540, scale = 1, touch = false, query = '', start = false } = {}) {
  const server = await createServer({ root: file('..'), logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
  await server.listen();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: touch, isMobile: touch }), page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  // samouczek ma za soba kazdy, kto nie sprawdza samouczka (lesson: false)
  await page.addInitScript((s) => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('halny-save-v1', JSON.stringify(s)); } }, save ? { v: 2, lesson: true, ...save } : { v: 4, lesson: true });
  await page.addInitScript({ path: file('clock.js') });
  // start: zostan na wyborze trybu, normalnie narzedzia wchodza od razu do menu jednego gracza
  const boot = async () => { await page.waitForFunction(() => window.__halny); await page.evaluate(() => window.__halny.ready.then(() => 0)); await page.addScriptTag({ path: file('bot.js') }); if (!start) await page.evaluate(() => document.querySelector('.start [data-do=one]')?.click()); };
  await page.goto(`http://localhost:${server.httpServer.address().port}/?test=1${query}`);
  await boot();
  const game = {
    page, errors,
    /** Klatki gry; until to tresc wyrazenia, w ktorym j = skok, m = tryb. */
    tick: (n = 1, until = null) => page.evaluate(([n, until]) => window.__tick(n, until && new Function('const j = __halny.jump, m = __halny.mode; return ' + until)), [n, until]),
    bot: (options = {}) => page.evaluate((o) => { if (window.__B) window.__B.on = false; window.__bot(o); }, options),
    click: (selector) => page.evaluate((s) => document.querySelector(s).click(), selector),
    /** Zielony przycisk w menu: trening, konkurs (comp) albo puchar (cup). */
    play: (tab = 'train') => page.evaluate((t) => { document.querySelector(`.menu [data-do=tryb][data-v=${t}]`).click(); document.querySelector('.menu [data-do=go]').click(); }, tab),
    async shot(path) { mkdirSync(dirname(path), { recursive: true }); await page.evaluate(() => window.__paint()); await page.screenshot({ path }); },
    async reload() { await page.reload(); await boot(); },
    async close() { await browser.close(); await server.close(); },
  };
  await game.tick(3);
  return game;
}
