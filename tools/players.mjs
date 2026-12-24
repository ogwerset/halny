// Typy gracza do raportu ryzyka i testow. Steruja ta sama fizyka co czlowiek: tylko lean i trzy akcje.
import { BASE_ASSIST, DT, TUNING, createJump, gust, load, prepareLanding, push, release, roomAhead, roomBehind, step, timeToGround, trick } from '../src/core/physics.js';
import { hold as holds, holdSide } from '../src/core/hands.js';
import { keyLean } from '../src/game/keys.js';

/** Tak gra czlowiek: ↑ kladzie dalej, ↓ stawia, gdy poprzeczka wchodzi w czerwone, a miedzy nimi nic. */
const HUMAN = (s, b) => (s.airTime < 0.4 ? 0 : b < -0.86 ? 1 : b > -0.7 ? -1 : 0);
const clamp = (v) => Math.max(-1, Math.min(1, v));

/**
 * tau: ile s przed progiem puszcza spacje (null = nie wybija sie), land: ile s przed ziemia ladowanie, delay: opoznienie reakcji w s,
 * to: jak blisko przedniej granicy sie kladzie (0..1), hand: jak szybko poprawia pochylenie, keys: czlowiek z klawiatura i hands.js: (s, widziana rownowaga) -> -1 trzyma ↑, 1 trzyma ↓, 0 nic; true to HUMAN,
 * jerk: o tyle macha dzwignia w te i z powrotem, hold: stale pochylenie zamiast sterowania, air / out: czy steruje w locie i na odjezdzie, crouch: czy trzyma przysiad na rozbiegu,
 * type: rodzaj ladowania, 'auto' za linia HS laduje na dwie nogi. pro: trudne sterowanie, sides: czy pilnuje bokow,
 * arcade: fizyka arcade, stunts: figury po kolei, blow: czy odpala podmuchy.
 */
export function playJump(hill, wind, { gate, assist = BASE_ASSIST, tau = TUNING.pushIdeal, land = 0.55, delay = 0.2, hand = 2, to = 0.6, air = true, out = true, hold = null, keys = null, crouch = true, type = 'telemark', startTime = 0, gateUp = 0, ...more } = {}) {
  const { pro = false, arcade = false, sides = true, aim = 0, jerk = 0, stunts = [], blow = false, spare = 1.6 } = more;
  const s = createJump(hill, wind, { gate: Math.min(hill.gates, gate + gateUp), assist, startTime, pro, arcade }), lag = Math.round(delay / DT), seen = [];
  const sick = !!wind.wild && !arcade;
  let lever = 0, dir = 0, since = 0;
  /** Reka na dzwigni: widzi granice sprzed `delay` i ustawia sie w zadanej odleglosci od niej. */
  const reach = (room, behind) => { // w chorym wietrze nikt nie cisnie: trzyma sie srodka miedzy granicami
    const miss = clamp((sick ? (behind - room) / 2 : room > 0.2 ? -to * room : 0.45 - room) + (jerk ? jerk * Math.sin(s.airTime * 5) : 0)) - lever;
    return (lever = clamp(lever + clamp(hand * 3 * miss) * 2.5 * DT));
  };
  /** Ta sama droga co w grze: klawisz, ster, hands.js. */
  const typed = (b) => {
    const next = (keys === true ? HUMAN : keys)(s, b);
    since = next === dir ? since + DT : 0; dir = next;
    return holds(s, (lever = keyLean(lever, dir, since, DT)));
  };
  release(s); if (crouch) load(s);
  for (let i = 0; i < 60000 && !s.fall && !s.safe && !s.done; i++) {
    if (tau !== null && s.phase === 'inrun' && s.u / Math.max(s.v, 1) <= tau) { if (pro) s.lean = aim; push(s); }
    let lean = 0, steer = 0;
    const flying = s.phase === 'flight', landed = s.phase === 'outrun';
    if (flying || landed) {
      seen.push([s.balance, s.spin, s.side, s.sideSpin, roomAhead(s), roomBehind(s)]);
      const [b, w, c, z, room, behind] = seen[Math.max(0, seen.length - 1 - lag)], next = stunts[s.tricks.length + (s.trick ? 1 : 0)];
      if (flying && hold !== null) lean = hold;
      else if (flying && keys) lean = typed(b);
      else if (flying && next && !s.trick && !s.landing && s.airTime > 0.8 && timeToGround(s) > spare) { trick(s, next); lever = 0; }
      else if (flying ? air : out) lean = flying ? reach(room, behind) : clamp(-3.5 * (b + 0.4 * w));
      if (pro && keys && flying) steer = holdSide(s, sides ? clamp(-1.3 * c - 0.35 * z) : 0);
      else if (pro && sides) steer = flying ? clamp(-1.3 * c - 0.35 * z) : clamp(-3 * (c + 0.4 * z));
      if (flying && blow && s.gusts > 0 && !s.trick && timeToGround(s) < 2.4 && timeToGround(s) > 1) gust(s);
    }
    if (flying && !s.trick && timeToGround(s) < land) prepareLanding(s, type === 'auto' ? (s.distance > hill.HS * 0.98 ? 'parallel' : 'telemark') : type);
    step(s, lean, steer);
  }
  // po upadku w powietrzu trzeba jeszcze spasc
  for (let i = 0; i < 48000 && s.phase === 'flight'; i++) step(s, 0);
  return s;
}

export const PLAYERS = {
  'bezbledny': { delay: 0, hand: 4.5, to: 0.7 },
  'dobry, reakcja 0,2 s': {},
  'klawiatura, reakcja 0,2 s': { keys: true },
  'klawiatura, nic nie wciska': { keys: () => 0 },
  'klawiatura, trzyma ↑': { keys: (s) => (s.airTime > 0.5 ? -1 : 0) },
  'klawiatura, trzyma ↓': { keys: (s) => (s.airTime > 0.5 ? 1 : 0) },
  'klawiatura, na zmiane': { keys: (s) => (s.airTime < 0.5 ? 0 : (s.airTime * 1.2) % 1 < 0.5 ? -1 : 1) },
  'klawiatura, ostrozny': { keys: (s, b) => (s.airTime < 0.4 ? 0 : b < -0.75 ? 1 : b > -0.25 ? -1 : 0), delay: 0.3 },
  'spozniony, reakcja 0,35 s': { delay: 0.35 },
  'na krawedzi, reakcja 0,2 s': { to: 0.95 },
  'szarpie sterem': { jerk: 0.6 },
  'bierny w locie': { air: false },
  'caly czas do przodu': { hold: -1 },
  'caly czas do tylu': { hold: 1 },
  'bez wybicia': { tau: null },
  'bez przysiadu': { crouch: false },
  'spoznione wybicie o 0,2 s': { tau: 0.06 },
  'ladowanie 0,25 s przed ziemia': { land: 0.25 },
  'ladowanie 0,16 s przed ziemia': { land: 0.16 },
  'bierny na odjezdzie': { out: false },
  'bierny na odjezdzie, twarde': { out: false, gateUp: 9, to: 0.75, type: 'parallel', when: (s) => s.impact > 1.9 },
};
