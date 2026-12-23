// Jeden plik HTML z modelem skoczka do obejrzenia bez serwera: npm run podglad -- [--glb plik.glb] [--out out/skoczek.html]
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const at = (name, normal) => { const i = process.argv.indexOf(`--${name}`); return resolve(i > 0 ? process.argv[i + 1] : normal); };
const root = fileURLToPath(new URL('.', import.meta.url)), glb = at('glb', 'public/assets/skoczek/skoczek.glb'), out = at('out', 'out/skoczek.html'), work = resolve('out/podglad');
if (!existsSync(glb)) { console.error(`Brak modelu ${glb}. Zbuduj go: python tools/blender/skoczek.py`); process.exit(1); }
await build({
  root, configFile: false, logLevel: 'error', publicDir: false, plugins: [viteSingleFile()], define: { __GLB__: JSON.stringify(readFileSync(glb).toString('base64')) },
  build: { outDir: work, emptyOutDir: true, chunkSizeWarningLimit: 9000, rollupOptions: { input: resolve(root, 'skoczek.html') } },
});
mkdirSync(dirname(out), { recursive: true }); copyFileSync(resolve(work, 'skoczek.html'), out); rmSync(work, { recursive: true });
console.log(out);
