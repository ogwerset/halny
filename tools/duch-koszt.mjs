// Ile kosztuje duch: ta sama klatka bez niego i z nim, na rozbiegu, w locie i nad ziemia. node tools/duch-koszt.mjs [--hill stormvidda] [--telefon 1] [--out plik.png]
// Konczy sie bledem, gdy ducha nie widac albo klatka z duchem nie miesci sie w budzecie jakosci (docs/INTERFEJSY.md).
import { args, openGame } from './page.mjs';
const LIMIT = { low: [100, 400], medium: [150, 900], high: [200, 1500] }, WHEN = { rozbieg: "j.phase === 'inrun' && j.x > -25", lot: "j.phase === 'flight' && j.airTime > 1.2", ziemia: "j.phase === 'flight' && j.height < 3 && j.airTime > 1.2" };
const o = args(), phone = !!o.telefon, g = await openGame(phone ? { width: 390, height: 844, scale: 2, touch: true } : { width: 1440, height: 900 }), { page } = g; let bad = 0;
for (const hill of String(o.hill ?? 'zajecza-gorka,stormvidda').split(',')) {
  await page.evaluate((h) => __halny.train(h), hill); await g.bot({ wait: 5 });
  for (const [when, until] of Object.entries(WHEN)) {
    await g.tick(6000, until);
    for (const q of phone ? ['low', 'medium'] : ['low', 'high']) {
      const r = await page.evaluate(async (q) => { const { flow, view } = __halny, { fromPilot } = await import('/src/online/podglad.js'), { createPilot } = await import('/src/core/pilot.js'); __halny.setQuality(q); flow.ghost.set(null); __paint(); __paint(); const off = view.info(), real = flow.ghost.update;
        flow.ghost.set(fromPilot(createPilot(flow.hill, flow.jump.wind, { gate: flow.jump.gate, startTime: 0 })), 'Kuba'); await new Promise((k) => setImmediate_(k)); function setImmediate_(k) { const c = new MessageChannel(); c.port1.onmessage = k; c.port2.postMessage(0); } for (let i = 0; i < 200 && !flow.ghost.fresh; i++) await new Promise(setImmediate_);
        const f = flow.frame, gain = 1 / (flow.world.scene.userData.post?.exposure ?? 1); real(0.016, { ...f, x: f.x + 6 }, { show: true, gain }); real(0.016, { ...f, x: f.x + 6 }, { show: true, gain }); __paint(); __paint(); const on = view.info(), visible = flow.ghost.root.visible; flow.ghost.set(null); return { off, on, visible }; }, q);
      const calls = r.on.calls - r.off.calls, k = (n) => Math.round(n / 1000), over = r.on.calls > LIMIT[q][0] || r.on.triangles > LIMIT[q][1] * 1000; if (!r.visible || over) bad++;
      console.log(hill.padEnd(14), when.padEnd(8), q.padEnd(7), `z duchem ${r.on.calls} z ${LIMIT[q][0]} wywołań i ${k(r.on.triangles)} z ${LIMIT[q][1]} tys. trójkątów, sam duch ${calls} i ${k(r.on.triangles - r.off.triangles)} tys.`, r.visible ? '' : 'NIEWIDOCZNY', over ? 'ZA DROGO' : '');
      if (o.out && when === 'lot' && q !== 'low') await page.screenshot({ path: String(o.out).replace('.png', `-${hill}.png`) });
    }
  }
}
if (g.errors.length) { console.log(g.errors.slice(0, 4).join('\n')); bad++; } await g.close(); process.exit(bad ? 1 : 0);
