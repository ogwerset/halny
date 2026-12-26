// Projekt Xcode sprawdzany bez Xcode: kazdy plik jest w projekcie i na dysku, kazdy numer cos znaczy, a aplikacja i gra mowia o tym samym.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname } from 'node:path';

const at = (p) => new URL(`../mac/${p}`, import.meta.url), text = (p) => readFileSync(at(p), 'utf8'), project = text('Halny.xcodeproj/project.pbxproj');
test('projekt zna wszystkie pliki aplikacji i nie wskazuje w pustke', () => {
  const swift = readdirSync(at('Halny')).filter((f) => f.endsWith('.swift')); assert.ok(swift.length >= 5);
  for (const f of swift) assert.ok(project.includes(`/* ${f} in Sources */,`), `${f} nie jest kompilowany`);
  for (const [, f] of project.matchAll(/path = ([\w.]+\.(?:swift|plist|xcassets)); /g)) assert.ok(existsSync(at(`Halny/${f}`)), f);
  const made = new Set([...project.matchAll(/^\t\t(\w{24})(?: \/\*.*?\*\/)? = \{/gm)].map((m) => m[1])); for (const [id] of project.matchAll(/\b4A[0-9A-F]{22}\b/g)) assert.ok(made.has(id), id);
});
test('krok budujacy gre daje sie uruchomic, a ikony sa komplet', () => {
  for (const f of ['gra.sh', 'zbuduj.sh']) assert.ok(statSync(at(f)).mode & 0o100, `${f} bez prawa do uruchomienia`);
  const dir = 'Halny/Assets.xcassets/AppIcon.appiconset/'; for (const { filename, size, scale } of JSON.parse(text(`${dir}Contents.json`)).images) assert.equal(readFileSync(at(dir + filename)).readUInt32BE(16), parseInt(size, 10) * parseInt(scale, 10), filename);
});
test('aplikacja podaje kazdy rodzaj pliku, ktory ma gra, i uzywa tych samych nazw co store.js', () => {
  const known = new Set([...text('Halny/Pliki.swift').matchAll(/"(\w+)": "\w+\//g)].map((m) => m[1])), assets = new URL('../public/assets', import.meta.url);
  for (const f of readdirSync(assets, { recursive: true })) if (extname(f)) assert.ok(known.has(extname(f).slice(1)), f); for (const k of ['html', 'js', 'css', 'woff2']) assert.ok(known.has(k));
  const store = readFileSync(new URL('../src/game/store.js', import.meta.url), 'utf8'), save = text('Halny/Zapis.swift'); assert.ok(save.includes('window.__APLIKACJA') && store.includes('__APLIKACJA')); assert.ok(save.includes('kanal = "zapis"') && store.includes('messageHandlers.zapis'));
  const jumps = readFileSync(new URL('../src/game/skoki.js', import.meta.url), 'utf8'), app = text('Halny/Aplikacja.swift'); assert.ok(save.includes('kanalSkokow = "skoki"') && jumps.includes('messageHandlers.skoki') && save.includes('"skoki": skoki') && jumps.includes('app().skoki') && app.includes('add(self, name: Zapis.kanalSkokow)'));
  assert.ok(app.includes('shouldPerformDownload'), 'bez tego film z powtorki sie nie pobierze');
});
test('budowanie bez Xcode wypelnia kazde puste pole opisu aplikacji', () => {
  const script = text('zbuduj.sh'), fields = [...text('Halny/Info.plist').matchAll(/\$\((\w+)\)/g)].map((m) => m[1]); assert.ok(fields.length >= 6);
  for (const f of fields) { assert.ok(script.includes(`$(${f})/`), `${f} zostanie pusty`); if (script.includes(`z_projektu ${f}`)) assert.match(project, new RegExp(`${f} = [\\w.]+;`)); }
});
