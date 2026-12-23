// Typy gracza do raportu ryzyka i testow. Steruja ta sama fizyka co czlowiek: tylko lean i trzy akcje.
import { BASE_ASSIST, DT, TUNING, createJump, gust, load, prepareLanding, push, release, step, timeToGround, trick } from '../src/core/physics.js';
import { KEYS, keyLean } from '../src/game/keys.js';

const clamp = (v) => Math.max(-1, Math.min(1, v));

/**
 * tau: ile s przed progiem wybicie (null = brak), land: ile s przed ziemia ladowanie, delay: opoznienie reakcji w s, hand: jak mocno rusza sterem,
 * keys: steruje klawiszami, czyli wciska powyzej 0,14 wychylenia i puszcza ponizej 0,05,
 * hold: stale wychylenie zamiast sterowania, air / out: czy gracz steruje w locie i na odjezdzie, type: rodzaj ladowania.
 */
export function playJump(hill, wind, { gate, assist = BASE_ASSIST, tau = TUNING.pushIdeal, land = 0.55, delay = 0.2, hand = 2, air = true, out = true, hold = null, keys = false, shape = KEYS, type = 'telemark', startTime = 0, gateUp = 0, ...more } = {}) {
  // pro: trudne sterowanie, hug: ile s trzyma wybicie, sides: czy pilnuje bokow, ride: czy pilnuje rozbiegu, to: jak daleko w przod trzyma kropke
  // type 'auto': za linia HS laduje na dwie nogi. arcade: fizyka arcade, stunts: figury po kolei, blow: czy odpala podmuchy
  const { pro = false, arcade = false, hug = 0.7, sides = true, ride = true, to = 0, aim = 0, stunts = [], blow = false, spare = 1.6 } = more;
  const s = createJump(hill, wind, { gate: Math.min(hill.gates, gate + gateUp), assist, startTime, pro, arcade }), lag = Math.round(delay / DT), seen = [];
  /** Jedna os steru: reka albo klawisz, ktory ma tylko dwa stany. */
  const axis = () => { let dir = 0, held = 0, key = 0; return (want) => {
    if (!keys) return clamp(hand * want);
    const next = Math.abs(want) > 0.14 ? Math.sign(want) : dir && want * dir > 0.05 ? dir : 0;
    held = next === dir ? held + DT : 0; dir = next;
    return (key = keyLean(key, dir, held, DT, shape));
  }; };
  const along = axis(), across = axis();
  release(s);
  for (let i = 0; i < 60000 && !s.fall && !s.safe && !s.done; i++) {
    const edge = s.phase === 'inrun' ? s.u / Math.max(s.v, 1) : 9;
    if (pro && tau !== null && hug > 0 && edge <= tau + hug) load(s);
    if (tau !== null && s.phase === 'inrun' && edge <= tau) { if (pro) s.lean = aim; push(s); }
    let lean = 0, steer = 0;
    const flying = s.phase === 'flight', landed = s.phase === 'outrun', riding = pro && s.phase === 'inrun' && ride;
    if (flying || landed || riding) {
      seen.push([s.balance, s.spin, s.side, s.sideSpin]);
      const [b, w, c, z] = seen[Math.max(0, seen.length - 1 - lag)], next = stunts[s.tricks.length + (s.trick ? 1 : 0)];
      if (flying && hold !== null) lean = hold;
      else if (flying ? air : landed ? out : true) lean = along(-(b + (flying ? to : 0) + 0.4 * w));
      if (pro && (sides || !flying)) steer = across(-(c + 0.4 * z));
      if (flying && next && !s.trick && s.airTime > 0.6 && timeToGround(s) > spare) trick(s, next);
      if (flying && blow && !s.trick && s.airTime > 0.8 && timeToGround(s) < 2.6) gust(s);
    }
    if (flying && !s.trick && timeToGround(s) < land) prepareLanding(s, type === 'auto' ? (s.distance > hill.HS * 0.98 ? 'parallel' : 'telemark') : type);
    step(s, lean, steer);
  }
  // po upadku w powietrzu trzeba jeszcze spasc
  for (let i = 0; i < 48000 && s.phase === 'flight'; i++) step(s, 0);
  return s;
}

export const PLAYERS = {
  'bezbledny': { delay: 0, hand: 4.5 },
  'dobry, reakcja 0,2 s': {},
  'klawiatura, reakcja 0,2 s': { keys: true },
  'spozniony, reakcja 0,35 s': { delay: 0.35 },
  'szarpie sterem': { hand: 7 },
  'bierny w locie': { air: false },
  'bez wybicia': { tau: null },
  'spoznione wybicie o 0,2 s': { tau: 0.06 },
  'ladowanie 0,25 s przed ziemia': { land: 0.25 },
  'ladowanie 0,16 s przed ziemia': { land: 0.16 },
  'bierny na odjezdzie': { out: false },
  'bierny na odjezdzie, twarde': { out: false, gateUp: 5, type: 'parallel', when: (s) => s.impact > 2.2 },
};
