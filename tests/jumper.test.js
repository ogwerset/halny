// Cialo skoczka klatka po klatce: ta sama fizyka i ten sam ruch, co w grze. Sprawdza to, co oko lapie jako "zabawke":
// narty pod sniegiem albo nad nim, stawy ponad zakres, przeskoki, brak rownowagi, rece w nogach.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { createJump, DT, prepareLanding, release, step, timeToGround } from '../src/core/physics.js';
import { frameOf } from '../src/core/frame.js';
import { hillById, HILLS } from '../src/core/hills.js';
import { chooseGate, createPilot } from '../src/core/pilot.js';
import { seatAt } from '../src/core/seat.js';
import { createSki, stepSki } from '../src/core/ski.js';
import { createWind } from '../src/core/wind.js';
import { LIMITS, SKI } from '../src/game/jumper/body.js';
import { createMotion } from '../src/game/jumper/motion.js';
import { loadBody } from './jumper-kit.js';

const { body, rig, scene } = loadBody(), DEG = 180 / Math.PI, V = (...a) => new THREE.Vector3(...a);

/** Caly skok w 60 klatkach na sekunde. each(f, klatka) po kazdym ustawieniu ciala. */
function play(hill, { landing = 'telemark', seed = 7, at = 0.72 }, each) {
  const wind = createWind(hill, seed), pilot = createPilot(hill, wind, { gate: chooseGate(hill, wind.mean) }), s = pilot.jump, ski = createSki(), motion = createMotion();
  motion.snap(frameOf(s, ski));
  for (let i = 1; !s.done && s.landedT < 7; i++) {
    if (s.phase === 'flight' && !s.landing && timeToGround(s) < at) prepareLanding(s, landing);
    step(s, pilot.lean()); stepSki(ski, s);
    if (i % 4) continue;
    const f = frameOf(s, ski);
    motion.update(4 * DT, f); body.solve(motion.pose, f.ski);
    each(f, motion.pose, s);
  }
  return s;
}
/** Wysokosc punktu figury nad stokiem, liczona prostopadle do niego; figura stoi w (f.x, f.y + sunk). */
const above = (f, p, up) => (p.y + up + Math.tan(f.slope) * p.x) * Math.cos(f.slope) + (f.phase === 'flight' ? f.height * Math.cos(f.slope) : 0);
const onSnow = (f) => f.phase === 'inrun' || f.phase === 'outrun';
const KINDS = [['krucza-gran', 'telemark'], ['krucza-gran', 'parallel'], [HILLS[0].id, 'telemark'], [HILLS.at(-1).id, 'parallel']];

for (const [id, landing] of KINDS) {
  const hill = hillById(id), name = `${id}, ${landing}`, seen = [];
  test(`${name}: skok do pomiaru konczy sie ustaniem`, () => {
    const s = play(hill, { landing }, (f, pose) => {
      const up = body.sunk(f), legs = body.legs.map((l) => ({ knee: l.angles.knee, ankle: l.angles.ankle, heel: l.heel, tail: above(f, V(SKI.tail, 0, 0).applyQuaternion(l.q.ski).add(l.under), up), mid: above(f, l.under, up), tip: above(f, V(1.2, 0, 0).applyQuaternion(l.q.ski).add(l.under), up) }));
      scene.updateMatrixWorld(true);
      const hands = ['L', 'R'].map((side) => body.point(`hand_${side}`, V(0.02, 0.96, side === 'L' ? -0.55 : 0.55)).clone()), at = (n) => rig.bones.get(n).bone.getWorldPosition(V());
      seen.push({
        f, legs, dip: pose.dip, balance: f.balance, up, hands, handHigh: Math.min(...hands.map((h) => above(f, h, up))), knees: body.legs.map((l) => above(f, l.at.knee, up)),
        com: body.com.x * Math.cos(f.slope) - body.com.y * Math.sin(f.slope), split: pose.split, hips: body.hips.clone(),
        gap: Math.max(...body.legs.flatMap((l) => [at(`foot_${l.side}`).distanceTo(l.at.ankle), at(`shin_${l.side}`).distanceTo(l.at.knee), at(`thigh_${l.side}`).distanceTo(l.at.hip)])),
        thigh: Math.min(...body.legs.flatMap((l, i) => { const k = V().subVectors(l.at.knee, l.at.hip), t = Math.max(0, Math.min(1, hands[i].clone().sub(l.at.hip).dot(k) / k.lengthSq())); return hands[i].distanceTo(l.at.hip.clone().addScaledVector(k, t)); })),
        turns: Object.fromEntries(['hips', 'chest', 'head', 'thigh_L', 'thigh_R', 'shin_L', 'shin_R', 'upperarm_L', 'upperarm_R', 'forearm_L'].map((n) => [n, body.turns[n].clone()])),
      });
    });
    assert.equal(s.fall, null);
    assert.ok(seen.length > 300);
  });
  test(`${name}: kosci siedza tam, gdzie policzyly je nogi`, () => {
    const worst = Math.max(...seen.map((k) => k.gap));
    assert.ok(worst < 0.004, `najwiekszy rozjazd stawu ${(worst * 1000).toFixed(1)} mm`);
  });
  test(`${name}: narty leza na sniegu, nie pod nim i nie nad nim`, () => {
    for (const k of seen.filter((k) => onSnow(k.f) && !(k.f.phase === 'outrun' && k.f.landedT < 0.12))) for (const l of k.legs) for (const part of ['tail', 'mid', 'tip']) assert.ok(l[part] > -0.006 && l[part] < 0.02, `${k.f.phase} ${k.f.landedT.toFixed(2)} s: ${part} ${(l[part] * 100).toFixed(1)} cm`);
    for (const k of seen.filter((k) => k.f.phase !== 'flight' || k.f.air > 0.5)) for (const l of k.legs) assert.ok(Math.min(l.tail, l.mid, l.tip) > -0.03, `${k.f.phase} ${k.f.t.toFixed(2)} s: narta ${(Math.min(l.tail, l.mid, l.tip) * 100).toFixed(1)} cm`);
  });
  test(`${name}: przy ladowaniu pierwsze dotykaja tyly nart`, () => {
    const air = seen.filter((k) => k.f.phase === 'flight'), last = air.find((k) => k.f.landing && Math.min(...k.legs.flatMap((l) => [l.tail, l.tip])) < 0.015) ?? air.at(-1); // chwila pierwszego styku; klatke pozniej snieg juz kladzie narte
    for (const l of last.legs) assert.ok(l.tip - l.tail > 0.04, `dziob nad tylem o ${((l.tip - l.tail) * 100).toFixed(1)} cm`);
  });
  test(`${name}: stawy w zakresie czlowieka`, () => {
    for (const k of seen) for (const l of k.legs) {
      const when = `${k.f.phase} ${(k.f.landedT || k.f.t).toFixed(2)} s`;
      assert.ok(l.knee > 55 && l.knee < 179, `${when}: kolano ${l.knee.toFixed(0)}`);
      assert.ok(l.ankle > LIMITS.dorsi - 3 && l.ankle < 115, `${when}: kostka ${l.ankle.toFixed(0)}`);
      assert.ok(l.heel < LIMITS.heel, `${when}: pieta ${l.heel.toFixed(0)}`);
    }
  });
  test(`${name}: w locie nogi sa prawie proste, a cialo lezy nad nartami`, () => {
    for (const k of seen.filter((k) => k.f.phase === 'flight' && k.f.vOpen === 1 && !k.f.landing)) for (const l of k.legs) assert.ok(l.knee > 158, `${k.f.air.toFixed(2)} s: kolano ${l.knee.toFixed(0)}`);
  });
  test(`${name}: srodek ciezkosci nad stopami, dopoki skoczek nie walczy o rownowage`, () => {
    for (const k of seen.filter((k) => (k.f.phase === 'inrun' && k.f.t > 1.4 && !k.f.pushed) || (k.f.phase === 'outrun' && k.f.landedT > 0.35 && Math.abs(k.balance) < 0.15))) {
      const back = -0.09 - k.split / 2, front = 0.2 + k.split / 2;
      assert.ok(k.com > back && k.com < front, `${k.f.phase} ${k.f.landedT.toFixed(2)} s: srodek ciezkosci ${k.com.toFixed(2)} m, podstawa ${back.toFixed(2)}..${front.toFixed(2)}`);
    }
  });
  test(`${name}: nic poza nartami nie dotyka sniegu, dlonie nie wchodza w uda`, () => {
    for (const k of seen) {
      const when = `${k.f.phase} ${(k.f.landedT || k.f.t).toFixed(2)} s`;
      assert.ok(k.handHigh > 0.12, `${when}: dlon ${k.handHigh.toFixed(2)} m nad sniegiem`);
      assert.ok(Math.min(...k.knees) > 0.13, `${when}: kolano ${Math.min(...k.knees).toFixed(2)} m nad sniegiem`);
      assert.ok(k.thigh > 0.115, `${when}: dlon ${k.thigh.toFixed(3)} m od osi uda`);
    }
  });
  test(`${name}: zadna czesc ciala nie przeskakuje`, () => {
    const down = seen.find((k) => k.f.phase === 'outrun').f;
    for (let i = 1; i < seen.length; i++) {
      const a = seen[i - 1], b = seen[i], when = `${b.f.phase} ${(b.f.landedT || b.f.t).toFixed(2)} s`;
      for (const n in b.turns) { const speed = (a.turns[n].angleTo(b.turns[n]) * DEG) / (4 * DT); assert.ok(speed < 900, `${when}: ${n} ${speed.toFixed(0)} stopni/s`); }
      const move = V(b.hips.x - a.hips.x, b.hips.y + b.up - a.hips.y - a.up, 0).length() / (4 * DT);
      // po uderzeniu cialo leci jeszcze w dol z predkoscia, z ktora spadlo, i dopiero nogi ja wytracaja
      const fallen = b.f.t > down.t - 0.04 && b.f.t < down.t + 0.2 ? Math.sqrt(2 * 9.81 * down.impact) : 0;
      assert.ok(move < 3.5 + fallen, `${when}: biodra ${move.toFixed(1)} m/s wzgledem nart`);
    }
  });
  if (landing === 'telemark') test(`${name}: telemark ma wykrok, ugiete oba kolana i piete tylnej nogi w gorze`, () => {
    const hold = seen.filter((k) => k.f.phase === 'outrun' && k.f.landedT > 0.35 && k.f.landedT < 1.2);
    for (const k of hold) {
      const [rear, front] = k.legs;
      assert.ok(k.split > 0.36, `${k.f.landedT.toFixed(2)} s: wykrok ${k.split.toFixed(2)} m`);
      assert.ok(front.knee < 135 && rear.knee < 125, `${k.f.landedT.toFixed(2)} s: kolana ${rear.knee.toFixed(0)} i ${front.knee.toFixed(0)}`);
      assert.ok(rear.heel > 18 && front.heel < 4, `${k.f.landedT.toFixed(2)} s: piety ${rear.heel.toFixed(0)} i ${front.heel.toFixed(0)}`);
    }
  });
}

test('mocniejsze uderzenie glebiej ugina nogi, a potem skoczek sie prostuje', () => {
  const land = (gateUp) => { const hill = hillById('krucza-gran'), wind = createWind(hill, 7), s = createPilot(hill, wind, { gate: chooseGate(hill, wind.mean) + gateUp }), j = s.jump, dips = []; while (!j.done && j.landedT < 1.2) { if (j.phase === 'flight' && !j.landing && timeToGround(j) < 0.6) prepareLanding(j, 'parallel'); step(j, s.lean()); if (j.phase === 'outrun') dips.push(j.dip); } return { hit: j.impact, deep: Math.max(...dips), at: dips.indexOf(Math.max(...dips)) * DT, first: dips[0], end: dips.at(-1) }; };
  const soft = land(-3), hard = land(3);
  assert.ok(hard.hit > soft.hit && hard.deep > soft.deep + 0.02, JSON.stringify([soft, hard]));
  for (const l of [soft, hard]) assert.ok(l.first < 0.05 && l.at > 0.08 && l.at < 0.25 && Math.abs(l.end) < 0.3 * l.deep, JSON.stringify(l));
});

test('na belce dlonie leza na desce, przy odepchnieciu zostaja na niej, a potem puszczaja bez szarpniecia', () => {
  const hill = hillById('krucza-gran'), wind = createWind(hill, 7), s = createJump(hill, wind, { gate: chooseGate(hill, wind.mean) }), motion = createMotion(), wrist = (n) => rig.bones.get(n).bone.getWorldPosition(V());
  const ski = createSki(), pose = (dt) => { const f = frameOf(s, ski); motion.update(dt, f); body.solve(motion.pose, f.ski); scene.updateMatrixWorld(true); return f; };
  motion.snap(frameOf(s, ski)); const start = pose(0), bar = V(...seatAt(-start.pitch), 0).add(V(start.x, start.y, 0)), from = (f, n) => wrist(n).add(V(f.x, f.y, 0)).sub(bar);
  const rest = from(start, 'hand_R'); assert.ok(rest.x > 0 && rest.x < 0.12 && rest.y > 0.05 && rest.y < 0.13, `nadgarstek ${rest.x.toFixed(3)}, ${rest.y.toFixed(3)} od srodka deski`);
  for (let i = 0; i < 80; i++) { const f = pose(1 / 60); for (const n of ['hand_L', 'hand_R']) assert.ok(Math.abs(from(f, n).x - rest.x) < 0.01 && Math.abs(from(f, n).y - rest.y) < 0.01, 'oddech rusza dlonia na belce'); }
  release(s); let was = null, gone = 0;
  for (let i = 1; s.t < 1.2; i++) {
    step(s, 0); stepSki(ski, s); if (i % 4) continue;
    const f = pose(4 * DT), at = from(f, 'hand_R'); if (f.t < 0.14) assert.ok(at.distanceTo(rest) < 0.015, `t ${f.t.toFixed(2)}: dlon zjechala z belki o ${at.distanceTo(rest).toFixed(3)} m`);
    if (was) assert.ok(at.distanceTo(was) < f.speed * 4 * DT + 0.05, `t ${f.t.toFixed(2)}: dlon skoczyla o ${at.distanceTo(was).toFixed(3)} m w klatce`); was = at; if (!gone && body.grasp.R < 0.05) gone = f.t;
  }
  assert.ok(gone > 0.15 && gone < 0.5, `puszcza po ${gone.toFixed(2)} s`);
});

test('rytual na belce: dlonie dochodza do gogli i kasku plynnie, nie wchodza w siebie ani w uda', () => {
  const hill = hillById('krucza-gran'), wind = createWind(hill, 7), s = createJump(hill, wind, { gate: chooseGate(hill, wind.mean) }), motion = createMotion(), ski = createSki(), f = frameOf(s, ski), at = (n) => rig.bones.get(n).bone.getWorldPosition(V());
  const point = (n, side) => body.point(`hand_${side}`, V().subVectors(rig.bones.get(`hand_${side}`).at, rig.bones.get(`forearm_${side}`).at).normalize().multiplyScalar(n).add(rig.bones.get(`hand_${side}`).at)).clone();
  motion.snap(f); body.solve(motion.pose, f.ski); let was = null; const near = {};
  for (let i = 1; i < 15 * 60; i++) {
    motion.update(1 / 60, f); body.solve(motion.pose, f.ski); scene.updateMatrixWorld(true);
    const when = `${(i / 60).toFixed(2)} s`, [l, r] = ['L', 'R'].map((side) => point(0.07, side)), turns = Object.fromEntries(['upperarm', 'forearm', 'hand'].flatMap((n) => ['L', 'R'].map((x) => [`${n}_${x}`, body.turns[`${n}_${x}`].clone()])));
    assert.ok(l.distanceTo(r) > 0.11, `${when}: dlonie ${l.distanceTo(r).toFixed(3)} m od siebie`);
    for (const [side, p] of [['L', l], ['R', r]]) { const hip = at(`thigh_${side}`), k = at(`shin_${side}`).sub(hip), t = Math.max(0, Math.min(1, p.clone().sub(hip).dot(k) / k.lengthSq())); assert.ok(p.distanceTo(hip.addScaledVector(k, t)) > 0.1, `${when}: dlon ${side} w udzie`); }
    if (was) for (const n in turns) { const speed = was[n].angleTo(turns[n]) * DEG * 60; assert.ok(speed < 1000, `${when}: ${n} ${speed.toFixed(0)} stopni/s`); } was = turns;
    if (i === 342) near.gogle = ['L', 'R'].map((x) => point(0.16, x).distanceTo(body.point('head', V(0.1, 1.69, x === 'L' ? -0.095 : 0.095)))); if (i === 708) near.kask = point(0.09, 'R').distanceTo(body.point('head', V(0.03, 1.86, 0.08)));
  }
  assert.ok(Math.max(...near.gogle) < 0.05 && near.kask < 0.08, `gogle ${near.gogle.map((v) => v.toFixed(3))}, kask ${near.kask.toFixed(3)} m`);
});
