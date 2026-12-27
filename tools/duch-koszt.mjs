// Ile kosztuje duch: ta sama klatka lotu bez niego i z nim. node tools/duch-koszt.mjs [--hill stormvidda] [--out plik.png]
import { args, openGame } from './page.mjs';
const o = args(), g = await openGame({ width: 1440, height: 900 }), { page } = g; let bad = 0;
for (const hill of String(o.hill ?? 'zajecza-gorka,stormvidda').split(',')) {
  await page.evaluate((h) => __halny.train(h), hill); await g.bot({ wait: 5 }); await g.tick(4000, "j.phase === 'flight' && j.airTime > 1.2");
  for (const q of ['low', 'high']) {
    const r = await page.evaluate(async (q) => { const { flow, view } = __halny, { fromPilot } = await import('/src/online/podglad.js'), { createPilot } = await import('/src/core/pilot.js'); __halny.setQuality(q); flow.ghost.set(null); __paint(); __paint(); const off = view.info(), real = flow.ghost.update;
      flow.ghost.set(fromPilot(createPilot(flow.hill, flow.jump.wind, { gate: flow.jump.gate, startTime: 0 })), 'Kuba'); await new Promise((k) => setImmediate_(k)); function setImmediate_(k) { const c = new MessageChannel(); c.port1.onmessage = k; c.port2.postMessage(0); } for (let i = 0; i < 200 && !flow.ghost.fresh; i++) await new Promise(setImmediate_);
      const f = flow.frame, gain = 1 / (flow.world.scene.userData.post?.exposure ?? 1), began = performance.now(); real(0.016, { ...f, x: f.x + 6 }, { show: true, gain }); real(0.016, { ...f, x: f.x + 6 }, { show: true, gain }); __paint(); __paint(); return { off, on: view.info(), visible: flow.ghost.root.visible }; }, q);
    const calls = r.on.calls - r.off.calls, tri = Math.round((r.on.triangles - r.off.triangles) / 1000); if (!r.visible) bad++; console.log(hill, q, `bez ducha ${r.off.calls} wywolan i ${Math.round(r.off.triangles / 1000)} tys., duch dokłada ${calls} i ${tri} tys.`, r.visible ? '' : 'NIEWIDOCZNY');
    if (o.out && q === 'high') await page.screenshot({ path: String(o.out).replace('.png', `-${hill}.png`) });
  }
}
if (g.errors.length) { console.log(g.errors.slice(0, 4).join('\n')); bad++; } await g.close(); process.exit(bad ? 1 : 0);
