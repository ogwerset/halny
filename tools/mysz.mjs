// Mysz i gladzik jak w DSJ, prawdziwymi zdarzeniami myszy: node tools/mysz.mjs. Osobno sprawdza przegladarke, ktora w pointermove nie podaje przesuniecia kursora.
import { openGame } from './page.mjs';

const errors = []; let bad = 0; const check = (name, ok, more = '') => { console.log(ok ? 'ok ' : 'ZLE', name, more && `(${more})`); if (!ok) bad++; };
const edge = (t) => `j.phase==='inrun'&&j.u/Math.max(j.v,1)<${t}`, near = "j.phase==='flight'&&j.airTime>1&&(()=>{const a=j.hill.slope(Math.max(j.x,1)),c=-(j.vy+j.vx*Math.tan(a));return c>.2&&j.height/c<.6})()";
const jump = (g) => g.page.evaluate(() => { const j = __halny.jump; return { phase: j.phase, takeoff: j.takeoff, lean: j.lean, landing: j.landing, fall: j.fall, by: __halny.tape?.by, hint: document.querySelector('#h-hint')?.innerText ?? '' }; });
async function one(name, { start = 'mouse', off, land, old = false, control = 'simple' }) {
  const g = await openGame({ save: { control } }), m = g.page.mouse; if (old) await g.page.evaluate(() => { for (const k of ['movementX', 'movementY']) Object.defineProperty(PointerEvent.prototype, k, { get: () => 0 }); });
  await g.play(); await g.page.evaluate(() => { __halny.setSeed(5); __halny.act('restart'); }); await g.tick(3); await m.move(600, 400);
  if (start === 'mouse') { await m.down(); await m.up(); } else { await g.page.keyboard.down('Space'); } await g.tick(3); let j = await jump(g); check(`${name}: skoczek rusza`, j.phase === 'inrun');
  if (start === 'mouse') { await g.tick(10); await m.down(); await m.up(); await g.tick(2); j = await jump(g); check(`${name}: drugi klik zaraz po starcie nie pali skoku`, !j.fall && j.phase === 'inrun'); }
  await g.tick(4000, edge(0.27)); if (off === 'space') await g.page.keyboard.up('Space'); else { await m.down({ button: 'left' }); if (off === 'both') await m.down({ button: 'right' }); await m.up({ button: 'left' }); if (off === 'both') await m.up({ button: 'right' }); }
  await g.tick(30); j = await jump(g); check(`${name}: pelne wybicie`, j.phase === 'flight' && j.takeoff > 0.9 && j.landing === null, `${j.takeoff?.toFixed(2)}`);
  await m.move(600, 340, { steps: 4 }); await g.tick(6); j = await jump(g); check(`${name}: ruch w gore kladzie na narty`, j.lean < -0.25, `${j.lean.toFixed(2)}`); await m.move(600, 470, { steps: 4 }); await g.tick(6); j = await jump(g); check(`${name}: ruch w dol prostuje`, j.lean > 0.2, `${j.lean.toFixed(2)}`); await m.move(600, 395, { steps: 4 });
  await g.bot({ input: 'mouse', tau: null, land: 0 }); await g.tick(4000, near); await g.page.evaluate(() => { __B.on = false; });
  if (land === 'left') { await m.down(); await m.up(); } if (land === 'both') { await m.down({ button: 'left' }); await g.tick(3); await m.down({ button: 'right' }); await m.up({ button: 'left' }); await m.up({ button: 'right' }); } if (land === 'right') { await m.down({ button: 'right' }); await m.up({ button: 'right' }); } if (land === 'twice') { await m.down(); await m.up(); await g.tick(5); await m.down({ clickCount: 2 }); await m.up(); }
  await g.tick(1); j = await jump(g); check(`${name}: ladowanie`, j.landing === (land === 'left' ? 'telemark' : 'parallel'), `${j.landing}, ${j.phase} ${j.fall ?? ''}`); const same = await g.page.evaluate(async () => { const { playTape } = await import('/src/core/tape.js'), s = playTape(__halny.tape); return [s.x, s.landing].join() === [__halny.jump.x, __halny.jump.landing].join(); }); check(`${name}: zapis daje ten sam skok`, same);
  errors.push(...g.errors); await g.close();
}
await Promise.all([one('oba przyciski, telemark', { off: 'both', land: 'left' }), one('gladzik, dwuklik na dwie nogi', { off: 'left', land: 'twice' }), one('spacja i mysz, bez przesuniecia w pointermove', { start: 'space', off: 'space', land: 'both', old: true })]);
await one('prawy na dwie nogi', { off: 'both', land: 'right' });
{ const g = await openGame({ save: { control: 'hard' } }), m = g.page.mouse; await g.play(); await g.page.evaluate(() => { __halny.setSeed(5); __halny.act('restart'); }); await g.tick(3); await m.move(600, 300); await m.down(); await m.up(); await g.tick(4000, edge(0.27)); await m.down(); await m.up(); await g.tick(30);
  const side = () => g.page.evaluate(() => __halny.jump.side), from = await side(); await m.move(700, 300, { steps: 4 }); await g.tick(18); const to = await side(); check('trudne: mysz w prawo przechyla', to > from + 0.1, `${from.toFixed(2)} -> ${to.toFixed(2)}`);
  const hidden = await g.page.evaluate(() => document.pointerLockElement?.id ?? 'nie'); await g.page.keyboard.press('KeyP'); await g.tick(3); await g.page.waitForTimeout(200); const shown = await g.page.evaluate(() => document.pointerLockElement?.id ?? 'nie'); check('kursor znika na czas skoku, a w pauzie wraca', hidden === 'stage' && shown === 'nie', `${hidden}, ${shown}`); errors.push(...g.errors); await g.close(); }
console.log('strona:', errors.length ? errors : 'bez bledow'); process.exit(bad || errors.length ? 1 : 0);
