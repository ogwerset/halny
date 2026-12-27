// Dwie przegladarki w jednym pokoju po kolei (wszyscy naraz: naraz.mjs), w czasie rzeczywistym i na prawdziwym serwerze: komputer i telefon w pionie. node tools/dwoje.mjs --out folder [--seats 4] [--hill zajecza-gorka] [--bots 0] [--wind 1]
// Najpierw npm run build. Rysuje tylko przy zrzutach, bo bez karty graficznej obraz nie zdazylby za zegarem.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { args } from './page.mjs';
import { player } from './pokoj.mjs';
import { startServer } from './serwer.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), o = args(), out = o.out === undefined ? 'out/dwoje' : o.out, port = +(o.port ?? 8793), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), began = Date.now(), stamp = () => `${((Date.now() - began) / 1000).toFixed(1).padStart(5)} s`;
mkdirSync(out, { recursive: true }); const server = await startServer({ port }), errors = [], pages = {};
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
async function open(name, size, save, query = '') {
  const context = await browser.newContext({ ...size, permissions: ['clipboard-read', 'clipboard-write'] }), page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.stack?.slice(0, 500) ?? e.message}`)); page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|swiftshader/i.test(m.text())) errors.push(`${name}: ${m.text().slice(0, 300)}`); });
  await page.addInitScript((s) => { if (!localStorage.getItem('halny-save-v1')) localStorage.setItem('halny-save-v1', JSON.stringify(s)); }, { v: 4, quality: 'low', ...save });
  await page.goto(`${server.url}/?test=1${query}`); await page.waitForFunction(() => window.__halny, null, { timeout: 60000 }); await page.evaluate(() => window.__halny.ready.then(() => 0));
  await page.evaluate(() => { const v = window.__halny.view, real = v.render; let last = null; v.render = (...x) => { last = x; }; window.__paint = () => last && real(...last); window.__fps = 0; const count = () => { window.__fps++; requestAnimationFrame(count); }; requestAnimationFrame(count); });
  await page.addScriptTag({ path: fileURLToPath(new URL('bot.js', import.meta.url)) }); return (pages[name] = page);
}
let shots = 0; const shot = async (name, what) => { const p = pages[name]; await p.evaluate(() => window.__paint()); await p.screenshot({ path: `${out}/${String(++shots).padStart(2, '0')}-${what}-${name}.png` }); };
const state = (p) => p.evaluate(() => { const { flow } = window.__halny, r = flow.online.room; return { mode: flow.mode, stage: r?.stage, slot: `${r?.round}:${r?.index}`, mine: r?.order[r.index] === flow.online.me, phase: flow.jump?.phase, x: flow.jump?.x, t: flow.jump?.t, text: document.querySelector('#screen').innerText.slice(0, 160) }; });
const click = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
try {
  const pc = await open('komputer', { viewport: { width: 1440, height: 900 } }, { name: 'Adam', country: 'POL', ghost: true, ...(o.wind ? { wind: { on: true, base: 1.5 } } : {}) }); await shot('komputer', 'start');
  await click(pc, '[data-do=many]'); await sleep(300); await shot('komputer', 'wejscie'); await click(pc, '[data-do=create]'); await pc.waitForSelector('.pokoj', { timeout: 15000 });
  const code = await pc.evaluate(() => window.__halny.flow.online.room.code); console.log(stamp(), 'pokoj', code);
  await pc.evaluate(([hill, seats, wind]) => { const n = window.__halny.flow.online.net; n.send({ t: 'set', hill, seats, mode: 'turns', ...(wind ? { wind: { base: 1.5, gust: 0.4 } } : {}) }); }, [o.hill ?? 'zajecza-gorka', +(o.seats ?? 4), !!o.wind]);
  const tel = await open('telefon', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, { name: 'Kuba', country: 'SLO', suit: '#1f4fa8', helmet: '#1f4fa8', ghost: true }, `&pokoj=${code}`);
  await sleep(700); await shot('telefon', 'zaproszenie'); await click(tel, '[data-do=enter]'); await tel.waitForSelector('.pokoj', { timeout: 15000 }); const bots = []; for (let i = 0; i < +(o.bots ?? 0); i++) bots.push(await player(server.url, code, i + 2));
  await pc.waitForFunction(() => window.__halny.flow.online.room.people.every((p) => p.ready), null, { timeout: 60000 }); await sleep(400); await shot('komputer', 'pokoj'); await shot('telefon', 'pokoj'); if (o.do === 'pokoj') throw 0;
  for (const p of [pc, tel]) await p.evaluate(() => window.__bot({ wait: 90, tau: 0.27 })); await click(pc, '.pokoj [data-do=start]'); let was = '', gap = [], results = 0; const taken = new Set(), once = async (what, name) => { if (taken.has(what + name)) return; taken.add(what + name); await shot(name, what); };
  for (let i = 0; i < 1600; i++) {
    await sleep(100); const [a, b] = await Promise.all([state(pc), state(tel)]), now = `${a.stage} ${a.slot}`;
    const [who, by] = a.mine ? [a, b] : [b, a]; if (a.stage === 'air' && who.phase === 'flight' && by.phase === 'flight') gap.push(who.t - by.t);
    // belka z wybierakiem ducha, duch w locie, reakcje przy ogladaniu
    const mine = a.mine ? 'komputer' : b.mine ? 'telefon' : null, other = mine === 'komputer' ? 'telefon' : 'komputer', round2 = a.slot?.startsWith('2'), ghost = mine && await pages[mine].evaluate(() => { const { flow } = window.__halny; return flow.mode === 'play' && flow.ghost.on; });
    if (mine && who.mode === 'play' && who.phase === 'gate' && round2) await once('belka-duch', mine); if (ghost && who.phase === 'flight' && who.t > 0) { const air = await pages[mine].evaluate(() => window.__halny.jump.airTime); if (air > 0.9) await once('duch', mine); if (air > 1.9) await once('duch-dalej', mine); }
    if (mine && by.mode === 'watch' && by.phase === 'flight') { if (!taken.has(`reakcja${other}`)) { await pages[other].evaluate(() => document.querySelector('.reakcje [data-cheer=trabka]').click?.() ?? 0); await pages[other].evaluate(() => window.__halny.flow.act('cheer', 'trabka')); await sleep(150); } await once('reakcja', other); }
    if (now !== was) { was = now; console.log(stamp(), now, '| komputer', a.mode, a.phase ?? '', '| telefon', b.mode, b.phase ?? ''); if (['list', 'half'].includes(a.stage)) { await sleep(500); await shot('komputer', a.stage); await shot('telefon', a.stage); if (pages.widz) await shot('widz', a.stage); } if (a.stage === 'verdict' && results++ < 2) { await sleep(3300); await shot('komputer', 'wynik'); await shot('telefon', 'wynik'); } if (a.stage === 'done') break; }
    if (o.widz && a.stage === 'air' && !taken.has('widz')) { taken.add('widz'); (async () => { const w = await open('widz', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, { name: 'Ola', country: 'POL' }, `&pokoj=${code}`); await sleep(700); await shot('widz', 'zaproszenie'); await click(w, '[data-do=enter]'); await sleep(2500); await shot('widz', 'wszedl'); })().catch((e) => errors.push(`widz: ${e.message}`)); } // spozniony: wchodzi w trakcie i oglada
    if (pages.widz && !taken.has('widz-lotwidz')) { const w = await state(pages.widz).catch(() => null); if (w?.mode === 'watch' && w.phase === 'flight') await once('widz-lot', 'widz'); }
    if (a.stage === 'air' && gap.length === 8) { await shot('komputer', 'lot'); await shot('telefon', 'lot'); }
    if (errors.length > 5) break;
  }
  await sleep(1200); await shot('komputer', 'podium'); await shot('telefon', 'podium'); if (pages.widz) await shot('widz', 'podium'); for (const p of [pc, tel]) await click(p, '#screen [data-do=next]'); await sleep(500); await shot('komputer', 'wyniki'); await shot('telefon', 'wyniki');
  const [ta, tb] = await Promise.all([pc, tel].map((p) => p.evaluate(() => JSON.stringify(window.__halny.flow.online.room.entries.map((e) => [e.name, e.total, e.jumps.map((j) => [j.distance, j.void ?? j.fall])]))))); gap = gap.filter((g) => Number.isFinite(g));
  console.log(stamp(), 'tabela taka sama:', ta === tb, ta); console.log(`obraz cudzego skoku jest za skoczkiem o ${(gap.reduce((s, g) => s + g, 0) / gap.length).toFixed(2)} s, najwiecej ${Math.max(...gap).toFixed(2)} s (${gap.length} pomiarow)`);
  if (!o.wind) { await sleep(1500); const t = await (await fetch(`${server.url}/api/rekordy/${o.hill ?? 'zajecza-gorka'}/simple`)).json(), _ = t.rows ? 0 : console.log('rekordy:', JSON.stringify(t)), stood = JSON.parse(ta).filter(([n, , j]) => ['Adam', 'Kuba'].includes(n) && j.some(([, f]) => !f)), best = ([n, , j]) => Math.max(...j.filter(([, f]) => !f).map(([d]) => d)) === t.rows.find((r) => r.name === n)?.distance; if (t.rows) console.log('skoki z pokoju w tabeli rekordow:', stood.every(best), t.rows.map((r) => `${r.name} ${r.distance}`).join(', ')); if (t.rows && !stood.every(best)) process.exitCode = 1; }
  console.log('klatek na s:', ...(await Promise.all([pc, tel].map((p) => p.evaluate(() => Math.round(window.__fps / (performance.now() / 1000))))))); if (ta !== tb) process.exitCode = 1;
} catch (e) { if (e !== 0) { console.log('BLAD', e.message ?? e); for (const [n] of Object.entries(pages)) await shot(n, 'blad').catch(() => {}); process.exitCode = 1; } }
if (errors.length) { console.log(errors.slice(0, 6).join('\n')); process.exitCode = 1; } await browser.close(); server.stop(); process.exit();
