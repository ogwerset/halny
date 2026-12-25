import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS, hillById } from '../src/core/hills.js';
import { DT, createJump, release, push, prepareLanding, step, timeToGround } from '../src/core/physics.js';
import { SKI, createSki, stepSki } from '../src/core/ski.js';
import { chooseGate } from '../src/core/pilot.js';
import { createCustomWind, createWind, WILD_PRESETS } from '../src/core/wind.js';

const K122 = hillById('krucza-gran');

function fly({ hill = K122, wind = createWind(hill, 7), land = 0.5, type = 'telemark', lean = () => 0, assist = 1, ski = createSki(), watch = () => {} } = {}) {
  const s = createJump(hill, wind, { gate: chooseGate(hill, wind.gateMean ?? wind.mean), assist });
  release(s);
  for (let i = 0; i < 60000 && !s.done; i++) {
    if (s.phase === 'inrun' && s.u / Math.max(s.v, 1) <= 0.26) push(s);
    if (s.phase === 'flight' && timeToGround(s) < land) prepareLanding(s, type);
    step(s, lean(s));
    if (ski) stepSki(ski, s, DT);
    watch(s, ski);
  }
  return s;
}
const ends = (ski) => [['tip', ski.l.tip], ['tip', ski.r.tip], ['tail', ski.l.tail], ['tail', ski.r.tail]];
/** Stan skoku w locie podany z reki: tylko to, co czyta stepSki. */
const still = (over = {}) => ({ phase: 'flight', t: 0, vx: 24, vy: -10, v: 0, attack: 31 * Math.PI / 180, open: 1, balance: 0, windNow: 0, windUp: 0, wind: { mean: 0 }, load: 1, impact: 0, landedT: 0, landing: null, pitch: 0, flap: 0, x: 60, y: 0, height: 20, hill: { floorSlope: () => 0 }, ...over });
function run(state, seconds, ski = createSki(), each = () => {}) {
  for (let i = 0; i < seconds / DT; i++) { state.t += DT; if (state.phase === 'outrun') state.landedT += DT; stepSki(ski, state, DT); each(ski, state); }
  return ski;
}

test('ugiecie nart nie zmienia skoku ani o bit', () => {
  const strip = ({ hill, wind, events, ...rest }) => rest;
  for (const land of [0.5, 0.15]) assert.deepEqual(strip(fly({ land })), strip(fly({ land, ski: null })));
});

test('ten sam skok daje to samo ugiecie, a lewa i prawa narta drza inaczej', () => {
  const trace = () => { const out = []; fly({ watch: (s, ski) => out.push(ski.l.tip, ski.r.tip) }); return out; };
  const a = trace();
  assert.deepEqual(a, trace());
  assert.ok(a.some((v, i) => i % 2 === 0 && Math.abs(v - a[i + 1]) > 0.001));
});

test('w spokojnym locie dzioby gna sie widocznie, 6-15 cm w gore, a tyl mniej', () => {
  fly({ watch(s, ski) {
    if (s.phase !== 'flight' || s.airTime < 1.2 || s.landing) return;
    for (const side of ['l', 'r']) {
      assert.ok(ski[side].tip > 0.06 && ski[side].tip < 0.15, `dziob ${ski[side].tip} po ${s.airTime} s`);
      assert.ok(ski[side].tail < ski[side].tip);
    }
  } });
});

test('drganie gasnie ponizej 10% w 0,6 s', () => {
  const quiet = { phase: 'inrun', v: 0, load: 1 };
  for (const part of ['tip', 'tail']) {
    const ski = createSki(); ski.l[part] = 0.05;
    let late = 0;
    run(still(quiet), 1.2, ski, (k, s) => { if (s.t > 0.6) late = Math.max(late, Math.abs(k.l[part])); });
    assert.ok(late < 0.005, `${part}: ${late}`);
  }
});

test('dzioby ostrzegaja: przy wychyleniu 0,7 drza co najmniej trzy razy mocniej', () => {
  const swing = (balance) => {
    const v = []; run(still({ balance }), 4, createSki(), (k, s) => { if (s.t > 1.5) v.push(k.l.tip); });
    const mean = v.reduce((a, b) => a + b) / v.length;
    return Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length);
  };
  assert.ok(swing(0.7) > 3 * swing(0), `${swing(0.7)} i ${swing(0)}`);
});

test('ladowanie: ugiecie rosnie z uderzeniem, a tyl reaguje przed dziobem', () => {
  let before = 0;
  for (const impact of [0.3, 0.8, 1.6, 3]) {
    const peak = { tip: [0, 0], tail: [0, 0] }, ski = createSki(); stepSki(ski, still({ height: 0.02 })); // krok wczesniej narta jeszcze leciala
    run(still({ phase: 'outrun', v: 25, impact, landing: 'parallel' }), 0.6, ski, (k, s) => {
      for (const part of ['tip', 'tail']) if (k.l[part] > peak[part][0]) peak[part] = [k.l[part], s.t];
    });
    assert.ok(peak.tip[0] > before, `${impact}: ${peak.tip[0]}`);
    assert.ok(peak.tail[1] < peak.tip[1], 'tyl pierwszy');
    before = peak.tip[0];
  }
  assert.ok(before > 0.09 && before <= SKI.tip.limit, `twarde ladowanie ${before}`);
});

test('na kazdej skoczni i w chorym wietrze ugiecie jest skonczone i w granicach', () => {
  const check = (s, ski) => { for (const [part, v] of ends(ski)) assert.ok(v >= (s.fall ? -SKI[part].limit : -SKI.below) - 1e-9 && v <= SKI[part].limit + 1e-9, `${part} ${v}`); }; // w upadku narta lezy tez wierzchem na sniegu, wiec gnie sie w obie strony
  for (const hill of HILLS) fly({ hill, watch: check });
  for (const preset of Object.values(WILD_PRESETS)) {
    const wind = createCustomWind(K122, { base: 0, gust: 0.4, tempo: 1, profile: [0, 0, 0, 0, 0], wild: { on: true, ...preset } }, 3);
    fly({ wind, assist: 0.12, watch: check });
  }
  run(still({ vx: 70, vy: -5, balance: 1, windNow: 30, windUp: 30 }), 5, createSki(), (k, s) => check(s, k));
});
