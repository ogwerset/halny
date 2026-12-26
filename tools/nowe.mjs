// Czy w trakcie skoku i upadku karta musi zlozyc nowy program (kazdy to przyciecie w najgorszej chwili): node tools/nowe.mjs --cases kafar,pralka,bok,orkan,glowa,arcade,powtorka [--quality high] [--hill ...]
import { args, openGame } from './page.mjs';
import { wildWind } from '../src/core/wind.js';

const o = args(), CASES = { kafar: { wind: 'Kafar' }, pralka: { wind: 'Pralka' }, bok: { wind: 'Taran z boku' }, orkan: { wind: 'Orkan w plecy', hill: 'przepasc' }, glowa: { bot: { force: -1 } }, skok: { bot: { air: true } }, arcade: { bot: { force: 1 }, physics: 'arcade' }, powtorka: { bot: { force: -1 }, replay: true } }; let bad = 0;
await Promise.all((o.cases ?? 'kafar,glowa').split(',').map(async (name) => {
  const c = CASES[name], g = await openGame({ save: { hill: o.hill ?? c.hill ?? 'krucza-gran', quality: o.quality ?? 'high', streams: false, camera: o.cam ?? 'side', physics: c.physics, ...(c.wind ? { wind: { on: true, ...wildWind(c.wind) } } : {}) }, width: 320, height: 180 });
  await g.page.evaluate(() => __halny.setSeed(7)); await g.click('[data-do=train]'); await g.tick(60); await g.bot(c.bot ?? {});
  const rows = await g.page.evaluate((replay) => {
    const r = __halny.view.renderer, seen = new Set(), rows = [], j = () => __halny.jump; let last = null;
    const see = (tag) => { window.__paint(); const fresh = r.info.programs.filter((p) => !seen.has(p.cacheKey)); fresh.forEach((p) => seen.add(p.cacheKey)); if (last && fresh.length) rows.push(`${tag}: ${fresh.length} (${fresh.map((p) => p.name || '?').join()})`); last = true; };
    see('belka'); window.__tick(60); see('rozbieg'); window.__tick(4000, () => j().phase === 'flight'); see('prog'); window.__tick(30); see('lot'); window.__tick(6000, () => j().phase === 'crash' || j().phase === 'outrun');
    for (let n = 0; n < 160; n += n < 5 ? 1 : 16) { see(`ziemia +${n}`); window.__tick(n < 5 ? 1 : 16); }
    if (replay) { window.__tick(900, () => __halny.mode === 'result'); document.querySelector('[data-do=replay]')?.click(); for (let n = 0; n < 12; n++) { window.__tick(40); see(`powtorka ${n}`); } }
    return rows;
  }, !!c.replay);
  bad += rows.length; console.log(`${rows.length ? 'ZLE' : 'ok '} ${name} ${rows.join('; ')} ${g.errors.slice(0, 2).join(' ')}`); await g.close();
}));
process.exitCode = bad ? 1 : 0;
