// Pakuje skoczka do gry: tools/blender/wynik/skoczek.glb i lod.bin -> public/assets/skoczek/skoczek.bin. node tools/paczka.mjs, po kazdym skoczek.py i lod-skoczek.mjs. Uklad opisuje src/game/jumper/paczka.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { keyOf, read } from '../src/game/jumper/lod.js';
import { unwrap, wrap } from '../src/game/jumper/paczka.js';
import { readGlb } from './lod-skoczek.mjs';

const FROM = new URL('blender/wynik/', import.meta.url), TO = new URL('../public/assets/skoczek/skoczek.bin', import.meta.url);
/** Listy trojkatow rozpoznaje polozenie pierwszych wierzcholkow, a paczka je zaokragla, wiec klucze licza sie z tego, co zobaczy gra. */
export function packed() {
  const glb = readFileSync(new URL('skoczek.glb', FROM)), file = readFileSync(new URL('lod.bin', FROM)), lods = read(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)), was = readGlb(glb), now = readGlb(Buffer.from(unwrap(wrap(glb, new Map())).glb));
  return wrap(glb, new Map(was.map(({ material, position, index }, i) => { const key = keyOf(material, position, index.length); if (!lods.has(key)) throw new Error('lod.bin jest z innego modelu: node tools/lod-skoczek.mjs'); return [keyOf(material, now[i].position, index.length), lods.get(key)]; })));
}
if (process.argv[1]?.endsWith('paczka.mjs')) { const out = deflateRawSync(packed(), { level: 9 }); writeFileSync(TO, out); console.log(`skoczek.bin ${(out.length / 1e6).toFixed(2)} MB`); }
