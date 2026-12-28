// Maszyny na plac budowy: z modeli glTF robi jeden plik z bryla i jeden atlas barw, w kolorach Dzokerka. Modele sa z Sketchfaba na licencji CC BY 4.0 (public/assets/budowa/ZRODLA.json), oryginaly waza ok. 190 MB i nie leza w repo.
// npm i --no-save meshoptimizer; node tools/maszyny.mjs --koparka <folder> --wywrotka <folder> --ladowarka <folder> [--podglad out/maszyny]. W folderach leza rozpakowane scene.gltf, scene.bin i textures/.
import { createRequire } from 'node:module';
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { normalize, resolve } from 'node:path';
import { createServer } from 'vite';
import { args } from './page.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), o = args(), OUT = fileURLToPath(new URL('../public/assets/budowa/', import.meta.url)), KINDS = ['koparka', 'wywrotka', 'ladowarka'];
for (const k of KINDS) if (!existsSync(`${o[k]}/scene.gltf`)) throw new Error(`Brak modelu: --${k} <folder ze scene.gltf>`);
const server = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), logLevel: 'error', server: { port: 0, hmr: false, watch: null }, plugins: [{ name: 'modele', configureServer(s) { s.middlewares.use('/__model', (q, a) => {
  const [, kind, ...rest] = decodeURIComponent(q.url.split('?')[0]).split('/'), root = KINDS.includes(kind) && resolve(o[kind]), file = root && normalize(`${root}/${rest.join('/')}`);
  if (!file || !file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { a.statusCode = 404; a.end(); return; } createReadStream(file).pipe(a);
}); s.middlewares.use('/__maszyny', (q, a) => { a.setHeader('content-type', 'text/html'); a.end('<!doctype html><body style="margin:0"><script type="module" src="/tools/maszyny-strona.js"></script>'); }); } }] });
await server.listen(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 1500, height: 900 } }); let bad = 0;
page.on('pageerror', (e) => { bad++; console.log('BLAD', e.message); }); page.on('console', (m) => { if (m.type() === 'log') console.log(m.text()); });
await page.goto(`http://localhost:${server.httpServer.address().port}/__maszyny`); await page.waitForFunction(() => window.zrob);
const { head, body, atlas } = await page.evaluate(() => window.zrob()), text = Buffer.from(JSON.stringify(head)), size = Buffer.alloc(4), raw = Buffer.from(body, 'base64'), pad = Buffer.alloc((4 - ((4 + text.length) % 4)) % 4, 32); size.writeUInt32LE(text.length + pad.length);
mkdirSync(OUT, { recursive: true }); const bin = deflateRawSync(Buffer.concat([size, text, pad, raw]), { level: 9 }), image = Buffer.from(atlas, 'base64'); writeFileSync(`${OUT}maszyny.bin`, bin); writeFileSync(`${OUT}maszyny.webp`, image);
console.log(`maszyny.bin ${Math.round(bin.length / 1024)} kB, maszyny.webp ${Math.round(image.length / 1024)} kB`);
if (o.podglad) { mkdirSync(o.podglad, { recursive: true }); for (const low of [0, 1]) { await page.evaluate((v) => window.podglad(v), low); await page.screenshot({ path: `${o.podglad}/${low ? 'niska' : 'wysoka'}.png` }); } }
await browser.close(); await server.close(); process.exitCode = bad ? 1 : 0;
