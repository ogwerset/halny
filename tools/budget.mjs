// Koszt klatki w kazdej fazie skoku. npm run budget -- [--hill krucza-gran] [--quality high]. Kod 1, gdy budzet z INTERFEJSY.md jest przekroczony.
// Wywolania i trojkaty sa prawdziwe, razem z cieniami. Czas JS mierzy procesor chmury, wiec to tylko orientacja.
import { args, openGame } from './page.mjs';

const o = args(), hill = o.hill ?? 'krucza-gran', levels = o.quality ? [o.quality] : ['low', 'medium', 'high'];
const LIMIT = { low: { calls: 100, triangles: 4e5, js: 3 }, medium: { calls: 150, triangles: 9e5, js: 4 }, high: { calls: 200, triangles: 1.5e6, js: 4 }, ultra: { calls: 220, triangles: 2e6, js: 4 } };
const landed = "j.phase==='outrun'||j.phase==='crash'";
const STEPS = [['belka', null], ['rozbieg', "j.phase==='inrun'&&j.u<30"], ['lot', "j.phase==='flight'&&j.x>j.hill.n*0.4"], ['ladowanie', landed], ['odjazd', null]];
const over = [];

for (const q of levels) {
  const g = await openGame({ save: { hill }, width: 1280, height: 720 }), { page } = g;
  await page.evaluate((v) => __halny.setQuality(v), q);
  await g.play(); await g.tick(60); await g.bot(); await g.tick(2); // pierwsze klatki to jeszcze rozgrzewka przegladarki, a nie koszt belki
  console.log(`\n${hill}, ${q}`);
  for (const [name, until] of STEPS) {
    if (until) await g.tick(9000, until); else if (name === 'odjazd') await g.tick(40);
    const r = await page.evaluate(() => {
      const real = () => Performance.prototype.now.call(performance), t = [];
      __paint();
      const info = __halny.view.info();
      for (let i = 0; i < 12; i++) { const a = real(); __tick(1); t.push(real() - a); }
      return { ...info, js: t.sort((a, b) => a - b)[6] };
    });
    const bad = ['calls', 'triangles', 'js'].filter((k) => r[k] > LIMIT[q][k]);
    over.push(...bad.map((k) => `${q}/${name}: ${k}`));
    console.log(`${name.padEnd(10)} wywolania ${String(r.calls).padStart(4)}  trojkaty ${String(Math.round(r.triangles / 1000)).padStart(5)} tys.  tekstury ${String(r.textures).padStart(3)}  JS ${r.js.toFixed(2)} ms${bad.length ? `  PONAD BUDZET: ${bad}` : ''}`);
  }
  if (g.errors.length) { console.log(g.errors); over.push('bledy strony'); }
  await g.close();
}
console.log(over.length ? `\nPrzekroczone: ${over.join(', ')}` : '\nBudzet w normie');
process.exitCode = over.length ? 1 : 0;
