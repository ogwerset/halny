// Otoczenie skoczni z kamer gracza: menu, belka, lot z tylu i z boku, wieza, z zeskoku, odjazd. node tools/miejsce.mjs [--hill a,b] [--quality high] [--only menu,bok] [--width 640 --height 360] [--dron 1]
// Kadry ida do out/miejsce/<skocznia>-<kadr>.png, bez zegarow, zeby bylo widac sam swiat.
import { args, openGame } from './page.mjs';
import { BY_SIZE } from '../src/core/hills.js';

const o = args(), out = o.out ?? 'out/miejsce', only = o.only ? o.only.split(',') : null, size = { width: +(o.width ?? 640), height: +(o.height ?? 360) };
for (const hill of o.hill ? o.hill.split(',') : BY_SIZE.map((h) => h.id)) {
  const g = await openGame({ save: { hill, camera: 'side' }, ...size }), { page } = g;
  if (o.quality) await page.evaluate((q) => __halny.setQuality(q), o.quality);
  await page.addStyleTag({ content: 'body > *:not(#stage) { visibility: hidden !important; } body > *:not(#stage) * { visibility: hidden !important; }' });
  const shot = async (name, camera = null) => { if (only && !only.includes(name)) return; if (camera) await page.evaluate((c) => __halny.rig.select(c), camera); await g.tick(camera ? 3 : 1); await g.shot(`${out}/${hill}-${name}.png`); };
  await g.tick(20); await shot('menu'); if (!only || only.includes('menu2')) { await g.tick(1500); await shot('menu2'); }
  /** Kamera z gory, ktorej gracz nie ma: do sprawdzania ukladu. */
  if (o.dron || only?.some((n) => n.startsWith('dron'))) for (const [name, eye, at] of [['dron1', [-70, 62, 10], [150, 0, -10]], ['dron2', [290, 70, 95], [-20, 20, -10]], ['dron3', [70, 26, -5], [70, 8, -90]], ['dron4', [-10, 30, -10], [-60, 8, -70]]]) {
    await page.evaluate(([eye, at]) => { const { rig: { camera }, world, view, jump } = __halny, h = __halny.HILLS.find((x) => x.id === JSON.parse(localStorage['halny-save-v1']).hill), s = h.endX; camera.position.set(s + eye[0], h.flatY + eye[1], eye[2]); camera.fov = 55; camera.lookAt(s + at[0], h.flatY + at[1], at[2]); camera.updateProjectionMatrix(); view.follow(camera, true); view.__real(world.scene, camera, 0.016); }, [eye, at]);
    await page.screenshot({ path: `${out}/${hill}-${name}.png` });
  }
  if (!only || only.some((n) => !/menu|dron/.test(n))) {
    await g.click('[data-do=train]'); await g.bot(); await g.tick(2); await shot('belka', 'chase'); await page.evaluate(() => __halny.rig.select('side'));
    await g.tick(3000, "j.phase==='inrun'&&j.u<30"); await shot('rozbieg', 'tower');
    await g.tick(3000, "j.phase==='flight'&&j.x>j.hill.n*0.12"); await shot('lot-tyl', 'chase');
    await g.tick(3000, "j.phase==='flight'&&j.x>j.hill.n*0.35"); await shot('lot-bok', 'side'); await shot('lot-wieza', 'tower');
    await g.tick(3000, "j.phase==='flight'&&j.x>j.hill.n*0.62"); await shot('lot-bok2', 'side'); await shot('lot-tyl2', 'chase'); await shot('zeskok', 'runout');
    await g.tick(6000, "j.phase==='outrun'||j.phase==='crash'"); await g.tick(50); await shot('odjazd', 'side'); await shot('odjazd-tyl', 'chase');
  }
  if (g.errors.length) console.log(hill, g.errors.slice(0, 4)); else console.log(hill, 'bez bledow');
  await g.close();
}
