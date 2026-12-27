// Telefon w pionie: ten sam kadr lotu na kolejnych szczeblach jakosci, ile ma pikseli i ile trwa (rysuje procesor, wiec licza sie tylko proporcje). node tools/telefon.mjs [--hill krucza-gran] [--out folder] [--steps 0,2,5]
import { args, openGame } from './page.mjs';
const o = args(), g = await openGame({ save: { hill: o.hill ?? 'krucza-gran', camera: 'side' }, width: 390, height: 844, scale: 3, touch: true }), { page } = g; await g.play(); await g.bot(); await g.tick(9000, "j.phase==='flight'&&j.x>j.hill.n*0.4");
let whole = 0; for (const n of String(o.steps ?? '5,2,0').split(',').map(Number)) {
  const r = await page.evaluate((n) => { const { view, flow } = __halny, real = () => Performance.prototype.now.call(performance), gl = view.renderer.getContext(), px = new Uint8Array(4); __halny.setQuality(['low', 'medium', 'medium', 'high', 'high', 'high'][n]); view.setStep(n); __paint(); __paint(); const t = []; for (let i = 0; i < 4; i++) { const a = real(); __paint(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(real() - a); } const c = view.renderer.domElement; return { size: `${c.width}x${c.height}`, mpx: c.width * c.height / 1e6, ms: Math.min(...t) }; }, n);
  whole ||= r.ms; console.log(`szczebel ${n}: ${r.size}, ${r.mpx.toFixed(2)} mln pikseli, ${Math.round((r.ms / whole) * 100)}% czasu pierwszego`); if (o.out) await g.shot(`${o.out}/szczebel-${n}.png`);
}
if (g.errors.length) console.log(g.errors); await g.close(); process.exit(g.errors.length ? 1 : 0);
