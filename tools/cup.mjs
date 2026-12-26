// Caly konkurs i puchar z samej klawiatury. npm run cup -- [--mode cup|comp] [--hills sorholm,przepasc (skocznie pucharu)] [--hill krucza-gran] [--wild 1] [--watch 1 (bez pomijania rywali)] [--reload 1 (wyjscie w polowie)]
import { args, openGame } from './page.mjs';

const o = args(), mode = o.mode ?? 'cup', hill = o.hill ?? 'krucza-gran';
const wind = o.wild ? { on: true, base: 0, gust: 0.4, tempo: 1, profile: [0, 0, 0, 0, 0], wild: { on: true, along: 0, up: 0, spots: [{ at: 0.2, width: 25, power: 8, reach: 90 }] } } : undefined;
const cupHills = o.hills?.split(','), many = cupHills?.length ?? 5;
const g = await openGame({ save: { hill, ...(cupHills ? { cupHills } : {}), ...(wind ? { wind } : {}) }, width: 640, height: 360 }), { page } = g, log = [], bad = [];
const state = () => page.evaluate(() => {
  const q = (s) => document.querySelector(s)?.innerText ?? '';
  const rows = [...document.querySelectorAll('tbody tr')].filter((r) => !r.closest('.kalendarz')).map((r) => ({ me: r.classList.contains('me'), place: +r.children[0].innerText, points: +((r.querySelector('.suma') ?? r.lastElementChild).firstChild?.textContent ?? '').replace(',', '.') }));
  return { mode: __halny.mode, title: q('.sheet h2'), sub: `${q('.tabela .gora')} ${q('.sheet .dim')}`.replace(/\s+/g, ' '), card: q('.tvbar').replace(/\s+/g, ' '), focus: document.activeElement?.innerText ?? '', rows, opening: q('.pasek').replace(/\s+/g, ' '), days: [...document.querySelectorAll('.czolo .kalendarz tbody tr')].map((r) => (r.classList.contains('teraz') ? 'teraz' : r.classList.contains('potem') ? 'potem' : 'byl')).join() };
});
/** Przytrzymana spacja przewija do kolejki gracza, chyba ze ogladamy wszystko. */
async function next(until) {
  let frames = 0;
  if (!o.watch) await page.keyboard.down('Space');
  for (; frames < 60000 && !await g.tick(30, until); frames += 30);
  await page.keyboard.up('Space');
  return frames / 60;
}
await g.bot();
/** Z zielonego przycisku w gore na zakladki, w prawo do trybu i Enter: na wybranej zakladce rusza tak samo jak zielony. */
const enter = async () => { await page.keyboard.press('ArrowUp'); for (let i = 0; i < (mode === 'cup' ? 2 : 1); i++) await page.keyboard.press('ArrowRight'); const label = await page.evaluate(() => `${document.querySelector('.menu .nazwa').innerText}, ${document.querySelector('[data-do=go] span').innerText}`); await page.keyboard.press('Enter'); return label; };
await enter();
let reloaded = !o.reload, waits = [], seen = 0; // seen: ile czolowek juz bylo
for (let i = 0; i < 18 * Math.max(5, many); i++) {
  const s = await state();
  if (s.mode === 'watch') { waits.push(await next("m !== 'watch'")); continue; }
  if (s.mode === 'play') { await g.tick(9000, "m !== 'play'"); if ((await state()).mode === 'play') { bad.push('skok sie nie skonczyl'); break; } continue; }
  if (s.mode === 'menu') { log.push(`menu, fokus: ${s.focus}`); break; }
  log.push(`${s.mode}: ${s.mode === 'result' ? s.card : s.title} | ${s.sub} | dalej: ${s.focus}`);
  if (s.opening) { // czolowka: skocznia w pasie, a w pucharze kalendarz, w ktorym po kazdym konkursie przybywa zwyciezca
    log[log.length - 1] = `table: ${s.opening} | ${s.days} | dalej: ${s.focus}`; const done = s.days.split(',').filter((d) => d === 'byl').length;
    if (mode === 'cup' && (s.days.split(',').length !== many || done !== seen++ || !s.opening.includes(`konkurs ${done + 1} z ${many}`))) bad.push(`zly kalendarz: ${s.opening} ${s.days}`);
  }
  if (s.mode === 'table') {
    if (!/lista startowa/.test(s.sub) && s.rows.some((r, k) => k && s.rows[k - 1].points < r.points)) bad.push(`zla kolejnosc: ${s.title}`);
    const me = s.rows.find((r) => r.me), said = /(\d+)\. miejsc/.exec(`${s.title} ${s.sub}`)?.[1];
    if (said && +said !== me.place) bad.push(`tytul mowi ${said}, tabela ${me.place}: ${s.title}`);
    if (mode === 'comp' && /końcowe/.test(s.sub)) break;
  }
  if (!reloaded && s.mode === 'result') { // zamkniecie karty w polowie konkursu
    reloaded = true;
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem('halny-save-v1')).cup);
    await g.reload(); await g.tick(3); await g.bot();
    const label = await enter();
    await g.tick(3);
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('halny-save-v1')).cup);
    log.push(`przeladowanie: ${label}, zapis ten sam: ${JSON.stringify(before) === JSON.stringify(after)}`);
    if (JSON.stringify(before) !== JSON.stringify(after)) bad.push('wznowienie zmienilo zapis');
    continue;
  }
  await page.keyboard.press('Enter');
  if ((await state()).mode === s.mode && s.mode === 'result') await g.tick(2);
}
console.log(log.join('\n'));
console.log(`czekanie na swoj skok: ${waits.map((w) => w.toFixed(0)).join(', ')} s | bledy: ${bad.length ? bad : 'brak'} | strona: ${g.errors.length ? g.errors : 'bez bledow'}`);
await g.close();
process.exitCode = bad.length || g.errors.length ? 1 : 0;
