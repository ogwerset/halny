// Ile kosztuja duchy: ta sama klatka bez nich i z nimi, na rozbiegu, w locie i nad ziemia. node tools/duch-koszt.mjs [--ile 7] [--hill stormvidda] [--telefon 1] [--out plik.png]. --ile: tyle duchow naraz, jak w pokoju, w ktorym skacza wszyscy; bez tego jeden.
// Konczy sie bledem, gdy ducha nie widac albo klatka z duchem nie miesci sie w budzecie jakosci (docs/INTERFEJSY.md).
import { args, openGame } from './page.mjs';
const LIMIT = { low: [100, 400], medium: [150, 900], high: [200, 1500] }, WHEN = { rozbieg: "j.phase === 'inrun' && j.x > -25", lot: "j.phase === 'flight' && j.airTime > 1.2", ziemia: "j.phase === 'flight' && j.height < 3 && j.airTime > 1.2" };
const o = args(), many = +(o.ile ?? 1), phone = !!o.telefon, g = await openGame(phone ? { width: 390, height: 844, scale: 2, touch: true } : { width: 1440, height: 900 }), { page } = g; let bad = 0;
for (const hill of String(o.hill ?? 'zajecza-gorka,stormvidda').split(',')) {
  await page.evaluate((h) => __halny.train(h), hill); await g.bot({ wait: 5 });
  for (const [when, until] of Object.entries(WHEN)) {
    await g.tick(6000, until);
    for (const q of phone ? ['low', 'medium'] : ['low', 'high']) {
      const r = await page.evaluate(async ([q, many]) => { const { flow, view } = __halny, { fromPilot } = await import('/src/online/podglad.js'), { createPilot } = await import('/src/core/pilot.js'); __halny.setQuality(q); flow.ghost.set(null); __paint(); __paint(); const off = view.info(), real = flow.ghost.update;
        const names = ['Kuba', 'Ola', 'Marek', 'Zuza', 'Bartek', 'Iga', 'Tomek'], pilot = () => fromPilot(createPilot(flow.hill, flow.jump.wind, { gate: flow.jump.gate, startTime: 0 }));
        if (many === 1) flow.ghost.set(pilot(), 'Kuba'); else { const list = names.slice(0, many).map((name, i) => { const p = pilot(); let n = 0; return { id: `p${i + 2}`, name, at: 0, done: false, run: { jump: p.jump, truth: p.jump, live: true, off: [0, 0], over: false, get n() { return n; }, to(t, dt, each) { const want = Math.floor((t + 0.04 * i) * 240); while (n < want && p.step()) { n++; each(p.jump, want - n); } } } }; }); flow.ghost.race({ list }, flow.hill); }
        await new Promise((k) => setImmediate_(k)); function setImmediate_(k) { const c = new MessageChannel(); c.port1.onmessage = k; c.port2.postMessage(0); } for (let i = 0; i < 200 && !flow.ghost.fresh; i++) await new Promise(setImmediate_);
        for (let i = 0; many > 1 && i < 400 && (flow.ghost.bodies.length < Math.min(2, many) || flow.ghost.bodies.some((b) => !b.ready)); i++) { flow.ghost.update(0, flow.frame, { show: false, clock: 0 }); await new Promise(setImmediate_); } const clock = flow.jump.t + 0.3, f = flow.frame, gain = 1 / (flow.world.scene.userData.post?.exposure ?? 1); real(1, { ...f, x: f.x + 6 }, { show: true, gain, clock }); real(1, { ...f, x: f.x + 6 }, { show: true, gain, clock }); real(0.016, { ...f, x: f.x + 6 }, { show: true, gain, clock }); flow.ghost.tags(__halny.rig.camera, innerWidth, innerWidth < 620 ? 4 : 8); __paint(); __paint(); const on = view.info(), visible = many === 1 ? flow.ghost.bodies.filter((b) => b.root.visible).length : flow.ghost.crowd.list.filter((g) => g.body?.root.visible || g.flag.dot.visible).length; flow.ghost.set(null); return { off, on, visible }; }, [q, many]);
      const calls = r.on.calls - r.off.calls, k = (n) => Math.round(n / 1000), over = r.on.calls > LIMIT[q][0] || r.on.triangles > LIMIT[q][1] * 1000; if (r.visible < many || over) bad++;
      console.log(hill.padEnd(14), when.padEnd(8), q.padEnd(7), `z duchami ${r.on.calls} z ${LIMIT[q][0]} wywołań i ${k(r.on.triangles)} z ${LIMIT[q][1]} tys. trójkątów, same duchy (${r.visible}) ${calls} i ${k(r.on.triangles - r.off.triangles)} tys.`, r.visible >= many ? '' : 'NIE WSZYSTKIE WIDAC', over ? 'ZA DROGO' : '');
      if (o.out && when === 'lot' && q !== 'low') await page.screenshot({ path: String(o.out).replace('.png', `-${hill}.png`) });
    }
  }
}
if (g.errors.length) { console.log(g.errors.slice(0, 4).join('\n')); bad++; } await g.close(); process.exit(bad ? 1 : 0);
