// Kazda skocznia ma wlasna budowle i teren, a rekawy pokazuja to, co naprawde wieje.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS } from '../src/core/hills.js';
import { calm } from '../src/core/wind.js';
import { chooseGate } from '../src/core/pilot.js';
import { siteOf } from '../src/game/sites.js';
import { groundHeight, slopeHalfWidth } from '../src/game/world/ground.js';
import { HOUSES, JUDGES, RUNS } from '../src/game/world/night/towers.js';
import { SOCK, sockPose } from '../src/game/world/night/socks.js';

test('osiem skoczni to osiem roznych rozbiegow, domkow i zestawow band', () => {
  const sites = HILLS.map(siteOf), kinds = (pick) => new Set(sites.map((s) => JSON.stringify(pick(s)))).size;
  assert.equal(kinds((s) => s.run.style), HILLS.length); assert.equal(kinds((s) => s.house), HILLS.length); assert.equal(kinds((s) => s.boards.inks), HILLS.length); assert.equal(kinds((s) => [s.lean, s.left, s.right]), HILLS.length);
  for (const s of sites) assert.ok(RUNS[s.run.style] && HOUSES[s.house] && JUDGES[s.judges], JSON.stringify([s.run.style, s.house, s.judges]));
});
test('profile roznia sie jak na prawdziwych obiektach, a nie tylko wielkoscia', () => {
  const small = HILLS.filter((h) => !h.giant), spread = (k) => Math.max(...small.map((h) => h[k])) - Math.min(...small.map((h) => h[k]));
  assert.ok(spread('inrunAngle') >= 7 && spread('tableHeight') >= 2 && spread('landingAngle') >= 2.5);
  for (const h of small) assert.ok(h.inrunAngle >= 27 && h.inrunAngle <= 37.5 && h.landingAngle >= 31 && h.landingAngle <= 37.5 && h.tableAngle >= 8 && h.tableAngle <= 11.75, h.name);
});
for (const h of HILLS) test(`${h.name}: teren nie wchodzi w tor, a przy zwyklym wietrze belka stoi w srodkowej czesci rozbiegu`, () => {
  for (let u = 3; u < h.maxU; u += 0.5) { const p = h.inrunAt(u); for (const z of [-3, 0, 3]) assert.ok(groundHeight(h, p.x, z) < p.y - 0.4, `u ${u} z ${z}`); }
  for (let x = 1; x < h.endX; x += 2) for (const s of [-1, 1]) assert.ok(Math.abs(groundHeight(h, x, s * slopeHalfWidth(h, x)) - h.surface(x)) < 0.6, `banda przy x ${x}`);
  const gate = chooseGate(h, calm.mean); assert.ok(gate > h.gates * 0.15 && gate < h.gates * 0.9, `belka ${gate} z ${h.gates}`);
});
test('rekaw wiatrowy wskazuje, dokad wieje, i napelnia sie z wiatrem', () => {
  const mean = (a, u = 0) => { const n = 200, sum = Array(SOCK.parts).fill(0); let turn = 0; for (let i = 0; i < n; i++) { const p = sockPose(a, u, 0.5, i * 0.37); p.angles.forEach((v, k) => { sum[k] += v / n; }); turn += Math.cos(p.turn) / n; } return { turn, end: sum.at(-1), first: sum[0] }; };
  assert.ok(mean(2).turn < -0.8, 'pod narty: koniec rekawa w gore stoku'); assert.ok(mean(-2).turn > 0.8, 'w plecy: w strone doliny');
  assert.ok(mean(0).end < -1.3 && mean(1).end < mean(2).end && mean(2).end < mean(4).end, 'im mocniej, tym poziomiej');
  assert.ok(mean(4).end > 0.1, 'mocny wiatr pod narty idzie rownolegle do stoku, czyli lekko w gore'); assert.ok(mean(0, 15).end > 1, 'komin podnosi rekaw pionowo');
});
