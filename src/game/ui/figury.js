// Nazwy figur z fizyki arcade.
export const FIGURES = { back: 'Salto w tył', front: 'Salto w przód', left: 'Beczka w lewo', right: 'Beczka w prawo' };
/** Krotka lista figur z calego skoku: "2 salta, 1 beczka". */
export function figuresOf(tricks) {
  const flips = tricks.filter((t) => t === 'back' || t === 'front').length, rolls = tricks.length - flips;
  const say = (n, one, few, many) => (n ? [`${n} ${n === 1 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? few : many}`] : []);
  return [...say(flips, 'salto', 'salta', 'salt'), ...say(rolls, 'beczka', 'beczki', 'beczek')].join(', ');
}
