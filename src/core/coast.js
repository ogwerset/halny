// Dojazd za gracza: kto po ladowaniu kliknie, zeby zobaczyc noty, temu skok dokancza zwykla reka z klawiatura. Reaguje po 0,2 s jak czlowiek, wiec kliknieciem nie da sie wyratowac skoku lepiej niz graniem.
import { IDLE } from './ride.js';
import { DT } from './tuning.js';

const LAG = Math.round(0.2 / DT), NEAR = 0.12; // kroki opoznienia i odchylenie, przy ktorym reka odpoczywa
/** -> (s) => ruchy na ten krok, w tym samym ksztalcie co z klawiatury */
export function createCoast() {
  const seen = [];
  return (s) => {
    if (s.phase !== 'outrun' || s.fall) return IDLE;
    seen.push([s.balance + 0.4 * s.spin, s.side + 0.4 * s.sideSpin]); if (seen.length > LAG + 1) seen.shift();
    const [along, across] = seen[0], key = (v) => (Math.abs(v) < NEAR ? 0 : -Math.sign(v));
    return { ...IDLE, ky: key(along), kx: s.pro ? key(across) : 0 };
  };
}
/** Skok jest rozstrzygniety: ustany za linia upadku, zatrzymany albo lezy na sniegu. */
export const settled = (s) => s.done || s.safe || s.phase === 'crash';
