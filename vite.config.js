import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// npm run build: strona na serwer, folder dist z kodem w dist/kod i zasobami w dist/assets. Sciezki sa wzgledne, wiec moze stac tez w podkatalogu.
// --mode plik: kod w srodku index.html, bo tools/jeden-plik.mjs sklada z niego jeden plik do podgladu.
export default defineConfig(({ mode }) => (mode === 'plik'
  ? { base: './', plugins: [viteSingleFile()], build: { outDir: 'out/plik', copyPublicDir: false, chunkSizeWarningLimit: 2000 } }
  : { base: './', build: { assetsDir: 'kod', chunkSizeWarningLimit: 2000, rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] } } } } }));
