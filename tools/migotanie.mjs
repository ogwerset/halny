// Migotanie i dziury w swiecie, na zywo z jadacej kamery. Dla kazdej kamery i chwili skoku:
//  miga   - piksele, ktore w srodkowej z trzech kolejnych klatek odskakuja od obu sasiednich, choc te dwie sa takie same,
//  brakuje - piksele, ktore zmieniaja sie po wylaczeniu odrzucania poza kadrem: czesc swiata znikla, choc ja widac,
//  wyciete - piksele, z ktorych gra sama usunela to, co stoi miedzy kamera a skoczkiem (FRONT w lit.js).
// node tools/migotanie.mjs [--hill krucza-gran] [--camera side,chase] [--when belka,lot] [--quality high] [--out out/migotanie]     czerwone: miga, zielone: brakuje, niebieskie: wyciete
import { mkdirSync, writeFileSync } from 'node:fs';
import { openGame, args } from './page.mjs';

const o = args(), hill = o.hill ?? 'krucza-gran', cams = String(o.camera ?? 'side,chase,visor,tower,runout,director').split(','), out = o.out ?? 'out/migotanie'; mkdirSync(out, { recursive: true });
const WHEN = { belka: "j.phase === 'gate'", rozbieg: "j.phase === 'inrun' && j.x > -45", prog: "j.phase === 'inrun' && j.x > -9", lot: "j.phase === 'flight' && j.x > j.hill.n * 0.45", przed: "j.phase === 'flight' && j.height < 2.5 && j.x > 30", wybieg: "j.phase === 'outrun' && j.landedT > 3" };
const game = await openGame({ save: { hill, quality: o.quality ?? 'high', camera: cams[0] }, width: 480, height: 270 }), { page } = game;
await page.evaluate(() => __halny.setSeed(7)); await game.click('[data-do=train]'); await game.tick(30); await game.bot({}); const rows = [];
for (const name of String(o.when ?? Object.keys(WHEN)).split(',')) {
  await game.tick(6000, WHEN[name]);
  for (const cam of cams) {
    const { flick, gone, cut, url } = await page.evaluate(async (cam) => {
      const g = __halny, v = g.view, { camera } = g.rig, scene = g.scene; g.rig.select(cam); const c = document.createElement('canvas'), W = c.width = 480, H = c.height = 270, x = c.getContext('2d', { willReadFrequently: true }), shots = [];
      const grab = () => { x.drawImage(v.renderer.domElement, 0, 0, W, H); const p = x.getImageData(0, 0, W, H).data, l = new Float32Array(W * H); for (let i = 0; i < W * H; i++) l[i] = 0.3 * p[i * 4] + 0.6 * p[i * 4 + 1] + 0.1 * p[i * 4 + 2]; return l; };
      window.__draw = false; window.__tick(1); window.__draw = true; for (let i = 0; i < 5; i++) { window.__tick(1); shots.push(grab()); } window.__draw = false;
      const shown = x.getImageData(0, 0, W, H), all = []; scene.traverse((n) => { if (n.isMesh || n.isPoints) all.push([n, n.frustumCulled]); });
      window.__paint(); const base = grab(); for (const [n] of all) n.frustumCulled = false; window.__paint(); const open = grab(); for (const [n, was] of all) n.frustumCulled = was;
      const front = []; scene.traverse((n) => { for (const m of [n.material].flat()) if (m && g.uniformsOf?.(m)?.uFront) front.push(g.uniformsOf(m).uFront); }); let w = 0, whole = base; if (front.length) { w = front[0].value.w; front[0].value.w = 0; window.__paint(); whole = grab(); front[0].value.w = w; }
      let flick = 0, gone = 0, cut = 0; for (let i = 0; i < W * H; i++) {
        let f = 0; for (let k = 1; k < shots.length - 1; k++) { const [a, b, d] = [shots[k - 1][i], shots[k][i], shots[k + 1][i]]; if (Math.abs(a - d) < 9 && Math.min(Math.abs(b - a), Math.abs(b - d)) > 26) f++; }
        const color = f ? (flick++, [255, 0, 0]) : Math.abs(open[i] - base[i]) > 14 ? (gone++, [0, 255, 0]) : Math.abs(whole[i] - base[i]) > 14 ? (cut++, [60, 90, 255]) : null; if (color) color.forEach((q, k) => { shown.data[i * 4 + k] = q; });
      }
      x.putImageData(shown, 0, 0); const k = 100 / (W * H); return { flick: flick * k, gone: gone * k, cut: cut * k, url: c.toDataURL('image/jpeg', 0.9) };
    }, cam);
    rows.push([name, cam, flick, gone, cut]); writeFileSync(`${out}/${hill}-${name}-${cam}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  }
}
console.log(hill, o.quality ?? 'high'); for (const [n, c, f, d, u] of rows.sort((a, b) => b[2] + b[3] - a[2] - a[3])) console.log('  ', n.padEnd(8), c.padEnd(9), `miga ${f.toFixed(2).padStart(5)}%  brakuje ${d.toFixed(2).padStart(5)}%  wyciete ${u.toFixed(2).padStart(5)}%`);
if (game.errors.length) console.log(game.errors.slice(0, 3)); await game.close();
