// Zycie wchodzi do pokoju: dwie przegladarki (komputer i telefon w pionie) na prawdziwym serwerze, a po drodze tryb samolotowy w locie, zamknieta karta na belce, przegapione zielone i gospodarz, ktory wychodzi. node tools/zerwania.mjs --out folder. Po kolei; gdy skacza wszyscy naraz: --tryb naraz (zerwanie w locie, zamknieta karta na belce).
// Najpierw npm run build. Zasady po kolei, na wirtualnym zegarze, sprawdza tests/siec.test.js.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { args } from './page.mjs';
import { startServer } from './serwer.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), o = args(), out = o.out ?? 'out/zerwania', sleep = (ms) => new Promise((r) => setTimeout(r, ms)), began = Date.now(), errors = [], P = {}; mkdirSync(out, { recursive: true });
const server = await startServer({ port: +(o.port ?? 8797) }), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const say = (...x) => console.log(`${((Date.now() - began) / 1000).toFixed(1).padStart(5)} s`, ...x); let bad = 0; const check = (ok, what) => { say(ok ? 'ok  ' : 'BLAD', what); if (!ok) bad++; };
const SIZE = { komputer: { viewport: { width: 1440, height: 900 } }, telefon: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } }, SAVE = { komputer: { name: 'Adam', country: 'POL' }, telefon: { name: 'Kuba', country: 'SLO', suit: '#1f4fa8', helmet: '#1f4fa8' } };
async function load(name, query = '') {
  const context = P[name]?.context ?? await browser.newContext(SIZE[name]), page = await context.newPage(); P[name] = { context, page };
  page.on('pageerror', (e) => errors.push(`${name}: ${e.stack?.slice(0, 400) ?? e.message}`));
  await page.addInitScript((s) => { if (!localStorage.getItem('halny-save-v1')) localStorage.setItem('halny-save-v1', JSON.stringify(s)); }, { v: 4, quality: 'low', ghost: true, ...SAVE[name] });
  await page.goto(`${server.url}/?test=1${query}`); await page.waitForFunction(() => window.__halny, null, { timeout: 60000 }); await page.evaluate(() => window.__halny.ready.then(() => 0));
  await page.evaluate(() => { const v = window.__halny.view, real = v.render; let last = null; v.render = (...x) => { last = x; }; window.__paint = () => last && real(...last); window.__said = []; const t = document.querySelector('#toast'); new MutationObserver(() => window.__said.push(t.textContent)).observe(t, { childList: true, characterData: true, subtree: true }); });
  await page.addScriptTag({ path: fileURLToPath(new URL('bot.js', import.meta.url)) }); return page;
}
const at = (name, f, ...a) => P[name].page.evaluate(f, ...a), click = (name, sel) => at(name, (s) => document.querySelector(s).click(), sel);
let shots = 0; const shot = async (name, what) => { await at(name, () => window.__paint()); await P[name].page.screenshot({ path: `${out}/${String(++shots).padStart(2, '0')}-${what}-${name}.png` }); };
const look = (name) => at(name, () => { const { flow } = window.__halny, r = flow.online.room, id = r?.order?.[r.index]; return { mode: flow.mode, stage: r?.stage, round: r?.round, code: r?.code, host: r?.host === flow.online.me, mine: id !== undefined && id === flow.online.me, phase: flow.jump?.phase, air: flow.jump?.airTime ?? 0, landed: flow.jump?.landedT ?? 0, jumps: r?.entries?.find((e) => e.id === flow.online.me)?.jumps ?? [], table: document.querySelector('.naZywo:not([hidden])')?.innerText ?? '', screen: document.querySelector('#screen').innerText, said: window.__said }; });
const until = async (what, f, most = 90000) => { for (const end = Date.now() + most; Date.now() < end; await sleep(80)) { const got = await f(); if (got) return got; } throw new Error(`nie doczekalem sie: ${what}`); };
const whose = () => until('czyjas kolejka', async () => { for (const n of ['komputer', 'telefon']) { const s = await look(n); if (s.stage === 'gate' && s.mine && s.mode === 'play' && s.phase === 'gate') return n; } }), other = (n) => (n === 'komputer' ? 'telefon' : 'komputer');
const play = (name, on = {}) => at(name, (x) => { window.__b = window.__bot({ wait: 60, tau: 0.27, ...x }); }, on), rest = (name) => at(name, () => { if (window.__b) window.__b.on = false; });
try {
  await load('komputer'); await click('komputer', '[data-do=many]'); await sleep(300); await click('komputer', '[data-do=create]'); await P.komputer.page.waitForSelector('.pokoj'); const { code } = await look('komputer');
  await at('komputer', () => window.__halny.flow.online.net.send({ t: 'set', hill: 'zajecza-gorka', seats: 2, mode: 'turns' })); await load('telefon', `&pokoj=${code}`); await sleep(500); await click('telefon', '[data-do=enter]'); await P.telefon.page.waitForSelector('.pokoj');
  if (o.tryb === 'naraz') { await at('komputer', () => window.__halny.flow.online.net.send({ t: 'set', mode: 'all' })); await sleep(400); } await until('gotowi', () => at('komputer', () => window.__halny.flow.online.room.people.length === 2 && window.__halny.flow.online.room.people.every((p) => p.ready))); await click('komputer', '.pokoj [data-do=start]');

  if (o.tryb === 'naraz') await all(); else await turns();
} catch (x) { check(false, x.message ?? x); for (const n of Object.keys(P)) await shot(n, 'blad').catch(() => {}); }
/** Wszyscy naraz: samolot w locie w 1. serii, zamknieta karta na belce w 2. serii. */
async function all() {
  const { code } = await look('komputer'), racing = (n) => until('belka', async () => { const s = await look(n); return s.stage === 'race' && s.mode === 'play'; }, 40000);
  await Promise.all(['komputer', 'telefon'].map(racing)); say('1. samolot w locie: telefon'); for (const n of ['komputer', 'telefon']) await play(n); await until('lot', async () => { const s = await look('telefon'); return s.phase === 'flight' && s.air > 0.5; });
  await P.telefon.context.setOffline(true); await at('telefon', () => window.__halny.flow.online.net.drop()); await sleep(3000); await shot('komputer', 'rywal-bez-sieci'); await P.telefon.context.setOffline(false); const back = Date.now();
  const r = await until('wynik telefonu', async () => (await look('telefon')).jumps[0], 30000); check(!r.void && r.distance > 30, `skok bez sieci przez 3 s liczy sie: ${r.void ?? r.distance} m, ${((Date.now() - back) / 1000).toFixed(1)} s po powrocie`); const c = await until('wynik komputera', async () => (await look('komputer')).jumps[0], 30000); check(!c.void, `drugi skoczyl w tym czasie swoje: ${c.void ?? c.distance} m`);
  await until('druga seria', async () => { const s = await look('telefon'); return s.stage === 'race' && s.round === 2; }, 40000); say('2. zamknieta karta na belce: telefon'); await P.telefon.page.close(); await load('telefon', `&pokoj=${code}`); await sleep(300); if (await at('telefon', () => !!document.querySelector('[data-do=enter]'))) await click('telefon', '[data-do=enter]');
  const got = await until('powrot', async () => { const s = await look('telefon'); return s.code === code && s.stage !== 'lobby' && s; }, 30000); say('   po powrocie:', got.stage, got.mode); if (got.stage === 'race' && !got.jumps[1]) await play('telefon'); const last = await until('koniec', async () => { const s = await look('komputer'); return s.stage === 'done' && s; }, 60000); check(!last.jumps[1].void, `komputer nie czekal: ${last.jumps[1].void ?? last.jumps[1].distance} m`);
  const mine = (await look('telefon')).jumps[1]; check(mine && (!mine.void || ['late', 'gone', 'quit'].includes(mine.void)), `telefon po zamknieciu karty: ${mine?.void ?? `${mine?.distance} m`}`); await sleep(1200); for (const n of ['komputer', 'telefon']) await shot(n, 'podium');
}
async function turns() {
  const { code } = await look('komputer');
  // 1. tryb samolotowy w locie
  const a = await whose(), b = other(a); say('1. samolot w locie:', a); await play(a); await until('lot', async () => { const s = await look(a); return s.phase === 'flight' && s.air > 0.7; });
  await P[a].context.setOffline(true); await at(a, () => window.__halny.flow.online.net.drop()); await sleep(700); await shot(a, 'samolot'); await shot(b, 'samolot-widz');
  await until('koniec skoku', async () => (await look(a)).mode === 'result', 40000); await rest(a); const wait = await look(a); await shot(a, 'liczymy'); check(/Brak połączenia/.test(wait.screen), 'bez sieci skok konczy sie normalnie, a karta czeka na serwer'); check(/Przerwa|Czekamy/.test((await look(b)).table), 'drugi widzi, ze polaczenie stoi'); await sleep(4000);
  await P[a].context.setOffline(false); const back = Date.now(), got = await until('wynik', async () => (await look(a)).jumps[0], 30000); check(!got.void && got.distance > 30, `wynik doszedl ${((Date.now() - back) / 1000).toFixed(1)} s po powrocie sieci: ${got.void ?? got.distance} m`); await sleep(2500); await shot(a, 'wynik-po-sieci'); await shot(b, 'wynik-po-sieci-widz');

  // 2. zamknieta karta na belce
  const c = await whose(), d = other(c); say('2. zamknieta karta na belce:', c); await P[c].page.close(); await sleep(2500); const seen = await look(d); await shot(d, 'czekamy'); check(/Czekamy na/.test(seen.table), `drugi widzi: ${seen.table.split('\n').at(-1)}`);
  await load(c, `&pokoj=${code}`); await sleep(400); if (await at(c, () => !!document.querySelector('[data-do=enter]'))) await click(c, '[data-do=enter]'); const again = await until('powrot', async () => { const s = await look(c); return s.code && s.stage !== 'lobby' && s; }, 30000); check(again.code === code, 'ten sam pokoj po ponownym otwarciu'); say('   stan po powrocie:', again.stage, 'kolejka', again.mine);
  await until('moja belka', async () => { const s = await look(c); return s.mine && s.mode === 'play' && s.phase === 'gate'; }, 60000); await shot(c, 'belka-po-powrocie'); await play(c); const r2 = await until('skok', async () => (await look(c)).jumps[0], 60000); check(!r2.void, `skok oddany po powrocie: ${r2.void ?? r2.distance} m`);

  // 3. przegapione zielone w drugiej serii
  const e = await whose(); say('3. przegapione zielone:', e); await rest(e).catch(() => {}); await until('drugie swiatla', async () => (await look(e)).said.some((x) => /jeszcze jedno/.test(x)), 40000); await sleep(400); await shot(e, 'drugie-zielone');
  // prawdziwy klawisz i prawdziwy palec: duch na belce, reakcja u ogladajacego
  const name = (n) => at(n, () => document.querySelector('.duchem')?.textContent), press = async (n, sel, key) => { if (n === 'komputer') return P[n].page.keyboard.press(key); const box = await P[n].page.locator(sel).boundingBox(); await P[n].page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); };
  const was = await name(e); await press(e, '[data-ghost="1"]', 'g'); await sleep(250); const next = await name(e); check(was !== next && /uch/.test(next), `duch na belce: ${was} -> ${next}`); while (await name(e) !== was) { await press(e, '[data-ghost="1"]', 'g'); await sleep(150); }
  await press(other(e), '[data-cheer="brawa"]', 'b'); await sleep(300); check(await at(other(e), () => !!document.querySelector('.naZywo .wola')), `reakcja prawdziwym ${other(e) === 'komputer' ? 'klawiszem' : 'palcem'}, znak stoi przy imieniu`); await play(e); await until('duch w locie', () => at(e, () => window.__halny.flow.ghost.on && window.__halny.flow.ghost.root.visible && window.__halny.jump.airTime > 1), 40000).then(() => shot(e, 'duch'), () => check(false, 'duch leci')); const r3 = await until('skok', async () => (await look(e)).jumps[1], 60000); check(!r3.void, `skok na drugim zielonym: ${r3.void ?? r3.distance} m`);
  const f = await whose(); await play(f); await until('koniec', async () => (await look('komputer')).stage === 'done', 90000); await sleep(1500); await shot('telefon', 'podium');

  // 4. gospodarz wychodzi, reszta gra dalej w tym samym pokoju
  say('4. gospodarz wychodzi'); const h = (await look('komputer')).host ? 'komputer' : 'telefon', g = other(h); await at(h, () => window.__halny.flow.online.close()); await until('nowy gospodarz', async () => (await look(g)).host, 30000); await at(g, () => window.__halny.flow.online.net.send({ t: 'again' })); const lob = await until('poczekalnia', async () => { const s = await look(g); return s.stage === 'lobby' && s; }); check(lob.code === code && lob.host, 'nastepny konkurs w tym samym pokoju, prowadzi ktos inny'); await sleep(400); await shot(g, 'nowy-gospodarz');
}
if (errors.length) { console.log(errors.slice(0, 5).join('\n')); bad++; } await browser.close(); server.stop(); console.log(bad ? `BLEDY: ${bad}` : 'wszystko dobrze'); process.exit(bad ? 1 : 0);
