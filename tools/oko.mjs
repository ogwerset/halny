// Dowolne ujecie skoczni, do ogladania budowli z bliska: node tools/oko.mjs --hill hala-serowina --kadry "wieza:-40,20,70>-60,10,0;dach:..." [--width 960 --height 540] [--fov 45]
// Punkty x,y,z licza sie od progu, a z litera e na poczatku (e10,5,-40) od konca wybiegu. Kadry ida do out/oko/<skocznia>-<kadr>.png.
import { args, openGame } from './page.mjs';

const o = args(), g = await openGame({ save: { hill: o.hill ?? 'krucza-gran' }, width: +(o.width ?? 960), height: +(o.height ?? 540) }), { page } = g; await page.evaluate((q) => __halny.setQuality(q), o.quality ?? 'high');
await page.addStyleTag({ content: 'body > *:not(#stage), body > *:not(#stage) * { visibility: hidden !important; }' }); await g.tick(30);
for (const kadr of o.kadry.split(';')) {
  const [name, way] = kadr.split(':');
  await page.evaluate(([way, fov]) => { const { rig: { camera }, world, view } = __halny, h = __halny.HILLS.find((v) => v.id === JSON.parse(localStorage['halny-save-v1']).hill), spot = (s) => { const far = s[0] === 'e', p = s.replace('e', '').split(',').map(Number); return far ? [p[0] + h.endX, p[1] + h.flatY, p[2]] : p; }, [eye, at] = way.split('>').map(spot); camera.position.set(...eye); camera.fov = fov; camera.lookAt(...at); camera.updateProjectionMatrix(); view.follow(camera, true); view.__real(world.scene, camera, 0.016); }, [way, +(o.fov ?? 45)]);
  await page.screenshot({ path: `out/oko/${o.hill}-${name}.png` });
}
console.log(g.errors.slice(0, 4).join('\n') || 'bez bledow'); await g.close();
