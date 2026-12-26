// Lej i polamane narty: pojawiaja sie tylko po uderzeniu, jakiego zwykly upadek nie daje, i zawsze tak samo.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { hillById, HILLS } from '../src/core/hills.js';
import { chooseGate } from '../src/core/pilot.js';
import { step } from '../src/core/physics.js';
import { createCustomWind, createWind, WILD_PRESETS, wildWind } from '../src/core/wind.js';
import { PARTS } from '../src/core/ragdoll.js';
import { BITS, bowl, cracksOf, grown, halfWidth, makeHole, shapeOf, WRECK } from '../src/core/wreck.js';
import { createBreakage } from '../src/game/jumper/breakage.js';
import { playJump } from '../tools/players.mjs';

const wild = (hill, name) => createCustomWind(hill, { base: 0, gust: 0.4, tempo: 1, profile: [0, 0, 0, 0, 0], wild: { ...WILD_PRESETS[name], on: true } }, 3);
function fall(hill, wind, player) { const s = playJump(hill, wind, { gate: chooseGate(hill, wind.gateMean ?? wind.mean), ...player }); for (let i = 0; i < 9000 && !s.done; i++) step(s, 0); return s; }

test('zwykly upadek na prawdziwej skoczni nie robi leja i nie lamie nart', () => {
  for (const hill of HILLS.filter((h) => !h.giant)) for (const player of [{ hold: -1 }, { hold: 1 }, { land: 0 }]) {
    const s = fall(hill, createWind(hill, 3), player); assert.ok(s.fall, hill.id); assert.equal(s.hole, null, `${hill.id}: lej przy ${s.slam.toFixed(1)} m/s`); assert.ok(!s.doll.bits, `${hill.id}: narta pekla przy ${s.slam.toFixed(1)} m/s`);
  }
});
test('spadek z kominem zostawia lej, w ktorym lezy zlamana narta, a powtorka daje to samo', () => {
  const hill = hillById('krucza-gran'), a = fall(hill, wild(hill, 'Pralka'), {}), b = fall(hill, wild(hill, 'Pralka'), {});
  assert.ok(a.slam > WRECK.both, `uderzenie ${a.slam.toFixed(1)} m/s`); assert.ok(a.hole.deep > 0.8 && a.hole.deep <= WRECK.most); assert.equal(a.doll.bits.filter(Boolean).length, BITS.length);
  for (const o of a.doll.bits) for (const { p, v } of [o.a, o.b]) { assert.ok([...p, ...v].every(Number.isFinite)); assert.ok(p[1] > hill.floor(p[0]) - bowl(a.hole, p[0], p[2]) - 0.1, 'kawalek pod sniegiem'); }
  assert.deepEqual(a.hole, b.hole); assert.deepEqual(a.doll.bits, b.doll.bits);
});
test('ponad limitem cialo przebija bande i leci dalej, a powtorka daje te sama wyrwe', () => {
  const hill = hillById('przepasc'), wind = () => createCustomWind(hill, wildWind('Orkan w plecy'), 1), a = fall(hill, wind(), {}).doll, b = fall(hill, wind(), {}).doll;
  assert.ok(a.breach, 'nie ma wyrwy'); assert.ok(a.breach.v > WRECK.board && a.breach.to > a.breach.from); assert.ok(Math.abs(a.com[2]) < halfWidth(hill, a.com[0]) + 6, 'cialo poza skocznia'); assert.deepEqual(a.breach, b.breach);
});
test('kazde zniszczenie da sie wylaczyc osobno', () => {
  const hill = hillById('przepasc'), jump = (off) => fall(hill, createCustomWind(hill, wildWind('Orkan w plecy'), 1), { ruin: { holes: true, breaks: true, damage: true, ...off } });
  const all = jump({}); assert.ok(all.hole && all.doll.bits && all.doll.breach);
  const snow = jump({ holes: false }); assert.equal(snow.hole, null); assert.ok(snow.doll.bits);
  const skis = jump({ breaks: false }); assert.ok(!skis.doll.bits && skis.doll.broken.every((v) => !v)); assert.ok(skis.hole);
  const fence = jump({ damage: false }); assert.ok(!fence.doll.breach && !fence.doll.tree && !fence.doll.limp); assert.ok(fence.hole && Math.abs(fence.doll.com[2]) < halfWidth(hill, fence.doll.com[0]) + 0.3, 'banda nie zatrzymala ciala');
});
test('lej rosnie z predkoscia, konczy sie na brzegu i powstaje tak szybko, jak wbija sie cialo', () => {
  assert.equal(makeHole({ vn: WRECK.from, vt: 20, x: 0 }), null); let last = 0;
  for (const vn of [9, 12, 16, 20, 60]) { const h = makeHole({ vn, vt: 20, x: 50 }); assert.ok(h.deep >= last && h.deep <= WRECK.most); last = h.deep; assert.equal(shapeOf(h, 50, 0), 1); assert.ok(shapeOf(h, 50 + h.ahead, 0) < 1e-9); assert.equal(shapeOf(h, 50, h.across * 1.01), 0); assert.equal(grown(h), 0); assert.equal(grown({ ...h, age: h.time }), 1); }
  assert.ok(makeHole({ vn: 14, vt: 20, x: 0, stands: true }).deep < makeHole({ vn: 14, vt: 20, x: 0 }).deep, 'ustane ladowanie zostawia plytszy slad');
});
test('kazdy skok ma inny plan pekniec, a ten sam skok zawsze taki sam', () => {
  const plans = Array.from({ length: 40 }, (_, i) => cracksOf(i * 1.37)); assert.deepEqual(cracksOf(5.5), cracksOf(5.5)); let hung = 0;
  for (const { cut, hang } of plans) { for (const k of [0, 1]) { assert.ok(cut[k * 2] > 0.35 && cut[k * 2 + 1] < -0.3 && cut[4 + k] - cut[k * 2] > 0.3 && cut[4 + k] < 1.25, `ciecia ${cut}`); } hung += hang.filter(Boolean).length; assert.ok(hang.every((v) => v >= 0 && v < 1.5)); }
  assert.ok(new Set(plans.map((p) => p.cut[0].toFixed(2))).size > 12, 'narty pekaja zawsze w tym samym miejscu'); assert.ok(hung > 60 && hung < 200, `wisi ${hung} z 240`);
});
test('kawalek, ktory wisi na laminacie, trzyma sie narty, a potem odpada', () => {
  const hill = hillById('krucza-gran'); let held = 0, let_go = 0;
  for (const seed of [2, 3, 5, 8]) {
    const wind = createCustomWind(hill, wildWind('Pralka'), seed), s = playJump(hill, wind, { gate: chooseGate(hill, wind.gateMean ?? wind.mean) }), { cut, hang } = s.cracks;
    for (let i = 0; i < 700 && !s.done; i++) {
      step(s, 0); const r = s.doll; if (!r?.bits) continue;
      r.bits.forEach((o, slot) => { if (!o || !(hang[slot] > 0.05)) return; const end = slot > 3 ? r.bits[(slot - 4) * 2].b.p : null; if (!end) { if (!(o.hang > 0)) let_go++; return; } const gap = Math.hypot(...o.a.p.map((v, n) => v - end[n])); if (o.hang > 0.01 && o.hang < hang[slot] - 0.02) { held++; assert.ok(gap < 0.12, `dziob ${gap.toFixed(2)} m od narty, a jeszcze wisi`); } });
    }
    assert.ok(cut.length === BITS.length);
  }
  assert.ok(held > 40, `wisial przez ${held} krokow`); assert.ok(let_go > 0, 'nic nie odpadlo');
});
test('przyciete narty powstaja przed skokiem, a kawalki skladaja sie na cala narte', () => {
  // narta z klocka: 2,4 m, gesta wzdluz, z nadrukiem i jedna koscia
  const scene = new THREE.Group(), bones = new Map();
  for (const [S, s] of [['L', -1], ['R', 1]]) {
    const bone = new THREE.Bone(); bone.name = `ski_${S}_3`; scene.add(bone); bones.set(`ski_${S}_3`, { bone, at: new THREE.Vector3(), q: new THREE.Quaternion() });
    for (const [name, tall] of [['ski_base', 0.02], ['ski_top', 0.021]]) { const g = new THREE.BoxGeometry(2.4, tall, 0.112, 60, 1, 5); g.translate(0.383, tall / 2, 0.12 * s); const n = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => +(i % 4 === 0)), 4)); const o = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ name })); o.bind(new THREE.Skeleton([bone]), new THREE.Matrix4()); scene.add(o); }
  }
  const b = createBreakage(scene, { bones }), cracks = cracksOf(3), whole = []; scene.traverse((o) => { if (o.isSkinnedMesh) whole.push(o.geometry); });
  // karta sklada program wedlug atrybutow siatki: kawalek przed peknieciem musi miec te same, co po nim
  const kinds = () => { const list = []; scene.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) list.push(o); }); b.object.traverse((o) => { if (o.isMesh) list.push(o); }); return list.map((o) => Object.keys(o.geometry.attributes).sort().join()); }, early = kinds();
  let built = 0; const { setAttribute } = THREE.BufferGeometry.prototype; THREE.BufferGeometry.prototype.setAttribute = function (...a) { if (a[0] === 'position') built++; return setAttribute.apply(this, a); };
  try {
    const before = []; for (let i = 0; i < 40; i++) { built = 0; b.place({ cracks, fall: null }); before.push(built); } assert.ok(Math.max(...before) <= 3, `w jednej klatce ${Math.max(...before)} siatek`); assert.equal(before.at(-1), 0, 'przygotowanie nie konczy sie na belce');
    built = 0; b.place({ x: 0, y: 0, cracks, fall: { t: 1, broken: cracks.cut, bits: BITS.flatMap(() => [0, 0, 0, 0, 0, 0, 1]), snap: null } }); assert.equal(built, 0, 'siatki powstaja dopiero przy uderzeniu'); assert.deepEqual(kinds(), early, 'karta musialaby zlozyc nowy program w chwili uderzenia');
  } finally { THREE.BufferGeometry.prototype.setAttribute = setAttribute; }
  const areaOf = (g) => { const p = g.attributes.position, v = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(); let sum = 0; for (let i = 0; i < g.index.count; i += 3) { v.forEach((q, k) => q.fromBufferAttribute(p, g.index.getX(i + k))); sum += n.crossVectors(v[1].sub(v[0]), v[2].sub(v[0])).length() / 2; } return sum; };
  const parts = []; scene.traverse((o) => { if (o.isSkinnedMesh && o.material.name === 'ski_base') parts.push(o.geometry); }); b.object.traverse((o) => { if (o.name === 'ski_base') parts.push(o.geometry); });
  for (const g of parts) for (const v of g.attributes.position.array) if (!Number.isFinite(v)) assert.fail('zepsuty wierzcholek'); const sum = parts.reduce((n, g) => n + areaOf(g), 0), full = areaOf(whole[0]) * 2;
  assert.ok(Math.abs(sum / full - 1) < 0.06, `z kawalkow wychodzi ${(100 * sum / full).toFixed(0)}% narty`);
  b.place({ cracks, fall: null }); const back = []; scene.traverse((o) => { if (o.isSkinnedMesh) back.push(o.geometry); }); assert.deepEqual(back.map((g) => g.uuid), whole.map((g) => g.uuid), 'po powrocie na belke narty sa znowu cale');
});
test('gdy cialo juz lezy, narty i kawalki spadaja dalej, a cialo ani drgnie', () => {
  for (const [name, seed] of [['Taran z boku', 1], ['Pralka', 1], ['Taran z boku', 5]]) {
    const hill = hillById('krucza-gran'), wind = createCustomWind(hill, wildWind(name), seed), s = playJump(hill, wind, { gate: chooseGate(hill, wind.gateMean ?? wind.mean) }); let lying = null, moved = 0, flew = 0;
    const loose = () => { const r = s.doll, over = (x, y, z) => y - hill.floor(x) + bowl({ ...s.hole, age: 9 }, x, z), list = (r.bits ?? []).filter(Boolean).map((o) => over(...o.a.p)); for (const [k, n] of ['ski_L', 'ski_R'].entries()) if (r.free[k]) { const b = PARTS.indexOf(n) * 3; list.push(over(r.X[b], r.X[b + 1], r.X[b + 2])); } return Math.max(...list); };
    for (let i = 0; i < 6000 && !s.done; i++) { step(s, 0); if (s.stopped === false) continue; const now = [...s.doll.X.slice(0, 9)]; if (lying) moved = Math.max(moved, ...now.map((v, k) => Math.abs(v - lying[k]))); else { lying = now; flew = loose(); } }
    assert.ok(s.done, `${name} ${seed}: skok sie nie konczy`); assert.ok(flew > 1, `${name} ${seed}: nic nie leci, wiec test niczego nie sprawdza`); assert.ok(loose() < 0.6, `${name} ${seed}: cos wisi ${loose().toFixed(1)} m nad sniegiem`); assert.ok(moved < 1e-9, `cialo rusza sie o ${moved}`);
  }
});
test('mocne uderzenie zrywa kask: toczy sie po sniegu i lezy, zwykly upadek i wylaczone uszkodzenia zostawiaja go na glowie', () => {
  const hill = hillById('krucza-gran'), jump = (ruin) => fall(hill, createCustomWind(hill, wildWind('Pralka'), 3), { ruin: { holes: true, breaks: true, damage: true, ...ruin } }), a = jump({}), b = jump({});
  const { cap } = a.doll, up = cap.p[1] - hill.floor(cap.p[0]) + bowl(a.hole, cap.p[0], cap.p[2]); assert.ok(Math.hypot(...cap.v) < 0.5 && up > 0 && up < 0.3, `kask ${up.toFixed(2)} m nad sniegiem`); assert.ok(Math.abs(Math.hypot(...cap.q) - 1) < 1e-6); assert.deepEqual(cap, b.doll.cap);
  assert.equal(jump({ damage: false }).doll.cap, null); assert.equal(fall(hill, createWind(hill, 3), { hold: -1 }).doll.cap, null);
});
