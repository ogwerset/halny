// Rekordy wszystkich graczy: ziarno na skok z serwera, wyslanie skoku i tabela. Zasady liczy serwer (server/sedzia.js, core/ranked.js), a bez polaczenia gra skacze dalej i zapisuje rekord tylko u siebie.
import { FAIR } from '../core/tape.js';
import { newKey, serverOf } from './polaczenie.js';

const WAIT = 7000, AGAIN = 700; // ms na odpowiedz serwera i do drugiej proby
/** Dlaczego skok w tych ustawieniach zostaje tylko u gracza: 'wiatr', 'arcade', 'pomoc' albo null, gdy moze wejsc do tabeli. */
export const barred = (save) => (save.wind.on ? 'wiatr' : save.physics === 'arcade' ? 'arcade' : save.assist !== FAIR.assist ? 'pomoc' : null);
const quiet = () => new URLSearchParams(globalThis.location?.search).get('test') === '1' && (import.meta.env?.DEV || serverOf() !== location.origin); // proby i pomiary nie pisza do prawdziwej tabeli

export function createRecords({ save, store }) {
  const seeds = new Map(), going = new Set(), best = new Map(); let soon = false; const key = (hill, control) => `${hill}:${control}`; // seeds: wydane ziarna, best: moj wynik w tabeli, jesli go znamy
  const own = () => { if (!save.key) { save.key = newKey(); store(); } return save.key; }, who = () => ({ name: save.name === 'Ty' ? '' : save.name, country: save.country });
  async function call(path, body) {
    if (quiet()) return null;
    try { const answer = await fetch(`${serverOf()}/api/${path}`, { signal: AbortSignal.timeout(WAIT), ...(body ? { method: 'POST', body: JSON.stringify({ key: own(), ...body }) } : {}) }); const said = await answer.json(); soon = said?.why === 'baza'; return said; } catch { return null; }
  }
  /** Skok liczy sie raz, a siec bywa zawodna: bez odpowiedzi pytamy jeszcze raz, a serwer poznaje powtorke (core/ranked.js). */
  const surely = async (path, body) => (await call(path, body)) ?? (quiet() ? null : (await new Promise((r) => { setTimeout(r, AGAIN); }), call(path, body)));
  const keep = (at, answer) => { if (Number.isInteger(answer?.seed)) seeds.set(at, answer.seed); return answer; };
  let hash = null; const mine = async () => (hash ??= [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`halny:${own()}`)))].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('')); // tym skrotem baza podpisuje moje wiersze
  return {
    /** Serwer dziala, ale tabela rekordow jeszcze nie wystartowala. */
    get soon() { return soon; },
    /** Ziarno na zapas, zeby skok nie czekal na siec. */
    async warm(hill) { const at = key(hill, save.control); if (barred(save) || seeds.has(at) || going.has(at)) return; going.add(at); keep(at, await call('skok/ziarno', { hill, control: save.control })); going.delete(at); },
    /** Skok na rekord albo null, gdy nie ma ziarna. -> { seed, off, go(), end(tape) } */
    run(hill) {
      const control = save.control, at = key(hill, control), seed = seeds.get(at); if (barred(save) || seed === undefined) { this.warm(hill); return null; }
      let left = null; return {
        seed, off: false, // off: pauza w trakcie skoku
        /** Skoczek rusza: ziarno jest zuzyte, a serwer wydaje nastepne. */
        go() { seeds.delete(at); going.add(at); left = surely('skok/ruszyl', { hill, control, seed }).then((a) => { going.delete(at); return keep(at, a); }); },
        /** -> { better, place, distance }, { why } albo null bez polaczenia */
        async end(tape, distance) {
          const known = best.get(at); if (known && distance < known.distance) return { better: false, ...known };
          const start = await left; if (!start) return null; if (start.why) return start; const a = await surely('skok/koniec', { ...who(), tape }); if (a?.place) best.set(at, { place: a.place, distance: a.distance }); return a;
        },
      };
    },
    /** -> { rows, mine, count } albo null bez polaczenia */
    async table(hill, control) { const t = await call(`rekordy/${hill}/${control}?ja=${await mine().catch(() => '')}`); if (!t?.rows) return null; if (t.mine) best.set(key(hill, control), { place: t.mine.place, distance: t.mine.distance }); return t; },
    /** Nowe imie albo kraj na wszystkich moich wierszach. */
    sign: () => call('skok/podpis', who()),
  };
}
