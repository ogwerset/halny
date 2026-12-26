// Uczciwe warunki w prawdziwej grze: ten sam gracz przy 60, 23 i 7 klatkach na sekunde, z pauza, utrata okna i czekaniem na belce, ma miec ten sam skok. Do tego odtworzenie zapisu w Node. node tools/uczciwe.mjs
import { openGame } from './page.mjs';
import { playTape } from '../src/core/tape.js';

const out = [], check = (name, ok, more = '') => out.push(`${ok ? 'ok ' : 'ZLE'} ${name}${more ? ` (${more})` : ''}`), K = ['distance', 't', 'x', 'y', 'v', 'balance', 'wobble', 'impact', 'airTime'];
/** Gracz wedlug zegara: [ms od ruszenia, zdarzenie, klawisz]. */
const KEYS = [[0, 'keydown', 'Space'], [5783.2, 'keyup', 'Space'], [6109.2, 'keydown', 'ArrowUp'], [7320.5, 'keyup', 'ArrowUp'], [7824.1, 'keydown', 'ArrowUp'], [8170.2, 'keyup', 'ArrowUp'], [8739.2, 'keydown', 'ArrowUp'], [9190.2, 'keyup', 'ArrowUp'], [10419.2, 'keydown', 'Space'], [10469.2, 'keyup', 'Space']];
/** Kiedy i jak: ms klatki, ile klatek czeka na belce, czy przeszkadzac. */
async function play({ ms, wait = 0, fuss = false, plan = KEYS, control = 'simple' }) {
  const g = await openGame({ save: { control, assist: 0.8 } });
  await g.page.evaluate(() => __halny.fair('krucza-gran', 5)); await g.tick(3 + wait);
  const s = await g.page.evaluate(([ms, plan, fuss, K]) => {
    window.__ms = ms; const from = performance.now() + 3.3, left = [...plan]; let guard = 0, j = __halny.jump, paused = 0;
    while (__halny.mode === 'play' && !j.safe && j.phase !== 'crash' && guard++ < 6000) {
      const next = performance.now() + ms;
      while (left.length && from + left[0][0] <= next) { const [at, type, code] = left.shift(), e = new KeyboardEvent(type, { code, bubbles: true, cancelable: true }); Object.defineProperty(e, 'timeStamp', { value: from + at }); dispatchEvent(e); }
      if (fuss && guard % 40 === 0 && j.phase === 'flight') { __halny.act('pause'); __halny.act('restart'); }
      __tick(1); paused += j !== __halny.jump;
    }
    return { tape: __halny.tape, fall: j.fall, phase: j.phase, restarts: paused, assist: j.assist, clock: j.clock - j.t };
  }, [ms, plan, fuss, K]);
  const errors = g.errors; await g.close(); return { ...s, errors };
}
/** Wynik tylko z zapisu, policzony do ladowania, bo wolna gra konczy na innym kroku. */
const result = ({ tape }) => { let landed = null; playTape(tape, (s) => { if (!landed && s.phase !== 'inrun' && s.phase !== 'flight') landed = K.map((k) => s[k]).join(' '); }); return landed; };
const [fast, slow, awful, busy] = await Promise.all([play({ ms: 1000 / 60 }), play({ ms: 1000 / 23, wait: 200 }), play({ ms: 1000 / 7 }), play({ ms: 1000 / 60, fuss: true, wait: 61 })]), want = result(fast);
check('skok w uczciwych warunkach konczy sie ladowaniem', !!want && fast.tape.fair, `${want?.split(' ')[0]} m, ${fast.phase}, ${fast.fall ?? 'bez upadku'}`);
check('asysta 0,12 mimo suwaka na 0,8, wiatr od zera', fast.assist === 0.12 && Math.abs(fast.clock) < 1e-6 && fast.tape.clock === 0);
check('23 klatki na sekunde i 3 s czekania na belce: ten sam skok', result(slow) === want, result(slow)?.split(' ')[0]);
check('7 klatek na sekunde: ten sam skok', result(awful) === want, result(awful)?.split(' ')[0]);
check('pauza i "od nowa" w trakcie skoku nic nie robia', result(busy) === want && !busy.restarts);
/** Zwykly skok bota z klawiatura: zapis odtworzony w Node. */
async function plain(input) {
  const g = await openGame({ save: {} }); await g.click('[data-do=train]'); await g.bot({ input }); await g.tick(3000, "m === 'result'");
  const r = await g.page.evaluate(async (K) => { const { playTape } = await import('/src/core/tape.js'), { tape, jump } = __halny, s = playTape(tape); return { tape, d: jump.distance, end: K.map((k) => jump[k]).join(' '), again: K.map((k) => s[k]).join(' '), fall: jump.fall }; }, K); const s = playTape(r.tape), errors = g.errors; await g.close();
  check(`zwykly skok, ${input}: odtworzony w przegladarce co do bitu`, r.again === r.end, `${r.d.toFixed(2)} m, ${r.fall ?? 'bez upadku'}, zapis ${JSON.stringify(r.tape).length} B`);
  check(`zwykly skok, ${input}: Node liczy tak samo`, s.distance === r.d && s.fall === r.fall, `polozenie na koncu rozni sie o ${Math.abs(s.x - +r.end.split(' ')[2]).toExponential(1)} m`); return { errors };
}
const runs = await Promise.all([plain('key'), plain('mouse')]);
const g = await openGame({ query: '&liczby=1' }); await g.page.waitForSelector('.perf'); check('okienko porownania liczb w Chromium', (await g.page.evaluate(() => document.querySelector('.perf').dataset.wynik)).startsWith('15/'), await g.page.evaluate(() => document.querySelector('.perf pre').innerText.split('\n').slice(0, 5).join(' | '))); 
const errors = [fast, slow, awful, busy, ...runs, g].flatMap((r) => r.errors); await g.close();
console.log(out.join('\n'), '\nstrona:', errors.length ? errors : 'bez bledow'); process.exitCode = errors.length || out.some((l) => l.startsWith('ZLE')) ? 1 : 0;
