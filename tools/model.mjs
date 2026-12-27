// Plansza modelu w rendererze gry. npm run model -- [--glb /tools/blender/wynik/skoczek.glb] [--set obrot|pozy|blisko] [--out out/model.png] [--scale 1] [--clay 1]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createServer } from 'vite';
import { args } from './page.mjs';

const o = args(), { chromium } = createRequire(import.meta.url)('playwright'), root = fileURLToPath(new URL('..', import.meta.url));
const SETS = {
  obrot: [0, 45, 90, 180, 225].map((az) => ({ az })),
  blisko: [{ az: 25, at: [0, 1.5, 0], r: 1.7, h: 700, w: 600 }, { az: 90, at: [0, 1.45, 0], r: 1.9, h: 700, w: 600 }, { az: 40, at: [0, 0.2, 0], r: 2.2, h: 700, w: 700 }, { az: 200, at: [0, 1.2, 0], r: 2.4, h: 700, w: 600 }],
};
const side = { w: 900, h: 800, az: 90, r: 5.6, fov: 24, at: [0.05, 0.8, 0] };
SETS.pozy = ['dojazd', 'wybicie', 'lot', 'dwieNogi', 'telemark'].map((pose) => ({ ...side, pose, at: pose === 'lot' ? [0.2, 1.1, 0] : side.at }));
SETS.skos = SETS.pozy.map((s) => ({ ...s, az: 38, el: 14 }));
SETS.tyl = SETS.pozy.map((s) => ({ ...s, az: 205, el: 16 }));
SETS.lot = [{ ...side, pose: 'lot', at: [0.2, 1.1, 0], az: 4, el: 4 }, { ...side, pose: 'lot', at: [0.2, 1.1, 0], az: 180, el: 24 }, { ...side, pose: 'lot', at: [0.2, 1.1, 0], az: 48, el: -2 }];
SETS.detal = [{ ...side, pose: 'dojazd', r: 3, at: [0.1, 0.6, 0], az: 70 }, { ...side, pose: 'dojazd', r: 3, at: [0, 0.6, 0], az: 215, el: 20 }, { ...side, pose: 'lot', r: 3.2, at: [0.4, 1.35, 0], az: 30, el: -8 }, { ...side, pose: 'telemark', r: 3.2, at: [0, 0.8, 0], az: 60 }];
// te same ujecia, co na zdjeciach zawodnikow z docs/ZRODLA.md
SETS.zdjecia = [{ pose: 'luz', az: -78, el: 3, r: 7, fov: 17, at: [0, 0.95, 0], w: 586, h: 1000 }, { az: 8, el: 8, at: [0, 1.32, 0], r: 6, fov: 13.5, w: 836, h: 1000 }, { pose: 'lot', az: 48, el: 6, r: 3.4, fov: 22, at: [0.55, 1.42, 0], w: 1422, h: 1000 }, { pose: 'lot', az: -78, el: -8, r: 5, fov: 23, at: [0.75, 1.1, 0], w: 1422, h: 1000 }];
/** Miejsca, w ktorych model lubi sie psuc: dol plecow i kolana w kucki, bark w telemarku, belka. */
const near = (pose, az, el, at, r = 2.6) => ({ pose, az, el, at, r, fov: 26, w: 800, h: 700 });
SETS.stawy = [near('dojazd', 215, 25, [-0.1, 0.7, 0]), near('dojazd', 100, 5, [0, 0.6, 0]), near('telemark', 60, 6, [0, 0.8, 0]), near('telemark', 30, 5, [0, 1.35, 0], 2), near('belka', 60, 10, [-0.3, 0.6, 0]), near('belka', 160, 20, [-0.3, 0.6, 0]), near('lot', 130, 30, [0.3, 1.1, 0], 3.4), near('lot', 20, -12, [0.5, 1.25, 0], 3)];
/** Przod, bok i lot: to samo ujecie dla dwoch modeli i zdjecia. */
SETS.proba = [{ pose: 'luz', az: 0, el: 3, r: 7, fov: 17, w: 640, h: 1000 }, { pose: 'luz', az: 90, el: 3, r: 7, fov: 17, w: 640, h: 1000 }, { pose: 'lot', az: 78, el: -4, r: 5, fov: 24, at: [0.55, 1.15, 0], w: 1300, h: 1000 }];
const server = await createServer({ root, logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ deviceScaleFactor: +(o.scale ?? 1) }), base = `http://localhost:${server.httpServer.address().port}`;
page.on('pageerror', (e) => console.log(e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(m.text()); });
await page.goto(`${base}/tools/model.html`); await page.waitForFunction(() => window.__ready);
const glb = o.glb ?? '/tools/blender/wynik/skoczek.glb';
if (glb.startsWith('/tmp')) { await page.route('**/__glb', (r) => r.fulfill({ body: readFileSync(glb), contentType: 'model/gltf-binary' })); await page.evaluate((c) => __model.load('/__glb', c).then(() => 0), !!o.clay); }
else await page.evaluate(([u, c]) => __model.load(u, c).then(() => 0), [glb, !!o.clay]);
const shots = [];
for (const s of SETS[o.set ?? 'obrot']) {
  const { w = 500, h = 900 } = s;
  await page.setViewportSize({ width: w, height: h });
  await page.evaluate((v) => __model.shot(v), s);
  shots.push((await page.screenshot()).toString('base64'));
}
await page.setViewportSize({ width: 4600, height: 1200 });
await page.setContent(`<body style="margin:0;display:inline-flex;gap:4px;background:#222">${shots.map((s) => `<img style="height:${o.h ?? 700}px" src="data:image/png;base64,${s}">`).join('')}</body>`);
const out = o.out ?? 'out/model.png'; mkdirSync(dirname(out), { recursive: true });
await (await page.$('body')).screenshot({ path: out });
await browser.close(); await server.close();
