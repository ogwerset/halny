// Palec na pasku pozycji: jak szybko i dokladnie znacznik idzie za palcem i czy palec nie ma latwiej niz klawiatura. node tools/palec.mjs [skocznia,skocznia] [dni] [gotowy wiatr z edytora]
// "dawny drazek" to palec sprzed 26.12.2026: przesuniecie szlo prosto do fizyki, tak jak do dzis mysz.
import { hillById } from '../src/core/hills.js';
import { follow, followSide, grab } from '../src/core/hands.js';
import { chooseGate } from '../src/core/pilot.js';
import { BASE_ASSIST, DT, TUNING, createJump, idealAttack, leanFor, load, prepareLanding, push, release, step, timeToGround } from '../src/core/physics.js';
import { WIND_PRESETS, calm, createCustomWind, createWind } from '../src/core/wind.js';
import { playJump } from './players.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAIL = 194, TRAVEL = 169; // px: wysokosc szyny na telefonie 390x844 i dawny pelny ruch palca
/** To, co pokazuje wskaznik: rad od wzorcowego kata. */
export const markAt = (s) => s.balance * (s.balance < 0 ? s.front : s.back);

/**
 * Czlowiek z palcem. to: miejsce, w ktorym chce leciec, fix: o ile poprawia, gdy znacznik ucieka, delay: reakcja w s, touch: ile s po progu dotyka ekranu, lift: kiedy palec sie podnosi.
 * old: dawny drazek. plan(t): wlasny ruch palca zamiast to i fix, w rad na pasku (old: tyle samo pikseli).
 */
export function fingerJump(hill, wind, { gate, to = 0, fix = 0, delay = 0.2, touch = 0.35, lift = Infinity, old = false, plan = null, pro = false, assist = BASE_ASSIST, each = null }) {
  const s = createJump(hill, wind, { gate, assist, pro }), seen = [], lag = Math.round(delay / DT); let at = 0, side = 0;
  release(s); load(s);
  for (let i = 0; i < 60000 && !s.fall && !s.safe && !s.done; i++) {
    let lean = 0, steer = 0;
    if (s.phase === 'inrun' && s.pushT === null && s.u / Math.max(1, s.v) <= TUNING.pushIdeal) push(s);
    if (s.phase === 'flight') {
      seen.push([markAt(s), s.side]); const [v, w] = seen[Math.max(0, seen.length - 1 - lag)], want = plan ? plan(s.airTime) : clamp(to - fix * (v - to), -0.33, 0.55);
      at = plan ? want : at + clamp(want - at, -1.5 * DT, 1.5 * DT); side += clamp(clamp(-fix * w, -0.9, 0.9) - side, -6 * DT, 6 * DT);
      const down = s.airTime > touch && s.airTime < lift;
      lean = old ? grab(s, down || s.airTime > lift ? clamp((at * RAIL) / TRAVEL, -1, 1) : 0) : follow(s, at, down); if (pro) steer = followSide(s, side);
      if (timeToGround(s) < 0.55) prepareLanding(s, s.distance > hill.HS * 0.98 ? 'parallel' : 'telemark');
    } else if (s.phase === 'outrun') { lean = clamp(-3.5 * (s.balance + 0.4 * s.spin), -1, 1); if (pro) steer = clamp(-3 * (s.side + 0.4 * s.sideSpin), -1, 1); }
    step(s, lean, steer); if (s.phase === 'flight') each?.(s);
  }
  return s;
}

/** Klawiatura prowadzona miedzy mid + wide a mid - wide rownowagi. */
const rider = (mid, wide, delay) => ({ delay, keys: (s, v, dir) => (s.airTime < 0.5 ? -1 : v > mid + wide ? -1 : v < mid - wide ? 1 : (dir < 0 && v > mid) || (dir > 0 && v < mid) ? dir : 0) });
/** Srednia z tych samych dni; upadek liczy sie jako 0 m. */
export function days(id, n, set = null) {
  const hill = hillById(id), list = Array.from({ length: n }, (_, i) => { const wind = set ? createCustomWind(hill, WIND_PRESETS[set], 50 + i) : createWind(hill, i + 1); return { wind, gate: chooseGate(hill, set ? WIND_PRESETS[set].base : wind.mean) }; });
  const mean = (fly) => { let far = 0, falls = 0; for (const day of list) { const s = fly(day); falls += !!s.fall; far += s.fall ? 0 : s.distance; } return { far: far / n, falls }; };
  const best = (all) => all.reduce((a, b) => (b.far > a.far ? b : a));
  return {
    finger: (o) => mean(({ wind, gate }) => fingerJump(hill, wind, { gate, ...o })), keys: (mid, wide, delay, o) => mean(({ wind, gate }) => playJump(hill, wind, { gate, type: 'auto', ...rider(mid, wide, delay), ...o })),
    bestFinger: (fix, o) => best([0, -0.03, -0.06, -0.09, -0.12, -0.15].map((to) => ({ to, ...mean(({ wind, gate }) => fingerJump(hill, wind, { gate, to, fix, ...o })) }))),
    bestKeys: (delay, o) => best([-0.1, -0.2, -0.3, -0.4, -0.5].flatMap((mid) => [0.1, 0.17, 0.27].map((wide) => ({ to: `${mid}±${wide}`, ...mean(({ wind, gate }) => playJump(hill, wind, { gate, type: 'auto', ...rider(mid, wide, delay), ...o })) })))),
  };
}

/** Palec stoi do 2 s lotu w miejscu from, potem w jednej chwili przesuwa sie do to. Stary drazek prowadzi do tej chwili autopilot, bo sam nie doleci. */
export function respond(from, to, old = false) {
  const hill = hillById('krucza-gran'), gate = chooseGate(hill, 0), run = (end) => {
    const log = [], s = createJump(hill, calm, { gate, assist: BASE_ASSIST }); let stick = 0; release(s); load(s);
    while (s.phase !== 'outrun' && !s.fall && (s.phase !== 'flight' || timeToGround(s) > 0.6)) {
      if (s.phase === 'inrun' && s.pushT === null && s.u / Math.max(1, s.v) <= TUNING.pushIdeal) push(s);
      const now = s.airTime >= 2; if (!now) stick = s.phase === 'flight' ? leanFor(s, idealAttack(s) + from) : 0;
      step(s, s.phase !== 'flight' ? 0 : old ? grab(s, clamp(stick + (now ? ((end - from) * RAIL) / TRAVEL : 0), -1, 1)) : follow(s, now ? end : from, true));
      if (s.airTime > 2) log.push([s.airTime - 2, markAt(s)]);
    }
    return { log, s };
  };
  const { log, s } = run(to), still = run(from).log, way = Math.sign(to - from), late = log.filter(([t]) => t > 0.8 && t < 1.8);
  return { starts: log.find(([, v], i) => still[i] && (v - still[i][1]) * way * RAIL > 2)?.[0] ?? null, there: log.find(([, v]) => (to - v) * way < 0.03)?.[0] ?? null, miss: late.length ? (late.reduce((n, [, v]) => n + Math.abs(v - to), 0) / late.length) * RAIL : null, fall: s.fall && s.airTime };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const say = (v, d = 2) => (v === null ? '-' : v.toFixed(d).replace('.', ','));
  console.log('ZNACZNIK ZA PALCEM, Krucza Gran bez wiatru, palec przesuniety w 2. sekundzie lotu\n');
  for (const old of [true, false]) for (const [from, to] of [[0, -0.09], [0, 0.12]]) { const r = respond(from, to, old); console.log(`${old ? 'dawny drazek' : 'miejsce     '} ${to < 0 ? 'do przodu' : 'do tylu  '}: rusza po ${say(r.starts)} s, przy palcu po ${say(r.there)} s, potem srednio ${say(r.miss, 0)} px od palca, ${r.fall ? `upadek w ${say(r.fall, 1)} s lotu` : 'bez upadku'}`); }
  const ids = (process.argv[2] ?? 'mglawy-zleb,krucza-gran,wielki-orlik').split(','), n = +(process.argv[3] ?? 20);
  console.log(`\nMETRY, srednia z ${n} dni, upadek to 0 m`);
  for (const id of ids) for (const pro of [false, true]) {
    const d = days(id, n, process.argv[4]), row = (name, r) => console.log(`${id.padEnd(13)} ${pro ? 'trudne' : 'proste'}  ${name.padEnd(34)} ${say(r.far, 1).padStart(6)} m, upadki ${r.falls}${r.to === undefined ? '' : `, miejsce ${r.to}`}`);
    row('klawiatura, reakcja 0,2 s', d.bestKeys(0.2, { pro })); row('klawiatura, mistrz (0,12 s)', d.bestKeys(0.12, { pro })); row('palec nieruchomy, najlepsze miejsce', d.bestFinger(0, { pro })); row('palec, ktory poprawia', d.bestFinger(0.8, { pro })); if (!pro) row('dawny palec nieruchomy', d.bestFinger(0, { old: true }));
  }
}
