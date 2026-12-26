// Kamery na kazdej skoczni z listy: skoczek jest w kadrze i nic go nie zaslania, obraz nie szarpie, a z planu nic nie znika w srodku ujecia.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp } from '../src/core/hill.js';
import { HILLS, hillById } from '../src/core/hills.js';
import { createCustomWind, wildWind } from '../src/core/wind.js';
import { siteOf } from '../src/game/sites.js';
import { groundHeight } from '../src/game/world/ground.js';
import { CROWN, HOLD, SEEN } from '../src/game/world/night/planting.js';
import { anchorsOf, forest, FPS, jerks, record, ride } from './kamery-kit.js';

const WAYS = [['side'], ['chase'], ['tower'], ['runout'], ['director', 0], ['director', 1], ['director', 2], ['director', 3], ['director', 4], ['tape', 0], ['tape', 1], ['tape', 2], ['tape', 3], ['tape', 4]];
const jumps = new Map(), jump = (h) => jumps.get(h.id) ?? jumps.set(h.id, record(h)).get(h.id);
const hitOf = (frames) => frames.findIndex(({ f }) => f.phase === 'crash' || f.phase === 'outrun');
/** Przejazd wskazana droga: kamera gracza, zestaw ujec Rezysera albo powtorka. */
function film(h, frames, [id, take = 0], opts = {}) { const at = frames[hitOf(frames)]?.f; return ride(h, frames, id === 'tape' ? 'director' : id, { take, anchors: anchorsOf(h), tape: id === 'tape' ? { land: at && { x: at.x, y: at.y, t: at.t } } : null, ...opts }); }

/** Czy odcinek od kamery do punktu przechodzi przez stok, pomost rozbiegu albo jego scianki. */
function blocked(h, from, x, y, z) {
  const { run } = siteOf(h), far = Math.hypot(from.x - x, from.y - y, from.z - z), n = Math.min(500, Math.ceil(far / 0.3));
  const solid = (t) => {
    const X = from.x + (x - from.x) * t, Y = from.y + (y - from.y) * t, Z = from.z + (z - from.z) * t, wide = Math.abs(Z);
    if (Y < groundHeight(h, X, Z) - 0.05) return 'stok'; if (X > 0 || X < h.inrunAt(h.maxU).x || wide > 1.78) return null;
    const over = Y - h.inrunAt(h.underU(X)).y; return over < (wide < 1.62 ? 0 : Z > 0 ? run.right : run.left) && over > -run.skirt ? 'rozbieg' : null;
  };
  for (let i = 1; i < n; i++) { const w = solid(i / n); if (w) return w; }
  for (const side of [-1.7, 1.7]) { const t = (side - from.z) / (z - from.z); if (t > 0 && t < 1) { const w = solid(t); if (w) return w; } }
  return null;
}

for (const h of HILLS) test(`${h.id}: przez caly skok widac skoczka od kolan w gore, na komputerze i na telefonie w pionie`, () => {
  const frames = jump(h), bad = new Set();
  for (const way of WAYS) for (const aspect of [16 / 9, 390 / 844]) for (const zoom of aspect > 1 && way[0] !== 'tape' ? [1, 0.35] : [1]) film(h, frames, way, { aspect, zoom }).forEach((r, i) => {
    if (i % 6 || r.f.phase === 'gate') return; const where = `${way.join(':')} zoom ${zoom} ${aspect > 1 ? 'komputer' : 'telefon'} ${r.f.phase}`;
    if (Math.abs(r.at.x) > 0.8 || Math.abs(r.at.y) > 0.8 || r.at.z > 1) bad.add(`${where}: poza kadrem`);
    if (aspect > 1) for (const up of [0.45, 0.95]) { const w = blocked(h, r.pos, r.f.x, r.f.y + up, 0); if (w) bad.add(`${where}: ${w} zaslania ${up}, x ${Math.round(r.f.x / 5) * 5}`); }
  });
  assert.deepEqual([...bad], []);
});

// Drzewo na linie wzroku sprites.js chowa. Skoro zadne na niej nie stoi, to zadne nie zaslania ani nie znika na oczach gracza, takze przy oddalonej kamerze, ktora stoi najblizej lasu.
for (const h of HILLS) test(`${h.id}: z zadnej kamery, blisko i daleko, drzewo nie wchodzi przed skoczka i nie znika`, () => {
  const frames = jump(h), { trees } = forest(h), bad = new Set();
  for (const way of [['side'], ['tower'], ['runout'], ...[0, 1, 2, 3, 4].map((n) => ['director', n])]) for (const zoom of [1, 0.6, 0.35]) film(h, frames, way, { zoom }).forEach((r, i) => {
    if (i % 12) return; const a = r.pos, dx = r.f.x - a.x, dy = r.f.y - a.y, dz = -a.z, long = dx * dx + dz * dz || 1;
    for (const { x, z, top, high, wide } of trees) { const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / long, 0, 1); if (t > 0 && Math.hypot(a.x + dx * t - x, a.z + dz * t - z) - wide * CROWN - SEEN * t < HOLD && a.y + dy * t - SEEN * t - top < 0.7) bad.add(`${way.join(':')} zoom ${zoom}, x ${Math.round(r.f.x / 5) * 5}`); }
  });
  assert.deepEqual([...bad], []);
});

const K = hillById('krucza-gran'), wild = (h, name) => createCustomWind(h, wildWind(name), 7);
const FALLS = { 'na dzioby': [K, { hold: -1 }], 'na plecy': [K, { hold: 1 }], 'bez ladowania': [K, { land: false }], Kafar: [K, { wind: wild(K, 'Kafar'), hold: 0 }], 'Taran z boku': [K, { wind: wild(K, 'Taran z boku'), hold: 0 }], 'Orkan w plecy': [hillById('przepasc'), { wind: wild(hillById('przepasc'), 'Orkan w plecy'), hold: 0 }] };

// FRONT w lit.js: ta liczba mowi, co wyciac sprzed kamery. Zmiana w srodku ujecia to miganie band, siatek i masztow.
for (const h of HILLS) test(`${h.id}: wycinanie sprzed kamery i poczatek obrazu zmieniaja sie tylko na cieciu`, () => {
  for (const frames of [jump(h), ...Object.values(FALLS).filter(([own]) => own === h).map(([, o]) => record(h, o))]) for (const way of [...WAYS, ['visor']]) for (const zoom of [1, 0.35]) {
    const r = film(h, frames, way, { zoom });
    for (let i = 1; i < r.length; i++) if (!r[i].cut) { assert.equal(r[i].front, r[i - 1].front, `${way.join(':')} zoom ${zoom}, ${r[i].f.phase} x ${r[i].f.x.toFixed(0)}`); assert.ok(way[0] === 'visor' || r[i].near === r[i - 1].near, `${way}: blizsza granica obrazu plynie`); }
  }
});

for (const [name, [h, o]] of Object.entries(FALLS)) test(`upadek ${name}: obraz drga raz i lagodnie, bez szarpania`, () => {
  const frames = record(h, o), hit = hitOf(frames); assert.equal(frames[hit].f.phase, 'crash');
  for (const id of ['side', 'chase', 'tower', 'runout', 'director']) {
    const r = film(h, frames, [id]), j = jerks(r);
    // przed ta zmiana: obrot 5-30% wysokosci kadru w jednej klatce i do 1 m skoku kamery
    j.forEach((v, i) => { assert.ok(v.turn < 0.09, `${id}: obrot o ${(v.turn * 100).toFixed(1)}% kadru, klatka ${i - hit}`); assert.ok(v.move < 0.2, `${id}: skok o ${v.move.toFixed(2)} m, klatka ${i - hit}`); });
    for (let i = hit + 3; i < Math.min(j.length, hit + 90); i++) assert.ok(j[i].turn < 0.012, `${id}: obrot o ${(j[i].turn * 100).toFixed(2)}% kadru, klatka ${i - hit}`);
  }
  // wiatr, ktory znosi w bok, tez nie moze wyniesc skoczka z obrazu
  for (const way of WAYS) film(h, frames, way).forEach((r, i) => assert.ok(Math.abs(r.at.x) < 0.95 && Math.abs(r.at.y) < 0.95, `${way.join(':')}: cialo poza kadrem, klatka ${i - hit}, ${r.at.x.toFixed(2)} ${r.at.y.toFixed(2)}`));
  const side = jerks(film(h, frames, ['side'])).slice(hit + 3).map((v) => v.turn); assert.ok(Math.max(...side) < 0.0054, `z boku po uderzeniu ${(Math.max(...side) * 100).toFixed(2)}% kadru`); // 0,15 stopnia przy kacie widzenia 28
});

test('kamera nigdy nie przeskakuje bez ciecia, a w pauzie stoi', () => {
  for (const h of [K, hillById('koniec-swiata')]) for (const way of [...WAYS, ['visor']]) {
    const r = film(h, jump(h), way), j = jerks(r); j.forEach((v, i) => assert.ok(v.turn < 0.05 && v.move < 0.5, `${way.join(':')} klatka ${i}, x ${r[i].f.x.toFixed(0)}: ${(v.turn * 100).toFixed(1)}% kadru, ${v.move.toFixed(2)} m`));
  }
  const frames = jump(K), mid = frames.findIndex(({ f }) => f.phase === 'flight' && f.x > 40), still = [...frames.slice(0, mid), ...Array.from({ length: FPS * 3 }, () => ({ f: frames[mid].f, events: [] }))], r = film(K, still, ['side']);
  const [a, b] = [r[r.length - FPS], r.at(-1)]; assert.ok(a.pos.distanceTo(b.pos) < 1e-3 && a.dir.distanceTo(b.dir) < 1e-4);
});
