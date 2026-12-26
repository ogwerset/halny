// Dwa wybory, ktore zmieniaja sam skok. Stoja w ustawieniach, a menu przypomina o nich, gdy sa inne niz zwykle.
export const PHYSICS = ['Tryb', [['normal', 'Symulacja', 'Jak na prawdziwej skoczni'], ['arcade', 'Arcade', 'Wyżej, salta zamiast upadków w locie i podmuch na spację']]];
export const CONTROL = ['Sterowanie', [['simple', 'Proste', 'Wybicie i pochylenie'], ['hard', 'Trudne', 'Dochodzą boki, wybicie bez paska, a na krawędzi nic Cię nie cofnie']]];
/** Skrot do pasa ustawien w menu: tylko to, co gracz zmienil. */
export const styleTag = (save) => [[PHYSICS, save.physics], [CONTROL, save.control]].flatMap(([[name, list], now]) => { const at = list.findIndex(([v]) => v === now); return at > 0 ? [name === 'Tryb' ? list[at][1] : `${list[at][1].toLowerCase()} sterowanie`] : []; }).join(', ');
