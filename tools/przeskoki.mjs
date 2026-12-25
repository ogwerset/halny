// Co w swiecie przeskakuje podczas jednego skoku: wycinanie sprzed kamery (FRONT), widocznosc czesci, liczba sztuk, zmiana siatki. Bez rysowania, wiec szybko.
// node tools/przeskoki.mjs [--hill krucza-gran] [--camera side,chase] [--quality high]
import { openGame, args } from './page.mjs';

const o = args(), cams = String(o.camera ?? 'side,chase,tower,visor,runout,director').split(',');
for (const hill of String(o.hill ?? 'krucza-gran').split(',')) for (const cam of cams) {
  const game = await openGame({ save: { hill, quality: o.quality ?? 'high', camera: cam }, width: 480, height: 270 }); await game.page.evaluate(() => __halny.setSeed(7)); await game.click('[data-do=train]'); await game.tick(20); await game.bot({});
  const res = await game.page.evaluate(() => {
    const g = __halny, list = []; g.scene.traverse((n) => { if (n.isMesh || n.isPoints) list.push(n); }); let front = null; for (const n of list) for (const m of [n.material].flat()) front ??= m && g.uniformsOf(m)?.uFront;
    const pathOf = (n) => { const out = []; for (let p = n; p && p !== g.scene; p = p.parent) out.unshift(p.name || p.material?.name || (p.parent ? `${p.type}${p.parent.children.indexOf(p)}` : p.type)); return out.join('/'); }, seen = (n) => { for (let p = n; p; p = p.parent) if (!p.visible) return false; return true; };
    const was = new Map(), hops = new Map(), cut = []; let w = null; const note = (n, what) => { const k = `${pathOf(n)} ${what}`; hops.set(k, (hops.get(k) ?? 0) + 1); };
    for (let i = 0; i < 1500 && !g.jump.done; i++) {
      window.__tick(1); const f = g.frame; if (front && front.value.w !== w) { cut.push(`${i}:${f.phase}@${f.x.toFixed(0)}=${front.value.w}(cam ${g.rig.camera.position.x.toFixed(0)},${g.rig.camera.position.z.toFixed(1)})`); w = front.value.w; }
      for (const n of list) { const now = [seen(n), n.count ?? n.geometry.drawRange.count, n.geometry.id], a = was.get(n); if (a) { if (a[0] !== now[0]) note(n, 'widac'); if (a[1] !== now[1] && n.isInstancedMesh) note(n, `sztuk`); if (a[2] !== now[2]) note(n, 'siatka'); } was.set(n, now); }
    }
    return { cut, hops: [...hops].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 8), front: !!front };
  });
  console.log(`${hill} ${cam}: wycinanie ${res.front ? '' : '(brak) '}${res.cut.length} zmian  ${res.cut.slice(0, 14).join(' ')}`); for (const [n, k] of res.hops) console.log('    ', k, n); await game.close();
}
