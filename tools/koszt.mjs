// Na co idzie praca karty graficznej: ta sama klatka rysowana bez kolejnych rzeczy. node tools/koszt.mjs [--hill krucza-gran] [--at rozbieg|lot|odjazd] [--camera side] [--quality high] [--telefon 1]
// Dwie wersje gry na przemian, ta sama klatka: --obok <katalog drugiej wersji, z node_modules>. Wypisuje, o ile procent ta jest tansza od tamtej.
// Karte udaje procesor, wiec liczby nic nie mowia o FPS, licza sie tylko procenty. Na Linuksie mierzymy czas procesora programu, ktory ja udaje: zator na maszynie go nie zmienia. Gdzie indziej zostaje zegar.
// Udawana karta liczy obie strony kazdego if w shaderze, wiec oszczednosc widac tylko z tego, co wypada przed zlozeniem programu (#ifdef).
// Pojedyncza czesc ma rozrzut do kilku punktow procentowych, wiec liczy sie to, co powtarza sie w dwoch przebiegach.
// Tekstury czytamy najprosciej, jak sie da: karta graficzna filtruje je prawie za darmo, a procesor nie, i zakrzywialoby to wynik.
import { readdirSync, readFileSync } from 'node:fs';
import { args, openGame } from './page.mjs';

const o = args(), when = { rozbieg: "j.phase==='inrun'&&j.u<45", lot: "j.phase==='flight'&&j.x>j.hill.n*0.4", odjazd: "j.phase==='outrun'&&j.landedT>0.6" }, steps = o.at ? [o.at] : o.obok ? ['lot'] : Object.keys(when);
const file = (p, name) => { try { return readFileSync(`/proc/${p}/${name}`, 'utf8'); } catch { return ''; } }, parent = (p) => +file(p, 'stat').split(') ')[1]?.split(' ')[1] || 0, mine = (p) => { for (; p > 1; p = parent(p)) if (+p === process.pid) return true; return false; };
const taken = new Set(), card = () => { let all = []; try { all = readdirSync('/proc'); } catch { return null; } const pid = all.find((p) => /^\d+$/.test(p) && !taken.has(p) && file(p, 'cmdline').includes('--type=gpu-process') && mine(p)); taken.add(pid); return pid; };
const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

async function start(open) {
  const g = await open({ save: { hill: o.hill ?? 'krucza-gran', camera: o.camera ?? 'side' }, width: o.telefon ? 390 : 960, height: o.telefon ? 844 : 600, scale: o.telefon ? 3 : 1, touch: !!o.telefon }), pid = card();
  if (o.quality) await g.page.evaluate((q) => { __halny.setQuality(q); if (matchMedia('(pointer: coarse)').matches) __halny.view.setStep({ low: 0, medium: 2, high: 5 }[q] ?? 5); }, o.quality);
  await g.play(); await g.bot();
  const spent = () => { const f = file(pid, 'stat').split(') ')[1].split(' '); return (+f[11] + +f[12]) * 10; }, draw = (n) => g.page.evaluate((n) => __draw(n), n);
  const cost = async (n = 6) => { await draw(2); if (!pid) return (await draw(n)) / n; const a = spent(); await draw(n); return (spent() - a) / n; };
  const go = async (at) => { await g.tick(9000, when[at]); await g.page.evaluate(() => {
    const real = () => Performance.prototype.now.call(performance), { view, world } = __halny, gl = view.renderer.getContext(), px = new Uint8Array(4);
    globalThis.__draw = (n) => { const a = real(); for (let i = 0; i < n; i++) { __paint(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return real() - a; };
    const seen = new Set(), plain = (t) => { if (t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && t.image && !seen.has(t)) { seen.add(t); t.minFilter = 1004; t.magFilter = 1003; t.anisotropy = 1; t.needsUpdate = true; } };
    world.scene.traverse((m) => { for (const k of [m.material].flat()) if (k) { for (const v of Object.values(k)) plain(v); for (const u of Object.values(k.uniforms ?? {})) plain(u.value); const p = view.renderer.properties.get(k); for (const u of Object.values(p.uniforms ?? {})) plain(u?.value); } });
    __draw(4);
  }); };
  return { g, cost, go };
}

const one = await start(openGame), games = [one];
if (o.obok) games.push(await start((await import(`${o.obok}/tools/page.mjs`)).openGame));
for (const at of steps) {
  for (const it of games) await it.go(at);
  if (o.obok) {
    const all = games.map(() => []); for (let i = 0; i < 7; i++) for (const [k, it] of games.entries()) all[k].push(await it.cost());
    const [now, was] = all.map(middle), info = await Promise.all(games.map((it) => it.g.page.evaluate(() => __halny.view.info()))); console.log(`${at}: ${Math.round((1 - now / was) * 100)}% taniej, wywolan ${info[1].calls} -> ${info[0].calls}, trojkatow ${Math.round(info[1].triangles / 1000)} -> ${Math.round(info[0].triangles / 1000)} tys. (${was.toFixed(0)} -> ${now.toFixed(0)}, rozrzut ${Math.min(...all[0]).toFixed(0)}-${Math.max(...all[0]).toFixed(0)})`); continue;
  }
  const names = await one.g.page.evaluate(() => { globalThis.__parts = __halny.parts(); return __parts.map(([n]) => n); }), out = []; await one.cost(9); const base = [await one.cost(3)];
  for (const [i, name] of names.entries()) { await one.g.page.evaluate((i) => __parts[i][1](), i); const without = await one.cost(3); await one.g.page.evaluate((i) => __parts[i][2](), i); base.push(await one.cost(3)); out.push([name, (base.at(-1) + base.at(-2)) / 2 - without]); } // calosc przed i po kazdej czesci, bo z czasem plynie
  const full = middle(base); console.log(`\n${at}: ${full.toFixed(0)} ms`); for (const [n, v] of out.sort((a, b) => b[1] - a[1])) console.log(`  ${n.padEnd(12)} ${String(Math.round((v / full) * 100)).padStart(3)}%`);
}
for (const { g } of games) { if (g.errors.length) console.log(g.errors); await g.close(); }
process.exit(0);
