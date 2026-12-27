import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOOR, RANGE, START, STEPS, createGovernor, createPace, createProbe, createRest, rangeOf, ratioFor } from '../src/game/quality.js';

/** Komputer, ktory na milion pikseli potrzebuje cost ms, a obraz oddaje w rytmie monitora. */
function computer(cost, { hz = 60, step = START, cap = 0, frames = 6000, calm = () => true, choice = 'auto' } = {}) {
  let changes = [], ms = 0; const g = createGovernor({ step, bottom: RANGE[choice][0], top: RANGE[choice][1], apply: (n) => changes.push(n) }), tick = 1000 / hz;
  for (let i = 0; i < frames; i++) { ms = Math.max(cap, Math.ceil((STEPS[g.step].mpx * cost + 1) / tick) * tick); g.frame(ms, calm(i)); }
  return { step: g.step, ms, changes };
}

test('mocny komputer dochodzi do najlepszego obrazu i tam zostaje', () => { const c = computer(2); assert.equal(c.step, RANGE.auto[1]); assert.deepEqual(c.changes, [4, 5]); });
test('sredni komputer konczy na szczeblu, na ktorym trzyma 60 klatek, i nie skacze w kolko', () => {
  const c = computer(6, { frames: 20000 }); assert.ok(c.ms < 17); assert.equal(c.step, STEPS.findLastIndex((s, i) => i <= RANGE.auto[1] && s.mpx * 6 + 1 < 1000 / 60)); assert.ok(c.changes.length <= 8, `${c.changes}`);
});
test('slaby komputer schodzi, az zrobi sie plynnie', () => { const c = computer(12); assert.ok(c.ms < 17, `${c.ms}`); assert.equal(c.step, 1); });
test('w locie ostrosc nie skacze, chyba ze jest naprawde zle', () => {
  assert.deepEqual(computer(7.5, { hz: 120, calm: () => false, frames: 900 }).changes, [], '40 klatek na sekunde: czeka do belki');
  assert.ok(computer(20, { calm: () => false, frames: 900 }).changes.length > 0, 'ponizej 33 klatek obniza od razu');
});
test('przegladarka trzymajaca 30 klatek nie zabiera jakosci', () => { const c = computer(2, { cap: 1000 / 30 }); assert.ok(c.step >= START - 1, `${c.step}: ${c.changes}`); });
test('ekran 60 Hz nie myli automatu: karta o krok od plynnosci schodzi dalej, a nie wraca do ciezkiego obrazu', () => {
  const stuck = []; for (let cost = 2; cost <= 30; cost += 0.5) for (const step of [8, 6, 5]) { const g = createGovernor({ step, bottom: 0, top: 8, apply() {} }), ms = (s) => Math.ceil((STEPS[s].mpx * cost + 1) / (1000 / 60)) * (1000 / 60); let slow = 0; for (let i = 0; i < 10000; i++) { g.frame(ms(g.step), true); if (i > 2000 && ms(g.step) > 17) slow++; } if (ms(0) < 17 && slow > 400) stuck.push(`${cost}: ${g.step}`); }
  assert.deepEqual(stuck, []);
});
test('gdy oszczedzanie energii sie skonczy albo karta naprawde zwolni, automat znow pilnuje', () => {
  const g = createGovernor({ apply() {} }); for (let i = 0; i < 4000; i++) g.frame(1000 / 30, true); assert.equal(g.step, START, 'przy 30 klatkach z przegladarki obraz zostaje');
  for (let i = 0; i < 1200; i++) g.frame(1000 / 60, true); assert.ok(g.step > START, 'po podlaczeniu ladowarki siega wyzej'); const was = g.step; for (let i = 0; i < 200; i++) g.frame(50, true); assert.ok(g.step < was);
});
test('przerwa w grze to nie zaciecie', () => { const seen = [], g = createGovernor({ apply: (n) => seen.push(n) }); for (let i = 0; i < 400; i++) g.frame(i % 50 ? 16.7 : 900, true); assert.deepEqual(seen, []); });
test('rozdzielczosc nie przekracza ekranu ani limitu pikseli', () => {
  assert.equal(ratioFor(4, 1920, 1080, 1), 1); assert.ok(ratioFor(3, 1512, 982, 2) < 1.2); assert.ok(ratioFor(5, 1512, 982, 2) > 1.4);
});
test('wybrana Wysoka zostaje wysoka, a na slabszym komputerze maleje tylko liczba pikseli', () => {
  const c = computer(9, { step: 5, choice: 'high' }); assert.equal(c.step, 3); assert.equal(STEPS[c.step].look, 'high'); assert.ok(c.ms < 17, `${c.ms}`);
  assert.equal(computer(40, { step: 5, choice: 'high' }).step, 3, 'nizej nie schodzi, nawet gdy dalej jest wolno'); assert.equal(computer(2, { choice: 'low' }).step, 0);
});
/** Ekran hz, karta, ktora liczy klatke raz krocej, raz dluzej niz jedno odswiezenie. -> odstepy narysowanych klatek i czas gry */
function screen(hz, work, { frames = 3000, calm = () => false, jitter = 0 } = {}) {
  const p = createPace(), tick = 1000 / hz, gaps = []; let now = 0, busy = 0, before = 0, game = 0, seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < frames; i++) { now += tick; if (now < busy) continue; const f = p.frame(now + (rnd() - 0.5) * jitter, calm(i)); if (!f) continue; gaps.push(now - before); before = now; game += f.dt; busy = now + work(rnd) - 0.01; }
  return { p, gaps: gaps.slice(-300), now, game };
}
test('ekran 120 Hz, za ktorym karta nie nadaza, dostaje rowne 60 klatek zamiast szarpania', () => {
  const s = screen(120, (rnd) => 5 + rnd() * 7); assert.equal(s.p.every, 2); assert.ok(Math.max(...s.gaps) - Math.min(...s.gaps) < 0.01, 'wszystkie odstepy rowne');
  assert.equal(screen(120, () => 5).p.every, 1, 'mocna karta dalej rysuje 120'); assert.equal(screen(60, (rnd) => 10 + rnd() * 10).p.every, 1, 'na zwyklym ekranie nic nie pomijamy');
});
test('proba powrotu do 120 klatek idzie tylko w spokojnej chwili i coraz rzadziej', () => {
  let tries = 0, was = 1; const p = createPace(); let now = 0, busy = 0, seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 120 * 600; i++) { now += 1000 / 120; if (now < busy) continue; if (!p.frame(now, i > 120 * 200)) continue; busy = now + 5 + rnd() * 7; if (p.every !== was) { if (p.every === 1) { tries++; assert.ok(i > 120 * 200); } was = p.every; } }
  assert.ok(tries >= 1 && tries <= 3, `${tries}`); assert.equal(p.every, 2);
});
test('drzenie zegara przegladarki znika z ruchu, a zegar gry nie ucieka', () => {
  const p = createPace(); let now = 0, worst = 0, game = 0, seed = 1, first = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 4000; i++) { now += 1000 / 60; const f = p.frame(now + (rnd() - 0.5) * 3); if (i < 100) { first = now; continue; } game += f.dt; worst = Math.max(worst, Math.abs(f.dt - 1000 / 60)); }
  assert.ok(worst < 0.7, `${worst}`); assert.ok(Math.abs(game - (now - first)) < 5, `${game - (now - first)}`);
});
test('co dziesiata klatka zgubiona to juz szarpanie: obraz schodzi szczebel nizej, choc srednia jest dobra', () => {
  const seen = [], g = createGovernor({ step: 5, apply: (n) => seen.push(n) }); for (let i = 0; i < 600 && g.step === 5; i++) g.frame(i % 10 ? 16.7 : 33.4, true); assert.deepEqual(seen, [4]);
});
test('w locie nie zmienia sie wyglad, najwyzej liczba pikseli, a na belce ostrosc wraca', () => {
  const seen = [], g = createGovernor({ step: 3, apply: (n, squeeze) => seen.push([n, squeeze]) }); for (let i = 0; i < 400; i++) g.frame(40, false);
  assert.ok(seen.length >= 1 && seen.every(([n, q]) => n === 3 && q < 1 && q >= 0.5), JSON.stringify(seen)); seen.length = 0; for (let i = 0; i < 60; i++) g.frame(16.7, true); assert.deepEqual(seen, [[2, 1]]);
});
test('Ultra: w przegladarce tylko z wyboru, w aplikacji automat siega po nie sam, a slaba karta wraca do Wysokiej', () => {
  assert.deepEqual(rangeOf('auto'), RANGE.auto); assert.equal(STEPS[RANGE.auto[1]].look, 'high'); assert.deepEqual(rangeOf('auto', true), [0, STEPS.length - 1]); assert.deepEqual(rangeOf('ultra', true), rangeOf('ultra')); assert.deepEqual(rangeOf('cos dawnego'), RANGE.auto);
  const app = (cost) => { const [bottom, top] = rangeOf('auto', true), g = createGovernor({ step: START, bottom, top, apply() {} }); for (let i = 0; i < 20000; i++) g.frame(Math.ceil((STEPS[g.step].mpx * cost + 1) / 16.67) * 16.67, true); return STEPS[g.step].look; };
  assert.equal(app(1.5), 'ultra'); assert.equal(app(7), 'high'); assert.ok(ratioFor(8, 1512, 982, 2) > 1.99, 'kazdy piksel Retiny');
});
test('menu, ktorego nikt nie dotyka, rysuje polowe klatek, czas gry nie ucieka, a ruch od razu budzi pelne tempo', () => {
  const r = createRest(); let now = 0, drawn = 0, game = 0; const run = (s, still) => { drawn = game = 0; for (let i = 0; i < s * 60; i++) { now += 1000 / 60; const f = r.frame({ ms: 1000 / 60, dt: 1000 / 60 }, still, now); if (f) { drawn++; game += f.dt; } } };
  r.touch(0); run(9, true); assert.equal(drawn, 540); run(2, true); run(10, true); assert.ok(drawn >= 299 && drawn <= 301, `${drawn}`); assert.ok(Math.abs(game - 10000) < 40);
  r.touch(now); run(1, true); assert.equal(drawn, 60); run(30, false); assert.equal(drawn, 1800, 'w skoku nigdy');
});
test('telefon: nizszy szczebel naprawde rysuje mniej pikseli, a w locie obraz nie schodzi do plamy', () => {
  const phone = (step, squeeze = 1) => ratioFor(step, 390, 844, 3, squeeze, true), work = STEPS.map((_, i) => phone(i) ** 2);
  assert.ok(work.every((v, i) => !i || v > work[i - 1]), `kazdy szczebel ostrzejszy od poprzedniego: ${work}`); assert.ok(work[0] < 0.5 * work[5], `${work}`); assert.ok(phone(RANGE.high[0]) > phone(RANGE.medium[1]) && phone(5) >= 1.5, 'Wysoka ostrzejsza niz Srednia');
  assert.ok(phone(0, 0.5) >= FLOOR && phone(4, 0.72) < phone(4)); assert.equal(ratioFor(0, 390, 844, 1, 1, true), 1);
});
/** Telefon z automatem, ktory umie zapytac przegladarke. browser: ms, ktorych pilnuje przegladarka; gpu(step): ile liczy karta. */
function handset({ browser, gpu, step = 2, jumps = 8 }) {
  const seen = [], g = createGovernor({ probe: true, step, bottom: 0, top: 5, apply: (n, q) => { squeeze = q; seen.push(`${n}/${q}`); } }), p = createProbe(); let squeeze = 1, now = 0, blank = 0;
  const tick = 1000 / 60, one = (calm) => {
    if (g.asks && calm) { now += Math.max(tick, browser()); blank++; const ms = p.frame(now); if (ms === null) return; g.told(ms); return; }
    const ms = Math.max(browser(), Math.ceil((gpu(g.step) * squeeze) / tick - 1e-6) * tick); now += ms; g.frame(ms, calm);
  };
  for (let j = 0; j < jumps; j++) { for (let i = 0; i < 120; i++) one(true); for (let i = 0; i < 300; i++) one(false); }
  return { g, seen, blank, squeeze: () => squeeze, one };
}
test('iPhone na oszczedzaniu baterii (30 klatek z przegladarki) zostaje przy dobrym obrazie, a z czasem siega wyzej', () => {
  const h = handset({ browser: () => 1000 / 30, gpu: () => 9 }); assert.ok(h.seen.every((v) => +v.split('/')[0] >= 2 && v.endsWith('/1')), `${h.seen}`); assert.ok(h.g.step > 2, `${h.g.step}`); assert.ok(h.blank <= 13, `${h.blank} pustych klatek`);
});
test('slaba karta dalej schodzi, takze gdy przegladarka daje pelne 60', () => {
  const h = handset({ browser: () => 1000 / 60, gpu: (n) => 12 + n * 6 }); assert.equal(h.g.step, 0); assert.ok(h.blank <= 13 * 3, `${h.blank} pustych klatek`);
  const both = handset({ browser: () => 1000 / 30, gpu: (n) => 20 + n * 8 }); assert.equal(both.g.step, 1, 'na oszczedzaniu liczy sie to, co miesci sie w 33 ms');
});
test('oszczedzanie baterii wlaczone w trakcie skoku nie scina pikseli, a po ladowarce automat wraca do 60 klatek', () => {
  let cap = 1000 / 60; const h = handset({ browser: () => cap, gpu: () => 9, jumps: 1 }); h.seen.length = 0; cap = 1000 / 30; for (let i = 0; i < 300; i++) h.one(false); assert.deepEqual(h.seen, []);
  for (let i = 0; i < 200; i++) h.one(true); assert.ok(h.g.held > 30); cap = 1000 / 60; for (let i = 0; i < 200; i++) h.one(true); assert.equal(h.g.held, 0); assert.ok(h.seen.every((v) => +v.split('/')[0] >= 2));
});
