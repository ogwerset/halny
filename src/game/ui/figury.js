// Nazwy figur z fizyki arcade.
import { readTrick } from '../../core/arcade.js';

export const FIGURES = {
  back: 'Salto w tył', front: 'Salto w przód', left: 'Beczka w lewo', right: 'Beczka w prawo', heliL: 'Helikopter w lewo', heliR: 'Helikopter w prawo',
  back2: 'Podwójne salto w tył', front2: 'Podwójne salto w przód', back3: 'Potrójne salto w tył', front3: 'Potrójne salto w przód', left2: 'Podwójna beczka w lewo', right2: 'Podwójna beczka w prawo', heliL2: 'Helikopter 720 w lewo', heliR2: 'Helikopter 720 w prawo',
  corkL: 'Korek w lewo', corkR: 'Korek w prawo', rodeoL: 'Rodeo w lewo', rodeoR: 'Rodeo w prawo', fullL: 'Śruba w lewo', fullR: 'Śruba w prawo', mistyL: 'Misty w lewo', mistyR: 'Misty w prawo',
  daffy: 'Szpagat', spread: 'Rozkrok', superman: 'Superman', grab: 'Chwyt za narty',
};
/** Nazwa na liczniku: z chwytem, bez strony, bo te widac. */
export const figureName = (id) => { const { kind, grab } = readTrick(id); return `${FIGURES[kind].replace(/ w (lewo|prawo)$/, '')}${grab ? ' z chwytem' : ''}`; };

const FORMS = { salto: ['salto', 'salta', 'salt'], beczka: ['beczka', 'beczki', 'beczek'], heli: ['helikopter', 'helikoptery', 'helikopterów'], cork: ['korek', 'korki', 'korków'], rodeo: ['rodeo', 'rodeo', 'rodeo'], full: ['śruba', 'śruby', 'śrub'], misty: ['misty', 'misty', 'misty'], poza: ['poza', 'pozy', 'póz'] };
const groupOf = (kind) => (/^(back|front)/.test(kind) ? 'salto' : /^(left|right)/.test(kind) ? 'beczka' : Object.keys(FORMS).find((k) => kind.startsWith(k)) ?? 'poza'), turnsOf = (kind) => +(kind.match(/\d$/)?.[0] ?? 1);
/** Krotka lista figur z calego skoku: "2 salta, 1 beczka". Podwojne salto to dwa salta. */
export function figuresOf(tricks) {
  const count = {}; for (const id of tricks) { const { kind } = readTrick(id), g = groupOf(kind); count[g] = (count[g] ?? 0) + turnsOf(kind); }
  const say = (n, [one, few, many]) => `${n} ${n === 1 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? few : many}`, order = Object.keys(FORMS).filter((g) => count[g]);
  return order.map((g) => say(count[g], FORMS[g])).join(', ');
}
