// Typy gracza do raportu ryzyka i testow. Steruja ta sama fizyka co czlowiek: tylko lean i trzy akcje.
import { BASE_ASSIST, DT, TUNING, createJump, prepareLanding, push, release, step, timeToGround } from '../src/core/physics.js';


const clamp = (v) => Math.max(-1, Math.min(1, v));

/**
 * tau: ile s przed progiem wybicie (null = brak), land: ile s przed ziemia ladowanie, delay: opoznienie reakcji w s, hand: jak mocno rusza sterem,
 * hold: stale wychylenie zamiast sterowania, air / out: czy gracz steruje w locie i na odjezdzie, type: rodzaj ladowania.
 */
export function playJump(hill, wind, { gate, assist = BASE_ASSIST, tau = TUNING.pushIdeal, land = 0.55, delay = 0.2, hand = 1.1, air = true, out = true, hold = null, type = 'telemark', startTime = 0, gateUp = 0 } = {}) {
  const s = createJump(hill, wind, { gate: Math.min(hill.gates, gate + gateUp), assist, startTime }), lag = Math.round(delay / DT), seen = [];
  release(s);
  for (let i = 0; i < 60000 && !s.fall && !s.safe && !s.done; i++) {
    if (tau !== null && s.phase === 'inrun' && s.u / Math.max(s.v, 1) <= tau) push(s);
    let lean = 0;
    const flying = s.phase === 'flight', landed = s.phase === 'outrun';
    if (flying || landed) {
      seen.push([s.balance, s.spin]);
      const [b, w] = seen[Math.max(0, seen.length - 1 - lag)];
      if (flying && hold !== null) lean = hold;
      else if (flying ? air : out) lean = clamp(-hand * (b + 0.4 * w));
    }
    if (flying && timeToGround(s) < land) prepareLanding(s, type);
    step(s, lean);
  }
  // po upadku w powietrzu trzeba jeszcze spasc
  for (let i = 0; i < 48000 && s.phase === 'flight'; i++) step(s, 0);
  return s;
}

export const PLAYERS = {
  'bezbledny': { delay: 0, hand: 2.6 },
  'dobry, reakcja 0,2 s': {},
  'spozniony, reakcja 0,35 s': { delay: 0.35 },
  'szarpie sterem': { hand: 4 },
  'bierny w locie': { air: false },
  'bez wybicia': { tau: null },
  'spoznione wybicie o 0,2 s': { tau: 0.06 },
  'ladowanie 0,25 s przed ziemia': { land: 0.25 },
  'ladowanie 0,16 s przed ziemia': { land: 0.16 },
  'bierny na odjezdzie': { out: false },
  'bierny na odjezdzie, twarde': { out: false, gateUp: 5, type: 'parallel', when: (s) => s.impact > 2.2 },
};
