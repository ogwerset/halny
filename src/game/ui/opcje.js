// Wybory, ktore zmieniaja sam skok. Stoja w ustawieniach, a menu przypomina o nich, gdy sa inne niz zwykle.
export const PHYSICS = ['Tryb', [['normal', 'Symulacja', 'Fizyka jak na prawdziwej skoczni'], ['arcade', 'Arcade', 'Lecisz wyżej, a w locie robisz salta i inne figury']]];
export const CONTROL = ['Sterowanie', [['simple', 'Proste', 'Wybicie i pochylenie'], ['hard', 'Trudne', 'Pilnujesz też boków, a wybicie robisz bez paska']]];
/** Skrot do ustawien w menu: tylko to, co gracz zmienil. */
export const styleTag = (save) => [[PHYSICS, save.physics], [CONTROL, save.control]].flatMap(([[name, list], now]) => { const at = list.findIndex(([v]) => v === now); return at > 0 ? [name === 'Tryb' ? list[at][1] : `${list[at][1].toLowerCase()} sterowanie`] : []; }).join(', ');

/** Zniszczenia: jeden przelacznik na dziury w sniegu, pekniete narty, bandy i drzewa. W zapisie to trzy pola, bo tyle rzeczy sprawdza skok. */
const RUIN = ['holes', 'breaks', 'damage'];
export const ruinOn = (save) => RUIN.some((id) => save[id]);
export const setRuin = (save, on) => { for (const id of RUIN) save[id] = on; };
export const RUINS = ['Zniszczenia', [[true, 'Tak', 'Po upadku zostają dziury w śniegu, pęknięte narty i połamane bandy'], [false, 'Nie', 'Po upadku wszystko zostaje całe']]];
