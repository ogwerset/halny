// Arkusz wszystkich kaskow, gogli albo kombinezonow na skoczku, w prawdziwej grze i swietle skoczni.
// node tools/przymiarka.mjs [--co kaski|gogle|stroje] [--hill wielki-orlik] [--w 300] [--views '60:8;150:20;0:70'] [--barwy '#c9401b,#15263d;...'] [--tylko id,id] [--out out/kaski.png]      widok: kat w poziomie (0 z przodu):kat w pionie; barwy: kask albo kombinezon i drugi kolor
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { openGame, args } from './page.mjs';
import { GOGLE } from '../src/game/gogle.js';
import { KASKI } from '../src/game/kaski.js';
import { STROJE } from '../src/game/kombinezony.js';

const o = args(), w = +(o.w ?? 300), stroje = o.co === 'stroje', kaski = (o.co ?? 'kaski') === 'kaski', list = (stroje ? STROJE : kaski ? KASKI : GOGLE).filter((m) => !o.tylko || o.tylko.split(',').includes(m.id)), out = o.out ?? 'out/przymiarka.png';
const views = String(o.views ?? (stroje ? '15:4;150:6' : kaski ? '65:8;150:25' : '20:3')).split(';').map((v) => v.split(':').map(Number)), dyes = String(o.barwy ?? (kaski || stroje ? '#c9401b,#15263d;#1d4b9a,#e6e9ec;#dba90e,#1c6b34' : '#1b1d21,#3f8fc9')).split(';').map((v) => v.split(','));
const game = await openGame({ save: { hill: o.hill ?? 'wielki-orlik', camera: 'side' }, width: w, height: w }), files = [], errors = [];
await game.play(); if (stroje) { await game.bot(); await game.tick(9000, "j.phase==='outrun'&&j.landedT>7"); } else await game.tick(80); await game.page.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important }' });
await game.page.evaluate((whole) => { const v = __halny.view, own = v.__real; v.__real = (...x) => { const c = x.find((a) => a?.isCamera), s = x.find((a) => a?.isScene), f = window.__near; if (f && c && s) {
  let b = null; s.traverse((n) => { if (n.name === 'head' && n.isBone) b = n; }); s.updateMatrixWorld(true); const e = b.matrixWorld.elements, [az, el] = f.map((a) => a * Math.PI / 180), far = whole ? 7 : 1.15, at = [e[12] + 0.02, e[13] + (whole ? -0.68 : 0.1), e[14]];
  c.up.set(0, 1, 0); c.position.set(at[0] + Math.cos(az) * Math.cos(el) * far, at[1] + Math.sin(el) * far, at[2] + Math.sin(az) * Math.cos(el) * far); c.lookAt(...at); c.fov = 17; c.near = 0.1; c.updateProjectionMatrix(); c.updateMatrixWorld(); v.follow(c, true); v.follow(c, false); } own(...x); }; }, stroje);
for (const [i, m] of list.entries()) for (const view of views) {
  const [helmet, trim] = dyes[i % dyes.length];
  await game.page.evaluate(([look, view]) => { window.__near = view; __halny.jumper.setLook({ suit: look.suit, ...look }); }, [{ suit: stroje ? helmet : '#c9401b', helmet, trim, country: 'POL', [stroje ? 'suitArt' : kaski ? 'helmetArt' : 'goggles']: m.id }, view]);
  await game.tick(2); const f = `out/przymiarka/${process.pid}-${files.length}.png`; await game.shot(f); files.push([f, m.name]);
}
errors.push(...game.errors); await game.close();
const { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), cols = Math.max(views.length, Math.floor(6 / views.length) * views.length), p = await b.newPage({ viewport: { width: w * cols, height: w * Math.ceil(files.length / cols) } });
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px);font:700 15px sans-serif;color:#fff">${files.map(([f, name]) => `<div style="position:relative;height:${w}px"><img width=${w} src="data:image/png;base64,${readFileSync(f).toString('base64')}"><b style="position:absolute;left:6px;top:4px;text-shadow:0 0 4px #000">${name}</b></div>`).join('')}`);
mkdirSync(dirname(out), { recursive: true }); await p.screenshot({ path: out }); await b.close(); console.log(out, errors.slice(0, 3));
