// Lot w zwyklym powietrzu obok pomiarow prawdziwych skoczkow: docs/ZRODLA.md, PMC3588694 (15 m za progiem, HS95, prawie bez wiatru).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hillById, HILLS } from '../src/core/hills.js';
import { step } from '../src/core/physics.js';
import { chooseGate, createPilot, settled } from '../src/core/pilot.js';
import { DT, TUNING } from '../src/core/tuning.js';
import { calm, createCustomWind, createWind, WIND_PRESETS } from '../src/core/wind.js';
import { flightPose } from '../src/game/jumper/poses.js';
import { playJump } from '../tools/players.mjs';
import { loadBody } from './jumper-kit.js';

const DEG = 180 / Math.PI;
/** Wzorcowy skok; each(skok, katy) w kazdym kroku lotu przed ladowaniem. Katy w stopniach. */
function fly(hill, each) {
  const p = createPilot(hill, calm, { gate: chooseGate(hill, 0) }), s = p.jump;
  while (!settled(s)) {
    step(s, p.lean());
    if (s.phase !== 'flight' || s.landing) continue;
    const ski = (s.pitch + s.flap) * DEG, pose = flightPose(s.body * DEG, s.open, {});
    each(s, { narty: ski, 'nogi do nart': pose.legA, nogi: pose.legA + ski, tulow: pose.torso + ski, biodro: 180 - pose.legA + pose.torso, natarcie: s.attack * DEG });
  }
  return s;
}
test('15 m za progiem na K92 wszystkie piec katow miesci sie w jednym odchyleniu od pomiaru', () => {
  const measured = { tulow: [21, 5], nogi: [51, 6], 'nogi do nart': [38, 8], biodro: [152, 7], narty: [15, 6] }; let seen = null;
  fly(HILLS.find((h) => h.K === 92), (s, a) => { if (!seen && s.x >= 15) seen = a; });
  for (const [name, [mean, off]] of Object.entries(measured)) assert.ok(Math.abs(seen[name] - mean) <= off, `${name}: ${seen[name].toFixed(1)}, pomiar ${mean} +- ${off}`);
});
test('kat natarcia rosnie przez caly lot, a cialo coraz mocniej kladzie sie na nartach', () => {
  for (const id of ['sorholm', 'krucza-gran', 'wielki-orlik']) {
    let first = null, last = null; fly(hillById(id), (s, a) => { if (s.airTime >= 1) { first ??= a; last = a; } });
    assert.ok(last.natarcie - first.natarcie >= 5, `${id}: natarcie ${first.natarcie.toFixed(1)} do ${last.natarcie.toFixed(1)}`);
    assert.ok(first['nogi do nart'] - last['nogi do nart'] >= 8, `${id}: nogi do nart ${first['nogi do nart'].toFixed(1)} do ${last['nogi do nart'].toFixed(1)}`);
  }
});

const K122 = hillById('krucza-gran'), typist = (s, v, dir) => (s.airTime < 0.2 ? -1 : v > 0.3 ? -1 : v < -0.25 ? 1 : (dir < 0 && v > 0.03) || (dir > 0 && v < 0.03) ? dir : 0);
/** Gracz z klawiatura: keys(skok, rownowaga, trzymany klawisz); zwraca skok, najglebsze polozenie i ile s trwalo. */
function typed(hill, keys, { seed = 11, wind = createWind(hill, seed, createWind(hill, 1).mean), ...more } = {}) {
  let most = 0, time = 0; const s = playJump(hill, wind, { gate: chooseGate(hill, wind.mean), type: 'auto', keys, ...more, each: (j) => { most = Math.max(most, j.deep); if (j.phase === 'flight' && j.deep > 0.6 * TUNING.deep) time += DT; more.each?.(j); } });
  return { s, most: most / TUNING.deep, time };
}
test('zwykly lot nie schodzi glowa pod narty: ani rywal, ani gracz, ktory prowadzi, ani ten, ktory nic nie wciska', () => {
  for (const id of ['mglawy-zleb', 'krucza-gran', 'wielki-orlik']) {
    const hill = hillById(id); let deep = 0; fly(hill, (s) => { deep = Math.max(deep, s.deep); }); assert.equal(deep, 0, id);
    for (const seed of [11, 12, 13, 14]) { assert.ok(typed(hill, typist, { seed }).most < 0.1, `${id} ${seed}`); assert.ok(typed(hill, () => 0, { seed }).most < 0.1, `${id} ${seed} nic`); }
  }
});
test('kto ciagnie w przod za dlugo, sklada sie miedzy narty, a potem leci na glowe, chyba ze w pore odpusci', () => {
  const hill = hillById('wielki-orlik'); let fell = 0, saved = 0, went = 0;
  for (const seed of [12, 13, 14, 15, 16, 17]) {
    let since = null; const held = typed(hill, (s, v, dir) => (s.airTime < 2.6 ? typist(s, v, dir) : -1), { seed });
    const short = typed(hill, (s, v, dir) => { if (s.deep > 0.5 * TUNING.deep) since ??= s.airTime; if (s.airTime < 2.6 || (since && s.airTime > since + 0.8)) return typist(s, v, dir); return since && s.airTime > since + 0.25 ? (v < 0 ? 1 : 0) : -1; }, { seed });
    went += held.most > 0.95; fell += !!held.s.fall; saved += !short.s.fall;
  }
  assert.ok(went >= 4 && fell >= 4 && saved > 6 - fell, `gleboko ${went}, trzyma do konca: ${fell} upadkow, w pore odpuszcza: ${saved} ustanych`);
});
test('kto umie tak leciec, ten leci dalej i szybciej niz ten sam gracz bez tej pozycji', () => {
  const daring = () => { let up = true; return (s, v, dir) => { if (s.airTime < 2) return typist(s, v, dir); if (v < -0.6) up = false; if (v > -0.35) up = true; return v < -0.8 ? 1 : up ? -1 : 0; }; };
  const run = () => { let far = 0, falls = 0, time = 0; for (let seed = 11; seed < 31; seed++) { const r = typed(K122, daring(), { seed, delay: 0.17 }); far += r.s.distance / 20; falls += !!r.s.fall; time += r.time / 20; } return { far, falls, time }; };
  const deep = run(), after = TUNING.deepAfter; TUNING.deepAfter = 99; const flat = run(); TUNING.deepAfter = after;
  assert.ok(deep.time > 0.25 && flat.time === 0 && deep.far > flat.far + 1 && deep.falls <= flat.falls, `${JSON.stringify(deep)} ${JSON.stringify(flat)}`);
});
test('glowa schodzi pod narty: w najglebszej pozycji srodek kasku jest nie wyzej niz dzioby, a w zwyklym locie duzo wyzej', () => {
  const { body } = loadBody(), above = (angle) => { const p = { ...flightPose(angle, 1, {}), phi: 0, ski: 0, skiL: 0, skiR: 0, dip: 0, grip: 0 }; body.solve(p, { l: { tip: 0.11, tail: 0 }, r: { tip: 0.11, tail: 0 } }); return body.point('head', { x: 0, y: 1.7, z: 0 }).y; };
  const normal = above(12), low = above(-7); assert.ok(normal > 0.28, `zwykle ${normal}`); assert.ok(low < 0.115, `gleboko ${low}`);
});
test('V zalezy od wiatru, wybicia i podmuchow, a w dobrym locie ma 24-34 stopnie', () => {
  const vee = (more, custom) => { let sum = 0, n = 0, apart = 0; const wind = custom ? createCustomWind(K122, { ...WIND_PRESETS.Cisza, ...custom }, 5) : calm; typed(K122, typist, { wind, ...more, each: (s) => { if (s.phase !== 'flight' || s.landing || s.airTime < 1) return; n++; sum += (s.veeL + s.veeR) * DEG; apart = Math.max(apart, Math.abs(s.veeL - s.veeR) * DEG); } }); return { wide: sum / n, apart }; };
  const good = vee({}), head = vee({}, { base: 3 }), tail = vee({}, { base: -3 }), late = vee({ tau: 0.12 });
  assert.ok(good.wide > 24 && good.wide < 34 && good.apart < 5, JSON.stringify(good));
  assert.ok(head.wide > good.wide + 2 && tail.wide < good.wide - 2, `pod narty ${head.wide}, cisza ${good.wide}, w plecy ${tail.wide}`);
  assert.ok(late.wide < good.wide - 2 && late.apart > good.apart, `spoznione ${JSON.stringify(late)}`);
});
