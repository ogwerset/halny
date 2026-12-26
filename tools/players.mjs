// Typy gracza do raportu ryzyka i testow. Steruja ta sama fizyka co czlowiek: tylko polozeniem ciala i trzema akcjami.
import { BASE_ASSIST, DT, TUNING, createJump, gust, idealAttack, leanFor, load, prepareLanding, push, release, step, timeToGround, trick } from '../src/core/physics.js';
import { hold as holds, holdSide } from '../src/core/hands.js';
import { keyLean } from '../src/core/keys.js';

const clamp = (v, most = 1) => Math.max(-most, Math.min(most, v));
/** Tak gra czlowiek z klawiatura: ↑, gdy dzioby ida w gore, ↓, gdy kladzie sie za nisko, a miedzy nimi nic. v: rownowaga z wyprzedzeniem, dir: co wlasnie trzyma. */
const typist = (up, down) => (s, v, dir) => { const middle = (up + down) / 2; return v > up ? -1 : v < down ? 1 : (dir < 0 && v > middle) || (dir > 0 && v < middle) ? dir : 0; };

/**
 * tau: ile s przed progiem puszcza spacje (null = nie wybija sie), land: ile s przed ziemia ladowanie, delay: opoznienie reakcji w s,
 * to: jak blisko przedniej krawedzi leci (0 to wzorcowy kat, 1 krawedz), burst: ile s po progu z calej sily kladzie sie na narty, hand: sila reki, perfect: bez opoznienia, jak rywal,
 * feel: o tyle na sekunde sam doklada nacisku, bo wie, ze tor opada,
 * keys: czlowiek z klawiatura: (s, widziana rownowaga, trzymany klawisz) -> -1 trzyma ↑, 1 trzyma ↓, 0 nic; true to zwykly gracz,
 * jerk: o tyle macha reka w te i z powrotem, hold: stale polozenie ciala zamiast sterowania, air / out: czy steruje w locie i na odjezdzie, crouch: czy trzyma przysiad na rozbiegu,
 * type: rodzaj ladowania, 'auto' za linia HS laduje na dwie nogi. pro: trudne sterowanie, sides: czy pilnuje bokow,
 * each: wolane po kazdym kroku lotu i jazdy, do podgladu; arcade: fizyka arcade, stunts: figury po kolei, blow: czy odpala podmuchy.
 */
export function playJump(hill, wind, { gate, each = null, assist = BASE_ASSIST, tau = TUNING.pushIdeal, land = 0.55, delay = 0.2, hand = 1, to = 0.15, burst = 0.5, feel = 0.1, perfect = false, air = true, out = true, hold = null, keys = null, crouch = true, type = 'telemark', startTime = 0, gateUp = 0, ...more } = {}) {
  const { pro = false, arcade = false, sides = true, aim = 0, jerk = 0, stunts = [], blow = false, spare = 1.6, ruin, drop = null } = more; // drop: jak each, ale dla krokow spadania po upadku w powietrzu
  const s = createJump(hill, wind, { gate: Math.min(hill.gates, gate + gateUp), assist, startTime, pro, arcade, ruin }), lag = Math.round(delay / DT), seen = [];
  let stick = 0, press = 0.2, key = 0, dir = 0, since = 0;
  /** Mysz albo palec: nacisk doklada sie powoli, a na odchylenie i na jego ruch reka odpowiada od razu. */
  const reach = (b, spin) => {
    const miss = b + to, off = Math.abs(miss) < 0.05 ? 0 : miss;
    press = clamp(press + (0.3 * off + (s.airTime > burst && s.airTime < 6 ? feel : 0)) * DT);
    const want = s.airTime < burst ? -1 : -press - hand * (off + 0.5 * spin) + jerk * Math.sin(s.airTime * 5);
    return (stick += clamp(clamp(want) - stick, 4 * DT));
  };
  /** Ta sama droga co w grze: klawisz, ster, hands.js. */
  const typed = (b, spin) => {
    const next = keys === true ? (s.airTime < burst ? -1 : typist(0.15, -0.4)(s, b + 0.6 * spin, dir)) : keys(s, b + 0.6 * spin, dir);
    since = next === dir ? since + DT : 0; dir = next;
    return holds(s, (key = keyLean(key, dir, since, DT)));
  };
  release(s); if (crouch) load(s);
  for (let i = 0; i < 60000 && !s.fall && !s.safe && !s.done; i++) {
    if (tau !== null && s.phase === 'inrun' && s.pushT === null && s.u / Math.max(s.v, 1) <= tau) { if (pro) s.lean = aim; push(s); }
    let lean = 0, steer = 0;
    const flying = s.phase === 'flight', landed = s.phase === 'outrun';
    if (flying || landed) {
      seen.push([s.balance, s.spin, s.side, s.sideSpin]);
      const [b, w, c, z] = seen[Math.max(0, seen.length - 1 - lag)], next = stunts[s.tricks.length + (s.trick ? 1 : 0)];
      if (flying && hold !== null) lean = hold;
      else if (flying && keys) lean = typed(b, w);
      else if (flying && next && !s.trick && !s.landing && s.airTime > 0.8 && timeToGround(s) > spare) trick(s, next);
      else if (flying && air) lean = perfect ? leanFor(s, idealAttack(s) - to * s.front) : reach(b, w);
      else if (landed && out) lean = clamp(-3.5 * (b + 0.4 * w));
      if (pro && keys && flying) steer = holdSide(s, sides ? clamp(-1.3 * c - 0.35 * z) : 0);
      else if (pro && sides) steer = flying ? clamp(-1.3 * c - 0.35 * z) : clamp(-3 * (c + 0.4 * z));
      if (flying && blow && s.gusts > 0 && !s.trick && timeToGround(s) < 2.4 && timeToGround(s) > 1) gust(s);
    }
    if (flying && !s.trick && timeToGround(s) < land) prepareLanding(s, type === 'auto' ? (s.distance > hill.HS * 0.98 ? 'parallel' : 'telemark') : type);
    step(s, lean, steer); each?.(s);
  }
  // po upadku w powietrzu trzeba jeszcze spasc
  for (let i = 0; i < 48000 && s.phase === 'flight'; i++) { step(s, 0); drop?.(s); }
  return s;
}

const from = (t, fn) => (s, v, dir) => (s.airTime < t ? 0 : fn(s, v, dir));
export const PLAYERS = {
  'bezbledny': { perfect: true, type: 'auto' },
  'dobry, reakcja 0,2 s': {},
  'poczatkujacy, reakcja 0,3 s': { delay: 0.3, burst: 0, feel: 0, to: -0.05 },
  'smialy, reakcja 0,2 s': { to: 0.3 },
  'na krawedzi, reakcja 0,2 s': { to: 0.75 },
  'klawiatura, reakcja 0,2 s': { keys: true },
  'klawiatura, ostrozny': { keys: from(0.2, typist(0.16, -0.4)), delay: 0.3 },
  'klawiatura, nic nie wciska': { keys: () => 0 },
  'klawiatura, trzyma ↑': { keys: from(0.1, () => -1) },
  'klawiatura, trzyma ↓': { keys: from(0.5, () => 1) },
  'klawiatura, na zmiane': { keys: from(0.5, (s) => ((s.airTime * 1.2) % 1 < 0.5 ? -1 : 1)) },
  'szarpie sterem': { jerk: 0.7 },
  'bierny w locie': { air: false },
  'caly czas do przodu': { hold: -1 },
  'caly czas do tylu': { hold: 1 },
  'stale lekko do przodu': { hold: -0.6 },
  'bez wybicia': { tau: null },
  'bez przysiadu': { crouch: false },
  'za wczesne wybicie o 0,2 s': { tau: 0.46 },
  'spoznione wybicie o 0,15 s': { tau: 0.11 },
  'ladowanie 0,25 s przed ziemia': { land: 0.25 },
  'ladowanie 0,16 s przed ziemia': { land: 0.16 },
  'bierny na odjezdzie': { out: false },
  'bierny na odjezdzie, twarde': { out: false, gateUp: 9, type: 'parallel', when: (s) => s.impact > 1.9 },
};
