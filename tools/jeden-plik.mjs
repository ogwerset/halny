// Cala gra z modelem i teksturami w jednym pliku, ktory dziala po dwukliku. npm run plik -> out/halny.html
// --kadr otwiera od razu trzy kadry wzorcowe zamiast menu (przycisk "Zagraj" prowadzi do gry).
// Na serwer idzie folder dist z npm run build. Otwarty z dysku nie dziala, bo nie moze pobrac plikow z assets.
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), assets = join(root, 'public', 'assets'), out = join(root, 'out', 'halny.html');
const TYPES = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.bin': 'application/octet-stream' };
const files = {};
for (const name of readdirSync(assets, { recursive: true })) {
  if (name.startsWith('podglady')) continue; // zdjecia do menu skracaja czekanie na stronie, a w jednym pliku tylko by wazyly
  const path = join(assets, name), type = TYPES[extname(name)];
  if (type && statSync(path).isFile() && !name.endsWith('-maly.webp')) // pelne wersje i tak sa w srodku
    files[relative(assets, path).replaceAll('\\', '/')] = `data:${type};base64,${readFileSync(path).toString('base64')}`;
}
// opis dla wyszukiwarki strony, na ktorej lezy podglad
const ABOUT = 'Halny: przeglądarkowa gra o skokach narciarskich w 3D. Wybierasz skocznię, startujesz z belki, wybijasz się na progu, prowadzisz skoczka w locie i lądujesz telemarkiem. Trening, konkurs, puchar i edytor wiatru, menu i zegary jak w transmisji z sezonu 2001/02.';
const page = readFileSync(join(root, 'out', 'plik', 'index.html'), 'utf8').replace('</title>', `</title>\n<meta name="claude:search" content="${ABOUT}">`), at = page.indexOf('<script type="module"');
if (at < 0) throw new Error('Brak skryptu gry w out/plik/index.html');
const kadr = process.argv.includes('--kadr') ? 'window.__KADR=1;' : '';
writeFileSync((mkdirSync(join(root, 'out'), { recursive: true }), out), `${page.slice(0, at)}<script>${kadr}window.__PLIKI=${JSON.stringify(files)}</script>\n${page.slice(at)}`);
console.log(`${out}, ${(statSync(out).size / 1048576).toFixed(1)} MB, ${Object.keys(files).length} plikow`);
