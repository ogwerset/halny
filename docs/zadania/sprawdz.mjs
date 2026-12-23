// Kontrola mapy: node docs/zadania/sprawdz.mjs
// Kazde zadanie z ROADMAP.md ma prompt, a zadania mogace isc rownolegle nie maja wspolnych plikow.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const map = readFileSync(join(here, '..', 'ROADMAP.md'), 'utf8');
const errors = [];
const tasks = new Map();
for (const block of map.split(/\n(?=\*\*\[\d\d\. )/).slice(1)) {
  const [, id, file] = block.match(/^\*\*\[(\d\d)\. .*?\]\(zadania\/(.*?)\)\*\*/);
  const line = (name) => block.match(new RegExp(`- \\*\\*${name}:\\*\\* (.*)`))?.[1] ?? '';
  for (const name of ['Cel', 'Pliki', 'Zależy od', 'Odbiór', 'Sprawdzenie']) if (!line(name)) errors.push(`${id}: brak pola ${name}`);
  tasks.set(id, { id, file, files: [...line('Pliki').matchAll(/`(.*?)`/g)].map((m) => m[1]), deps: line('Zależy od').match(/\d\d/g) ?? [] });
}
const prompts = readdirSync(here).filter((f) => /^\d\d-.*\.md$/.test(f));
for (const f of prompts) if (![...tasks.values()].some((t) => t.file === f)) errors.push(`${f}: nie ma go w mapie`);
for (const t of tasks.values()) {
  if (!prompts.includes(t.file)) { errors.push(`${t.id}: brak promptu ${t.file}`); continue; }
  const text = readFileSync(join(here, t.file), 'utf8');
  for (const f of t.files) if (!text.includes(`- \`${f}\``)) errors.push(`${t.id}: prompt nie wymienia ${f}`);
  for (const h of ['Cel', 'Co wiadomo', 'Twoje pliki', 'Zrób', 'Kryteria odbioru', 'Sprawdzenie', 'Zasady', 'Raport']) if (!text.includes(`\n## ${h}\n`)) errors.push(`${t.id}: prompt bez sekcji ${h}`);
}
const before = (id, seen = new Set()) => {
  for (const d of tasks.get(id).deps) {
    if (!tasks.has(d)) errors.push(`${id}: nieznana zależność ${d}`);
    else if (!seen.has(d)) { seen.add(d); before(d, seen); }
  }
  return seen;
};
const overlap = (a, b) => a === b || (a.endsWith('/') && b.startsWith(a)) || (b.endsWith('/') && a.startsWith(b));
const list = [...tasks.values()];
for (const a of list) for (const b of list) {
  if (a.id >= b.id || before(a.id).has(b.id) || before(b.id).has(a.id)) continue;
  for (const f of a.files) for (const g of b.files) if (overlap(f, g)) errors.push(`${a.id} i ${b.id} mogą iść równolegle, a dzielą ${f}`);
}
console.log(errors.length ? errors.join('\n') : `Mapa w porządku: ${tasks.size} zadań, ${prompts.length} promptów, zero wspólnych plików.`);
process.exit(errors.length ? 1 : 0);
