// Czy ta przegladarka liczy skok tak samo jak serwer: te same zapisane ruchy, te same liczby. Wlacza sie adresem ?test=1&liczby=1.
import { judgeTape, playTape } from '../../core/tape.js';
import { num } from '../ui/dom.js';

const STATE = ['x', 'y', 'v', 'vx', 'vy', 't', 'distance', 'balance', 'side', 'spin', 'attack', 'wobble', 'deviation', 'sway', 'impact', 'airTime', 'windSum'];
/** Krotki odcisk bitow liczb: zmienia go juz ostatnia cyfra. */
function bits(list) {
  const bytes = new Uint8Array(new Float64Array(list).buffer); let h = 0x811c9dc5;
  for (const b of bytes) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}
/** Wyniki zapisanych skokow: say to, co widzi gracz (odleglosc, nota, upadek), bits: odcisk calego stanu. */
export const answers = (tapes) => tapes.map((tape) => {
  const s = playTape(tape), r = judgeTape(tape, s);
  return { say: `${tape.hill} ${num(r.distance)} m, ${num(r.total)} pkt${s.fall ? `, upadek ${s.fall}` : ''}`, bits: bits(STATE.map((k) => s[k] ?? 0)) };
});

/** Porownanie z tym, co policzyl Node. -> { same: ile skokow z tym samym wynikiem, exact: ile co do bitu, all, wrong } */
export function compare(tapes, wanted, got = answers(tapes)) {
  return { all: wanted.length, same: got.filter((a, i) => a.say === wanted[i].say).length, exact: got.filter((a, i) => a.bits === wanted[i].bits).length, wrong: got.flatMap((a, i) => (a.say === wanted[i].say ? [] : [`${wanted[i].say}, a tutaj ${a.say}`])) };
}
