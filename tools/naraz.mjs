// Wszyscy naraz, w czasie rzeczywistym i na prawdziwym serwerze: komputer, telefon w pionie, sztuczni gracze i komputer na wolnych miejscach. node tools/naraz.mjs --out folder [--seats 8] [--bots 4] [--hill zajecza-gorka] [--widz 1] [--wind 1: wlasny wiatr, wtedy skoki nie ida do rekordow, wiec tak sprawdza sie zywa strone: HALNY_URL=https://halny.smakuwa.com] [--rewanz 1: gra jeszcze poczatek nastepnego konkursu] [--kadry belka,lot1: tylko te chwile, bo kazdy zrzut na chwile zatrzymuje gre]
// Najpierw npm run build. Rysuje tylko przy zrzutach. Konczy sie bledem, gdy tabele sa rozne, podpisy na siebie zachodza, ktos nie skoczyl albo strona zglosila blad.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { args } from './page.mjs';
import { player } from './pokoj.mjs';
import { startServer } from './serwer.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), o = args(), out = o.out ?? 'out/naraz', sleep = (ms) => new Promise((r) => setTimeout(r, ms)), began = Date.now(), stamp = () => `${((Date.now() - began) / 1000).toFixed(1).padStart(5)} s`;
mkdirSync(out, { recursive: true }); const server = await startServer({ port: +(o.port ?? 8795) }), errors = [], P = {}; let bad = 0;
const check = (name, ok, more = '') => { console.log(stamp(), ok ? 'ok  ' : 'ZLE ', name, more); if (!ok) bad++; };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
async function open(name, size, save, query = '') {
  const context = await browser.newContext(size), page = await context.newPage(); page.on('pageerror', (e) => errors.push(`${name}: ${e.stack?.slice(0, 500) ?? e.message}`)); page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|swiftshader/i.test(m.text())) errors.push(`${name}: ${m.text().slice(0, 300)}`); });
  await page.addInitScript((s) => { if (!localStorage.getItem('halny-save-v1')) localStorage.setItem('halny-save-v1', JSON.stringify(s)); }, { v: 5, quality: 'low', lesson: true, ...save });
  await page.goto(`${server.url}/?test=1${query}`); await page.waitForFunction(() => window.__halny, null, { timeout: 60000 }); await page.evaluate(() => window.__halny.ready.then(() => 0));
  // rysuje sie tylko przy zrzucie, a przy okazji kazda klatka zapisuje, kogo widac i czy podpisy na siebie nie zachodza
  await page.evaluate(() => {
    const { view, flow } = window.__halny, real = view.render; let last = null; window.__log = { most: 0, full: 0, tags: 0, clash: 0, frames: 0, ms: 0, worst: 0 }; window.__paint = () => last && real(...last);
    view.render = (...x) => { last = x; const L = window.__log, crowd = flow.ghost.crowd; L.frames++; if (!crowd) return; const seen = crowd.list.filter((g) => g.body?.root.visible || g.flag.dot.visible); L.most = Math.max(L.most, seen.length); L.full = Math.max(L.full, seen.filter((g) => g.body?.root.visible).length); const cam = x[1], tags = seen.filter((g) => g.flag.tag.visible).map(({ flag }) => { const p = flag.tag.getWorldPosition(flag.tag.position.clone()).project(cam), P = cam.projectionMatrix.elements; return { x: p.x, y: p.y, w: flag.tag.scale.x * P[0] * flag.wide, h: flag.tag.scale.y * P[5] }; }); L.tags = Math.max(L.tags, tags.length);
      tags.forEach((a, i) => tags.slice(i + 1).forEach((b) => { if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1e-3 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 - 1e-3) L.clash++; })); };
    const up = flow.ghost.update; flow.ghost.update = (...a) => { const t = performance.now(); up(...a); const ms = performance.now() - t; window.__log.ms += ms; window.__log.worst = Math.max(window.__log.worst, ms); };
  });
  await page.addScriptTag({ path: fileURLToPath(new URL('bot.js', import.meta.url)) }); return (P[name] = page);
}
const want = o.kadry ? String(o.kadry).split(',') : null; let shots = 0; const shot = async (name, what) => { const p = P[name]; await p.evaluate(() => window.__paint()); await p.screenshot({ path: `${out}/${String(++shots).padStart(2, '0')}-${what}-${name}.png` }); };
const state = (p) => p.evaluate(() => { const { flow } = window.__halny, r = flow.online.room, j = flow.jump; return { mode: flow.mode, stage: r?.stage, round: r?.round, phase: j?.phase, call: flow.call?.what, air: j?.airTime ?? 0, landed: j?.landedT ?? 0, seen: flow.ghost.crowd?.list.filter((g) => g.on > 0.01).length ?? 0 }; });
const click = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
try {
  const pc = await open('komputer', { viewport: { width: 1440, height: 900 } }, { name: 'Adam' }); await click(pc, '[data-do=many]'); await sleep(200); await click(pc, '[data-do=create]'); await pc.waitForSelector('.pokoj', { timeout: 15000 });
  const code = await pc.evaluate(() => window.__halny.flow.online.room.code), hill = o.hill ?? 'zajecza-gorka', seats = +(o.seats ?? 8), bots = []; await pc.evaluate(([hill, seats, wind]) => window.__halny.flow.online.net.send({ t: 'set', hill, seats, ...(wind ? { wind: { base: 1.5, gust: 0.4 } } : {}) }), [hill, seats, !!o.wind]); if (o.wind) { await sleep(1000); const wind = await pc.evaluate(() => window.__halny.flow.online.room.wind); if (!wind) throw new Error('wlasny wiatr nie wszedl, a skoki trafilyby do rekordow'); console.log('wiatr', JSON.stringify(wind)); }
  const tel = await open('telefon', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, { name: 'Kuba', country: 'SLO', suit: '#1f4fa8', helmet: '#1f4fa8' }, `&pokoj=${code}`); await click(tel, '[data-do=enter]'); await tel.waitForSelector('.pokoj', { timeout: 15000 });
  for (let i = 0; i < +(o.bots ?? 4); i++) bots.push(await player(server.url, code, i + 2)); await pc.waitForFunction(() => window.__halny.flow.online.room.people.every((p) => p.ready), null, { timeout: 60000 }); await sleep(300); if (!want) { await shot('komputer', 'pokoj'); await shot('telefon', 'pokoj'); }
  for (const p of [pc, tel]) await p.evaluate(() => window.__bot({ wait: 90, tau: 0.27 })); const from = Date.now(); await click(pc, '.pokoj [data-do=start]'); const taken = new Set(), once = async (what, name) => { const k = what + name; if (taken.has(k) || (want && !want.includes(what))) return; taken.add(k); await shot(name, what); }; let was = '';
  for (let i = 0; i < 2400; i++) {
    await sleep(50); const list = await Promise.all(Object.entries(P).map(async ([n, p]) => [n, await state(p).catch(() => ({}))])), a = list[0][1], r = a.round;
    if (`${a.stage} ${r}` !== was) { was = `${a.stage} ${r}`; console.log(stamp(), was, list.map(([n, s]) => `| ${n} ${s.mode} ${s.phase ?? ''}`).join(' ')); if (a.stage === 'done') { check('czas konkursu', true, `${((Date.now() - from) / 1000).toFixed(0)} s, ${seats} miejsc`); break; } }
    for (const [n, s] of list) {
      if (['list', 'half'].includes(s.stage)) await once(s.stage, n); if (s.stage === 'race' && s.mode === 'play' && s.phase === 'gate' && r === 1) await once('belka', n); if (s.call && r === 1) await once(s.call, n);
      if (s.phase === 'flight' && s.stage === 'race') { if (s.air > 0.9) await once(`lot${r}`, n); if (s.air > 2) await once(`dalej${r}`, n); } if (s.phase === 'outrun' && s.landed > 0.2 && s.mode === 'play') await once(`ladowanie${r}`, n);
      if (s.mode === 'result' && s.stage === 'race') await once(`karta${r}`, n); if (s.stage === 'notes') await once(`noty${r}`, n);
    }
    if (o.widz && ['list', 'race'].includes(a.stage) && !P.widz && !taken.has('widz')) { taken.add('widz'); open('widz', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, { name: 'Ola' }, `&pokoj=${code}`).then(async (w) => { await click(w, '[data-do=enter]'); await w.evaluate(() => { const seen = window.__seen = [], f = window.__halny.flow, t0 = performance.now(); setInterval(() => { const r = f.online?.room; if (!r) return; const s = `${r.stage} ${r.round} ${f.mode} ${f.jump?.phase ?? ''}`; if (seen.at(-1)?.s !== s) seen.push({ s, t: Math.round((performance.now() - t0) / 100) / 10 }); }, 100); }); }).catch((e) => errors.push(`widz: ${e.message}`)); }
    if (errors.length > 5) break;
  }
  await sleep(700); for (const n of Object.keys(P)) await shot(n, 'podium');
  if (o.rewanz) { // podium, zmiana skoczni i nastepny konkurs bez poczekalni; --rewanz 1
    const told = await tel.evaluate(() => document.querySelector('.tabela .dim').textContent), was = await pc.evaluate(() => window.__halny.flow.online.room.next); check('odliczanie na podium', /Następny konkurs/.test(told), told); await pc.click('.tabela [data-do=hill]'); await sleep(500); const next = await tel.evaluate(() => window.__halny.flow.online.room.next); check('gospodarz zmienil skocznie, widac to u innych', next !== was, await tel.evaluate(() => document.querySelector('.tabela .dim').textContent));
    await pc.setViewportSize({ width: 390, height: 844 }); await sleep(300); await shot('komputer', 'gospodarz-w-pionie'); await pc.setViewportSize({ width: 1440, height: 900 });
    await pc.click('.tabela [data-do=next]'); await sleep(500); await shot('komputer', 'wyniki'); await pc.waitForFunction(() => window.__halny.flow.online.room.stage === 'list', null, { timeout: 40000 }); const from = Date.now(); for (const n of Object.keys(P)) await P[n].waitForFunction(() => window.__halny.flow.online.room.stage === 'race' && window.__halny.flow.mode === 'play', null, { timeout: 40000 }).then(() => check(`${n}: siedzi na belce nastepnego konkursu`, true, `${((Date.now() - from) / 1000).toFixed(1)} s po podium`), () => check(`${n}: siedzi na belce nastepnego konkursu`, false)); for (const n of Object.keys(P)) await shot(n, 'rewanz');
    if (P.widz) { const seen = await P.widz.evaluate(() => window.__seen ?? []); check('widz ogladal lot', seen.some((x) => /^(race|notes) \d watch (flight|landing|outrun)/.test(x.s)), seen.map((x) => `${x.t}: ${x.s}`).join(' | ')); }
    check('widz dostal miejsce', !P.widz || await P.widz.evaluate(() => window.__halny.flow.online.room.entries.some((e) => e.id === window.__halny.flow.online.me)));
  }
  const tables = o.rewanz ? null : await Promise.all(Object.values(P).map((p) => p.evaluate(() => JSON.stringify(window.__halny.flow.online.room.entries.map((e) => [e.name, e.total, e.jumps.map((j) => [j.distance, j.void ?? j.fall])]))))); if (tables) check('tabela ta sama u wszystkich', new Set([...tables, ...bots.map((b) => JSON.stringify(b.room.entries.map((e) => [e.name, e.total, e.jumps.map((j) => [j.distance, j.void ?? j.fall])])))]).size === 1, tables[0]);
  if (tables) check('kazdy oddal dwa skoki', JSON.parse(tables[0]).every(([, , j]) => j.length === 2 && j.every(([, v]) => !['late', 'quit', 'gone', 'bad', 'slow'].includes(v))));
  for (const [n, p] of Object.entries(P)) { const L = await p.evaluate(() => window.__log); check(`${n}: duchy i podpisy`, L.most > 0 && L.full > 0 && L.full <= 2 && L.clash === 0, `naraz widac ${L.most} rywali, w tym cialem ${L.full}, i ${L.tags} podpisow, zachodzacych par ${L.clash}, liczenie duchow ${(L.ms / L.frames).toFixed(2)} ms na klatke, najdluzej ${L.worst.toFixed(0)} ms, klatek ${L.frames}`); }
} catch (e) { console.log('BLAD', e.message ?? e); for (const n of Object.keys(P)) await shot(n, 'blad').catch(() => {}); bad++; }
if (errors.length) { console.log(errors.slice(0, 6).join('\n')); bad++; } await browser.close(); server.stop(); process.exit(bad ? 1 : 0);
