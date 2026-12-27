// Na co idzie praca karty graficznej: ta sama klatka rysowana bez kolejnych rzeczy. node tools/koszt.mjs [--hill krucza-gran] [--at rozbieg|lot|odjazd] [--camera side] [--quality high] [--telefon 1]
// Rysuje procesor, wiec milisekundy nic nie mowia o FPS. Liczy sie tylko, ile procent klatki zabiera kazda rzecz.
// Tekstury czytamy najprosciej, jak sie da: karta graficzna filtruje je prawie za darmo, a procesor nie, i zakrzywialoby to wynik.
import { args, openGame } from './page.mjs';

const o = args(), when = { rozbieg: "j.phase==='inrun'&&j.u<45", lot: "j.phase==='flight'&&j.x>j.hill.n*0.4", odjazd: "j.phase==='outrun'&&j.landedT>0.6" }, steps = o.at ? [o.at] : Object.keys(when);
const g = await openGame({ save: { hill: o.hill ?? 'krucza-gran', camera: o.camera ?? 'side' }, width: o.telefon ? 390 : 960, height: o.telefon ? 844 : 600, touch: !!o.telefon });
if (o.quality) await g.page.evaluate((q) => __halny.setQuality(q), o.quality);
await g.play(); await g.bot();
for (const at of steps) {
  await g.tick(9000, when[at]);
  const r = await g.page.evaluate(() => {
    const real = () => Performance.prototype.now.call(performance), { view, parts } = __halny, gl = view.renderer.getContext(), px = new Uint8Array(4);
    const time = () => { const t = []; for (let i = 0; i < 4; i++) { const a = real(); __paint(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(real() - a); } return Math.min(...t); };
    const seen = new Set(), plain = (t) => { if (t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && t.image && !seen.has(t)) { seen.add(t); t.minFilter = 1004; t.magFilter = 1003; t.anisotropy = 1; t.needsUpdate = true; } };
    __halny.scene.traverse((m) => { for (const k of [m.material].flat()) if (k) { for (const v of Object.values(k)) plain(v); for (const u of Object.values(k.uniforms ?? {})) plain(u.value); const p = view.renderer.properties.get(k); for (const u of Object.values(p.uniforms ?? {})) plain(u?.value); } });
    time(); const full = time(), out = [['calosc', full]];
    for (const [name, off, on] of parts()) { off(); time(); out.push([name, full - time()]); on(); }
    time(); return out;
  });
  console.log(`\n${at}: ${r[0][1].toFixed(0)} ms`); for (const [n, v] of r.slice(1).sort((a, b) => b[1] - a[1])) console.log(`  ${n.padEnd(12)} ${String(Math.round((v / r[0][1]) * 100)).padStart(3)}%`);
}
if (g.errors.length) console.log(g.errors);
await g.close();
