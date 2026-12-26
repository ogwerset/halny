// Trudne sterowanie i fizyka arcade: co ma byc trudniejsze, co lagodniejsze i ze prosty skok o nich nie wie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS, hillById } from '../src/core/hills.js';
import { createWind } from '../src/core/wind.js';
import { chooseGate } from '../src/core/pilot.js';
import { createJump, grab, gust, load, push, release, step, trick, unload } from '../src/core/physics.js';
import { nextPose, trickList, trickPoints, TRICKS } from '../src/core/arcade.js';
import { advance, createCompetition, current, ranking, restoreCompetition, saveCompetition, submitPlayer } from '../src/core/competition.js';
import { modeOf, read, recordKey } from '../src/game/store.js';
import { FIGURES, figureName, figuresOf } from '../src/game/ui/figury.js';
import { playJump } from '../tools/players.mjs';

const K122 = hillById('krucza-gran'), gates = new Map();
const gateFor = (h, w) => { const k = h.id + Math.round(w.mean * 4); if (!gates.has(k)) gates.set(k, chooseGate(h, w.mean)); return gates.get(k); };
function series(player, n = 60, h = K122) {
  const out = Array.from({ length: n }, (_, i) => { const w = createWind(h, i + 1); return playJump(h, w, { gate: gateFor(h, w), type: 'auto', ...player }); });
  return { falls: out.filter((s) => s.fall).length / n, mean: out.reduce((a, s) => a + s.distance, 0) / n, causes: new Set(out.map((s) => s.fall)), out };
}
const PRO = { pro: true }, ARCADE = { arcade: true };

test('w prostym sterowaniu strzalki w bok niczego nie zmieniaja', () => {
  const w = createWind(K122, 3), run = (steer) => { const s = createJump(K122, w, { gate: 20 }); release(s); for (let i = 0; i < 2600; i++) step(s, 0, steer); return s; };
  const a = run(0), b = run(1);
  for (const key of ['x', 'y', 'side', 'balance', 'distance']) assert.equal(a[key], b[key], key);
  assert.equal(a.side, 0);
});
test('trudne sterowanie da sie opanowac z ludzkim refleksem, ale wymaga wiecej niz proste', () => {
  const easy = series({}), hard = series(PRO), keys = series({ ...PRO, keys: true });
  assert.ok(hard.falls <= 0.15 && keys.falls <= 0.2, `${hard.falls} ${keys.falls}`);
  assert.ok(hard.mean > easy.mean * 0.95, `${hard.mean} ${easy.mean}`);
  const bold = series({ ...PRO, to: 0.45 }).falls, calmer = series({ to: 0.45 }).falls;
  assert.ok(bold > calmer + 0.1, `${bold} ${calmer}`);
});
test('kto nie pilnuje bokow, ten spada na bok', () => {
  const r = series({ ...PRO, sides: false });
  assert.ok(r.falls >= 0.5 && r.causes.has('side'), `${r.falls}`);
});
test('puszczony przysiad na rozbiegu i spoznione wybicie kosztuja metry w obu trybach', () => {
  for (const mode of [{}, PRO]) {
    const best = series(mode).mean;
    assert.ok(series({ ...mode, crouch: false }).mean < best - 8);
    assert.ok(series({ ...mode, tau: 0.1 }).mean < best - 8);
  }
});
test('za wczesne puszczenie wybicia mozna poprawic', () => {
  const s = createJump(K122, createWind(K122, 1), { gate: 20, pro: true });
  release(s); for (let i = 0; i < 240; i++) step(s);
  load(s); assert.notEqual(s.loadT, null); unload(s); assert.equal(s.loadT, null); assert.equal(s.pushT, null);
  load(s); push(s); unload(s); assert.notEqual(s.loadT, null);
});
test('w arcade nikt nie spada z powietrza: za krawedzia jest figura', () => {
  for (const hold of [-1, 1]) {
    const { out } = series({ ...ARCADE, hold }, 12);
    for (const s of out) { assert.ok(!['tumble', 'stall', 'side'].includes(s.fall), s.fall); assert.ok(s.tricks.length + (s.fall === 'trick') >= 1); }
  }
});
test('jedna i dwie figury z podmuchem oplacaja sie, lapczywosc konczy sie w sniegu', () => {
  const plain = series({ ...ARCADE, blow: true }, 20), two = series({ ...ARCADE, blow: true, stunts: ['back', 'left'] }, 20), many = series({ ...ARCADE, blow: true, stunts: ['back', 'front', 'left', 'right', 'back', 'front'] }, 20);
  assert.ok(two.falls <= 0.1 && two.mean > plain.mean, `${two.falls} ${two.mean} ${plain.mean}`);
  assert.ok(many.falls >= 0.3 || many.mean < plain.mean, `${many.falls} ${many.mean}`);
});
test('arcade konczy kazdy skok na kazdej skoczni, takze przy ciaglych figurach', () => {
  const many = Array.from({ length: 90 }, (_, i) => ['back', 'front', 'left', 'right'][i % 4]);
  for (const h of HILLS) { const [s] = series({ ...ARCADE, blow: true, stunts: many, spare: 0.9 }, 1, h).out; assert.ok((s.safe || s.fall || s.done) && Number.isFinite(s.distance) && s.distance < h.HS * 2.2, `${h.id} ${s.distance}`); }
});
test('podmuch trzeba miec, a normalna fizyka nie zna ani figur, ani podmuchu', () => {
  const w = createWind(K122, 3), fly = (o) => { const s = createJump(K122, w, { gate: 20, ...o }); release(s); while (s.phase !== 'flight') { if (s.u / Math.max(s.v, 1) <= 0.12) push(s); step(s); } for (let i = 0; i < 120; i++) step(s, -0.5); return s; };
  const plain = fly({}); trick(plain, 'back'); assert.equal(plain.trick, null); assert.equal(gust(plain), false);
  const s = fly(ARCADE); assert.equal(gust(s), false); // po slabym wybiciu nie ma pierwszego podmuchu
  trick(s, 'back'); for (let i = 0; i < 240; i++) step(s);
  assert.deepEqual([s.tricks, s.gusts], [['back'], 1]); assert.equal(gust(s), true); assert.equal(s.gusts, 0);
  assert.ok(Math.abs(s.turn - 2 * Math.PI) < 1e-6);
});
test('punkty za figury rosna, a powtorka jest warta polowe', () => {
  assert.deepEqual([trickPoints([]), trickPoints(['back']), trickPoints(['back', 'left']), trickPoints(['back', 'back'])], [0, 10, 24, 17]);
  assert.equal(figuresOf(['back', 'front', 'left']), '2 salta, 1 beczka');
});
test('konkurs arcade: rywale tez robia figury, a zapis wraca do tej samej fizyki', () => {
  const c = createCompetition(K122, { name: 'x' }, 11, { arcade: true }); advance(c);
  const w = playJump(K122, c.wind, { gate: c.gate, arcade: true, startTime: 0 }); submitPlayer(c, w);
  const back = restoreCompetition(K122, { name: 'x' }, JSON.parse(JSON.stringify(saveCompetition(c))));
  assert.equal(back.arcade, true); advance(c); advance(back);
  assert.deepEqual(ranking(back).map((e) => [e.id, e.total]), ranking(c).map((e) => [e.id, e.total]));
  assert.ok(ranking(c).some((e) => !e.player && e.jumps.some((j) => j.tricks?.length)));
  assert.equal(saveCompetition(createCompetition(K122, { name: 'x' }, 11)).arcade, undefined);
  assert.ok(current(c) || c.finished);
});
test('kazda para ustawien ma wlasny rekord, a stary zapis gra po staremu', () => {
  const keys = [false, true].flatMap((wild) => [false, true].flatMap((pro) => [false, true].map((arcade) => recordKey('a', wild, { pro, arcade }))));
  assert.equal(new Set(keys).size, 8); assert.equal(recordKey('a', false, { pro: false, arcade: false }), 'a');
  assert.deepEqual(modeOf(read('{"name":"x"}')), { pro: false, arcade: false });
});
/** Skok w powietrzu nad gigantem, gotowy do figur. */
function flying(o = ARCADE) { const h = hillById('przepasc'), s = createJump(h, createWind(h, 3), { gate: 20, ...o }); release(s); while (s.phase !== 'flight') { if (s.u / Math.max(s.v, 1) <= 0.12) push(s); step(s); } for (let i = 0; i < 120; i++) step(s, -0.5); return s; }
test('kierunek w trakcie figury laczy ja z nastepna, a obrot nie szarpie', () => {
  const joins = [['back', 'back', 'back2'], ['back', 'left', 'corkL'], ['front', 'right', 'rodeoR'], ['heliR', 'back', 'fullR'], ['left', 'left', 'left2'], ['heliL', 'front', 'mistyL']];
  for (const [first, second, both] of joins) {
    const s = flying(), start = [s.turn, s.barrel, s.yaw]; trick(s, first); let old = [...start], rate = [0, 0, 0], jerk = 0, top = 0;
    for (let i = 0; i < 480 && s.trick; i++) { if (i === 90) trick(s, second); step(s); const now = [s.turn, s.barrel, s.yaw], v = now.map((a, k) => (a - old[k]) * 240); jerk = Math.max(jerk, ...v.map((a, k) => Math.abs(a - rate[k]))); top = Math.max(top, ...v.map(Math.abs)); old = now; rate = v; }
    assert.deepEqual(s.tricks, [both], `${first} + ${second}`); assert.ok(jerk < 0.6, `${both}: szarpniecie ${jerk.toFixed(2)} rad/s na krok`); assert.ok(top < 14.5, `${both}: ${top.toFixed(1)} rad/s`);
    const way = TRICKS[both]; for (const [k, axis] of ['turn', 'barrel', 'yaw'].entries()) assert.ok(Math.abs(s[axis] - start[k] - (way[axis] ?? 0) * 2 * Math.PI) < 1e-6, `${both} ${axis}`);
  }
});
test('za pozno na polaczenie: druga figura rusza zaraz po pierwszej i robi kombo', () => {
  const s = flying(); trick(s, 'back'); for (let i = 0; i < 200; i++) step(s); trick(s, 'left'); assert.equal(s.trick.kind, 'back'); for (let i = 0; i < 480 && (s.trick || s.tricks.length < 2); i++) step(s);
  assert.deepEqual(s.tricks, ['back', '+left']); assert.deepEqual(trickList(s.tricks).map((t) => [t.combo, t.times, t.points]), [[1, 1, 10], [2, 1.25, 17.5]]);
  for (let i = 0; i < 150; i++) step(s); trick(s, 'heliR'); assert.equal(s.trick.linked, false, 'po przerwie kombo zaczyna sie od nowa');
});
test('chwyt daje punkty i wydluza obrot, a pozy sa bez obrotu i bez podmuchu', () => {
  const plain = flying(), held = flying(); trick(plain, 'back'); trick(held, 'back'); for (let i = 0; i < 40; i++) { step(plain); step(held); } assert.equal(grab(held), true); assert.equal(grab(held), false, 'drugi raz juz nie'); let a = 0, b = 0;
  while (plain.trick) { step(plain); a++; } while (held.trick) { step(held); b++; } assert.ok(b > a + 20, `${a} ${b}`); assert.deepEqual(held.tricks, ['back*']); assert.ok(trickPoints(['back*']) > trickPoints(['back']));
  const s = flying(), { turn, gusts } = s; trick(s, nextPose(s)); const first = s.trick.kind; while (s.trick) step(s); assert.ok(TRICKS[first].pose); assert.equal(s.turn, turn); assert.equal(s.gusts, gusts); assert.notEqual(nextPose(s), first);
  const late = flying(); trick(late, 'back'); for (let i = 0; i < 200; i++) step(late); trick(late, 'daffy'); assert.equal(late.trick.next, 'daffy', 'poza pod koniec obrotu czeka'); while (late.tricks.length < 2) step(late); assert.deepEqual(late.tricks, ['back', '+daffy']);
});
test('mnoznik kombo ma granice, a kazda figura ma nazwe', () => {
  const six = ['back', '+left', '+heliR', '+corkL', '+daffy', '+spread', '+front2']; assert.equal(Math.max(...trickList(six).map((t) => t.times)), 2);
  for (const kind of Object.keys(TRICKS)) assert.ok(FIGURES[kind] && figureName(`+${kind}*`).endsWith('z chwytem') && figuresOf([kind]), kind); assert.equal(figuresOf(['back2', '+corkL*', 'daffy']), '2 salta, 1 korek, 1 poza');
});
test('upadek w polowie figury bierze jej obrot, a cialo jest cale', () => {
  for (const kind of Object.keys(TRICKS)) { const s = flying(); while (s.height > 5) step(s, -0.4); trick(s, kind); let n = 0; while (!s.fall && !s.safe && n++ < 2400) step(s); assert.ok(s.fall || s.safe, kind); if (s.doll) assert.ok([...s.doll.X, ...s.doll.Q].every(Number.isFinite), kind); }
});
