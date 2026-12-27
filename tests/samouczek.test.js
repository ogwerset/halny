import test from 'node:test';
import assert from 'node:assert/strict';
import { HILLS, hillById } from '../src/core/hills.js';
import { TUNING, createJump, load, prepareLanding, push, release, step, timeToGround } from '../src/core/physics.js';
import { createPilot, flyOut, settled } from '../src/core/pilot.js';
import { createGuide, finishLesson, lessonTerms, lessonVerdict } from '../src/core/lesson.js';
import { lessonHint, lessonSay } from '../src/game/ui/samouczek.js';
import { why } from '../src/game/ui/wyjasnienia.js';

const IDEAL = TUNING.pushIdeal;
/** Skok ucznia: off: o ile s za wczesnie sie wybija (null: wcale), lean: o ile przesadza ze sterem w locie, land: s przed ziemia. */
function lesson(id, number, { off = 0, lean = 0, land = 0.56, type = 'telemark' } = {}) {
  const hill = hillById(id), { wind, gate } = lessonTerms(hill), s = createJump(hill, wind, { gate, assist: 0.12 }); release(s); load(s);
  const guide = createGuide(number, s); let sum = 0, n = 0, own = 0;
  for (let i = 0; i < 60000 && !settled(s); i++) {
    const auto = guide.lean();
    if (off !== null && s.pushT === null && (s.phase === 'inrun' ? s.u / Math.max(s.v, 1) <= IDEAL + off : s.airTime >= -(IDEAL + off))) push(s);
    if (number > 2 && s.phase === 'flight' && !s.landing && timeToGround(s) < land) prepareLanding(s, type);
    if (guide.mine && s.phase === 'flight') own++;
    step(s, guide.mine && s.phase === 'flight' ? auto + lean : auto);
    if (s.phase === 'flight' && s.airTime > 0.6 && !s.fall) { sum += s.balance; n++; }
  }
  return { s, own, said: lessonVerdict(number, s, { high: n ? sum / n : 0 }) };
}
const by = (touch, mouse, keys) => keys, plain = (html) => html.replace(/<[^>]+>/g, '');

test('pierwszy skok: gracz tylko sie wybija, a dobry daje tyle co wzorcowy na kazdej skoczni', () => {
  for (const hill of HILLS) {
    const { s, own, said } = lesson(hill.id, 1), { wind, gate } = lessonTerms(hill), ideal = flyOut(createPilot(hill, wind, { gate, assist: 0.12 }));
    assert.equal(own, 0, 'w locie steruje komputer'); assert.ok(!s.fall, `${hill.id}: ${s.fall}`); assert.ok(Math.abs(s.distance - ideal.distance) <= Math.max(1.5, hill.HS * 0.01), `${hill.id}: ${s.distance} i ${ideal.distance}`); assert.equal(said.what, null);
  }
});

test('blad na progu kosztuje dokladnie tyle, o ile krotszy jest skok', () => {
  for (const off of [0.04, 0.1, -0.05, -0.2]) {
    const good = lesson('krucza-gran', 1).s.distance, { s, said } = lesson('krucza-gran', 1, { off });
    assert.equal(said.what, 'wybicie'); assert.ok(Math.abs(said.ms - off * 1000) < 6, `${said.ms}`); assert.ok(Math.abs(good - s.distance - said.metres) <= 0.5); assert.match(plain(lessonSay(1, said, by)), off > 0 ? /ms za wcześnie, to kosztowało [\d,]+ m\. Jeszcze raz\?/ : /ms za późno, to/);
  }
  assert.equal(lesson('krucza-gran', 1, { off: null }).said.what, 'bez'); assert.equal(lesson('krucza-gran', 1, { off: 0.5 }).said.what, 'za-wczesnie');
});

test('drugi skok: zly ster dostaje zdanie o locie, a w drugim bledzie wygrywa ten drozszy', () => {
  const high = lesson('krucza-gran', 2, { lean: 0.25 }), low = lesson('krucza-gran', 2, { lean: -0.6 }); assert.ok(high.own > 500, 'w locie steruje gracz');
  assert.deepEqual([high.said.what, high.said.high], ['lot', true]); assert.equal(low.said.what, 'upadek'); assert.match(plain(lessonSay(2, low.said, by)), /^Za nisko na nartach i przewrót/);
  assert.equal(lesson('krucza-gran', 2, { off: 0.1, lean: 0.1 }).said.what, 'wybicie'); assert.equal(lesson('krucza-gran', 2).said.what, null);
});

test('trzeci skok: ladowanie liczy sie w punktach i mowi, czego zabraklo', () => {
  assert.equal(lesson('krucza-gran', 3).said.what, null);
  for (const [how, text] of [[{ land: 0 }, /^Bez przygotowania/], [{ land: 0.3 }, /^Lądowanie \d+ ms przed ziemią to za późno, to kosztowało \d+ pkt/], [{ type: 'parallel' }, /^Dwie nogi zamiast telemarku/]]) { const { said } = lesson('krucza-gran', 3, how); assert.equal(said.what, 'ladowanie'); assert.ok(said.points > 3); assert.match(plain(lessonSay(3, said, by)), text); }
});

test('klikniecie po ladowaniu konczy skok reka komputera i nie zmienia odleglosci', () => {
  const hill = hillById('krucza-gran'), { wind, gate } = lessonTerms(hill), { jump, lean } = createPilot(hill, wind, { gate }); while (jump.phase !== 'outrun') step(jump, lean());
  const far = jump.distance; finishLesson(jump); assert.ok(settled(jump) && !jump.fall); assert.equal(jump.distance, far);
});

test('podpowiedzi sa osobne dla klawiatury, myszy i palca, a przed pierwszym ruchem mowia o klawiaturze i myszy', () => {
  const gate = { phase: 'gate' }, say = (pick, known = true) => plain(lessonHint(1, gate, { by: pick, known, grip: false, touching: null, zone: false }));
  const all = [say((t) => t), say((t, m) => m), say((t, m, k) => k)]; assert.equal(new Set(all).size, 3); assert.match(all[0], /palec/); assert.match(all[1], /[Kk]liknij/); assert.match(all[2], /Spacja/); assert.match(say((t, m, k) => k, false), /Spacja.*Mysz/);
});

test('liczby na planszy: jedno zdanie z tym samym znakiem, co punkty', () => {
  const r = { windPts: -3.2, gatePts: 4, style: 54.5 };
  assert.match(why('wiatr', r), /pod narty.*odchodzi 3,2 pkt/); assert.match(why('wiatr', { ...r, windPts: 5 }), /w plecy.*dochodzi 5,0 pkt/); assert.match(why('belka', r), /Niższa.*dochodzi 4,0/); assert.match(why('belka', { ...r, gatePts: -4 }), /Wyższa.*odchodzi 4,0/); assert.match(why('noty', r), /54,5 pkt/);
  for (const what of ['wiatr', 'noty', 'belka']) for (const z of [-1, 0, 1]) assert.ok(why(what, { windPts: z, gatePts: z, style: 50 }).length < 110);
});
