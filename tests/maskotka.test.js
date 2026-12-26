// Maskotka sponsora: po dobrych skokach czesciej przytula, po slabszych czesciej oblewa, a powtorka i kazdy ekran w pokoju pokazuja to samo.
import assert from 'node:assert/strict';
import test from 'node:test';
import { HILLS, hillById } from '../src/core/hills.js';
import { REST, czeka, dogrywka, goscie, oblanie, postoj, uscisk, zamiar, zegar } from '../src/game/maskotka.js';

const hill = hillById('hala-serowina'), jump = (o = {}) => ({ phase: 'outrun', distance: 140, landing: 'telemark', impact: 3.1, landedT: 8, speed: 0.1, fall: null, t: 20, ...o });
const hugs = (distance, landing) => { let n = 0; for (let i = 0; i < 400; i++) n += zamiar(jump({ distance, landing, impact: 2 + i * 0.013 }), hill) === 'tuli'; return n / 400; };

test('czeka tylko na skoczni sponsora', () => assert.deepEqual(HILLS.filter(czeka).map((h) => h.id), ['hala-serowina']));
test('im lepszy skok, tym czesciej przytula, ale oba finaly zdarzaja sie zawsze', () => {
  const [weak, middle, best] = [hugs(100, 'parallel'), hugs(140, 'telemark'), hugs(158, 'telemark')]; assert.ok(weak < middle && middle < best, `${weak} ${middle} ${best}`); assert.ok(weak > 0.04 && best < 0.96);
});
test('ten sam skok konczy sie zawsze tak samo, a po upadku maskotka nie podbiega', () => {
  const f = jump(); assert.equal(zamiar(f, hill), zamiar({ ...f, t: 99, speed: 5, x: 3 }, hill)); assert.equal(zamiar(jump({ fall: {} }), hill), 'martwi'); assert.equal(zegar(jump({ fall: {} })), 0); assert.equal(goscie(jump({ fall: {} }), hill), 0);
});
test('zegar spotkania rusza przy hamowaniu, nie cofa sie i plynie dalej na postoju', () => {
  let last = 0; for (let v = 25; v >= 0; v -= 0.5) { const t = zegar(jump({ speed: v })); assert.ok(t >= last); last = t; } assert.equal(zegar(jump({ speed: 20 })), 0); assert.ok(Math.abs(zegar(postoj(jump({ speed: 0 }), 3)) - 5) < 1e-9);
});
test('uscisk i ser zaczynaja sie dopiero, gdy skoczek stoi, a uscisk mija przed koncem nagrania', () => { assert.equal(uscisk(2), 0); assert.equal(oblanie(2), 0); assert.equal(uscisk(5), 1); assert.equal(oblanie(5), 1); assert.equal(uscisk(2 + REST), 0); });
test('powtorka dostaje caly postoj raz, a na innych skoczniach nic', () => {
  const frames = [jump({ t: 19, speed: 4 }), jump()]; dogrywka(frames, hill); const { length } = frames; assert.ok(Math.abs(frames.at(-1).rest - REST) < 0.05); for (let i = 1; i < length; i++) assert.ok(frames[i].t > frames[i - 1].t); dogrywka(frames, hill); assert.ok(frames.length - length <= 1);
  const other = [jump()]; dogrywka(other, hillById('krucza-gran')); assert.equal(other.length, 1); const fell = [jump({ fall: {} })]; dogrywka(fell, hill); assert.equal(fell.length, 1);
});
