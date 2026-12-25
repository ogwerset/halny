// Barwy stroju do wyboru: tkaniny i lakiery, jakie naprawde widac na zawodach. Dowolny kolor z probnika dawal neony, ktorych zaden material nie ma.
export const KOLORY = [
  ['#b3161b', 'Czerwony'], ['#c9401b', 'Pomarańczowy'], ['#dba90e', 'Żółty'], ['#1c6b34', 'Zielony'], ['#0d7f86', 'Turkusowy'], ['#3f8fc9', 'Błękitny'],
  ['#1d4b9a', 'Niebieski'], ['#15263d', 'Granatowy'], ['#55307d', 'Fioletowy'], ['#c22a63', 'Różowy'], ['#e6e9ec', 'Biały'], ['#1b1d21', 'Czarny'],
];
/** Jasny kolor znika na sniegu. */
const bright = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255 > 0.8; };
/** Czubek kasku, gdy nikt go nie wybral: barwa stroju, a przy bialym stroju druga. */
export const shellOf = (suit, trim) => (bright(suit) ? trim : suit);
