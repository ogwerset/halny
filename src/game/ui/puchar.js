// Puchar w menu: skocznie wybiera sie na tym samym pasku zdjec, a numer na zdjeciu to numer konkursu. Wybrane pozniej ida na koniec.
import { BY_SIZE, CUP_CLASSIC, CUP_MIN, cupHills } from '../../core/hills.js';

const many = (n, few, lots) => `${n} ${n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? few : lots}`;
const ids = (test) => BY_SIZE.filter(test).map((h) => h.id);
export const SETS = [['klasyk', 'Klasyczny', CUP_CLASSIC], ['loty', 'Loty', ids((h) => h.K >= 180)], ['wszystkie', 'Wszystkie', ids(() => true)]];
export const setOf = (list) => SETS.find(([, , of]) => of.join() === list.join())?.[0] ?? null;
export const enough = (list) => list.length >= CUP_MIN;
export const flip = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
export const howMany = (list) => many(list.length, 'konkursy', list.length === 1 ? 'konkurs' : 'konkursów');
/** Trwajacy puchar: { hills, round, next }; next to skocznia najblizszego konkursu, null po ostatnim. */
export const running = (cup) => { const hills = cupHills(cup); return { hills, round: cup.round, next: hills[cup.round] ?? null }; };
