// Wywrotka: sztywne czesci ciala na stawach. Pilnuje, zeby stawy zginaly sie tylko tak, jak u czlowieka, zderzenia nie dodawaly energii, a nic nie wchodzilo pod snieg.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { hillById, HILLS } from '../src/core/hills.js';
import { chooseGate } from '../src/core/pilot.js';
import { DT, step } from '../src/core/physics.js';
import { energyOf, INDEX, PARTS, POINTS, RADIUS, RANGE, REST } from '../src/core/ragdoll.js';
import { createWind } from '../src/core/wind.js';
import { playJump } from '../tools/players.mjs';

const KINDS = { 'przez dzioby': { hold: -1 }, 'na plecy': { hold: 1 }, 'bez ladowania': { land: 0 }, 'za pozno': { land: 0.12 } };
const dist = (p, a, b) => Math.hypot(...[0, 1, 2].map((k) => p[INDEX[a] * 3 + k] - p[INDEX[b] * 3 + k]));
/** Dlugosc kosci w spoczynku, ze szkieletu (m). */
const long = (a, b) => Math.hypot(...[0, 1, 2].map((k) => REST[a.slice(0, -1)][k] - REST[b.slice(0, -1)][k]));
/** Skok zakonczony upadkiem, dokrecony do bezruchu. each po kazdym kroku na sniegu. */
function crash(hill, player, seed, each = () => {}) {
  const s = playJump(hill, createWind(hill, seed), { gate: chooseGate(hill, 0), ...player });
  assert.ok(s.fall && s.doll, 'mial byc upadek');
  for (let i = 0; i < 9000 && !s.done; i++) { step(s, 0); each(s); }
  return s;
}
const K122 = hillById('krucza-gran'), DEG = 180 / Math.PI;

/** Katy stawow w stopniach, policzone z obrotow tak, jak mierzy je fizjoterapeuta: wzgledem czesci, na ktorej staw siedzi. */
function anglesOf(doll) {
  const q = (n) => new THREE.Quaternion().fromArray(doll.Q, PARTS.indexOf(n) * 4), v = (x, y, z) => new THREE.Vector3(x, y, z), out = {};
  const seen = (a, b, dir) => dir.applyQuaternion(q(b)).applyQuaternion(q(a).invert()), lift = (x) => Math.asin(Math.max(-1, Math.min(1, x))) * DEG;
  const trunk = seen('hips', 'chest', v(0, 1, 0)), head = seen('chest', 'head', v(0, 1, 0)); out.pas = [lift(trunk.x), lift(Math.abs(trunk.z))]; out.szyja = [lift(head.x), lift(Math.abs(head.z))];
  for (const [S, s] of [['L', -1], ['R', 1]]) {
    const thigh = seen('hips', `thigh_${S}`, v(0, -1, 0)); out[`biodro${S}`] = [lift(thigh.x), lift(thigh.z * s), thigh.y];
    const shin = seen(`thigh_${S}`, `shin_${S}`, v(0, -1, 0)); out[`kolano${S}`] = [Math.atan2(-shin.x, -shin.y) * DEG, lift(Math.abs(shin.z))];
    const arm = v(0, -0.237, 0.164 * s).normalize(), fore = seen(`upperarm_${S}`, `forearm_${S}`, arm.clone()), front = v(1, 0, 0); out[`lokiec${S}`] = Math.atan2(fore.dot(front), fore.dot(arm)) * DEG;
    const boot = seen(`shin_${S}`, `foot_${S}`, v(1, 0, 0)); out[`kostka${S}`] = Math.atan2(boot.y, boot.x) * DEG;
  }
  return out;
}

for (const [name, player] of Object.entries(KINDS)) test(`${name}: stawy zostaja w ludzkich granicach, kosci trzymaja dlugosc, a cialo nie wchodzi pod snieg`, () => {
  const slack = 9; // stopni: tyle staw moze ugiac sie ponad opor w chwili uderzenia
  for (const seed of [1, 2, 3, 4]) {
    let last = Infinity, gained = 0;
    const s = crash(K122, player, seed, ({ doll: d, hill, stopped }) => {
      if (stopped !== false) return;
      const a = anglesOf(d), within = (what, value, lo, hi) => assert.ok(value > lo - slack && value < hi + slack, `${what}: ${value.toFixed(0)} stopni, seed ${seed}`);
      within('pas w przod i tyl', a.pas[0], -RANGE.waist.back, RANGE.waist.front); within('pas na bok', a.pas[1], 0, RANGE.waist.side);
      within('szyja w przod i tyl', a.szyja[0], -RANGE.neck.back, RANGE.neck.front); within('szyja na bok', a.szyja[1], 0, RANGE.neck.side);
      for (const S of ['L', 'R']) {
        within(`kolano ${S}`, a[`kolano${S}`][0], ...RANGE.knee); within(`kolano ${S} na bok`, a[`kolano${S}`][1], 0, 0); within(`lokiec ${S}`, a[`lokiec${S}`], ...RANGE.elbow); within(`kostka ${S}`, a[`kostka${S}`], ...RANGE.ankle);
        within(`udo ${S} za plecami`, a[`biodro${S}`][0], -RANGE.hip.back, 90); within(`udo ${S} na bok`, a[`biodro${S}`][1], -RANGE.hip.in, RANGE.hip.out);
      }
      for (const [p, q] of [['hipL', 'kneeL'], ['kneeR', 'ankleR'], ['shoulderL', 'elbowL']]) assert.ok(Math.abs(dist(d.p, p, q) - long(p, q)) < 0.01, `${p}-${q}: ${dist(d.p, p, q).toFixed(3)} m`);
      for (let i = 0; i < POINTS.length; i++) assert.ok(d.p[i * 3 + 1] - hill.floor(d.p[i * 3]) > -0.06, `${POINTS[i]} pod sniegiem o ${(hill.floor(d.p[i * 3]) - d.p[i * 3 + 1]).toFixed(2)} m, promien ${RADIUS[i]}`);
      const energy = energyOf(d); gained += Math.max(0, energy - last); last = energy;
    });
    assert.ok(gained < 250, `ruch dostal znikad ${gained.toFixed(0)} J`); // miesnie moga wykonac najwyzej tyle, co jedno mocne odepchniecie
    assert.ok(s.v === 0 && s.landedT < 16.1);
  }
});
test('szybszy upadek niesie dalej, a z plaskiego uderzenia cialo odbija sie najwyzej na metr z kawalkiem', () => {
  let high = 0;
  const slide = (hill, seed) => { const s = crash(hill, KINDS['bez ladowania'], seed, (j) => { if (j.landedT > 0.2) high = Math.max(high, j.doll.com[1] - hill.floor(j.doll.com[0])); }); return s.x - hill.xAt(s.distance); };
  const small = [1, 2, 3].map((i) => slide(HILLS[0], i)), big = [1, 2, 3].map((i) => slide(hillById('przepasc'), i)), sum = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  assert.ok(sum(big) > sum(small) + 20, `${sum(small)} ${sum(big)}`);
  assert.ok(high < 1.6, `${high} m`);
});
test('ten sam skok przewraca sie zawsze tak samo', () => {
  const [a, b] = [1, 2].map(() => crash(K122, KINDS['przez dzioby'], 5));
  assert.deepEqual([...a.doll.p], [...b.doll.p]);
  assert.equal(a.t, b.t);
});
test('narty trzymaja sie butow w powietrzu, a wypinaja przy mocnym uderzeniu', () => {
  const s = playJump(K122, createWind(K122, 1), { gate: chooseGate(K122, 0), hold: -1, stop: 'fall' }); assert.ok(s.phase !== 'flight' || !s.doll.free.some(Boolean), 'narta odpadla w powietrzu');
  const free = [1, 2, 3, 4, 5, 6].map((i) => crash(K122, KINDS['przez dzioby'], i).doll.free.filter(Boolean).length);
  assert.ok(free.filter((n) => n > 0).length >= 4, free.join(' '));
});
test('kazda narta wypina sie osobno, a wypieta zsuwa sie po stoku, zamiast fruwac', () => {
  let apart = 0, falls = 0;
  for (const player of Object.values(KINDS)) for (const seed of [1, 2, 3, 4]) {
    const freed = [null, null], from = [0, 0], high = [0, 0]; let quiet = 0;
    crash(K122, player, seed, ({ doll: d, hill, landedT }) => { for (const k of [0, 1]) if (d.free[k]) {
      const b = PARTS.indexOf(k ? 'ski_R' : 'ski_L') * 3, up = d.X[b + 1] - hill.floor(d.X[b]); if (freed[k] === null) { freed[k] = landedT; from[k] = up; } high[k] = Math.max(high[k], up - from[k]);
      if (landedT - freed[k] > 1.5) quiet = Math.max(quiet, up);
    } });
    falls++; if (freed[0] === null || freed[1] === null || Math.abs(freed[0] - freed[1]) > 0.004) apart++;
    assert.ok(Math.max(...high) < 1.6, `narta podskoczyla o ${Math.max(...high).toFixed(1)} m`); assert.ok(quiet < 0.9, `po 1,5 s jeszcze ${quiet.toFixed(1)} m nad sniegiem`);
  }
  assert.ok(apart >= falls / 2, `osobno ${apart} z ${falls}`);
});
test('wypieta narta nie przechodzi przez cialo, tylko zsuwa sie spod niego bokiem', () => {
  const body = { pelvis: 0.12, neck: 0.1, head: 0.12, kneeL: 0.06, kneeR: 0.06 }; let inside = 0, all = 0;
  for (const player of [{ tau: 1.6 }, { tau: 1 }, KINDS['przez dzioby'], KINDS['na plecy']]) for (const seed of [1, 2]) crash(K122, player, seed, ({ doll: { p, free } }) => {
    const at = (n) => new THREE.Vector3().fromArray(p, INDEX[n] * 3); if (!free.some(Boolean)) return; let deep = 0; all++;
    for (const [k, S] of ['L', 'R'].entries()) if (free[k]) { const ski = new THREE.Line3(at(`tail${S}`), at(`tip${S}`)); for (const n in body) deep = Math.max(deep, body[n] - ski.closestPointToPoint(at(n), true, new THREE.Vector3()).distanceTo(at(n))); }
    if (deep > 0.02) inside++;
  });
  assert.ok(all > 5000 && inside / all < 0.002, `w ciele ${inside} z ${all} krokow`);
});
test('upadek z nieba miesci sie w czasie jednej klatki obrazu', () => {
  const s = playJump(K122, createWind(K122, 1), { gate: chooseGate(K122, 0), hold: -1 }), from = performance.now(); let n = 0;
  while (!s.done && n < 2400) { step(s, 0); n++; }
  assert.ok(((performance.now() - from) / n) * (1 / 60 / DT) < 4, 'ponad 4 ms na klatke');
});
test('rozpedzone cialo koziolkuje, a z wylaczonymi uszkodzeniami tylko sunie', () => {
  const rolls = (ruin) => [1, 2, 3].map((seed) => { let turn = 0; const b = PARTS.indexOf('hips') * 3; crash(K122, { ...KINDS['na plecy'], ruin }, seed, ({ doll: { W }, stopped }) => { if (stopped === false) turn += Math.hypot(W[b], W[b + 1], W[b + 2]) * DT; }); return turn / (2 * Math.PI); }).reduce((a, v) => a + v, 0) / 3;
  const all = { holes: true, breaks: true, damage: true }, wild = rolls(all), tame = rolls({ ...all, damage: false }); assert.ok(wild > 3 && wild > tame + 0.7, `${wild.toFixed(1)} i ${tame.toFixed(1)} obrotu`);
});
