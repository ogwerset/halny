import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Jeden plik HTML: dziala z dowolnego hostingu i po dwukliku z dysku.
export default defineConfig({ base: './', plugins: [viteSingleFile()], build: { chunkSizeWarningLimit: 2000 } });
