import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';
import { okolicaOf } from '../src/game/okolice.js';
import { siteOf } from '../src/game/sites.js';
import { groundHeight } from '../src/game/world/ground.js';
import { wahadlo } from '../src/game/world/night/budowa.js';
import { blask } from '../src/game/world/night/lampy.js';
import { HAK, kopie, obrot, RUCH } from '../src/game/world/night/plac.js';

const hill = HILLS.find((h) => h.id === 'budowa-dzokerek');

test('maszyny ruszaja sie plynnie, bez przeskoku na koncu cyklu', () => {
  for (const f of [(t) => kopie(t, 0.2)[0], (t) => kopie(t, 0.2)[1], (t) => obrot(t, 0.4)]) { let was = f(0), most = 0; for (let t = 1 / 60; t < 120; t += 1 / 60) { const now = f(t); most = Math.max(most, Math.abs(now - was)); was = now; } assert.ok(most > 0 && most < 0.02, `${most}`); }
  for (const kind of Object.keys(RUCH)) assert.ok(okolicaOf(hill).items.some((i) => i.kind === kind), kind);
});

test('znak na haku wychyla sie z wiatrem, a przy huraganie nie fika', () => {
  const swing = (wind, from = 20) => { let sum = 0, n = 0, most = 0; const o = { rotation: { set(b, y, a) { most = Math.max(most, Math.abs(a)); if (t > from) { sum += a; n++; } } } }, move = wahadlo(0, 14); let t = 0; for (; t < 60; t += 1 / 60) move(o, 1 / 60, { time: t, windAt: () => [wind, 0, 0] }); return { mean: sum / n, most }; };
  assert.ok(Math.abs(swing(0).mean) < 0.02); assert.ok(swing(3).mean < -0.08, 'wiatr pod narty pcha w strone belki'); assert.ok(swing(-3).mean > 0.08); assert.ok(swing(40).most < 1.1);
});

test('lampy na bandach: jasnosc od 0 do 1, a po dalekim skoku najwyzej trzy blyski na sekunde', () => {
  for (const party of [false, true]) { let on = 0, was = 0; for (let t = 0; t < 10; t += 0.01) { const v = blask(12, 1, t, party); assert.ok(v >= 0 && v <= 1.0001); if (v > 0.5 && was <= 0.5) on++; was = v; } assert.ok(on / 10 < 3, `${on / 10}`); }
  for (const h of HILLS) if (h !== hill) assert.ok(!siteOf(h).lampy, h.id);
});

test('baner wisi miedzy koparkami wysoko nad wybiegiem, a koparki stoja obok niego', () => {
  const [{ x, off }] = okolicaOf(hill).banners, hooks = [-1, 1].map((s) => groundHeight(hill, x, s * off) + HAK[1]); assert.ok(x > hill.endX); assert.ok(off - HAK[0] > 5, 'lyzki sie nie stykaja');
  assert.ok(Math.min(...hooks) - 1.5 - 8 - groundHeight(hill, x, 0) > 5, 'pod banerem da sie przejechac'); assert.ok(Math.abs(hooks[0] - hooks[1]) < 1.5, 'baner trzyma poziom');
});
