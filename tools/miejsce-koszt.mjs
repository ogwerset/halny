// Koszt otoczenia na wszystkich skoczniach: menu i lot, niska i wysoka jakosc. Szybki przeglad, pelny pomiar jednej skoczni robi budget.mjs. node tools/miejsce-koszt.mjs [--hill a,b]
import { args, openGame } from './page.mjs';
import { BY_SIZE } from '../src/core/hills.js';

const o = args(), LIMIT = { low: [100, 400], high: [200, 1500] }; let over = 0;
for (const hill of o.hill ? o.hill.split(',') : BY_SIZE.map((h) => h.id)) {
  const g = await openGame({ save: { hill }, width: 640, height: 360 }), { page } = g, line = [];
  const measure = async (name) => { for (const q of ['low', 'high']) { const r = await page.evaluate((v) => { __halny.setQuality(v); __tick(2); __paint(); return __halny.view.info(); }, q), k = Math.round(r.triangles / 1000), bad = r.calls > LIMIT[q][0] || k > LIMIT[q][1]; over += bad; line.push(`${name} ${q}: ${r.calls} wyw. ${k} tys.${bad ? ' PONAD' : ''}`); } };
  await g.tick(20); await measure('menu'); await g.click('[data-do=train]'); await g.bot(); await g.tick(2); await measure('belka'); await g.tick(6000, "j.phase==='outrun'||j.phase==='crash'"); await g.tick(30); await measure('odjazd');
  console.log(hill.padEnd(14), line.join(' | '), g.errors.length ? g.errors.slice(0, 2) : ''); await g.close();
}
console.log(over ? `Ponad budzet: ${over}` : 'Budzet w normie'); process.exitCode = over ? 1 : 0;
