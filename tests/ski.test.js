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

/** Skok ze spokojnym ladowaniem na kilku skoczniach: { hill, type, rows } z jednym wierszem na krok od 1 s przed ziemia do 1,5 s po. */
const LANDINGS = ['mglawy-zleb', 'krucza-gran', 'wielki-orlik'].flatMap((id) => ['telemark', 'parallel'].map((type) => {
  const hill = hillById(id), rows = [];
  const s = fly({ hill, type, watch(s, ski) {
    if (s.phase === 'gate' || s.phase === 'inrun' || s.done) return;
    const slope = hill.floorSlope(s.x), low = s.phase === 'flight' ? s.height * Math.cos(slope) : 0, row = { t: s.t, phase: s.phase, air: s.airTime, landed: s.landedT, slope };
    for (const side of ['l', 'r']) { // wysokosc koncow narty nad sniegiem, prostopadle do stoku
      const { turn, tip, tail } = ski[side]; row[side] = { turn, flex: { tip, tail }, tip: low + SKI.reach.tip * Math.sin(turn + slope) + SKI.share.tip * tip, tail: low - SKI.reach.tail * Math.sin(turn + slope) + SKI.share.tail * tail };
    }
    rows.push(row);
  } });
  return { name: `${id}, ${type}`, s, rows };
}));
test('podejscie i ladowanie: kat narty idzie plynnie, bez skoku w zadnym kroku', () => {
  for (const { name, s, rows } of LANDINGS) {
    assert.equal(s.fall, null, name); let most = 0;
    for (let i = 1; i < rows.length; i++) for (const side of ['l', 'r']) if (rows[i].air > 1.5) most = Math.max(most, Math.abs(rows[i][side].turn - rows[i - 1][side].turn) * 180 / Math.PI);
    assert.ok(most < 1.6, `${name}: ${most.toFixed(2)} stopnia w 1/240 s`);
  }
});
test('ladowanie: tyl dotyka pierwszy, a cala narta lezy najpozniej po 0,12 s', () => {
  for (const { name, rows } of LANDINGS) for (const side of ['l', 'r']) {
    const tail = rows.find((r) => r.air > 1.5 && r[side].tail < 0.02), tip = rows.find((r) => r.air > 1.5 && r[side].tip < 0.03);
    assert.ok(tail && tip && tail.t < tip.t, `${name} ${side}: tyl ${tail?.t} dziob ${tip?.t}`);
    assert.ok(tip.t - tail.t < 0.2, `${name} ${side}: od tylu do dziobu ${(tip.t - tail.t).toFixed(3)} s`);
    const down = rows.filter((r) => r.phase === 'outrun' && r.landed > 0.12 && r.landed < 1); for (const r of down) assert.ok(Math.abs(r[side].turn + r.slope) < 0.03, `${name}: narta stoi pod katem ${((r[side].turn + r.slope) * 57.3).toFixed(1)} po ${r.landed.toFixed(2)} s`);
  }
});
test('ladowanie: zaden koniec narty nie wchodzi pod snieg, a drganie gasnie po jednym, dwoch wychyleniach', () => {
  for (const { name, rows } of LANDINGS) for (const side of ['l', 'r']) for (const part of ['tip', 'tail']) {
    const low = Math.min(...rows.filter((r) => r.air > 1.5).map((r) => r[side][part])); assert.ok(low > -0.015, `${name}: ${part} ${(low * 100).toFixed(1)} cm pod sniegiem`);
    const after = rows.filter((r) => r.phase === 'outrun' && r.landed < 1.2), swings = []; let up = 0;
    for (const r of after) { const v = r[side].flex[part]; if (v > 0.02) up = Math.max(up, v); else if (up) { swings.push(up); up = 0; } }
    assert.ok(swings.length <= 3 && !up, `${name}: ${part} wychyla sie ${swings.length} razy`);
    const late = after.filter((r) => r.landed > 0.8).map((r) => r[side].flex[part]); assert.ok(Math.max(...late) < 0.03, `${name}: ${part} po 0,8 s jeszcze ${Math.max(...late)}`);
  }
});
