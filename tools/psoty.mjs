// Pokoj w klopotach, na prawdziwym serwerze: zerwanie w locie, odswiezenie strony, wyjscie gospodarza, wlasny wiatr i pytanie o wyjscie. node tools/psoty.mjs --out folder. Najpierw npm run build.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { args } from './page.mjs';
import { player } from './pokoj.mjs';
import { startServer } from './serwer.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), o = args(), out = o.out ?? 'out/psoty', sleep = (ms) => new Promise((r) => setTimeout(r, ms)), errors = []; mkdirSync(out, { recursive: true });
const server = await startServer({ port: +(o.port ?? 8795) }), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0, shots = 0;
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, permissions: ['clipboard-read', 'clipboard-write'] }), page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.stack?.slice(0, 400) ?? e.message));
await page.addInitScript(() => { if (!localStorage.getItem('halny-save-v1')) localStorage.setItem('halny-save-v1', JSON.stringify({ v: 4, quality: 'low', name: 'Adam', wind: { on: false, base: 2.5 } })); });
const boot = async () => { await page.waitForFunction(() => window.__halny, null, { timeout: 60000 }); await page.evaluate(() => window.__halny.ready.then(() => 0)); await page.evaluate(() => { const v = window.__halny.view, real = v.render; let last = null; v.render = (...x) => { last = x; }; window.__paint = () => last && real(...last); }); await page.addScriptTag({ path: fileURLToPath(new URL('bot.js', import.meta.url)) }); };
const ok = (what, yes, more = '') => { console.log(yes ? 'ok  ' : 'ZLE ', what, more); if (!yes) bad++; }, room = (f, a) => page.evaluate(`((r, flow, a) => (${f}))(window.__halny.flow.online.room, window.__halny.flow, ${JSON.stringify(a ?? null)})`), until = async (f, ms = 45000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(80)) if (await room(f)) return true; console.log('nie doczekalem', f); return false; };
const shot = async (what) => { await page.evaluate(() => window.__paint()); await page.screenshot({ path: `${out}/${String(++shots).padStart(2, '0')}-${what}.png` }); }, click = (sel) => page.evaluate((s) => document.querySelector(s).click(), sel);
try {
  await page.goto(`${server.url}/?test=1`); await boot(); await click('[data-do=many]'); await page.fill('#kod', 'zzz'); await click('[data-do=join]'); ok('zly kod dostaje podpowiedz', /5 znak/.test(await page.innerText('.blad')));
  await page.fill('#kod', 'zzz-zz'); await page.keyboard.press('Enter'); await page.waitForFunction(() => /Nie ma takiego/.test(document.querySelector('.blad')?.textContent ?? '')); ok('nieistniejacy pokoj', true);
  await click('[data-do=create]'); await page.waitForSelector('.pokoj'); const code = await room('r.code'), friend = await player(server.url, code, 1, { speed: 3 });
  await click('[data-do=set-hill] [data-way="1"]'); await until('r.hill !== "krucza-gran"'); await page.evaluate((id) => window.__halny.flow.online.net.send({ t: 'set', hill: id, seats: 3, mode: 'turns' }), 'zajecza-gorka'); await until('r.hill === "zajecza-gorka"');
  await click('[data-do=set-wind] [data-way="1"]'); ok('wlasny wiatr z edytora', await until('!!r.wind && r.wind.base === 2.5', 4000)); await shot('wlasny-wiatr'); await click('[data-do=editor]'); await sleep(300); ok('edytor wiatru', await page.evaluate(() => !document.querySelector('.pokoj'))); await shot('edytor'); await page.keyboard.press('Escape'); ok('powrot z edytora do pokoju', await until('!!document.querySelector(".pokoj")', 4000));
  await click('[data-do=copy]'); await sleep(200); ok('link w schowku', (await page.evaluate(() => navigator.clipboard.readText())).endsWith(`?pokoj=${code}`));
  ok('gotowi', await until('r.people.length === 2 && r.people.every((p) => p.ready)')); await page.evaluate(() => window.__bot({ wait: 60, tau: 0.27 })); await click('[data-do=start]'); ok('lista startowa', await until('r.stage === "list"')); await click('[data-do=next]');
  // moj skok z zerwaniem w locie
  ok('moja kolejka', await until('r.stage === "air" && r.order[r.index] === flow.online.me && flow.jump.phase === "flight"', 60000)); await page.evaluate(() => window.__halny.flow.online.net.drop()); ok('skok zerwany w locie i tak sie liczy', await until('r.entries.find((e) => e.id === flow.online.me).jumps.length === 1', 30000), JSON.stringify(await room('r.entries.find((e) => e.id === flow.online.me).jumps.map((j) => [j.distance, j.void ?? null, j.total])'))); ok('nie jest nieuznany', await room('!r.entries.find((e) => e.id === flow.online.me).jumps[0].void')); await sleep(2500); await shot('po-zerwaniu');
  // ogladanie: Escape pyta, a konkurs idzie dalej
  if (await until('flow.mode === "watch"', 40000)) { await page.keyboard.press('Escape'); await sleep(300); await shot('pytanie'); ok('Escape pyta o wyjscie', await page.evaluate(() => /Wyjść z pokoju/.test(document.body.innerText))); await page.keyboard.press('Escape'); await sleep(200); ok('i wraca do ogladania', await room('!flow.online.asking')); }
  // odswiezenie strony w srodku konkursu
  await page.reload(); await boot(); ok('odswiezona strona wraca do pokoju', await until('!!r && r.entries.length === 3', 20000), await room('r.stage')); await page.evaluate(() => window.__bot({ wait: 60, tau: 0.27 }));
  ok('konkurs dobiega konca', await until('r.stage === "done"', 90000)); await sleep(500); await shot('podium'); const same = JSON.stringify(friend.room.entries.map((e) => e.total)) === JSON.stringify(await room('r.entries.map((e) => e.total)')); ok('ta sama tabela', same);
  // po podium: zwykle „Zatrzymaj” i „Poczekalnia”, a z --zaraz „Pelne wyniki” i „Zaczynamy”
  const was = await room('r.hill'), next = await room('r.next'); ok('odliczanie do nastepnej skoczni', !!next && next !== was && await room('!r.held'), next);
  if (process.argv.includes('--zaraz')) { await click('[data-do=next]'); await sleep(200); await click('[data-do=next]'); ok('nastepny konkurs rusza od razu, bez poczekalni', await until(`r.stage === "list" && r.hill === ${JSON.stringify(next)}`, 5000)); }
  else {
    await click('[data-do=hold]'); ok('Zatrzymaj zatrzymuje odliczanie', await until('r.stage === "done" && r.held', 3000)); await sleep(20000); ok('i po 20 s dalej stoi', await room('r.stage === "done" && r.held'));
    await click('[data-do=hold]'); ok('Poczekalnia wraca do poczekalni', await until('r.stage === "lobby" && !!document.querySelector(".pokoj")', 5000));
  } await page.keyboard.press('Escape'); await sleep(600); ok('wyjscie do startu', await page.evaluate(() => !!document.querySelector('.start') && !location.search.includes('pokoj'))); ok('role gospodarza przejmuje kolega', friend.room.host === friend.you, friend.room.host);
} catch (e) { console.log('BLAD', e.message); bad++; await shot('blad').catch(() => {}); }
if (errors.length) { bad++; console.log(errors.slice(0, 5).join('\n')); } await browser.close(); server.stop(); process.exit(bad ? 1 : 0);
