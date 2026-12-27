import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// npm run build: strona na serwer, folder dist z kodem w dist/kod i zasobami w dist/assets. Sciezki sa wzgledne, wiec moze stac tez w podkatalogu.
// --mode plik: kod w srodku index.html, bo tools/jeden-plik.mjs sklada z niego jeden plik do podgladu.
/** Numer na ekranie startowym: wersja z package.json i skrot zmiany, z ktorej powstala, zeby zgloszenie bledu mowilo, o ktorej grze mowa. */
const commit = () => { try { return execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: fileURLToPath(new URL('.', import.meta.url)), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const version = [JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version, commit()].filter(Boolean).join(' · ');
/** Rozmiary plikow z public/assets: z nich ekran wczytywania wie, ile zostalo. */
const home = fileURLToPath(new URL('./public/assets/', import.meta.url)), define = { __WERSJA__: JSON.stringify(version), __ROZMIARY__: JSON.stringify(Object.fromEntries(readdirSync(home, { recursive: true }).map((p) => [p.replaceAll('\\', '/'), statSync(home + p)]).filter(([, s]) => s.isFile()).map(([p, s]) => [p, s.size]))) };
export default defineConfig(({ mode }) => (mode === 'plik'
  ? { base: './', define, plugins: [viteSingleFile()], build: { outDir: 'out/plik', copyPublicDir: false, chunkSizeWarningLimit: 2000 } }
  : { base: './', define, build: { assetsDir: 'kod', chunkSizeWarningLimit: 2000, rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] } } } } }));
