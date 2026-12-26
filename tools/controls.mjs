// Sterowanie i ekrany w przegladarce, krok po kroku, z prawdziwych klawiszy, myszy i dotyku. npm run controls
import { openGame } from './page.mjs';

const out = [], errors = [];
const check = (name, ok, more = '') => { out.push(`${ok ? 'ok ' : 'ZLE'} ${name}${more ? ` (${more})` : ''}`); };
const saved = (g) => g.page.evaluate(() => JSON.parse(localStorage.getItem('halny-save-v1')));
const look = (g) => g.page.evaluate(() => { const j = __halny.jump; return { mode: __halny.mode, phase: j?.phase, t: j?.t, x: j?.x, gate: j?.gate, fall: j?.fall ?? null, d: j?.distance, focus: document.activeElement?.id || document.activeElement?.dataset?.do || '', sheet: document.querySelector('.sheet h2, .pogoda h2, .strona h2')?.textContent ?? '', toast: document.querySelector('#toast')?.innerText, wild: !!j?.wind?.wild }; });
const press = async (g, ...keys) => { for (const k of keys) await g.page.keyboard.press(k); };
const finish = (g) => g.tick(12000, "m === 'result'");

async function keyboard() {
  const g = await openGame({}), { page } = g;
  await press(g, 'Enter'); await g.tick(3);
  let s = await look(g); check('Enter w menu zaczyna trening', s.mode === 'play' && s.phase === 'gate');
  const gate = s.gate; await press(g, 'ArrowRight', 'ArrowRight', 'ArrowLeft'); s = await look(g); check('strzalka w prawo obniza belke, a w lewo podnosi', s.gate === gate - 1, `${gate} -> ${s.gate}`);
  await press(g, 'ArrowLeft', 'Space'); await g.tick(40); s = await look(g); check('spacja rusza z belki', s.phase === 'inrun');
  await press(g, 'Escape'); const a = (await look(g)); await g.tick(60); const b = await look(g); check('Esc pauzuje i czas stoi', a.sheet === 'Pauza' && a.t === b.t);
  await press(g, 'Escape'); await g.tick(30); s = await look(g); check('drugi Esc wraca do skoku', s.sheet === '' && s.t > b.t);
  await press(g, 'KeyC'); s = await look(g); check('C zmienia kamere', !!s.toast, s.toast);
  await press(g, 'KeyM'); s = await look(g); check('M wycisza', /wyłączony/.test(s.toast)); await press(g, 'KeyM');
  await press(g, 'KeyR'); await g.tick(2); s = await look(g); check('R zaczyna od nowa', s.phase === 'gate');
  await g.bot(); await finish(g); s = await look(g); check('skok konczy sie karta wyniku', s.mode === 'result' && s.focus === 'next', `${s.d} m`);
  await press(g, 'ArrowRight', 'Enter'); await g.tick(5); s = await look(g); check('powtorka z klawiatury', s.mode === 'replay');
  const deck = () => page.evaluate(() => ({ t: parseFloat(document.querySelector('.odczyt span').textContent.replace(',', '.')), rate: document.querySelector('.tempa [aria-pressed=true]').textContent, x: __halny.frame.x }));
  await g.tick(40); let d0 = await deck(); await page.keyboard.down('ArrowLeft'); await g.tick(25); await page.keyboard.up('ArrowLeft'); let d1 = await deck(); check('powtorka: trzymana ← cofa', d1.t < d0.t - 0.8 && d1.x < d0.x, `${d0.t} -> ${d1.t} s`);
  await page.keyboard.down('ArrowRight'); await g.tick(25); await page.keyboard.up('ArrowRight'); d0 = await deck(); check('powtorka: trzymana → przewija w przod', d0.t > d1.t + 0.8, `${d1.t} -> ${d0.t} s`);
  await press(g, 'ArrowDown', 'ArrowDown'); d0 = await deck(); await g.tick(1); d0 = await deck(); await g.tick(60); d1 = await deck(); check('powtorka: ↓ zwalnia', d1.rate === '0,25×' && Math.abs(d1.t - d0.t - 0.25) < 0.03, `${d1.rate}, ${(d1.t - d0.t).toFixed(2)} s`);
  await press(g, 'ArrowUp', 'ArrowUp', 'ArrowUp'); await g.tick(1); d0 = await deck(); await g.tick(30); d1 = await deck(); check('powtorka: ↑ przyspiesza', d1.rate === '2×' && Math.abs(d1.t - d0.t - 1) < 0.05, `${d1.rate}, ${(d1.t - d0.t).toFixed(2)} s`);
  await press(g, 'KeyR'); await g.tick(5); await press(g, 'Space'); await g.tick(1); d0 = await deck(); await g.tick(30); d1 = await deck(); await press(g, 'ArrowRight'); await g.tick(2); const d2 = await deck(); check('powtorka: spacja zatrzymuje, a → w pauzie to jedna klatka', d1.x === d0.x && d2.x > d1.x && d2.x < d1.x + 1, `${d1.x.toFixed(2)} -> ${d2.x.toFixed(2)} m`);
  { const b = await page.locator('.os').boundingBox(); await page.mouse.move(b.x + b.width * 0.5, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width * 0.9, b.y + b.height / 2, { steps: 3 }); await g.tick(2); d1 = await deck(); await page.mouse.up(); check('powtorka: os ciagnieta mysza', d1.x > d2.x + 50, `${d1.x.toFixed(0)} m`); await page.click('.tempa [data-v="0"]'); await page.click('[data-do=toggle]'); await g.tick(2); check('powtorka: przyciski mysza', (await deck()).rate === '0,1×' && !(await page.evaluate(() => document.activeElement?.closest('.powtorka')))); }
  await press(g, 'Escape'); await g.tick(2); s = await look(g); check('Esc konczy powtorke', s.mode === 'result');
  await press(g, 'Enter'); await g.tick(2); s = await look(g); check('Enter daje kolejny skok', s.mode === 'play');
  await page.evaluate(() => { __B.on = false; }); await press(g, 'Space'); await g.tick(30); await page.evaluate(() => dispatchEvent(new Event('blur'))); s = await look(g); check('utrata okna pauzuje', s.sheet === 'Pauza');
  await press(g, 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'); s = await look(g); check('menu z pauzy', s.mode === 'menu');
  errors.push(...g.errors); await g.close();
}
async function windEditor() {
  const g = await openGame({}), { page } = g;
  await g.play(); await g.tick(2); await press(g, 'KeyV'); await g.tick(2);
  let s = await look(g); check('V otwiera edytor na belce', s.sheet === 'Pogoda skoczni' && s.focus === 'off'); check('przy pogodzie skoczni nie ma martwych suwakow', await page.evaluate(() => !document.querySelectorAll('.linia, .suwak').length && /pogoda skoczni/i.test(document.querySelector('.sila [aria-pressed=true]').innerText)));
  check('Skacz jest zielony i jest to jedyny taki przycisk', await page.evaluate(() => [...document.querySelectorAll('.pogoda button')].filter((b) => getComputedStyle(b).backgroundColor === 'rgb(20, 136, 63)').map((b) => b.dataset.do).join()) === 'jump');
  // widac tylko osie, ktore przy tej sile dzialaja, a kazda stoi zawsze w tym samym miejscu
  const layout = () => page.evaluate(() => { const ids = ['w-along', 'w-up', 'w-side'].filter((id) => document.getElementById(id)), seen = (id) => `${id} do ${document.getElementById(id).max}`, at = ids.map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return [r.x, r.y, r.width].map(Math.round).join(); }); return { axes: ids.map(seen).join(', '), at, on: document.querySelectorAll('.sila [aria-pressed=true]').length, all: document.querySelectorAll('.kier').length, twice: [...document.querySelectorAll('.pogoda button')].filter((b) => /^(zwykły|mocny|ultra)/i.test(b.innerText.trim())).length }; }), seenAt = [], ranges = [];
  for (const strength of ['zwykly', 'mocny', 'ultra']) { await press(g, 'ArrowRight', 'Enter'); await g.tick(2); const l = await layout(); seenAt.push(l.at); ranges.push(l.axes); if (l.all !== (strength === 'zwykly' ? 1 : 3) || l.twice !== 3 || l.on !== 1) check(`edytor, ${strength}: sila i osie stoja raz`, false, JSON.stringify(l)); }
  check('sila wiatru z klawiatury: osie stoja w miejscu, zmienia sie zakres, a przy zwyklej jest jedna', seenAt[0][0] === seenAt[1][0] && seenAt[1].join() === seenAt[2].join() && ranges[0] === 'w-along do 4' && ranges[1] === 'w-along do 40, w-up do 30, w-side do 25' && ranges[2] === 'w-along do 90, w-up do 60, w-side do 50', ranges.join(' / '));
  let w = (await saved(g)).wind; check('Ultra od razu wieje ponad limit', w.on && w.wild.on && w.wild.mad && Math.abs(w.wild.along) > 40, `${w.wild.along} m/s`);
  await press(g, 'ArrowLeft', 'Enter'); await page.focus('#w-along'); await press(g, 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft'); w = (await saved(g)).wind.wild; check('trzy osie z klawiatury: w dol do nastepnej, w bok zmienia', w.along === 12 && w.up === 2 && w.side === -3 && !w.mad, JSON.stringify(w));
  await page.click('.side [data-do=nudge]:last-child'); await page.click('.up [data-do=nudge]'); w = (await saved(g)).wind.wild; check('konce osi klikniete mysza przesuwaja o krok w te strone', w.side === -2 && w.up === 1, `bok ${w.side}, pion ${w.up}`);
  { const r = await page.locator('#w-side').boundingBox(), y = r.y + r.height / 2; await page.mouse.move(r.x + r.width / 2, y); await page.mouse.down(); await page.mouse.move(r.x + r.width * 0.9, y, { steps: 4 }); const far = (await saved(g)).wind.wild.side; await page.mouse.move(r.x + r.width * 0.51, y, { steps: 4 }); await page.mouse.up(); w = (await saved(g)).wind.wild; check('os ciagnieta mysza w prawo wieje w prawo, a przy srodku sama trafia w zero', far > 15 && !w.side, `${far}, ${w.side ?? 0}`); }
  await g.click('[data-do=range][data-v=ultra]'); await g.click('[data-do=range][data-v=mocny]'); w = (await saved(g)).wind.wild; check('kazda sila pamieta swoj kierunek', w.along === 12 && w.up === 1 && !w.mad, JSON.stringify(w)); await g.click('[data-do=ready][data-v="Winda"]'); await g.click('[data-do=range][data-v=mocny]');
  const masts = await page.locator('#windview').boundingBox(), handle = await page.evaluate(() => { const r = document.querySelector('#w-p2').getBoundingClientRect(); return [r.x + r.width / 2, r.y + 2]; });
  await page.mouse.move(...handle); await page.mouse.down(); await page.mouse.move(handle[0] - 40, handle[1] - 14, { steps: 5 }); await page.mouse.up(); const pulled = (await saved(g)).wind.profile; check('maszt przeciagniety w gore stoku wieje pod narty', pulled[2] > 0.5 && pulled[1] === 0 && (await look(g)).focus === 'w-p2' && masts.width > 900, pulled.join());
  await press(g, 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowLeft'); const keyed = (await saved(g)).wind.profile; check('strzalka w lewo dodaje wiatru w lewo, w dol to nastepny maszt', keyed[2] < pulled[2] && keyed[3] > 0, keyed.join());
  for (const id of ['#w-along', '#w-up', '#w-side']) await page.fill(id, '0'); await page.focus('[data-do=add][data-v="25"]'); await press(g, 'Enter'); s = await look(g); check('nowy komin i fokus na miejscu', s.focus === 'w-at');
  await press(g, 'PageUp', 'ArrowRight', 'ArrowDown', 'PageUp', 'ArrowLeft'); w = (await saved(g)).wind.wild.spots[0]; check('klawisze przesuwaja komin i sile', w.at > 0.31 && w.power !== 25, `miejsce ${w.at}, sila ${w.power}`);
  await page.waitForTimeout(500); check('podglad liczy lot', /Próbny skok\s+\d/.test(await page.innerText('#w-path')), await page.innerText('#w-path'));
  const box = await page.locator('#windview').boundingBox(); await page.mouse.move(box.x + box.width * 0.4, box.y + 30); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.7, box.y + 30, { steps: 4 }); await page.mouse.up();
  const moved = (await saved(g)).wind.wild.spots[0]; check('przeciaganie komina na podgladzie', moved.at > w.at + 0.1, `z ${w.at} na ${moved.at.toFixed(2)}`);
  check('pola na nazwe i na kod sa schowane, dopoki nikt ich nie chce', !(await page.isVisible('#w-name')) && !(await page.isVisible('#w-code'))); await page.click('[data-do=pole][data-v=name]'); check('przycisk zapisu otwiera pole na nazwe z kursorem', (await look(g)).focus === 'w-name'); await page.fill('#w-name', 'Test <b>'); await page.focus('[data-do=keep]'); await press(g, 'Enter'); check('zestaw zapisany', (await saved(g)).windSets[0]?.name === 'Test <b>');
  { await g.click('[data-do=range][data-v=zwykly]'); await g.click('[data-do=ready][data-v="Cisza"]'); const u = await saved(g); check('zwykly wiatr nie ma kominow, a sila wiatru nie rusza zniszczen', u.wind.on && !u.wind.wild.on && !u.wind.wild.spots.length && u.holes && u.breaks && u.damage); await g.click('[data-do=range][data-v=mocny]'); check('komin czeka przy swojej sile', (await saved(g)).wind.wild.spots.length === 1); }
  const code = await page.inputValue('#w-code'); await page.focus('[data-do=ready][data-v="Winda"]'); await press(g, 'Enter'); await page.click('[data-do=pole][data-v=code]'); await page.fill('#w-code', code); const back = (await saved(g)).wind; check('kod przywraca wiatr', back.wild.spots.length === 1 && back.wild.spots[0].power === moved.power);
  await page.fill('#w-code', 'bzdura'); check('zly kod niczego nie psuje', JSON.stringify((await saved(g)).wind) === JSON.stringify(back));
  await page.fill('#w-code', code.replace(/_-?[\d.]+(_[\d.]+)$/, '_-5$1')); await page.focus('#w-along'); await press(g, 'Enter'); await g.tick(2); s = await look(g); check('Enter na suwaku od razu skacze', s.mode === 'play' && s.phase === 'gate' && s.wild);
  await g.bot(); await finish(g); s = await look(g); const best = (await saved(g)).best; check('wlasny wiatr ma osobny rekord', !('krucza-gran' in best) && best['krucza-gran:wlasny'] > 0, `${s.d} m, ${s.fall ?? 'ustany'}, ${JSON.stringify(best)}`);
  errors.push(...g.errors); await g.close();
  // telefon w pionie: sila, osie i Skocz palcem, bez przewijania w bok i z przyciskami duzymi jak palec
  const m = await openGame({ save: { hill: 'krucza-gran' }, width: 390, height: 844, touch: true }), tap = async (sel) => { const r = await m.page.locator(sel).boundingBox(); await m.page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await m.tick(2); };
  await m.page.locator('[data-do=wind]').scrollIntoViewIfNeeded(); await tap('[data-do=wind]'); await tap('[data-do=range][data-v=mocny]'); await tap('.side [data-do=nudge]:last-child'); await tap('.side [data-do=nudge]:last-child'); await tap('.along [data-do=nudge][data-v="1"]'); const t = (await saved(m)).wind; check('telefon: sila i osie palcem', t.on && t.wild.side === 2 && t.wild.along === 13, JSON.stringify(t.wild));
  const fit = await m.page.evaluate(() => ({ wide: document.querySelector('.pogoda').scrollWidth - innerWidth, small: [...document.querySelectorAll('.sila button,.kier button,.lista button,.kominy button,.skacz')].filter((b) => b.offsetHeight < 30).map((b) => b.innerText || b.dataset.do), axes: [...document.querySelectorAll('.kier')].every((x) => x.getBoundingClientRect().bottom < document.querySelector('.skacz').getBoundingClientRect().top) }));
  check('telefon: osie na pierwszym ekranie, nic nie wystaje, przyciski na palec', fit.wide <= 0 && fit.axes && !fit.small.length, JSON.stringify(fit)); await tap('[data-do=jump]'); check('telefon: Skacz palcem', (await look(m)).phase === 'gate'); errors.push(...m.errors); await m.close();
}
async function pointer() {
  const g = await openGame({}); await g.play(); await g.bot({ input: 'mouse' }); await finish(g);
  const s = await look(g); check('caly skok mysza', s.mode === 'result' && !s.fall && s.d > 100, `${s.d} m`);
  errors.push(...g.errors); await g.close();
  const m = await openGame({ width: 390, height: 760, touch: true }), { page } = m; await m.play(); await m.tick(3);
  const tap = () => page.touchscreen.tap(195, 420);
  await tap(); await m.tick(20); let t = await look(m); check('dotkniecie rusza z belki', t.phase === 'inrun');
  await m.tick(3000, 'j.u / Math.max(j.v, 1) <= 0.27'); await tap(); await m.tick(200, "j.phase === 'flight'"); t = await page.evaluate(() => ({ phase: __halny.jump.phase, push: __halny.jump.pushT, buttons: [...document.querySelectorAll('#hud button')].filter((b) => b.offsetParent).map((b) => b.innerText || b.ariaLabel) }));
  check('dotkniecie wybija', t.phase === 'flight' && t.push !== null, `przyciski: ${t.buttons.join(', ') || 'brak'}`);
  const finger = (type, x, y, id = 1) => page.evaluate(([type, x, y, id]) => (type === 'pointerdown' ? document.elementFromPoint(x, y) : window).dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: id, pointerType: 'touch', button: 0, bubbles: true, cancelable: true })), [type, x, y, id]);
  const pin = () => page.evaluate(() => { const r = document.querySelector('.gauge .pin').getBoundingClientRect(); return r.top + r.height / 2; });
  await m.tick(400, 'j.airTime > 0.4'); await finger('pointerdown', 200, 500); await m.tick(200, 'j.airTime > 1.9'); /* do ok. 1,5 s cialo dopiero kladzie sie na narty i znacznik goni palec */ const at = await pin(); await finger('pointermove', 200, 475); await m.tick(50); const up = await pin(); await finger('pointermove', 200, 520); await m.tick(50); const low = await pin();
  check('znacznik idzie za palcem: piksel za piksel', Math.abs(at - up - 25) < 12 && Math.abs(low - up - 45) < 14, `25 px w gore: ${(at - up).toFixed(0)}, 45 px w dol: ${(low - up).toFixed(0)}`);
  const was = await page.evaluate(() => __halny.rig.current.id); const cam = await page.locator('[data-camera]').boundingBox(); await finger('pointerdown', cam.x + 20, cam.y + 20, 2); await finger('pointermove', cam.x + 20, cam.y + 120, 2); await finger('pointerup', cam.x + 20, cam.y + 120, 2); await m.tick(30);
  const cameras = await page.evaluate(() => [__halny.rig.current.id, JSON.parse(localStorage.getItem('halny-save-v1')).camera, document.querySelector('#toast').innerText]); check('przycisk Kamera daje nastepna kamere, zapisuje ja i nie rusza znacznika', cameras[0] !== was && cameras[0] === cameras[1] && Math.abs((await pin()) - low) < 10, `${was} -> ${cameras.join(', ')}`);
  const look2 = await page.evaluate(() => getComputedStyle(document.querySelector('.gauge .dobre'), '::before').content); check('w zielonym polu paska nic nie lezy', look2 === 'none', look2);
  errors.push(...m.errors); await m.close();
}
async function contest() {
  const g = await openGame({}), { page } = g; await g.play('comp'); await g.tick(2); check('konkurs otwiera czolowka: skocznia, belka i wiatr', (await look(g)).mode === 'table' && /Konkurs[^]*Krucza Grań[^]*K 122[^]*Belka \d+[^]*wiatr/.test(await page.innerText('.czolo')));
  await press(g, 'Enter'); await g.tick(2); check('po niej lista startowa', (await look(g)).mode === 'table' && await page.locator('tbody tr.me').count() === 1 && await page.locator('tbody tr').count() === 50);
  { const seen = () => page.evaluate(() => { const box = document.querySelector('.kartka').parentElement, r = box.getBoundingClientRect(); return [...document.querySelectorAll('tbody tr')].filter((x) => { const q = x.getBoundingClientRect(); return q.top >= r.top - 1 && q.bottom <= r.bottom + 1; }).map((x) => +x.querySelector('td').innerText); }), all = new Set(), start = await seen();
    await press(g, 'ArrowUp'); await page.waitForTimeout(500); (await seen()).forEach((n) => all.add(n)); await press(g, 'ArrowDown'); await page.waitForTimeout(500); (await seen()).forEach((n) => all.add(n)); check('lista otwiera sie na numerze gracza, a strzalki pokazuja wszystkich 50', start.includes(31) && all.size === 50, `${start.length} naraz, razem ${all.size}`); }
  await press(g, 'Enter'); await g.tick(30);
  let s = await look(g); check('konkurs zaczyna rywal', s.mode === 'watch');
  await press(g, 'Escape'); const a = await look(g); await g.tick(60); const b = await look(g); check('pauza przy rywalu', a.sheet === 'Pauza' && a.t === b.t && !(await page.$('[data-do=restart]')));
  await press(g, 'Enter'); await g.tick(5); const first = await page.innerText('.tvbar'); await press(g, 'Space'); await g.tick(5); check('spacja pokazuje nastepnego', first !== await page.innerText('.tvbar'));
  await page.keyboard.down('Space'); await g.tick(60); await page.keyboard.up('Space'); s = await look(g); check('przytrzymanie konczy na belce gracza', s.mode === 'play' && s.phase === 'gate');
  const light = () => page.evaluate(() => document.querySelector('.swiatla').dataset.on); await page.evaluate(() => { const w = __halny.jump.wind; w.at = () => w.gateMean ?? w.mean; }); await g.tick(1);
  await press(g, 'Space'); await g.tick(5); s = await look(g); check('na zoltym nie da sie ruszyc', await light() === 'yellow' && s.phase === 'gate'); await g.tick(160); const left = +(await page.innerText('.czas')); check('po zoltym zielone i odliczanie', await light() === 'green' && left > 5 && left <= 10, `${left} s`);
  await g.tick(620); check('po 10 s czerwone, a skoczek zostaje na belce', await light() === 'red' && (await look(g)).phase === 'gate', await page.innerText('#h-hint'));
  await press(g, 'KeyR', 'ArrowRight', 'KeyV'); const c = await look(g); check('w konkursie nie da sie zmienic belki ani wiatru', c.gate === s.gate && c.sheet === '' && c.mode === 'play');
  await page.keyboard.down('Space'); await g.tick(400); await page.keyboard.up('Space'); s = await look(g); check('trzymana spacja rusza razem z zielonym', s.phase !== 'gate');
  errors.push(...g.errors); await g.close();
  const h = await openGame({}); await h.click('[data-do=tryb][data-v=comp]'); await h.page.focus('[data-do=go]'); for (const k of ['Enter', 'Enter', 'Enter']) await h.page.keyboard.down(k); await h.page.keyboard.up('Enter'); await h.tick(2); for (const k of ['down', 'down', 'up']) if (k === 'up') await h.page.keyboard.up('Space'); else await h.page.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', repeat: true, bubbles: true, cancelable: true })));
  check('trzymany klawisz nie przeskakuje planszy', await h.page.locator('.czolo').count() === 1); await h.click('[data-do=jumps]'); await h.tick(5); check('z czolowki mozna od razu do skokow', (await look(h)).mode === 'watch'); await press(h, 'Escape', 'ArrowDown', 'ArrowRight', 'ArrowRight'); const kept = (await saved(h)).rivals; await press(h, 'Escape', 'Space'); await h.tick(5); const own = await look(h);
  check('skoki rywali da sie wylaczyc pod pauza', kept === 'none' && own.mode === 'play' && own.phase === 'gate', kept); errors.push(...h.errors); await h.close();
}
/** Kazda kamera w obie strony: kolkiem i klawiszami. Miara to wysokosc skoczka na ekranie. */
async function zoom() {
  const g = await openGame({}), { page } = g; await g.play(); await g.bot(); await g.tick(3000, "j.phase==='flight'&&j.x>j.hill.n*0.3");
  const seen = () => page.evaluate(() => { const c = __halny.rig.camera, f = __halny.frame, d = Math.hypot(c.position.x - f.x, c.position.y - f.y, c.position.z); return 1 / (d * Math.tan((c.fov * Math.PI) / 360)); });
  await page.mouse.move(400, 200);
  for (let i = 1; i <= 6; i++) {
    await press(g, `Digit${i}`); await g.tick(2); const name = (await look(g)).toast, usual = await seen();
    await page.mouse.wheel(0, 400); await g.tick(1); await page.waitForTimeout(30); await g.tick(25); const far = await seen();
    await press(g, 'Digit0'); await g.tick(25); await press(g, 'Equal', 'Equal', 'Equal', 'Equal'); await g.tick(25); const close = await seen();
    check(`zoom: ${name}`, far < usual * 0.85 && close > usual * 1.3, `${(far / usual).toFixed(2)}x i ${(close / usual).toFixed(2)}x`);
    await page.evaluate(() => __halny.act('restart')); await g.tick(3000, "j.phase==='flight'&&j.x>j.hill.n*0.3");
  }
  await press(g, 'Digit0'); const z = (await saved(g)).zoom; check('kazda kamera pamieta swoj zoom', z.chase > 1.5 && z.tower > 1.5 && z.director === 1, JSON.stringify(z));
  errors.push(...g.errors); await g.close();
}
/** Zaznaczenie: zawsze jedno, wspolne dla myszy i klawiatury, i pamieta miejsce po powrocie. */
async function selection() {
  const g = await openGame({}), { page } = g, now = async () => (await look(g)).focus, lit = () => page.evaluate(() => document.querySelectorAll('#screen :focus').length);
  await press(g, 'ArrowUp'); await page.mouse.move(700, 200); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(30);
  check('klik w tlo nie kasuje zaznaczenia', await now() === 'tryb' && await lit() === 1);
  { const at = () => page.evaluate(() => [document.querySelector('.menu .nazwa').textContent, document.querySelector('.sk[aria-pressed=true]').dataset.v, document.activeElement.dataset.v ?? document.activeElement.dataset.do].join()), seen = [], tab = () => page.innerText('.zakladki [aria-pressed=true]');
    await page.click('[data-do=sk][data-v=sorholm]'); await page.waitForTimeout(400); seen.push(await at()); await press(g, 'ArrowRight'); seen.push(await at()); await press(g, 'ArrowUp', 'ArrowLeft'); seen.push(await at()); await page.waitForTimeout(400); const kept = (await saved(g)).hill; check('skocznie zmienia klik w zdjecie i strzalki, takze z zielonego przycisku', seen.join(' ') === 'Sørholm,sorholm,sorholm Yukimine,yukimine,yukimine Sørholm,sorholm,go' && kept === 'sorholm', `${seen.join(' ')}, ${kept}`);
    await press(g, 'ArrowUp'); const tabs = []; for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowRight']) { await press(g, k); tabs.push(await tab()); } check('tryby zmienia sie strzalkami, w kolko', tabs.join() === 'Konkurs,Puchar,Trening,Puchar,Trening', tabs.join()); await page.click('[data-do=sk][data-v=krucza-gran]'); await page.waitForTimeout(400); }
  await page.hover('[data-do=settings]'); check('najechanie mysza przenosi zaznaczenie', await now() === 'settings' && await lit() === 1);
  await press(g, 'ArrowLeft'); check('klawiatura idzie dalej z tego miejsca', await now() === 'wind');
  { const list = await page.evaluate(() => [...document.querySelectorAll('.menu button')].filter((b) => b.offsetParent).map((b) => b.dataset.do).join()); check('w menu sa trzy tryby, dwanascie skoczni, wiatr, ustawienia, powrot i jeden zielony przycisk', list === `back,wind,settings,tryb,tryb,tryb,go,${Array(12).fill('sk')}`, list); }
  await press(g, 'ArrowRight', 'Enter'); check('ustawienia zaczynaja od pierwszego pola', await now() === 'physics');
  await press(g, 'Enter', 'ArrowDown', 'Enter'); const mode = await saved(g), says = await page.evaluate(() => ['control', 'physics'].map((w) => document.querySelector(`[data-do=${w}] [aria-current=true]`).textContent).join()); check('sterowanie i tryb przelaczaja sie w ustawieniach', mode.control === 'hard' && mode.physics === 'arcade' && says === 'Trudne,Arcade', says);
  await press(g, 'Escape'); { const tag = await page.innerText('[data-do=settings]'); check('menu przypomina o niezwyklym trybie i sterowaniu', /Arcade, trudne/.test(tag), tag.split('\n').join(' ')); } await press(g, 'Enter', 'ArrowDown');
  await press(g, 'Enter', 'ArrowUp', 'Enter'); { const off = await saved(g); check('drugie wcisniecie przywraca proste sterowanie i symulacje', off.control === 'simple' && off.physics === 'normal' && await now() === 'physics'); }
  { const part = (what, n) => page.click(`[data-do=${what}] [data-way]:nth-child(${n})`), seen = [];
    await press(g, 'ArrowRight'); seen.push((await saved(g)).physics); await press(g, 'ArrowLeft'); seen.push((await saved(g)).physics); await part('control', 1); seen.push((await saved(g)).control); await part('control', 2); seen.push((await saved(g)).control); await part('control', 1); seen.push((await saved(g)).control);
    check('na wierszu z wyborem strzalki zmieniaja wybor, a klik wlacza dokladnie to, w co trafil', seen.join() === 'arcade,normal,simple,hard,simple', seen.join()); }
  { const field = async (key) => { await press(g, key); return page.evaluate(() => +document.querySelector('#assist').value); }; await page.focus('#assist'); const was = (await saved(g)).assist, more = await field('ArrowRight'), kept = (await saved(g)).assist, less = await field('ArrowLeft'); check('suwak asysty z klawiatury: w prawo wiecej, w lewo mniej, zapamietany', more > was && kept === more && less < more, `${was}, ${more}, ${less}`);
    const r = await page.locator('#assist').boundingBox(), y = r.y + r.height / 2; await page.mouse.move(r.x + r.width * 0.3, y); await page.mouse.down(); await page.mouse.move(r.x + r.width * 0.8, y, { steps: 4 }); const far = (await saved(g)).assist; await page.mouse.move(r.x + 2, y, { steps: 4 }); await page.mouse.up(); check('i ciagniety mysza', far > 0.7 && (await saved(g)).assist < 0.05, `${far}`); }
  { const tab = () => page.innerText('.zakladki [aria-pressed=true]'), seen = []; await page.focus('[data-do=physics]'); await press(g, 'ArrowUp'); seen.push(await now(), await tab()); for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft']) { await press(g, k); seen.push(await tab()); } check('zakladki ustawien ze strzalek, w kolko', seen.join() === 'karta,Skok,Skoczek,Obraz,Klawisze,Skok,Klawisze,Obraz', seen.join());
    await page.hover('.zakladki button:first-child'); check('samo najechanie nie zmienia zakladki', await tab() === 'Obraz'); await page.focus('.zakladki [aria-pressed=true]'); await press(g, 'ArrowDown'); check('w dol wchodzi sie na pierwszy wiersz', await now() === 'quality'); }
  await press(g, 'Escape'); await page.focus('[data-do=wind]');
  await press(g, 'Enter', 'Escape'); check('powrot z edytora wiatru na to samo miejsce', await now() === 'wind');
  await press(g, 'ArrowRight', 'Enter'); await page.click('[data-do=karta][data-v=obraz]'); await page.focus('[data-do=quality]');
  const chosen = () => page.evaluate(() => document.querySelector('[data-do=quality] [data-v]').textContent), low = [];
  await press(g, 'ArrowRight'); low.push((await saved(g)).quality, await chosen()); await press(g, 'Enter'); low.push((await saved(g)).quality, await chosen()); await press(g, 'ArrowLeft'); low.push((await saved(g)).quality, await chosen());
  await page.mouse.click(700, 30); await page.waitForTimeout(30); check('jakosc obrazu z klawiatury, zapamietana', low.join() === 'low,Niska,medium,Średnia,low,Niska' && await now() === 'quality', low.join());
  await page.click('[data-do=quality] [data-way="1"]'); const up = await chosen(); await page.click('[data-do=quality] [data-way="-1"]'); check('strzalki przy wartosci dzialaja mysza', up === 'Średnia' && await chosen() === 'Niska', up);
  await press(g, 'Escape'); check('powrot z ustawien na to samo miejsce', await now() === 'settings');
  const reach = () => page.evaluate(() => { // czy strzalkami da sie dojsc do kazdej rzeczy na ekranie
    const all = [...document.querySelectorAll('#screen button:not([data-quiet]),#screen input,#screen summary')].filter((x) => x.offsetParent && !x.disabled), seen = new Set([document.activeElement]), queue = [...seen];
    while (queue.length) { const from = queue.pop(); for (const code of ['ArrowUp', 'ArrowDown', ...(['karta', 'tryb'].includes(from.dataset.do) ? [] : ['ArrowLeft', 'ArrowRight'])]) { // na zakladce boki zmieniaja caly ekran i maja wlasne sprawdzenie
      from.focus(); from.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true })); const to = document.activeElement; if (!seen.has(to)) { seen.add(to); queue.push(to); } } }
    return all.filter((x) => !seen.has(x) && !x.matches(':is([data-do=karta],[data-do=tryb])[aria-pressed=false]')).map((x) => x.id || x.dataset.do + (x.dataset.v ?? ''));
  });
  let missed = []; for (const t of ['train', 'comp', 'cup']) { await page.click(`[data-do=tryb][data-v=${t}]`); missed.push(...await reach()); } check('strzalki siegaja wszedzie w menu, w kazdym trybie', !missed.length, missed.join()); await page.click('[data-do=tryb][data-v=train]'); await page.focus('[data-do=settings]'); await press(g, 'Enter'); missed = []; for (const n of [1, 2, 3, 4]) { await page.click(`.zakladki button:nth-child(${n})`); missed.push(...await reach()); } check('strzalki siegaja wszedzie na czterech zakladkach ustawien', !missed.length, missed.join());
  await press(g, 'Escape'); await page.focus('[data-do=wind]'); await press(g, 'Enter'); await page.waitForTimeout(100); missed = await reach(); check('strzalki siegaja wszedzie w edytorze wiatru', !missed.length, missed.join());
  await g.click('[data-do=range][data-v=mocny]'); await g.click('[data-do=ready][data-v="Pralka"]'); await page.waitForTimeout(100); missed = await reach(); check('takze z kominami', !missed.length, missed.join());
  errors.push(...g.errors); await g.close();
}
/** Konkurs od nowa pyta raz i dopiero drugie wcisniecie kasuje skoki; barwy z ustawien trafiaja na skoczka od razu, z klawiatury i mysza. */
async function fresh() {
  const g = await openGame({}), { page } = g, meet = () => page.evaluate(() => JSON.parse(localStorage.getItem('halny-save-v1')).cup), rows = () => page.locator('tbody tr').count();
  { const list = async () => (await saved(g)).cupHills.join(), n = (id) => page.evaluate((v) => document.querySelector(`.sk[data-v="${v}"] em`).textContent, id), flip = (id) => page.click(`.sk[data-v="${id}"]`); await g.click('[data-do=tryb][data-v=cup]'); await g.tick(2);
    await flip('sorholm'); await flip('przepasc'); check('puchar pyta o skocznie, a wybrana pozniej idzie na koniec', await list() === 'mglawy-zleb,krucza-gran,monte-ceniza,wielki-orlik,przepasc' && await n('przepasc') === '5' && await n('sorholm') === '' && await meet() === null, await list());
    await page.focus('[data-do=zestaw]'); await press(g, 'ArrowRight', 'ArrowRight', 'Enter'); const all = (await list()).split(',').length; await press(g, 'ArrowLeft', 'ArrowLeft', 'Enter'); check('zestawy wybiera sie z klawiatury', all === 12 && await list() === 'mglawy-zleb,sorholm,krucza-gran,monte-ceniza,wielki-orlik', `${all}, ${await list()}`);
    for (const id of ['mglawy-zleb', 'sorholm', 'monte-ceniza', 'wielki-orlik']) await flip(id); await g.click('[data-do=go]'); await g.tick(2); check('z jedna skocznia puchar nie rusza', await meet() === null && (await look(g)).mode === 'menu', await page.innerText('[data-do=go]'));
    await flip('yukimine'); await page.click('[data-do=go]'); await g.tick(2); const cup = await meet(); check('puchar rusza na wybranych skoczniach', cup.hills.join() === 'krucza-gran,yukimine' && /1 z 2/.test(await page.innerText('.pasek')), cup.hills.join()); }
  await g.click('[data-do=next]'); await g.tick(5); await page.keyboard.down('Space'); await g.tick(60); await page.keyboard.up('Space'); await g.bot({}); await finish(g); await page.evaluate(() => { __B.on = false; });
  for (let i = 0; i < 4 && ['result', 'table'].includes((await look(g)).mode); i++) { await g.click('[data-do=next]'); await g.tick(5); } const done = (await meet()).comp; check('w pucharze jest juz skok gracza', done.jumps.length === 1, (await look(g)).mode);
  await press(g, 'Escape'); await page.focus('[data-do=again]'); await press(g, 'Enter'); check('pierwsze wcisniecie tylko pyta', (await look(g)).sheet === 'Pauza' && (await meet()).comp.jumps.length === 1, (await page.innerText('[data-do=again]')).split('\n')[0]);
  await press(g, 'Enter'); await g.tick(2); const s = await look(g), clean = (await meet()).comp, title = await page.locator('.czolo').count(); await press(g, 'Enter'); await g.tick(2); check('drugie wraca do czolowki i listy startowej, bez skokow i z nowym losowaniem', s.mode === 'table' && title === 1 && await rows() === 50 && !clean.jumps.length && clean.seed !== done.seed, s.mode);
  await g.click('[data-do=menu]'); await g.tick(2); { const tag = await page.innerText('.wybor'), seed = (await meet()).seed, at = (await look(g)).focus; await press(g, 'ArrowUp'); check('nowy puchar jest nad zielonym przyciskiem takze dla klawiatury', (await look(g)).focus === 'nowy'); await press(g, 'Enter', 'Enter'); await g.tick(2); check('nowy puchar pyta, zanim skasuje trwajacy', (await meet()).seed === seed && (await look(g)).mode === 'menu' && /na pewno/i.test(await page.innerText('[data-do=go]')), await page.innerText('[data-do=go]')); await page.click('[data-do=tryb][data-v=cup]'); await page.focus('[data-do=go]'); await press(g, 'Enter'); await g.tick(2); check('trwajacy puchar: menu mowi, ktory konkurs, a zielony przycisk do niego wraca', /konkurs 1 z 2/i.test(tag) && at === 'go' && (await look(g)).mode === 'table' && (await meet()).seed === seed && /1 z 2/.test(await page.innerText('.pasek')), `${tag.split('\n').join(' ')}, ${at}`); }
  errors.push(...g.errors); await g.close();
  const h = await openGame({}), worn = () => h.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('halny-save-v1') ?? '{}'); return [s.suit, s.trim, s.helmet]; });
  await h.click('[data-do=settings]'); await h.click('[data-do=karta][data-v=skoczek]'); const before = await worn(); await h.page.focus('[data-do=suit]'); await press(h, 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowRight'); const after = await worn();
  check('strzalki zmieniaja kazda z trzech barw osobno', after.every((c, i) => c !== before[i]), after.join()); check('przy barwach widac skoczka', await h.page.evaluate(() => document.querySelector('#screen main').matches('.przymiarka')));
  await h.page.waitForTimeout(500); let hits = 0; const spots = [['suit', 3], ['helmet', 6], ['trim', 11], ['suit', 8], ['trim', 1], ['helmet', 4]]; // przycisk wcisniety na 60 ms, jak palcem: lista nie moze sie w tym czasie przesunac
  for (const [part, n] of spots) { const field = h.page.locator(`[data-do=${part}] .barwy i:nth-child(${n})`), want = await field.getAttribute('data-way'), old = await worn(), r = await field.boundingBox(), k = ['suit', 'trim', 'helmet'].indexOf(part); await h.page.mouse.click(r.x + r.width / 2, r.y + r.height / 2, { delay: 60 }); await h.page.waitForTimeout(30); const now = await worn(); const good = now.every((c, q) => c === (q === k ? want : old[q])); hits += good; if (!good) console.log('   ', part, n, want, old.join(), now.join()); }
  check('klik w pole palety bierze dokladnie te barwe, takze zaraz po zmianie pasa', hits === spots.length, `${hits} z ${spots.length}`);
  const pair = () => h.page.evaluate(() => JSON.parse(localStorage.getItem('halny-save-v1')).skis), label = () => h.page.innerText('[data-do=skis]'); await h.page.focus('[data-do=skis]'); const seen = [await label()], ids = new Set();
  for (let i = 0; i < 12; i++) { await press(h, 'ArrowRight'); ids.add(await pair()); seen.push(await label()); } check('strzalka przechodzi przez 12 modeli nart i wraca na poczatek', ids.size === 12 && new Set(seen).size === 12 && seen[0] === seen[12], seen[1].split('\n').join(' '));
  check('przy nartach tez widac skoczka', await h.page.evaluate(() => document.querySelector('#screen main').matches('.przymiarka')));
  errors.push(...h.errors); await h.close();
}
/** Zniszczenia: jeden przelacznik wlacza i wylacza dziury, narty i bandy, i nie wspomina o wietrze, a pauza ma ten sam. Ultra wlacza sie tylko w edytorze wiatru. */
async function ruin() {
  const g = await openGame({ save: { hill: 'przepasc' } }), { page } = g, now = async () => (await look(g)).focus, got = () => page.evaluate(() => { const j = __halny.jump, d = j.doll; return { mad: !!j.wind.mad, hole: !!j.hole, bits: !!d?.bits, breach: !!d?.breach, slam: j.slam }; });
  await page.focus('[data-do=wind]'); await press(g, 'Enter'); await g.click('[data-do=range][data-v=ultra]'); await page.focus('[data-do=ready][data-v="Orkan w plecy"]'); await press(g, 'Enter'); let s = await saved(g); check('ultra wlacza sie w edytorze wiatru', s.wind.on && s.wind.wild.mad && s.wind.wild.along === -60, JSON.stringify(s.wind.wild));
  await press(g, 'Escape'); { const tag = await page.innerText('[data-do=wind] .wlasny'), colour = await page.evaluate(() => getComputedStyle(document.querySelector('[data-do=wind] .wlasny')).backgroundImage); check('menu mowi, jaki to wiatr, a ultra ma pomaranczowa etykiete', /Orkan w plecy/.test(tag) && /255, 182, 50/.test(colour), `${tag}, ${colour}`); }
  await g.click('[data-do=settings]'); await page.focus('[data-do=ruin]'); { const says = await page.innerText('.podpis'); check('zniszczenia sa w ustawieniach, wlaczone, a opis mowi tylko o nich', await now() === 'ruin' && await page.getAttribute('[data-do=ruin]', 'aria-checked') === 'true' && /upadku/.test(says) && !/wiatr|ultra/i.test(says), says); } await press(g, 'Escape'); await g.play(); await g.bot({}); await finish(g); let j = await got(); check('w skoku: lej, pekniete narty i wyrwa w bandzie', j.mad && j.hole && j.bits && j.breach, JSON.stringify(j));
  await g.click('[data-do=menu]'); await g.click('[data-do=settings]'); await page.focus('[data-do=ruin]'); await press(g, 'Enter'); s = await saved(g); check('jeden przelacznik wylacza wszystkie trzy', !s.holes && !s.breaks && !s.damage && await page.getAttribute('[data-do=ruin]', 'aria-checked') === 'false');
  await press(g, 'Escape'); await g.play(); await g.bot({}); await finish(g); j = await got(); check('po wylaczeniu nic nie peka', j.mad && !j.hole && !j.bits && !j.breach && j.slam > 5, JSON.stringify(j));
  await page.evaluate(() => { __B.on = false; }); await g.click('[data-do=next]'); await g.tick(5); await press(g, 'Escape'); await page.focus('[data-do=ruin]'); await press(g, 'Enter'); s = await saved(g); check('ten sam przelacznik w pauzie wlacza je z powrotem', s.holes && s.breaks && s.damage && (await look(g)).sheet === 'Pauza'); await press(g, 'Enter', 'Escape'); await g.tick(3);
  await press(g, 'KeyV'); await g.tick(2); await g.click('[data-do=off]'); s = await saved(g); check('Pogoda skoczni wylacza wlasny wiatr, a ustawienia czekaja', !s.wind.on && s.wind.wild.along === -60); await press(g, 'Escape'); await g.tick(5); check('potem od razu nowy skok bez wichury', (await look(g)).phase === 'gate' && !(await got()).mad);
  errors.push(...g.errors); await g.close();
}
/** Nowe sterowanie z prawdziwych klawiszy i myszy: przysiad i puszczenie, dzwignia, ktora zostaje, boki w trudnym, a w arcade beczka i podmuch. */
async function modes() {
  const jump = (g) => g.page.evaluate(() => { const j = __halny.jump; return { phase: j.phase, load: j.loadT, push: j.pushT, tau: j.tau, side: j.side, steer: j.steer, lean: j.lean, trick: j.trick?.kind ?? null, done: j.tricks.join(), gusts: j.gusts, landing: j.landing, takeoff: j.takeoff }; });
  const start = async (g) => { await g.page.evaluate(() => __halny.setSeed(5)); await press(g, 'Enter'); await g.tick(3); await g.page.keyboard.down('Space'); await g.tick(30); };
  const edge = (t) => `j.phase==='inrun'&&j.u/Math.max(j.v,1)<${t}`;
  async function plain() {
    const g = await openGame({}), k = g.page.keyboard; await start(g); let j = await jump(g); check('trzymana spacja: start i przysiad', j.phase === 'inrun' && j.load !== null);
    await k.up('Space'); await g.tick(4000, 'j.fall!==null'); await g.tick(2); j = await jump(g); const hint = await g.page.innerText('#h-hint'), fall = await g.page.evaluate(() => __halny.jump.fall); await g.tick(4000, 'j.phase==="crash"'); const x = await g.page.evaluate(() => __halny.jump.x); check('za wczesne puszczenie to upadek na rozbiegu i spadek z progu', j.phase === 'inrun' && fall === 'early' && /Za wcześnie/.test(hint) && x > 2, `${hint}, ${fall}, ${x.toFixed(0)} m za progiem`);
    await press(g, 'KeyR'); await g.tick(3); await k.down('Space');
    await g.tick(4000, edge(0.27)); await k.up('Space'); await g.tick(30); j = await jump(g); check('puszczenie na progu to pelne wybicie', j.phase === 'flight' && j.takeoff > 0.9, j.takeoff.toFixed(2));
    await g.tick(4000, 'j.airTime>1'); await k.down('ArrowUp'); await g.tick(18); await k.up('ArrowUp'); await g.tick(1); const a = await jump(g); await g.tick(14); const b = await jump(g); check('↑ kladzie na narty, a puszczona oddaje pozycje', a.lean < b.lean - 0.04, `${a.lean.toFixed(2)} -> ${b.lean.toFixed(2)}`);
    await press(g, 'Space'); await g.tick(2); j = await jump(g); check('spacja wysoko w locie nie zaczyna ladowania', j.landing === null); await g.bot({ tau: null, land: 0 }); // do ziemi trzeba skoczka prowadzic
    await g.tick(4000, "j.phase==='flight'&&j.airTime>1&&(()=>{const a=j.hill.slope(Math.max(j.x,1)),c=-(j.vy+j.vx*Math.tan(a));return c>.2&&j.height/c<.6})()"); check('pasek ladowania widoczny', await g.page.isVisible('#h-timing')); await g.page.evaluate(() => { __B.on = false; }); await press(g, 'Space'); j = await jump(g); check('spacja przed ziemia to telemark', j.landing === 'telemark');
    { const falls = []; let far = 0; for (let i = 1; i <= 8; i++) { await g.page.evaluate((n) => { __halny.setSeed(n); __halny.act('restart'); }, i); await g.tick(3); await k.down('Space'); await g.tick(4000, edge(0.27)); await k.up('Space'); await g.tick(4000, 'j.fall||m!=="play"'); const r = await g.page.evaluate(() => [__halny.jump.fall, __halny.jump.x / __halny.jump.hill.K]); falls.push(r[0]); far = Math.max(far, r[1]); }
      check('bez steru skoczek nie doleci: w osmiu wiatrach przewraca sie w powietrzu, a do K nie dolatuje nigdy', falls.filter((f) => ['tumble', 'stall'].includes(f)).length >= 7 && far < 1, `${falls.join()}, najdalej ${far.toFixed(2)} K`); await g.page.evaluate(() => __halny.setSeed(5)); }
    await g.page.evaluate(() => __halny.act('restart')); await g.tick(3); await g.page.mouse.move(600, 200); await g.page.mouse.down(); await g.tick(4000, edge(0.27)); await g.page.mouse.up(); await g.tick(30); j = await jump(g); await g.page.mouse.move(600, 150, { steps: 4 }); await g.tick(4); const m = await jump(g); check('mysz: przycisk to przysiad i wybicie, ruch to pochylenie', j.takeoff > 0.9 && m.lean < -0.3, `${j.takeoff.toFixed(2)}, ${m.lean.toFixed(2)}`);
    errors.push(...g.errors); await g.close();
  }
  async function hard() {
    const g = await openGame({ save: { control: 'hard' } }), k = g.page.keyboard; await start(g); await g.tick(4000, edge(0.24)); await k.up('Space'); await g.tick(40); check('trudne: bez paska wybicia', !(await g.page.isVisible('#h-timing')));
    const from = (await jump(g)).side; await k.down('ArrowRight'); await g.tick(18); const j = await jump(g); await k.up('ArrowRight'); check('trudne: strzalka w prawo przechyla', j.steer > 0.3 && j.side > from + 0.1, `${from.toFixed(2)} -> ${j.side.toFixed(2)}`); errors.push(...g.errors); await g.close();
  }
  async function arcade() {
    const g = await openGame({ save: { physics: 'arcade' } }), k = g.page.keyboard; await start(g); await g.tick(4000, edge(0.26)); await k.up('Space'); await g.tick(4000, 'j.airTime>0.8');
    let j = await jump(g); check('idealne wybicie w arcade daje podmuch', j.gusts === 1); await press(g, 'ArrowLeft'); await g.tick(2); j = await jump(g); check('strzalka w bok robi beczke', j.trick === 'left');
    await g.tick(70); j = await jump(g); check('figura laduje podmuch', j.done === 'left' && j.gusts === 2, `${j.gusts}`); await press(g, 'Space'); j = await jump(g); check('spacja wysoko odpala podmuch, a nie laduje', j.gusts === 1 && j.landing === null); errors.push(...g.errors); await g.close();
  }
  async function joins() { // skocznia do lotow, zeby starczylo czasu na trzy figury
    const g = await openGame({ save: { physics: 'arcade', hill: 'przepasc' } }), k = g.page.keyboard, at = () => g.page.evaluate(() => { const j = __halny.jump, box = document.querySelector('#h-kombo'); return { kind: j.trick?.kind, held: j.trick?.grab, done: j.tricks.join(), box: box.hidden ? '' : box.innerText.replace(/\s+/g, ' ') }; });
    await start(g); await g.tick(4000, edge(0.26)); await k.up('Space'); await g.tick(4000, 'j.airTime>0.6'); await press(g, 'KeyQ'); await g.tick(6); await press(g, 'ArrowDown'); let j = await at(); check('strzalka w dol w helikopterze robi srube', j.kind === 'fullL', j.kind);
    await press(g, 'Space'); j = await at(); check('spacja w figurze to chwyt', j.held === true); await g.tick(50); await press(g, 'KeyF'); await g.tick(400, 'j.tricks.length === 2'); await g.tick(2); j = await at();
    check('poza po srubie robi kombo i widac to na liczniku', /^fullL\*,\+/.test(j.done) && /Kombo ×1,25/i.test(j.box) && /Razem/i.test(j.box), `${j.done} | ${j.box}`); await g.tick(170); j = await at(); check('licznik figur znika po chwili', j.box === '' || !j.done.endsWith('daffy'), j.box); errors.push(...g.errors); await g.close();
  }
  await Promise.all([plain(), hard(), arcade(), joins()]);
}
const ALL = { keyboard, windEditor, pointer, contest, zoom, selection, modes, ruin, fresh }, only = process.argv.slice(2).filter((n) => ALL[n]); // npm run controls -- modes selection
if (only.length) await Promise.all(only.map((n) => ALL[n]())); else { await Promise.all([keyboard(), windEditor(), pointer(), modes()]); await Promise.all([contest(), zoom(), selection()]); await Promise.all([ruin(), fresh()]); }
console.log(out.join('\n'), '\nstrona:', errors.length ? errors : 'bez bledow');
process.exitCode = errors.length || out.some((l) => l.startsWith('ZLE')) ? 1 : 0;
