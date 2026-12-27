// Ekran wczytywania mowi, co naprawde trwa, a postep dochodzi do konca bez skoku i bez cofania.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shareOf, statusOf } from '../src/game/wczytywanie.js';

const files = { all: 11.2e6, got: 6.2e6, open: ['las', 'skoczek'] }, at = (x) => statusOf({ part: { code: 1, hill: 1, files: 1, card: 0 }, files, ...x });
test('kazdy etap ma swoj napis, a przy plikach i karcie takze liczby', () => {
  assert.equal(at({ part: { hill: 0.3 }, name: 'las' }).text, 'Sadzę las'); assert.equal(at({ part: { hill: 0.3 }, name: 'lej' }).text, 'Buduję skocznię');
  const one = at({ part: { hill: 1, files: 0.5 }, now: 0 }), two = at({ part: { hill: 1, files: 0.5 }, now: 2500 }); assert.equal(one.more, '6,2 z 11,2 MB'); assert.notEqual(one.text, two.text);
  assert.equal(at({ card: { state: 'draw', done: 30, of: 89 } }).more, '30 z 89'); assert.equal(at({ part: { hill: 1, files: 1, card: 1 } }).more, '');
});
test('mowi tylko o plikach, ktore jeszcze ida', () => { for (let now = 0; now < 20000; now += 700) assert.ok(['Przywożę świerki', 'Skoczek zakłada kombinezon'].includes(at({ part: { hill: 1, files: 0.5 }, now }).text)); });
test('gdy siec stoi, mowi o tym wprost, a w pliku z dysku nigdy', () => { const part = { hill: 1, files: 0.5 }; assert.match(at({ part, quiet: 13000 }).text, /Sieć stoi/); assert.doesNotMatch(at({ part, quiet: 13000, local: true }).text, /Sieć/); assert.equal(at({ part, local: true }).more, ''); });
test('postep rosnie do 100% i zaden etap nie zostawia ostatnich procent bez napisu', () => {
  let was = 0; for (const [hill, f, card] of [[0, 0, 0], [0.5, 0.2, 0], [1, 0.2, 0], [1, 1, 0], [1, 1, 0.5], [1, 1, 1]]) { const now = shareOf({ code: 1, hill, files: f, card }); assert.ok(now >= was); was = now; } assert.ok(Math.abs(was - 1) < 1e-9);
  assert.ok(shareOf({ code: 1, hill: 1, files: 1, card: 0 }) < 0.75); // karta na telefonie potrafi pracowac kilka sekund, wiec dostaje widoczny kawalek paska
});
